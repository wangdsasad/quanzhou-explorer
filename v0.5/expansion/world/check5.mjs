import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import * as THREE from 'three'
const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const json=async name=>JSON.parse(await readFile(new URL('../../'+name,import.meta.url),'utf8'))
const begin=performance.now()
const preview=process.argv.includes('--preview13')
const vite=await createServer({root,configFile:false,optimizeDeps:{noDiscovery:true,include:[]},appType:'custom',server:{port:5192,strictPort:true,watch:null,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error',
 plugins:[{name:'inspect-loaded-county',enforce:'pre',transform(source,id){
  if(preview&&id.endsWith('/v0.5/expansion/world/streets.ts')){
   return source.replace('../region5/{corridors,streets,footprints,towns}.json',"../../tests/poi/region5/ready/{corridors,streets,footprints,towns}.json")
  }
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

 let group=''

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
 const flag=k=>process.argv.includes('--'+k)
 const option=(k,d)=>flag(k)?process.argv[process.argv.indexOf('--'+k)+1]:d
 const out=option('out','regionCheck.json')
 if(!/^[a-zA-Z0-9_-]+\.json$/.test(out)||/^(sceneGeometry|buildingLinks|surfaceWater|waterCrossings|cornerDetours|siteDetours|waterDetours)\./.test(out))throw Error('Choose a dedicated check report filename')
 const step=Number(option('step',1))
 if(!Number.isFinite(step)||step<.05||step>1)throw Error('Expected --step between .05 and 1')
 const isNew=c=>c.id.startsWith('q5-')
 const source=flag('input')?await json(option('input')):world.corridors.filter(c=>flag('all')||flag('legacy')!==isNew(c))
 const all=[...I.cells.values()],built=new Map(all.flatMap(c=>c.streetBuildings.map(b=>[b.id,b])))
 const counts={cells:all.length,lots:0,footprints:0,roads:0,buildings:built.size,corridors:world.corridors.length,increment:world.region5?.roads.length??0}
 const lotIds=new Map(merged.lots.map((lot,i)=>[lot,i<area.lots.length?'region-lot:'+i:'base-lot:'+(i-area.lots.length)]))
 const currentIds=new Set([...built.keys(),...all.flatMap(c=>[...c.footprintBuildings.map(f=>f.buildingId),...c.lots.map(lot=>lotIds.get(lot))])])
 const baselineFile=new URL('legacyIds5.json',import.meta.url)
 if(flag('capture')){
  if(world.region5||world.corridors.length!==4979||built.size!==2883||currentIds.size!==14844)throw Error('Capture requires the original v0.5 before adding regional data')
  await writeFile(baselineFile,JSON.stringify([...currentIds].sort())+'\n',{flag:'wx'})
 }
 if(preview&&!world.corridors.some(isNew))throw new Error('Missing 13 preview')
 const prior=JSON.parse(await readFile(baselineFile,'utf8'))
 counts.missingLegacy=prior.filter(id=>!currentIds.has(id))
 const grid=new Map(),size=48,key=(x,z)=>Math.floor(x/size)*65536+Math.floor(z/size)
 for(const cell of all){
  counts.footprints+=cell.footprintBuildings.length;counts.lots+=cell.lots.length
  for(const [x,z,a,n,w,k,b] of cell.rd){
   counts.roads++
   const co=Math.cos(a),si=Math.sin(a),d=n/2+(k<0||b>=2?0:Math.min(w*.26,.475)),r=w/2
   const dx=Math.abs(co)*d+Math.abs(si)*r,dz=Math.abs(si)*d+Math.abs(co)*r
   const slab={x,z,co,si,d,r}
   for(let i=Math.floor((x-dx)/size);i<=Math.floor((x+dx)/size);i++)
    for(let j=Math.floor((z-dz)/size);j<=Math.floor((z+dz)/size);j++){
     const id=i*65536+j
     if(!grid.has(id))grid.set(id,[])
     grid.get(id).push(slab)
    }
  }
 }
 function visible(x,z){
  const list=grid.get(key(x,z));if(!list)return false
  for(const a of list){
   const u=x-a.x,v=z-a.z
   if(Math.abs(u*a.co+v*a.si)<=a.d+.00001&&Math.abs(v*a.co-u*a.si)<=a.r+.00001)return true
  }
  return false
 }
 // Separate county road slabs from the hand-built city, the bike route,
 // and the independent map export. Never grant physics from a map hit.
 let authored,mapCoverage,atlasRoads
 if(flag('mapped')){
  const {oldSurfaces,coverage}=await import('../../tests/flight/scenePavement.mjs')
  const {roads}=await json('expansion/world/sceneGeometry.json')
  atlasRoads=roads
  authored=coverage(roads.filter(r=>!/^(region|base|approach|pavement):/.test(r.id)),oldSurfaces(data))
  mapCoverage=coverage(roads)
 }
 const [minX,minZ,maxX,maxZ]=region.bounds
 function obstacle(x,z,y){
  if(x<minX||x>maxX||z<minZ||z>maxZ)return 'bounds'
  if(walls.obstructed(x,z,0,.65)){
   if(I.streetBuildingBlockedAt(x,z,.65))return 'building'
   if(I.modelBlockedAt(x,z,.65))return 'model'
   if(I.infillBlockedAt(x,z,.65))return 'infill'
   return 'wall'
  }
  if(y===null||!Number.isFinite(y)){
   if(I.waterBlocked(x,z))return I.isWater(I.rawWaterFields,x,z)?'water':I.isWater(I.shorelineFields,x,z)?'shore':'model'
   return 'floor'
  }
  return ''
 }
 const clear=p=>!obstacle(...p,region.floor(...p))
 const round=x=>Math.round(x*1000)/1000
 function scan(c,delta=step){
  const id=c.id??c.roadId,runs=[],gaps=[]
  let samples=0,faults=0,uncovered=0,length=0,prev,run,gap,absent=0,mapMissing=0
  if(!Array.isArray(c.points)||c.points.length<2||c.points.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error('invalid path '+id)
  for(let i=1;i<c.points.length;i++){
   const [x,z]=c.points[i-1],u=c.points[i][0]-x,v=c.points[i][1]-z,n=Math.hypot(u,v),steps=Math.max(1,Math.ceil(n/delta))
   for(let j=i===1?0:1;j<=steps;j++){
    const f=j/steps,a=x+u*f,b=z+v*f,y=region.floor(a,b),s=length+n*f
    const cause=obstacle(a,b,y)||(prev!=null&&Math.abs(y-prev)>.54?'height':'')
    if(cause){
     if(run?.cause!==cause){run={from:round(s),to:0,x:round(a),z:round(b),cause};runs.push(run)}
     run.to=round(s);faults++
    }else run=null
    if(mapCoverage&&!mapCoverage.hit(a,b))mapMissing++
    if(!visible(a,b)){
     if(authored&&!authored.hit(a,b))absent++
     if(!gap){gap={from:round(s),to:0};gaps.push(gap)}
     gap.to=round(s);uncovered++
    }else gap=null
    samples++;prev=y
   }
   length+=n
  }
  return {id,roadId:c.roadId,absent:authored?absent:undefined,mapMissing:mapCoverage?mapMissing:undefined,meters:round(length),samples,faults,entryClear:c.entry?clear(c.entry):null,uncovered,runs,gaps}
 }
 const statuses=new Map(terrain.streetStats().byCorridor.map(r=>[r.corridorId,r]))
 // These short surfaces reconnect existing end points. Sample the exact
 // source polyline through each bend and require its own map axis, not any
 // neighbouring road whose width happens to reach the same position.
 function crossingCheck(span){
  const joined=scan(span,.05)
  const near=((p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]))
  const edges=span.streets.map(id=>world.corridors.find(c=>c.id===id))
  const connections=edges.map(c=>{
   const ends=[c.points[0],c.points.at(-1)]
   const choice=ends.flatMap(e=>[0,span.points.length-1].map(j=>({e,j,d:near(e,span.points[j])}))).sort((a,b)=>a.d-b.d)[0]
   const test=scan({id:c.id,points:[choice.e,span.points[choice.j]]},.05)
   return {id:c.id,endpoint:choice.e,bank:choice.j,meters:test.meters,faults:test.faults,uncovered:test.uncovered}
  })
  let maxError
  if(atlasRoads){
   const lines=atlasRoads.filter(r=>r.id===span.roadId&&r.width===span.width)
   maxError=0
   for(const part of span.parts){
    const [x,z]=part.a,u=part.b[0]-x,v=part.b[1]-z,n=Math.hypot(u,v),k=Math.ceil((part.end-part.start)/.05)
    for(let h=0;h<=k;h++){
     const t=(part.start+(part.end-part.start)*h/k)/n,a=x+u*t,b=z+v*t
     let best=Infinity
     for(const r of lines)for(let j=1;j<r.points.length;j++){
      const [i,l]=r.points[j-1],dx=r.points[j][0]-i,dz=r.points[j][1]-l
      const f=Math.max(0,Math.min(1,((a-i)*dx+(b-l)*dz)/(dx*dx+dz*dz||1)))
      best=Math.min(best,Math.hypot(a-i-f*dx,b-l-f*dz))
     }
     maxError=Math.max(maxError,best)
    }
   }
  }
  const ok=!joined.faults&&!joined.uncovered&&!joined.mapMissing&&!(maxError>.002)&&
   new Set(connections.map(c=>c.bank)).size===2&&connections.every(c=>!c.faults&&!c.uncovered&&c.meters<1)
  return {...joined,connections,maxError,ok}
 }
 const crossings=world.inferredCrossings.filter(s=>s.id.startsWith('inferred5:')).map(crossingCheck)
 const rows=[],buildings=[],towns=new Map()
 const audit=world.auditStreets()
 const summary={counts,step,preview,audit:{ok:audit.ok,errors:audit.errors.slice(0,20),warningCount:audit.warnings.length},source:source.length,loadMs:Math.round(performance.now()-begin),blocked:0,samples:0,faults:0,entry:0,uncovered:0,unpainted:0,missingBuildings:0,failedDoors:0}
 console.log('loaded',summary)
 for(const c of source){
  const r=scan(c);rows.push(r)
  summary.samples+=r.samples;summary.faults+=r.faults;summary.blocked+=+(r.faults>0)
  summary.entry+=+(r.entryClear===false);summary.uncovered+=r.uncovered;summary.unpainted+=+(r.uncovered>0)
  const name=c.district+'/'+c.town,t=towns.get(name)??{district:c.district,town:c.town,streets:0,clear:0,meters:0,buildings:0,doors:0}
  t.streets++;t.meters+=r.meters;t.clear+=+(!r.faults&&r.entryClear!==false);towns.set(name,t)
  if(c.id?.startsWith('q5-'))for(const b of c.buildings??[]){
   const present=built.has(b.id)
   const path=b.doorPath??b.path??b.approach?.path??[b.door,b.roadPoint]
   const walked=present&&Array.isArray(path)&&path.every(p=>Array.isArray(p))?scan({id:b.id,points:path},.2):null
   const ok=!!walked&&!walked.faults&&visible(...path.at(-1))
   if(!present)summary.missingBuildings++
   if(!ok)summary.failedDoors++
   t.buildings+=+present;t.doors+=+ok
   buildings.push({id:b.id,corridor:c.id,present,ok,samples:walked?.samples,reason:ok?undefined:statuses.get(c.id)?.skippedItems.find(v=>v.id===b.id)?.reason??walked?.runs[0]?.cause??'door or pavement'})
  }
  if(rows.length%2000===0)console.log('checked',rows.length,'samples',summary.samples,'blocked',summary.blocked)
 }
 if(flag('all')||flag('legacy')){
  const {buildPOIs}=await load('src/poiCatalog')
  const pois=buildPOIs({area:merged,old:data,corridors:world.corridors},new Set(built.keys()))
  summary.pois=pois.length;summary.poiBlocked=pois.filter(p=>!clear(p.door)).map(p=>p.id)
  const links=await json('expansion/world/buildingLinks.json')
  summary.links=links.length;summary.linkBlocked=links.filter(l=>scan({id:l.id,points:l.path},.2).faults).map(l=>l.id)
 }
 summary.coverage=[false,true].map(added=>{
  const part=rows.filter(r=>isNew(r)===added)
  const sum=k=>part.reduce((a,b)=>a+b[k],0)
  return {added,streets:part.length,samples:sum('samples'),faults:sum('faults'),meters:round(sum('meters')),uncovered:sum('uncovered'),absent:authored?sum('absent'):undefined,mapMissing:mapCoverage?sum('mapMissing'):undefined,missingEntry:part.filter(r=>r.entryClear===false).length}
 })
 summary.towns=towns.size
 summary.crossings=crossings.length
 summary.crossingFailures=crossings.filter(r=>!r.ok).map(r=>r.id)
 summary.elapsedMs=Math.round(performance.now()-begin)
 console.log(summary)
 await writeFile(new URL(out,import.meta.url),JSON.stringify({summary,towns:[...towns.values()],rows,buildings,crossings})+'\n')
 if(flag('strict')){
  const fail=(flag('mapped')&&summary.coverage.some(r=>r.absent||r.mapMissing))||preview||!flag('all')||!audit.ok||!world.validateWorldData().ok||summary.coverage[0].streets!==4979||summary.towns!==100||
   summary.entry||summary.faults||summary.failedDoors||summary.missingBuildings||counts.missingLegacy.length||summary.coverage[1].uncovered||crossings.length!==17||summary.crossingFailures.length||
   summary.pois<135||summary.links!==554||summary.linkBlocked.length||summary.poiBlocked.length||
   world.newTowns.length!==72||world.newTowns.some(t=>{
    const report=towns.get(t.district+'/'+t.town)
    return !report||report.streets<2||!report.doors||report.clear!==report.streets
   })
  if(fail)throw Error('Region check incomplete. See '+out)
 }
}finally{await vite.close()}
