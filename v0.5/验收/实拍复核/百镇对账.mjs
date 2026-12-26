import {browser,read,table,save,opt,old,dev} from './浏览器.mjs'
import {towns,dict,norm,districtName} from '../清单.mjs'
const base=await read('../旧版/原版清单.json')
const detailed=!opt('fast')
await browser('百镇对账',5232,async({p,rep,check,snap})=>{
 const raw=JSON.parse(await p.evaluate(b=>{
  const q=window.quanzhou,m=window.quanzhouMap,s=m.summary(),g=q.sceneGeometry,links=q.buildingLinks
  const byId=(arr,cv)=>{const map=new Map();for(const r of arr){if(!map.has(r.id))map.set(r.id,[]);map.get(r.id).push(cv(r))}return map}
  const shapes=byId(g.buildings,r=>r.ring),roads=byId(g.roads,r=>r),paths=new Map(links.map(l=>[l.id,l]))
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),streetIds=new Set(q.streetIds)
  const poiIds=new Set(q.pois.map(r=>r.id))
  const diff={oldStreets:b.streets.filter(id=>!streetIds.has(id)),oldPois:b.pois.filter(id=>!poiIds.has(id)),oldBuildings:b.buildings.filter(id=>!shapes.has(id)),oldLinks:b.links.filter(l=>!equal(l.path,paths.get(l.id)?.path)).map(l=>l.id),road:[],building:[],link:[],stroke:[],street:[],streetEntry:[],visit:[],missingRender:[],collision:[],extra:[]}
  for(const [id,parts] of shapes)if(!equal(parts,m.building(id)?.rings))diff.building.push(id)
  for(const [id,parts] of roads)if(!equal(parts,m.road(id)))diff.road.push(id)
  for(const l of links)if(!equal(l.path,m.building(l.id)?.link?.path))diff.link.push(l.id)
  const d=(a,b)=>!a||!b?1e8:Math.hypot(a[0]-b[0],a[1]-b[1])
  const len=line=>line.reduce((s,c,i)=>s+(i?d(c,line[i-1]):0),0)
  const rows=[],buildings=[],original=new Set(b.streets)
  for(const id of streetIds){
   const c=q.getStreet(id),r=m.street(id)
   const fresh=!original.has(id),length=len(c.points)
   if(!equal(r.points,c.points))diff.street.push(id)
   if(d(c.entry,r.entry)>.05)diff.streetEntry.push(id)
   const painted=r.displayed.reduce((s,part)=>s+len(part),0)
   const missing=length-painted
   if(Math.abs(missing)>.06)diff.stroke.push({id,meters:missing})
   const landing=q.streetLanding(id),point=landing?q.probePoint(landing.x,landing.z):null
   const delta=landing?d(c.entry,[landing.x,landing.z]):1e8
   const safe=!!point&&!point.blocked&&Number.isFinite(point.floor)&&q.isWalkable(landing.x,landing.z)
   if(!safe||delta>.2)diff.visit.push({id,delta,safe})
   const status=q.getStreetRenderStatus(id),skips=new Set(status?.skippedItems?.map(b=>b.id))
   const visible=c.buildings.filter(b=>!skips.has(b.id))
   if(status&&visible.length!==status.rendered)diff.collision.push(id)
   const mapped=visible.filter(b=>shapes.has(b.id)).length
   for(const b of visible){
    if(!shapes.has(b.id))diff.missingRender.push(b.id)
    if(fresh)buildings.push({id:b.id,town:c.town,street:id,basis:b.basis,map:shapes.has(b.id),link:!!paths.get(b.id),pos:[b.x,b.z],width:b.w,depth:b.d,door:b.door,roadPoint:b.roadPoint,kind:b.kind,style:b.style?.slice(0,68),yaw:b.yaw,height:b.h})
   }
   const names=!!c.name&&!/未命名|未标名|无名|未具名|无路名|未标注/.test(c.name)
   rows.push({id,district:c.district,town:c.town,name:c.name,names,fresh,roadId:c.roadId,length,entry:c.entry,safe,delta,missing,requested:c.buildings.length,retained:visible.length,mapped,linked:visible.filter(b=>paths.has(b.id)).length,footprint:visible.filter(b=>b.basis==='footprint').length,building:visible.find(b=>paths.has(b.id))?.id??visible[0]?.id})
  }
  return JSON.stringify({s,rows,diff,buildings,duplicateLinks:links.length-paths.size})
 },{streets:base.streets.map(r=>r.id),pois:base.pois.map(r=>r.id),links:base.buildingLinks,buildings:base.buildings}))
 const {rows,diff,buildings}=raw
 if(!old){
  // Preserve the original offline run and use the later v0.4 build only to confirm individual IDs.
  const original=await read('../旧版/百镇对账.json'),earlier=await read('../旧版/街段.json'),west=await read('../旧版/西街复核.json')
  check(original.sha===base.sha&&original.passed,'基准文件不一致')
  const candidates=west.rows.filter(r=>r.skip?.id===r.id&&r.parts>0&&r.streetRendered===0&&
    earlier.some(s=>s.id===r.c&&s.retained===0)&&rows.some(s=>s.id===r.c&&s.retained===0))
  rep.west=await p.evaluate(rows=>rows.filter(r=>quanzhou.getStreetRenderStatus(r.c)?.skippedItems?.some(b=>b.id===r.id)&&!quanzhouMap.building(r.id).rings.length),candidates)
  check(rep.west.length===2&&rep.west.every(r=>diff.oldBuildings.includes(r.id)),'旧西街无实体的图层与实际避让不一致')
  diff.oldBuildings=diff.oldBuildings.filter(id=>!rep.west.some(r=>r.id===id))
 }
 const byTown=towns.map(t=>{
  const items=rows.filter(s=>norm(s.town)===t.town)
  const sum=k=>items.reduce((n,r)=>n+(r[k]||0),0)
  return {...t,streets:items.length,roads:new Set(items.map(s=>s.roadId)).size,named:new Set(items.filter(s=>s.names).map(s=>s.name)).size,
    entrances:new Set(items.map(s=>s.entry.map(num=>num.toFixed(1)).join('_'))).size,km:sum('length')/1000,requested:sum('requested'),rendered:sum('retained'),mapped:sum('mapped'),links:sum('linked'),footprint:sum('footprint'),coveredStreets:items.filter(s=>s.retained).length,blocked:items.filter(s=>!s.safe).length,missing:sum('missing')}
 })
 const expected=old?byTown.filter(t=>!t.stage):byTown
 const wrong=rows.filter(r=>!dict[norm(r.town)]||dict[norm(r.town)].district!==districtName(r.district)||!!dict[norm(r.town)].stage!==r.fresh)
 const empty=expected.filter(r=>r.roads<2||r.entrances<2||r.rendered<2)
 const newly=rows.filter(s=>s.fresh)
 const distinct=new Set(buildings.map(b=>b.id))
 const total=key=>newly.reduce((a,r)=>a+r[key],0)
 const issues=Object.fromEntries(Object.entries(diff).map(([k,v])=>[k,v.length]))
 Object.assign(rep.info,{towns:byTown.filter(r=>r.streets).length,freshTowns:byTown.filter(r=>r.stage&&r.streets).length,
   total:rows.length,added:newly.length,km:Math.round(total('length')/1000),buildings:buildings.length,requested:total('requested'),footprint:total('footprint'),linked:total('linked'),missing:empty.map(t=>t.town),issues})
 check(!empty.length,'缺覆盖 '+empty.map(t=>t.town).join(' '))
 check(!wrong.length,'行政区与阶段有误 '+wrong.length)
 check(!raw.duplicateLinks&&distinct.size===buildings.length,'接线或建筑编号重复')
 for(const [key,value] of Object.entries(diff))check(!value.length,key+' 有差异 '+value.length+' '+JSON.stringify(value.slice(0,3)))
 check(rows.length===rep.snapshot.streetCount&&raw.s.streets===rows.length,'目录总数不符')
 if(!old)check(total('linked')===buildings.length,'新楼还有 '+(buildings.length-total('linked'))+' 栋待接')
 await save('街段',rows);await save('楼体',buildings);await save('百镇',byTown);await save('比对异常',{diff,wrong,empty})
 await table('镇街一览',[['阶段','区县','镇街','街段','道路编号数','已标路名数','入口数','街段合计公里','有楼街段','参数楼','实装楼','有原始轮廓','地图楼','有楼前接线','落地受阻','路面差异米'],...byTown.map(t=>[t.stage||'原有',t.district,t.town,t.streets,t.roads,t.named,t.entrances,t.km.toFixed(3),t.coveredStreets,t.requested,t.rendered,t.footprint,t.mapped,t.links,t.blocked,t.missing.toFixed(2)])])
 await table('街段明细',[['编号','区县','镇街','道路','道路编号','长度米','入口米坐标','入口可走','落点偏移米','高亮差异米','参数','实装','地图','楼前接线'],...rows.map(s=>[s.id,s.district,s.town,s.name,s.roadId,s.length.toFixed(2),s.entry,s.safe,s.delta.toFixed(3),s.missing.toFixed(3),s.requested,s.retained,s.mapped,s.linked])])
 if(detailed){
  const repro=base.streets.reduce((m,v)=>(m[v.id]=v,m),{})
  const changes=await p.evaluate(repro=>Object.entries(repro).filter(([id,old])=>{const c=window.quanzhou.getStreet(id);return JSON.stringify(c?.points)!==JSON.stringify(old.points)||JSON.stringify(c?.entry)!==JSON.stringify(old.entry)}).map(([id])=>id),repro)
  rep.changed=changes;check(!changes.length,'旧街段线位变化 '+changes.length)
 }
 await snap('全城地图')
},undefined)
