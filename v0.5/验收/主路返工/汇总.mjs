import {read,save,table,file,root,dir,digest} from './浏览器.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const sha=await digest(file),run=name=>read('离线/'+name+'.json')
const checks={}
async function checked(name){
 const r=await run(name)
 assert.equal(r.sha,sha,name+' 哈希不同')
 assert(r.passed,name+' 未通过 '+JSON.stringify([r.errors,r.issues]).slice(0,420))
 checks[name]=r.info||{}
 return r
}
const a=await read('基线/remaining.json')
const current=await run('街段'),before=await read('基线/街段.json')
const base=await read('基线/roadRouterLinks.json'),final=await read('../../src/roadRouterLinks.json')
const c=await checked('百镇对账'),tour=await checked('地图实走')
const verify=await checked('原点导航'),land=await checked('逐处落地'),physics=await checked('分层物理')
const tree=await checked('全城连通')
for(const f of ['联络路面','坡道交叉','逐栋接路','逐街通行','复核入口','水路边界','双向渡运','地标与楼前画面','百镇入口导航','第二入口导航','镇街楼前导航','原受阻街段导航','旧地标导航','旧版楼前导航'])await checked(f)
assert.equal(c.snapshot.map.buildingIds,56591)
assert.equal(c.snapshot.map.linkCount,37087)
assert.equal(c.snapshot.map.towns,100)
assert.deepEqual(c.snapshot.map.stages,[28,8,19,45])
const stored=new Map(before.map(t=>[t.id,t]))
const set=new Set(a.map(t=>t.id)),ui=new Map(verify.rows.map(r=>[r.id,r])),was=new Map((await read('基线/主路核对.json')).rows)
const visited=new Map(land.rows.map(r=>[r.id,r]))
const pathCheck=new Map(tree.lengths)
let supplement
if(tree.gaps.length){
 supplement=await checked('余项导航')
 assert.equal(supplement.rows.length,tree.gaps.length);for(const row of supplement.rows){assert(row.ok&&tree.gaps.some(g=>g.id===row.id));if(!ui.has(row.id))ui.set(row.id,row)}
}
const links=new Map(final.map(r=>[r.id,r]))
const differences=base.filter(r=>JSON.stringify(r.points)!==JSON.stringify(links.get(r.id)?.points)).map(r=>r.id)
assert.deepEqual(differences,['network:q5-path-d0a1927b6e842540'])
assert(final.length===338&&links.size===338&&base.length===205)
const oldCorner=base.find(r=>r.id===differences[0]).points,corner=links.get(differences[0]).points
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
assert.deepEqual(oldCorner[0],corner[0]);assert.deepEqual(oldCorner.at(-1),corner.at(-1))
const shifts=corner.map((p,i)=>dist(p,oldCorner[i]))
assert(Math.max(...shifts)<.2)
const branches=await read('../../expansion/world/layers5.json'),lines=await read('../../src/roadRouterFerries.json')
const surfaces=await read('../../tests/flight/geometry-report.json'),exported=await read('../../tests/flight/export-sha256.json')
const inputs={...exported.inputs,...exported.shared,...exported.artifacts}
for(const [path,h] of Object.entries(inputs))assert.equal(await digest(new URL(path,root)),h,'几何输入过期 '+path)
assert.deepEqual(surfaces.sources,exported.inputs)
assert.equal(surfaces.links.mapGaps,0);assert.equal(surfaces.links.runtimeBlocked,0)
assert.equal(surfaces.roads,c.snapshot.map.roadParts)
const seals=await run('接缝复测');assert(!seals.gaps.length)
const early=await read('首测/故障复现.json')
assert(early.passed&&early.info.repeated===260&&early.info.doors===2)
const starts=await read('基线/地图入口.json')
const cat=await run('地图入口')
for(const t of cat)assert.equal(t.entryId,starts.find(k=>k.key===t.key)?.entryId,'推荐入口更换 '+t.town)
const statuses=[]
for(const r of current){
 const snap=stored.get(r.id),walk=ui.get(r.id)
 assert(snap&&r.safe,'原街道不符 '+r.id)
 assert.deepEqual(r.entry,snap.entry)
 assert.equal(r.roadId,snap.roadId)
 assert.equal(r.retained,snap.retained)
 const route=walk?.ok?walk.island?3:2:pathCheck.has(r.id)?1:0
 assert(route!==0,'缺少路径证明 '+r.id)
 assert((was.get(r.id)<0)===set.has(r.id),'基线不同 '+r.id)
 if(set.has(r.id)){
  assert(walk?.ok&&visited.get(r.id)?.ok,'缺实机记录 '+r.id)
  if(walk.island)assert(!pathCheck.has(r.id)&&walk.legs.length===1,'纯陆路错误跨海 '+r.id)
  else assert(!walk.legs.length)
 }
 statuses.push([r.id,route])
}
assert(current.length===16012&&new Set(statuses.map(r=>r[0])).size===16012)
const crew=await read('../../tests/rework/14/final.json')
assert.equal(crew.audit.network.passed,16012)
for(const [name,hash] of Object.entries(crew.hashes))assert.equal(await digest(new URL(name,root)),hash,'路由输入过期 '+name)
const tableRows=[],layersByID=id=>branches.filter(l=>l.streetIds.includes(id))
const names={footbridge:'过水步桥',overpass:'人行天桥',underAqueduct:'渡槽下穿'}
for(const t of [...a,...early.doors]){
 const r=ui.get(t.id),v=visited.get(t.id),l=layersByID(t.id)
 const shape=linksFor(t.id),type=r.building?'共墙门廊':r.island?'步行＋游戏渡运':l.length?[...new Set(l.map(s=>names[s.kind]))].join('、'):'地面步道'
 assert(r.ok&&v.ok&&v.radarOk&&v.surface)
 if(!r.building)assert(shape.length,'缺接线 '+t.id)
 tableRows.push([t.id,t.district||'鲤城区',t.town||'临江街道',r.name,r.reason,type,r.expected,r.meters.toFixed(2),r.walk.toFixed(2),r.boat.toFixed(2),r.probes,v.delta.toFixed(4),v.road||'',v.radarOk?'通过':'未通过',v.surface?'命中':'未命中',shape.join('、')||'base:571',r.legs.map(s=>s.id).join('、'),'通过'])
}
function linksFor(id){return final.filter(l=>l.streetIds.includes(id)&&l.id.startsWith('network:rw')).map(l=>l.id)}
assert.equal(tableRows.length,262)
await table('返工清单',[['对象编号','区县','镇街','名称','原始原因','接路方式（游戏推估）','原入口或新门外坐标','钟楼出发全程米','陆路米','渡运米','陆路探点','落脚误差米','附近路面','小地图','三维路面','相关接线','航线','结论'],...tableRows])
const count=k=>statuses.filter(r=>r[1]===k).length
const summary={total:statuses.length,network:count(1),route:count(2),land:count(1)+count(2),ferry:count(3),connected:statuses.length-count(0),failed:count(0),unproven:0,prior:statuses.filter(([id])=>was.get(id)>0).length,repairs:a.length}
assert.equal(summary.land,16007);assert.equal(summary.ferry,5);assert.equal(summary.prior,15752)
await save('主路核对',{sha,summary,rows:statuses,coastal:lines.flatMap(l=>l.streetIds),why:{}})
await table('主路核对',[['街段编号','镇街','原入口 XZ','基线已接入','本次验证方式','可走长度米（路网树长度并非最短距离）','结论'],...statuses.map(([id,r])=>[id,stored.get(id).town,stored.get(id).entry,was.get(id)>0?'已接':'未接',['','连续逐边实测','地图导航实测','地图步行＋游戏渡运'][r],ui.get(id)?.meters?.toFixed(2)??pathCheck.get(id),'通过'])])
const brief={sha,bytes:c.bytes,previous:early.sha,summary,checks,doors:physics.contacts,groups:verify.info,core:verify.rows.filter(r=>r.fixed||r.building).reduce((r,t)=>({samples:r.samples+t.probes,land:r.land+t.walk,boat:r.boat+t.boat}),{samples:0,land:0,boat:0}),map:c.snapshot.map,oldCorner:{id:differences[0],shifts},links:final.length,sourceFiles:Object.keys(inputs).length,geometry:surfaces.links,walkRows:tree.lengths.length,additional:tree.gaps.length,seal:seals.summary}
await save('验收汇总',brief)
console.log(JSON.stringify({sha,summary,checked:Object.keys(checks).length,original:early.info,measurements:brief.core}))
