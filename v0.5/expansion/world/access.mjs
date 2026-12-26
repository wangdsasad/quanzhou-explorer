import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import * as THREE from 'three'
const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const json=async name=>JSON.parse(await readFile(new URL('../../'+name,import.meta.url),'utf8'))
const vite=await createServer({root,configFile:false,appType:'custom',server:{port:5192,strictPort:true,watch:null,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error',
 plugins:[{name:'inspect-loaded-county',enforce:'pre',transform(source,id){
  // SSR-only references to the live scene. Never replace the floor, masks or movement checks.
  if(id.endsWith('/v0.5/src/views.ts'))return source.replace('return {floor,spawn,','return {terrain,floor,spawn,')
  if(id.endsWith('/v0.5/src/county.ts'))return source.replace('stream,blocked,stats:', 'inspect:{roads,approaches,pavementLog,preparePavement,trimmedLots,sitePlots,cells,prepareGeoFootprintsForCell,generateInfillForCell,waterAt,waterBlocked,modelBlockedAt,streetBuildingBlockedAt,infillBlockedAt,rawWaterFields,shorelineFields,isWater,nearbyPlaces,nearbyRoadLines,footprintEdges,footprintFrontageEdge,footprintById,geoRoadById,boxCorners},stream,blocked,stats:')
 }}]})
const gradient={addColorStop(){}}
globalThis.document={createElement:()=>{const canvas={width:256,height:256}
 const ctx=new Proxy({canvas,fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},{get:(target,key)=>key in target?target[key]:(()=>{})})
 return Object.assign(canvas,{getContext:()=>ctx})}}
try{
 const load=name=>vite.ssrLoadModule('/v0.5/'+name+'.ts')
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
 group='county';const region=regionWorld(scene,walls,area,(await load("src/arcadePlan")).arcadeLots(data)),terrain=region.terrain,I=terrain.inspect
 for(const section of ['rideStreet','rideOld','rideNorth','rideStops']){
  group=section;const s=await load('src/'+section)
  if(section==='rideStops')s.busStops(scene,walls)
  else s[section](data,merged,walls,scene)
 }
 group='actors'
 const {letterBox,streetLife,scooter}=await load('src/actors')
 letterBox(quarter,walls);streetLife(quarter,data,walls,scooter(0x68a89e));walls.add(-560.1,-97,.43,.38,-.48,1.73)
 const cells=[...I.cells.values()]
 for(const cell of cells)I.prepareGeoFootprintsForCell(cell)
 for(const cell of cells)I.generateInfillForCell(cell)
 for(const cell of cells)for(const line of cell.walkCandidates)I.preparePavement(line)
 const lines=[...I.pavementLog].map(([id,{gap,added,skips}])=>({id,gap,added,missing:gap-added,skippedPieces:skips.length,example:skips[0]}))
 const sum=key=>lines.reduce((s,r)=>s+r[key],0)
 const pavement={count:lines.length,partial:lines.filter(r=>r.missing>.01).length,gap:sum('gap'),added:sum('added'),missing:sum('missing')}
 console.log('pavement',pavement)
 if(!process.argv.includes('--water'))await writeFile(new URL('路面补绘.json',import.meta.url),JSON.stringify({...pavement,lines},null,1)+'\n')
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
 if(process.argv.includes('--water')||process.argv.includes('--review')){
  const {review}=await import('./waterCheck.mjs')
  await review({world,I,region,walls,obstacles,json,merged,area,buildings,footprints,all})
 }
 if(!process.argv.includes('--water')){
 if(process.argv.includes('--sources')){
  const raw=await json('验收/离线街景.json')
  for(const row of raw.centerline.examples){
   const results=row.faults.map(({x,z})=>JSON.stringify(obstacles(x,z)))
   console.log(row.id.slice(-6),...new Set(results))
  }
 }
 {
 const bridgeData=await json('expansion/geo/street_attributes.json'),roadById=new Map(world.geoStreets.map(r=>[r.roadId,r]))
 const beamIds=new Set(bridgeData.filter(m=>m.bridge&&!m.tunnel&&m.foot!=='no'&&!['no','private'].includes(m.access)&&!['motorway','trunk','motorway_link','trunk_link'].includes(m.highway)).map(m=>m.roadId))
 const gaps=[],decks=[]
 for(const id of beamIds){
  const r=roadById.get(id)
  let wet=0,missing=0,total=0
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]))
   for(let j=0;j<=n;j++){
    const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n
    total++
    if(I.waterAt(x,z))wet++
    if(I.waterBlocked(x,z))missing++
   }
  }
  if(missing)gaps.push({id,name:r.name,wet,missing,total})
  if(missing){
   const ends=[r.points[0],r.points.at(-1)].map(([x,z],i)=>{
    const [u,v]=r.points.at(i?-2:1),n=Math.hypot(x-u,z-v)
    let d=0
    while(d<100&&I.waterAt(x+d*(x-u)/n,z+d*(z-v)/n))d+=.25
    return d
   })
   decks.push({id,source:bridgeData.find(m=>m.roadId===id),points:r.points,ends,wet,missing,total})
  }
 }
 const joins=I.approaches.map(([width,k,b,[a,c]])=>({width,a,c,length:Math.hypot(a[0]-c[0],a[1]-c[1]),endDry:!I.waterAt(...c)}))
 console.log('bridges',beamIds.size,'gaps',gaps.length,'joins',joins.length,'decks',decks.map(d=>d.ends))
 await writeFile(new URL('桥面核查.json',import.meta.url),JSON.stringify({checked:beamIds.size,gaps,decks,joins},null,1)+'\n')
 }
 if(!process.argv.includes('--bridges')){
 if(!process.argv.includes('--streets')){
  const {entrances}=await import('./entrances.mjs')
  // Door search owns its published links. This report only replays those
  // routes and writes the per-building CSVs, even when --lots is requested.
  await entrances({region,walls,I,buildings,footprints,world,area,data,merged,load,obstacles,all},{frozen:false,full:process.argv.includes('--lots')})
 }
 if(!process.argv.includes('--doors')){
 const out=(file,rows)=>writeFile(new URL(file,import.meta.url),JSON.stringify(rows,null,1)+'\n')
 const round=x=>Math.round(x*1000)/1000
 const sample=(x,z)=>({floor:region.floor(x,z),wall:walls.obstructed(x,z,0,.65)})
 const report={samples:0,faults:0,blocked:0,noFloor:0,streets:[],five:{samples:0,faults:0,details:[]}}
 for(const c of world.corridors){
  const runs=[],points=c.points,lengths=points.slice(1).map(([x,z],i)=>Math.hypot(x-points[i][0],z-points[i][1]))
  let start=0,run=null,samples=0,faults=0,blocked=0,noFloor=0
  for(let i=1;i<points.length;i++){
   const [ax,az]=points[i-1],[bx,bz]=points[i],length=lengths[i-1],steps=Math.ceil(length)
   for(let j=i===1?0:1;j<=steps;j++){
    const t=j/steps,x=ax+t*(bx-ax),z=az+t*(bz-az),station=round(start+t*length)
    const {floor,wall}=sample(x,z)
    samples++;blocked+=+wall;noFloor+=+(floor===null)
    if(wall||floor===null){
     faults++
     if(!run){run={x:round(x),z:round(z),from:station,to:station,n:0,causes:obstacles(x,z)};runs.push(run)}
     run.to=station;run.n++
    }else run=null

   }
   start+=length
  }
  for(let j=0;j<5;j++){
   let distance=start*(j+.5)/5,i=0
   while(i<lengths.length-1&&distance>lengths[i])distance-=lengths[i++]
   const t=distance/lengths[i],[ax,az]=points[i],[bx,bz]=points[i+1],x=ax+t*(bx-ax),z=az+t*(bz-az)
   const {floor,wall}=sample(x,z)
   report.five.samples++
   if(floor===null||wall){report.five.faults++;report.five.details.push({id:c.id,index:j+1,x:round(x),z:round(z),wall,noFloor:floor===null,causes:obstacles(x,z)})}
  }
  const [x,z]=c.entry,entry=sample(x,z)
  report.samples+=samples;report.faults+=faults;report.noFloor+=noFloor;report.blocked+=blocked
  report.streets.push({id:c.id,town:c.town,name:c.name,meters:round(start),samples,faults,noFloor,blocked,entryClear:!entry.wall&&entry.floor!==null,runs})
 }
 const bad=report.streets.filter(s=>s.faults)
 console.log('dense',report.samples,bad.length,report.faults,report.noFloor,report.blocked,'five',report.five.faults,new Set(report.five.details.map(r=>r.id)).size)
 console.log('blocked',bad.sort((a,b)=>b.faults-a.faults).slice(0,30).map(r=>[r.id,r.faults,JSON.stringify(r.runs[0].causes)]))
 await out('逐街通行.json',report)
 await out('waterSweep.json',{count:report.streets.length,samples:report.samples,faults:report.faults,blocked:bad,entry:report.streets.filter(r=>!r.entryClear).map(r=>r.id)})
 const csv=[['路段ID','镇街','名称','受阻点','探针数','阻段起米','阻段止米','起点X','起点Z','起点阻挡来源']]
 for(const r of bad)for(const run of r.runs)csv.push([r.id,r.town,r.name,run.n,r.samples,run.from,run.to,run.x,run.z,JSON.stringify(run.causes)])
 await writeFile(new URL('未打通街段.csv',import.meta.url),'\ufeff'+csv.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
 }
 }
 }
}finally{await vite.close()}
