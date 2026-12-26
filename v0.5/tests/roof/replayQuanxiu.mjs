import {candidateDoors,exteriorWalls,wallSearch} from '../../expansion/world/entranceSearch.mjs'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {Scene} from 'three'
import {baseline,roads,json,siteFor,local,round} from './siteData.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const gradient={addColorStop(){}}
globalThis.document={createElement:()=>{
 const canvas={width:256,height:256}
 const ctx=new Proxy({canvas,fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},{get:(t,k)=>k in t?t[k]:(()=>{})})
 return Object.assign(canvas,{getContext:()=>ctx})
}}
const vite=await createServer({root,configFile:false,plugins:[{name:'inspect-route-checks',enforce:'pre',transform(source,id){
 if(id.endsWith('/src/views.ts'))return source.replace('return {floor,spawn,','return {terrain,floor,spawn,')
 if(id.endsWith('/src/county.ts'))return source.replace('stream,blocked,stats:', 'inspect:{roads,cells,prepareGeoFootprintsForCell,generateInfillForCell,waterAt,preparePavement,nearbyPlaces,footprintById},stream,blocked,stats:')
 if(id.endsWith('/expansion/world/entrances.mjs')){
   const cut=source.indexOf(' const audit=await buildingAudit(')
   assert.ok(cut>0)
   return source.slice(0,cut)+' return {height,path,walkCheck,nearby,visible}\n}'
 }
}}],appType:'custom',server:{port:5191,strictPort:true,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error'})
try {
 const load=name=>vite.ssrLoadModule('/v0.4/'+name+'.ts')
 const {Bounds}=await load('src/geometry'),{city}=await load('src/city')
 const world=await load('expansion/world/index')
 const {regionWorld}=await load('src/views')
 const data=json('public/west.json'),area=json('public/region.json')
 const walls=new Bounds(),scene=new Scene(),town=new Scene()
 city(town,data,walls)
 const {clockTower,monastery}=await load('src/landmarks')
 clockTower(town,walls);monastery(town,data,walls)
 const region=regionWorld(scene,walls,area)
 for(const name of ['rideStreet','rideOld','rideNorth','rideStops','actors']){
  const mod=await load('src/'+name)
  if(name==='actors')mod.streetLife(town,data,walls)
  else if(name==='rideStops')mod.busStops(scene,walls)
  else mod[name](data,world.mergeArea(area),walls,scene)
 }
 const I=region.terrain.inspect,all=[...I.cells.values()]
 for(const c of all)I.prepareGeoFootprintsForCell(c)
 for(const c of all)I.generateInfillForCell(c)
 for(const c of all)for(const cand of c.walkCandidates)I.preparePavement(cand)
 const {entrances}=await vite.ssrLoadModule('/v0.4/expansion/world/entrances.mjs')
 const {height,path,walkCheck,nearby,visible}=await entrances({region,walls,I,world,area,data,merged:world.mergeArea(area),all,load})
 const solve=wallSearch({height,path:pts=>path(pts,.25,.74),nearby,visible})
 const rows=json('tests/roof/quanxiuLinks.json'),results=[]
 for(const row of rows){
  const parts=[I.footprintById.get(row.id).ring]
  const doors=candidateDoors(parts,exteriorWalls(parts),height)
  const [a,b]=row.path[0]
  const door=doors.find(r=>Math.hypot(r.p[0]-a,r.p[1]-b)<.001)
  assert.ok(door,row.id)
  row.path[0]=door.p
  const solved=solve(parts,row)
  const checks=[.25,.16,.2].map(n=>path(row.path,n))
  const forward=walkCheck(row.path),reverse=walkCheck(row.path,true)
  const result={id:row.id,door,road:solved.hit?.line.id,replayed:solved.replayed,checks,forward,reverse}
  console.log(result)
  results.push(result)
  assert.ok(solved.replayed&&solved.hit?.line.id===row.roadId,row.id)
  assert.deepEqual(checks,[null,null,null])
  assert.ok(forward.probes&&reverse.probes)
 }
 writeFileSync(new URL('./quanxiuReplay.json',import.meta.url),JSON.stringify(results,null,2))
 writeFileSync(new URL('./quanxiuLinks.json',import.meta.url),JSON.stringify(rows,null,2)+'\n')
}finally{await vite.close()}
