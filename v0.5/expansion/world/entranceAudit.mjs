import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {wallSearch} from './entranceSearch.mjs'

const baseline=new URL('../../验收/通行返工/基线/',import.meta.url)
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
async function ledger(name){
 const raw=await readFile(new URL(name+'.csv',baseline),'utf8')
 return raw.trim().split(/\r?\n/).slice(1).map(r=>{
  const [kind,id]=r.split(',',2)
  return {kind,id,oldCity:r.includes('""city""')}
 })
}
export function oldPavement(data){
 const grid=new Map(),key=(x,z)=>Math.floor(x/16)*65536+Math.floor(z/16)
 for(const layer of data.surface)for(let i=0;i<layer.length;i+=6){
  const triangle=layer.slice(i,i+6),[x,z,u,v,a,b]=triangle
  for(let j=Math.floor(Math.min(x,u,a)/16);j<=Math.floor(Math.max(x,u,a)/16);j++)
   for(let k=Math.floor(Math.min(z,v,b)/16);k<=Math.floor(Math.max(z,v,b)/16);k++){
    const id=j*65536+k,rows=grid.get(id)??[]
    rows.push(triangle);grid.set(id,rows)
   }
 }
 return ([x,z],line)=>{
  if(!line.id.startsWith('west:')||line.id.includes('-extension-'))return line.width>0
  for(const [a,b,c,d,e,f] of grid.get(key(x,z))??[]){
   const s=(c-a)*(z-b)-(d-b)*(x-a),t=(e-c)*(z-d)-(f-d)*(x-c),u=(a-e)*(z-f)-(b-f)*(x-e)
   if(Math.min(s,t,u)>=-1e-6||Math.max(s,t,u)<=1e-6)return true
  }
  return false
 }
}

