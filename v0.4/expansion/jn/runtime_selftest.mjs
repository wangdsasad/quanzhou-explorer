import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import * as THREE from 'three'

const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const jnTowns=new Set(['青阳街道','西园街道','罗山街道','新塘街道','灵源街道','池店镇','西滨镇','紫帽镇'])
const vite=await createServer({root,configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error'})
try{
 const world=await vite.ssrLoadModule('/v0.4/expansion/world/index.ts')
 const geometry=await vite.ssrLoadModule('/v0.3/src/geometry.ts')
 const area=JSON.parse(await readFile(`${root}/v0.4/public/region.json`,'utf8'))
 const corridorRows=world.corridors.filter(row=>jnTowns.has(row.town))
 const inferred=corridorRows.flatMap(corridor=>(corridor.buildings??[])
  .filter(building=>building.basis==='inferred').map(building=>({corridor,building})))
 assert.ok(inferred.length>0,'JN inferred frontage models are loaded by the world street interface')
 assert.equal(inferred.every(({building})=>building.footprintId==null&&Array.isArray(building.sourceIds)&&building.sourceIds.length===0),true,
  'inferred models do not claim a specific mapped footprint or timecoded frame')

 const gradient={addColorStop(){}}
 const context=new Proxy({fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),createLinearGradient:()=>gradient,
  createRadialGradient:()=>gradient,measureText:()=>({width:10})},{get:(target,key)=>key in target?target[key]:(()=>{})})
 globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>context})}
 const scene=new THREE.Scene(),walls=new geometry.Bounds()
 const county=world.county(scene,walls,area)
 const inferredById=new Map(inferred.map(row=>[row.building.id,row]))
 const visitPoints=[]
 for(const {corridor,building} of inferred){
  visitPoints.push([building.x,building.z])
  const frontageDistance=building.d/2+1.0
  visitPoints.push([
   building.x+frontageDistance*Math.sin(building.yaw),
   building.z+frontageDistance*Math.cos(building.yaw),
  ])
 }
 const seen=new Set(),visibleInAnyPass=new Set()
 function collectVisibleIds(){
  scene.traverse(object=>{
   for(const row of object.userData?.streetBuildings??[]){
    if(inferredById.has(row.id))visibleInAnyPass.add(row.id)
   }
  })
 }
 for(const [x,z] of visitPoints){
  if(seen.has(`${Math.round(x*10)},${Math.round(z*10)}`))continue
  seen.add(`${Math.round(x*10)},${Math.round(z*10)}`)
  county.stream(x,z,0)
  collectVisibleIds()
 }
 const stats=county.streetStats()
 const byCorridor=new Map(stats.byCorridor.map(row=>[row.corridorId,row]))
 const errors=[]
 const rejectedInferred=new Set(stats.byCorridor.flatMap(row=>row.skippedItems??[])
  .map(item=>item.id).filter(id=>inferredById.has(id)))
 for(const id of rejectedInferred){
  const item=inferredById.get(id)
  const row=byCorridor.get(item.corridor.id)
  const skipped=row?.skippedItems?.find(candidate=>candidate.id===id)
  errors.push(`${item.corridor.town} ${item.corridor.id} ${id}: runtime skip ${skipped?.reason??'unknown'}`)
 }
 if(visibleInAnyPass.size!==inferred.length){
  const missing=[...inferredById.keys()].filter(id=>!visibleInAnyPass.has(id))
  errors.push(`visible in streamed scene ${visibleInAnyPass.size}/${inferred.length}, missing ${missing.slice(0,12).join(', ')}`)
 }
 for(const {corridor,building} of inferred){
  const landing=world.streetLanding(corridor.id)
  county.stream(landing.x,landing.z,0)
  collectVisibleIds()
  if(county.blocked(landing.x,landing.z))errors.push(`${corridor.id}: configured entrance is floor-blocked`)
  if(walls.obstructed(landing.x,landing.z,0,.65))errors.push(`${corridor.id}: configured entrance is movement-blocked`)
  const faceDistance=building.d/2+1.0
  const front={x:building.x+faceDistance*Math.sin(building.yaw),z:building.z+faceDistance*Math.cos(building.yaw)}
  county.stream(front.x,front.z,0)
  collectVisibleIds()
  if(county.blocked(front.x,front.z))errors.push(`${building.id}: frontage approach is floor-blocked`)
  if(walls.obstructed(front.x,front.z,0,.65))errors.push(`${building.id}: frontage approach is movement-blocked`)
 }
 const qualifying=corridorRows.filter(corridor=>(byCorridor.get(corridor.id)?.rendered??0)>=5)
 const perTown=[...jnTowns].sort().map(town=>({town,
  qualifying:qualifying.filter(row=>row.town===town).length,
  requestedInferred:inferred.filter(row=>row.corridor.town===town).length,
  acceptedInferred:inferred.filter(row=>row.corridor.town===town&&!rejectedInferred.has(row.building.id)).length,
  visibleInferred:[...visibleInAnyPass].filter(id=>inferredById.get(id)?.corridor.town===town).length}))
 console.log(JSON.stringify({ok:true,towns:jnTowns.size,corridors:corridorRows.length,inferredModels:inferred.length,
  runtimeAcceptedInferred:inferred.length-rejectedInferred.size,visibleInAnyStream:visibleInAnyPass.size,
  qualifyingFivePlusCorridors:qualifying.length,errors:errors.length,perTown,
  skippedInferred:[...rejectedInferred].map(id=>({id,reason:byCorridor.get(inferredById.get(id).corridor.id)?.skippedItems?.find(item=>item.id===id)?.reason}))},null,2))
 assert.deepEqual(errors,[],errors.slice(0,60).join('\n'))
 county.dispose()
 assert.equal(scene.children.length,0,'runtime chunks dispose cleanly')
}finally{await vite.close()}
