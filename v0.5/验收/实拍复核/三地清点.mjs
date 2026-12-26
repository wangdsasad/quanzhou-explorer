import {browser,read,save,table,opt} from './浏览器.mjs'
import assert from 'node:assert/strict'
const original=await read('基线/街段.json'),area=['丰泽区','鲤城区','晋江市']
const reports=await read('基线/rework-release-status.json')
await browser('三地清点',5276,async({p,rep,check,snap})=>{
 const data=JSON.parse(await p.evaluate(districts=>{
   const q=quanzhou,m=quanzhouMap,g=q.sceneGeometry,rows=[],buildings=[],errors=[],updated=[],missing=[]
   const ids=new Set(g.buildings.map(r=>r.id)),shapes=new Map()
   for(const h of g.buildings){if(!shapes.has(h.id))shapes.set(h.id,[]);shapes.get(h.id).push(h.ring)}
   const survey=[...q.streetEvidence],links=new Map(q.buildingLinks.map(r=>[r.id,r]))
   const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
   for(const id of q.streetIds){
    const c=q.getStreet(id),s=m.street(id),inScope=districts.includes(c.district)
    if(!eq(c.entry,s.entry)||!eq(c.points,s.points)||Math.abs(s.currentMeters-s.displayedMeters)>.06)errors.push(id)
    const status=q.getStreetRenderStatus(id),skip=new Set(status?.skippedItems?.map(b=>b.id))
    const retained=c.buildings.filter(b=>!skip.has(b.id))
    const row={id,district:c.district,town:c.town,name:c.name,entry:c.entry,road:c.roadId,bodies:retained.length,legacy:c.sourceIds??[],scope:inScope}
    rows.push(row)
    if(!inScope)continue
    for(const b of retained){
     const v=m.building(b.id),body=shapes.get(b.id),link=links.get(b.id)
     if(!ids.has(b.id)||!eq(v.rings,body)||!eq(link?.path,v.link?.path))missing.push(b.id)
     buildings.push({id:b.id,street:id,town:c.town,district:c.district,basis:b.basis,legacy:b.sourceIds??[],style:b.style,kind:b.kind,
      pose:[b.x,b.z,b.w,b.d,b.h,b.yaw],ring:body?.[0],door:link?.path?.[0],roadPoint:link?.path?.at(-1),geo:b.footprintId??b.wayId})
    }
   }
   return JSON.stringify({rows,buildings,survey,errors,missing})
 },area))
 const {rows,buildings,survey,errors,missing}=data
 const towns=rows.filter(r=>r.scope)
 const orig=new Map(original.map(r=>[r.id,r]))
 check(!errors.length&&!missing.length,'街段或楼体不一致 '+[...errors,...missing].slice(0,6))
 check(rows.length===16012&&rows.every(s=>JSON.stringify(orig.get(s.id)?.entry)===JSON.stringify(s.entry)),'入口变化')
 check(buildings.length===8972&&towns.length===7476,'三地清单数量异常')
 const old=new Set(survey.filter(r=>r.kind==='frame').map(x=>x.id))
 const current=new Set(buildings.map(r=>r.id))
 const byDistrict=area.map(name=>{
   const st=towns.filter(t=>t.district===name),bl=buildings.filter(t=>t.district===name)
   return {district:name,towns:new Set(st.map(x=>x.town)).size,streets:st.length,withModel:st.filter(e=>e.bodies).length,models:bl.length,footprint:bl.filter(e=>e.basis==='footprint').length,linked:bl.filter(e=>e.door).length}
 })
 const index={streets:towns.length,buildings:buildings.length,unique:current.size,byDistrict,legacyFrames:old.size,legacyBoundStreets:towns.filter(t=>t.legacy.some(k=>old.has(k))).length,legacyBoundBuildings:buildings.filter(t=>t.legacy.some(k=>old.has(k))).length}
 rep.info=index
 if(opt('baseline')){
  check(rep.sha===reports.sha256,'基线包哈希不符')
  await save('原有实拍',survey)
 }else{
  const prior=await read('首测/三地楼体.json'),byId=new Map(prior.map(t=>[t.id,t]))
  const broken=buildings.filter(t=>{const b=byId.get(t.id);return !b||['street','pose','ring','door','roadPoint'].some(k=>JSON.stringify(b[k])!==JSON.stringify(t[k]))})
  check(!broken.length,'改动已核位置 '+broken.slice(0,4).map(t=>t.id))
  rep.diff=broken.slice(0,6)
 }
 await save('三地街段',towns);await save('三地楼体',buildings)
 await table('三地范围',[['区县','镇街','街段','有实体沿街参数楼的街段','沿街参数楼','带原轮廓','楼前路径'],...byDistrict.map(r=>Object.values(r))])
})