export async function buildingAudit({I,area,merged,buildings,footprints,all,height,path,walkCheck,nearby,visible,obstacles,options}){
 const auditDir=options.target??new URL('./',import.meta.url)
 if(options.frozen)await mkdir(auditDir,{recursive:true})
 const cached=new Map()
 if(!options.fresh)for(const name of [new URL('buildingLinks.json',import.meta.url).href]){
  try{for(const item of JSON.parse(await readFile(new URL(name),'utf8')))cached.set(item.id,item)}
  catch(e){if(e.code!=='ENOENT')throw e}
 }
 const sample=await ledger('未验证通行楼栋'),base=[...await ledger('逐栋通行'),...await ledger('底图楼通行')]
 const source=new Map(base.map(r=>[r.id,r.kind]))
 assert.equal(source.size,14835)
 assert.equal(new Set(sample.map(r=>r.id)).size,556)
 const actual=new Map()
 function add(id,kind,parts){
  assert(!actual.has(id),'duplicate model '+id)
  actual.set(id,{id,kind,parts})
 }
 for(const b of buildings){
  const f=I.footprintById.get(b.footprintId)
  let ring=f?.ring
  if(!ring&&b.facadeProfile==='js-dongpu-cultural'){
   // Match the sixteen quarter-circle panels of roundedFrontRightPrism.
   const {x,z,w,d,yaw}=b,r=Math.min(2.4,w*.12,d*.24),c=Math.cos(yaw),s=Math.sin(yaw)
   const points=[[-w/2,-d/2],[w/2,-d/2]]
   for(let j=0;j<=16;j++){
    const a=j*Math.PI/32
    points.push([w/2-r+r*Math.cos(a),d/2-r+r*Math.sin(a)])
   }
   points.push([-w/2,d/2])
   ring=points.map(([u,v])=>[x+c*u+s*v,z-s*u+c*v])
  }
  add(b.id,'街景楼',[ring??I.boxCorners({x:b.x,z:b.z,w:b.w,d:b.d,a:-b.yaw})])
 }
 for(const f of footprints)add(f.buildingId,'独立轮廓',[f.ring])
 const lotIds=new Map((I.sourceLots??merged.lots).map((lot,i)=>[lot,i<area.lots.length?'region-lot:'+i:'base-lot:'+(i-area.lots.length)]))
 const exact=new Map()
 for(const [lot,id] of lotIds){
  const key=lot.join(',')
  if(!exact.has(key))exact.set(key,[])
  exact.get(key).push(id)
 }
 // A module reload can recreate the raw arrays between the two mergeArea
 // calls. Identical lots always belong to the same cell, in survey order.
 const sameCell=new Map()
 for(const {lots} of all)for(const lot of lots){
  const key=lot.join(',')
  if(!sameCell.has(key))sameCell.set(key,[])
  sameCell.get(key).push(lot)
 }
 for(const {lots} of all)for(const lot of lots){
  const [x,z,w,d,a]=lot
  if(!lotIds.has(lot)){
   const ids=exact.get(lot.join(',')),copies=sameCell.get(lot.join(','))
   assert.equal(ids?.length,copies.length,'无法唯一映射底图楼 '+lot.join(','))
   const id=ids[copies.indexOf(lot)]
   lotIds.set(lot,id)
  }
  add(lotIds.get(lot),'底图楼',I.trimmedLots.get(lot)??[I.boxCorners({x,z,w,d,a})])
 }
 const missing=base.filter(r=>actual.get(r.id)?.kind!==r.kind),added=[...actual.keys()].filter(id=>!source.has(id))
 console.log('Ledger',actual.size,'missing',missing.length,'added',added.length)
 const surveyed=JSON.parse(await readFile(new URL('./entranceFootprints.json',import.meta.url),'utf8'))
 const sameEnclosure=surveyed.filter(([id])=>id>=1542&&id<=1555).every(([id,,,ring])=>
  JSON.stringify(actual.get('base-lot:'+id)?.parts)===JSON.stringify([ring]))
 const details=[],solved=new Map(),links=[]
 // A corner graze may be missed by a single sampling phase. Search with
 // additional space and independently replay the final polyline at both phases.
 const solver=radius=>wallSearch({height,path:pts=>path(pts,.25,radius),nearby,visible})
 const generous=solver(.74),narrow=solver(.67)
 function check(result){
  const pts=result.route
  const fail=path(pts,.25)||path(pts,.16)||path(pts,.2)
  if(fail)return fail
  const forward=walkCheck(pts),reverse=walkCheck(pts,true)
  if(forward.reason)return forward
  if(reverse.reason)return reverse
  result.probes31=forward.probes
  result.reverse=reverse.probes
 }
 function connect(parts,link){
  const first=generous(parts,link)
  if(first.route&&!check(first))return first
  const second=narrow(parts,first.route?undefined:link)
  if(!second.route)return second
  const failure=check(second)
  return failure??second
 }
 const pending=sample.toSorted((a,b)=>Number(a.oldCity)-Number(b.oldCity))
 const started=performance.now()
 for(const {id,kind} of pending){
  const model=actual.get(id)
  const result=model?connect(model.parts,cached.get(id)):{reason:'基线建筑未在场景登记'}
  const {route,door,hit,reason,candidates,attempted,meters,n,edge}=result
  if(route){
   assert(dist(route[0],route.at(-1))>=.3&&visible(route.at(-1),hit.line),id)
   links.push({id,path:route,roadId:hit.line.id})
   solved.set(id,result)
   details.push({id,kind,door,wall:[edge.a,edge.b],roadId:hit.line.id,road:[hit.line.a,hit.line.b],width:hit.line.width,
    path:route,meters,probes:1+route.slice(1).reduce((v,p,i)=>v+Math.ceil(dist(p,route[i])/.25),0),
    probes16:1+route.slice(1).reduce((v,p,i)=>v+Math.ceil(dist(p,route[i])/.16),0),
    probes31:result.probes31,reverse:result.reverse,candidates,attempted,n})
  }else{
   const causes=model?.parts.map(r=>r.map((a,i)=>{
    const b=r[(i+1)%r.length],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)||1
    return [1,-1].map(s=>obstacles((a[0]+b[0])/2+s*dz/d,(a[1]+b[1])/2-s*dx/d))
   }))
   const start=result.best?.door.p,at=result.at??(start&&path([start,result.best.line.a])?.at)??start
   let why=reason
   if(sameEnclosure&&id==='base-lot:1542')why+='。原始轮廓 way/1562019504 在完整围合内，至街区外缘最短 10.286 米，未核实穿楼通道'
   if(sameEnclosure&&id==='base-lot:1543')why+='。原始轮廓 way/1562019505 周长 33.807 米，与 1546、1547、1548、1554 全周共墙，未核实门洞'
   details.push({id,kind,reason:why,candidates,attempted,at,start,causes,parts:model?.parts})
   console.log('Pending',id,why,candidates,attempted)
  }
  if(details.length%25===0){
   console.log('Doors',details.length,links.length,Math.round((performance.now()-started)/1000)+'s')
   if(options.frozen)await writeFile(new URL('progress.json',auditDir),JSON.stringify(details))
  }
 }
 const summary={baseline:base.length,current:actual.size,missing,added,requested:sample.length,connected:links.length,
  probes25:details.reduce((s,r)=>s+(r.probes??0),0),probes16:details.reduce((s,r)=>s+(r.probes16??0),0),
  probes31:details.reduce((s,r)=>s+(r.probes31??0),0),reverse:details.reduce((s,r)=>s+(r.reverse??0),0),
  direct:links.filter(row=>row.path.length===2).length,detours:links.filter(row=>row.path.length>2).length,
  pending:details.filter(row=>row.reason).map(({id,reason})=>({id,reason}))}
 console.log('Summary',links.length,'connected',summary.direct,'straight',summary.detours,'detours',summary.pending.length,'pending')
 if(options.frozen){
  await writeFile(new URL('buildingAudit.json',auditDir),JSON.stringify({summary,details},null,1)+'\n')
  await writeFile(new URL('buildingLinks.json',auditDir),JSON.stringify(links)+'\n')
 }
 return {solved,summary,details,actual,connect,links,lotIds,requested:new Set(sample.map(r=>r.id))}
}
