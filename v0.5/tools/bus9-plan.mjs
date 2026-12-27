// 第九批覆盖范围由原始目录减去既有定位和第八批，不依赖动态待核表。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {directory,streetEntries,roadEntries,villages as batch8} from './bus8-plan.mjs'
import * as urban from './bus9-urban.mjs'
import * as north from './bus9-north.mjs'
import * as hills from './bus9-hills.mjs'

const parts=[urban,north,hills]
const read=file=>JSON.parse(readFileSync(new URL('../expansion/region5/'+file+'.json',import.meta.url),'utf8'))
export const routes=parts.flatMap(p=>p.routes)
export const inserts=parts.flatMap(p=>p.inserts??[])
const earlier=new Set([...read('settlements').map(r=>r.town+'/'+r.name),...batch8.map(r=>r.town+'/'+r.village)])
const required=new Set(Object.entries(directory).flatMap(([town,rows])=>rows.map(v=>town+'/'+v.name)).filter(id=>!earlier.has(id)))
assert.equal(required.size,193)
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const streets=new Map(read('corridors').map(s=>[s.id,s]))
// 复用站名保留原站位。手选入口须能由参考点、同镇道路和实走路径还原。
export const shared=new Set(["南安市医院","丹清村路口","码头镇政府","乐峰街","新雨亭","银河广场","罗东镇区","梅新社区","洪梅镇政府","康美镇政府","向阳乡政府","盖凤村路口","东田镇政府","金淘镇政府","中国水暖城","诗山车站","凤山寺"])
// 这两个罗东社区沿用152路旧站。底图按最近聚落将该段标在梅山，村居仍按政府目录归罗东。
const roadTown={'新雨亭':'梅山镇','银河广场':'梅山镇'}
const overrides={
 '李东村委会':['q5-c-d21c31e7ca6627ad',[-21041.74,-7967.11]],
 '罗东镇区':['q5-c-42811063c55b4b69'],
 '灯埔村':[[-12938.08,-23530.69]],
 '青山':['q5-c-32efbdc28899ea15',[-14365.31,-13316.67]],
 '康美镇政府':[[-10517.15,-14418.06],[-10502.21,-14477.94]],
 '外寨村口':['q5-c-84a04e993050bcf9'],
 '长富村':[[-21975.57,-5109.03]],
 '盐田村村口':['road'],
 '新雨亭':['road'],
 '银河广场':['road'],
}
const anchors={
 '灯光村':[-12948,-23615,14404],
 '灯埔村':[-12933,-23525,14404],
 '凤巢村口':[-30120,1090,16446],
 '长富村':[-21967,-5061,15280],
}
const courts={
}

function pick([town,village,stop,x,z,source]){
 const point=[x,z],mapTown=roadTown[stop]??town,roads=streetEntries(mapTown,point)
 const key=town+'/'+village
 assert.ok(streets.size&&roads.length&&point.every(Number.isFinite)&&source&&stop,key)
 let segments
 const lanes=()=>segments??=roadEntries(mapTown,point)
 function choose(ref){
  if(Array.isArray(ref))return lanes().find(e=>dist(e.entry,ref)<.1)
  if(ref==='road')return lanes()[0]
  if(ref)return roads.find(s=>s.id===ref)
  if(roads[0].metres<=650)return roads[0]
  return lanes().find(e=>e.metres<=650)
 }
 const [primary,second]=overrides[stop]??[]
 let access=choose(primary),alternate=second?choose(second):undefined
 // 学园中路分幅，底图在镇界截断了对向地面车道。只采同一条道路上的节点。
 if(stop==='美林英山村'){
  const meta=read('roadMeta'),lane=meta.find(r=>r.wayId===472370843)
  const road=read('base').roads[lane.baseIndex-meta[0].baseIndex]
  assert.ok(lane.name==='学园中路'&&lane.district==='南安市'&&lane.walkable&&!lane.bridge&&!lane.tunnel&&lane.layer==='0')
  const entry=road[3].find(p=>dist(p,[-14507.17,-7070.34])<.1)
  assert.ok(entry&&dist(entry,access.entry)<25&&dist(entry,point)<=650)
  alternate={entry,metres:dist(entry,point),wayId:lane.wayId,roadId:lane.roadId}
 }
 if(primary)assert.ok(access,key+' 入口未找到')
 if(second)assert.ok(alternate&&alternate.metres<=650,key+' 备用入口未找到')
 // 部分山区在图中没有连通公路。只在村内做一段可步行场景，不伪造跨山道路。
 if(!access||courts[stop]){
  assert.ok(!shared.has(stop),'旧站缺少同镇入口 '+key)
  const entry=courts[stop]??point
  access={court:true,entry,metres:dist(entry,point)}
 }
 assert.ok(access.metres<=650,key+' 超出参考范围')
 return {town,village,stop,point,mapTown,source,access,alternate}
}
export const villages=parts.flatMap(p=>p.rows.map(pick))
export const extras=parts.flatMap(p=>(p.extra??[]).map(pick))
assert.deepEqual(villages.map(v=>v.town+'/'+v.village).sort(),[...required].sort())
export const all=[...villages,...extras]
export const courtRows=all.filter(r=>r.access.court)
export const batch9Anchors=Object.fromEntries(all.filter(r=>!shared.has(r.stop)&&!r.access.court).map(r=>{
 const s=streets.get(r.access.id)
 return [r.stop,anchors[r.stop]??[...r.access.entry,s?.baseIndex]]
}))
assert.equal(new Set(routes.map(r=>r[0])).size,routes.length)
const served=new Set([...routes.flatMap(r=>r[1]),...inserts.flatMap(r=>r[2])])
for(const row of all)assert.ok(shared.has(row.stop)||served.has(row.stop),'无线路停靠 '+row.stop)
for(const row of courtRows)assert.ok(villages.includes(row)&&all.filter(r=>r.stop===row.stop).length===1,'村口接驳场重名 '+row.stop)
export {directory}
