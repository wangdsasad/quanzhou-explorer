import {browser,old,save,read} from './浏览器.mjs'
import {towns} from './清单.mjs'
if(!old)throw Error('必须指定 --old')
await browser('原版',5231,async({p,rep,check,snap})=>{
 const initial=await read('基线.json')
 check(initial.sha===rep.sha,'原网页已被另一项目更新')
 const base=await p.evaluate(()=>{
  const q=window.quanzhou,m=window.quanzhouMap
  const streets=q.streetIds.map(id=>{let {town,district,name,entry,points,roadId}=q.getStreet(id);return {id,town,district,name,entry,points,roadId}})
  const totals=q.streetRenderStats
  return {streets,pois:q.pois.map(d=>({id:d.id,name:d.name,door:d.door})),buildingLinks:q.buildingLinks,
    buildings:[...new Set(q.sceneGeometry.buildings.map(r=>r.id))],reviews:m.reviewIDs(),stats:[totals.corridors,totals.requestedBuildings,totals.buildings,totals.footprints]}
 })
 const present=new Set(base.streets.map(r=>r.town))
 check(present.size===28&&towns.every(t=>present.has(t.town)===(t.stage===0)),'旧28与指定范围不符')
 rep.info={towns:present.size,streets:base.streets.length,pois:base.pois.length,buildings:base.buildings.length,links:base.buildingLinks.length,stats:base.stats}
 await save('原版清单',{sha:rep.sha,...base});await snap('原版地图')
})
