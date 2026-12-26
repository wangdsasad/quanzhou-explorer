import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import * as THREE from 'three'
import {reportDoors} from './reportDoors.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const json=async name=>JSON.parse(await readFile(new URL('../../'+name,import.meta.url),'utf8'))
const flags=new Set(process.argv.slice(2))
const full=flags.has('--full')||flags.has('--publish')
const arcade=flags.has('--arcade')
if(arcade&&full)throw Error('门廊试验不允许发布或覆盖完整报告')
const fixture=arcade?await import('./testArcade.mjs'):null
const vite=await createServer({root,configFile:false,appType:'custom',cacheDir:'v0.4/tests/poi/.vite-doors',server:{watch:null,port:5193,strictPort:true,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error',
 plugins:[{name:'inspect-loaded-county',enforce:'pre',transform(source,id){
  // SSR-only references to the live scene. Never replace the floor, masks or movement checks.
  if(id.endsWith('/v0.4/src/views.ts'))return source.replace('return {floor,spawn,','return {terrain,floor,spawn,')
  if(id.endsWith('/v0.4/src/county.ts')){
   if(fixture)source=fixture.installTestArcade(source)
   return source.replace('stream,blocked,stats:', 'inspect:{sourceLots:data.lots,roads,approaches,pavementLog,preparePavement,trimmedLots,sitePlots,cells,prepareGeoFootprintsForCell,generateInfillForCell,waterAt,waterBlocked,modelBlockedAt,streetBuildingBlockedAt,infillBlockedAt,rawWaterFields,shorelineFields,isWater,nearbyPlaces,nearbyRoadLines,footprintEdges,footprintFrontageEdge,footprintById,geoRoadById,boxCorners},stream,blocked,stats:')
  }
 }}]})
const gradient={addColorStop(){}}
globalThis.document={createElement:()=>{const canvas={width:256,height:256}
 const ctx=new Proxy({canvas,fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},{get:(target,key)=>key in target?target[key]:(()=>{})})
 return Object.assign(canvas,{getContext:()=>ctx})}}
try{
 const load=name=>vite.ssrLoadModule('/v0.4/'+name+'.ts')
 const world=await load('expansion/world/index'),{regionWorld,sites}=await load('src/views'),{Bounds}=await load('src/geometry')
 const data=await json('public/west.json'),area=await json('public/region.json'),merged=world.mergeArea(area)
 const scene=new THREE.Scene(),quarter=new THREE.Scene(),walls=new Bounds()
 scene.add(quarter)
 const owner=new WeakMap(),add=walls.add.bind(walls)
 let group=''
 walls.add=(...args)=>{add(...args);owner.set(walls.around(args[0],args[1]).at(-1),group)}
 group='city';const stream=(await load('src/city')).city(quarter,data,walls)
 const {clockTower,monastery}=await load('src/landmarks')
 group='clock';clockTower(quarter,walls)
 group='temple';monastery(quarter,data,walls)
 group='county';const region=regionWorld(scene,walls,area),terrain=region.terrain,I=terrain.inspect
 for(const section of ['rideStreet','rideOld','rideNorth','rideStops']){
  group=section;const s=await load('src/'+section)
  if(section==='rideStops')s.busStops(scene,walls)
  else s[section](data,merged,walls,scene)
 }
 group='actors'
 const {letterBox,streetLife,scooter}=await load('src/actors')
 letterBox(quarter,walls)
 streetLife(quarter,data,walls,scooter(0x68a89e))
 walls.add(-560.1,-97,.43,.38,-.48,1.73)
 const cells=[...I.cells.values()]
 for(const cell of cells)I.prepareGeoFootprintsForCell(cell)
 for(const cell of cells)I.generateInfillForCell(cell)
 for(const cell of cells)for(const line of cell.walkCandidates)I.preparePavement(line)
 const lines=[...I.pavementLog].map(([id,{gap,added,skips}])=>({id,gap,added,missing:gap-added,skippedPieces:skips.length,example:skips[0]}))
 const sum=key=>lines.reduce((s,r)=>s+r[key],0)
 const pavement={count:lines.length,partial:lines.filter(r=>r.missing>.01).length,gap:sum('gap'),added:sum('added'),missing:sum('missing')}
 console.log('pavement',pavement)

 const all=[...I.cells.values()],buildings=all.flatMap(c=>c.streetBuildings),footprints=all.flatMap(c=>c.footprintBuildings)
 console.log('scene',cells.length,'cut',I.trimmedLots.size,'lots',all.reduce((n,c)=>n+c.lots.length,0),'buildings',buildings.length,'footprints',footprints.length,'infill',terrain.infill().buildings)

 const obstacles=(x,z,r=.65)=>{
  const out=[]
  for(const b of walls.around(x,z))if(Math.abs((x-b.x)*b.c+(z-b.z)*b.s)<b.u+r && Math.abs((z-b.z)*b.c-(x-b.x)*b.s)<b.v+r)
   out.push([owner.get(b),b.x,b.z,b.u*2,b.v*2])
  if(I.streetBuildingBlockedAt(x,z,r))out.push(['street',...buildings.filter(b=>Math.hypot(b.x-x,b.z-z)<=Math.hypot(b.w,b.d)/2+r).map(b=>b.id)])
  if(I.modelBlockedAt(x,z,r))out.push(['model',...[...I.nearbyPlaces(x,z,r+4)].filter(p=>Math.hypot(x-p.x,z-p.z)<p.radius+r+4).map(p=>p.id)])
  if(I.infillBlockedAt(x,z,r))out.push(['infill'])
  if(I.waterBlocked(x,z))out.push([I.isWater(I.rawWaterFields,x,z)?'water':I.isWater(I.shorelineFields,x,z)?'shore':'surface'])
  if(!out.length&&region.floor(x,z)===null)out.push(['site'])
  return out
 }
 if(flags.has('--extra')){
  const {inspectExtra}=await import('./checkRoutes.mjs')
  await inspectExtra({walls,region,world})
 }else{
  const {entrances}=await import('../../expansion/world/entrances.mjs')
  const audit=await entrances({region,walls,I,buildings,footprints,world,area,data,merged,load,obstacles,all},
    {target:new URL(arcade?'arcade/':'./',import.meta.url),frozen:true,full,fresh:flags.has('--fresh')})
  if(fixture)await fixture.verifyArcade({audit,walls,region,load})
  else await reportDoors(audit,flags)
 }
}finally{await vite.close()}

