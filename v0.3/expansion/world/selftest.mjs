import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {performance} from 'node:perf_hooks'
import {createServer} from 'vite'
import ts from 'typescript'
import * as THREE from 'three'

const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const strict=process.argv.includes('--strict')
function typeDiagnostics(file){
 const program=ts.createProgram([file],{
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  lib:['lib.es2022.d.ts','lib.dom.d.ts'],types:['vite/client'],strict:true,skipLibCheck:true,noEmit:true,
  allowImportingTsExtensions:true,typeRoots:[`${root}/node_modules/@types`]
 })
 return ts.getPreEmitDiagnostics(program).filter(d=>d.file?.fileName.replaceAll('\\','/').endsWith('/models.ts'))
  .map(d=>`${d.file.getLineAndCharacterOfPosition(d.start??0).line+1}: ${ts.flattenDiagnosticMessageText(d.messageText,' ')}`)
}
const vite=await createServer({
 root,configFile:false,appType:'custom',
 server:{middlewareMode:true,fs:{allow:[root]}},
 logLevel:'error'
})
try{
 const core=await vite.ssrLoadModule('/v0.3/src/county.ts')
 const world=await vite.ssrLoadModule('/v0.3/expansion/world/index.ts')
 const geometry=await vite.ssrLoadModule('/v0.3/src/geometry.ts')
 const audit=await vite.ssrLoadModule('/v0.3/expansion/world/audit.ts')
 const {Bounds}=geometry
 const {auditWorld,requiredTowns,districtByGroup}=audit
 assert.equal(typeof world.county,'function')
 assert.equal(typeof world.landing,'function')
 assert.equal(typeof world.assertWorldComplete,'function')
 assert.deepEqual(world.localXY(118.5865803,24.9153194),{x:0,z:0})

 const fixtureGroups={}
 for(const group of Object.keys(requiredTowns)){
  fixtureGroups[group]={
   hasBuild:true,hasBlocked:true,hasSurface:group==='js',
   places:requiredTowns[group].map((town,i)=>({
    id:`${group}-fixture-${i}`,name:town,town,
    district:districtByGroup[group],lon:118.5865803,lat:24.9153194,yaw:0,door:[0,5],radius:8,
    summary:'self-test fixture',style:{size:[8,12],palette:['stone']},
    sources:[{url:'https://example.org/source',title:'fixture',kind:'photo',time:'',note:'fixture'}]
   }))
  }
 }
 const goodAudit=auditWorld({basePresent:true,base:{origin:[118.5865803,24.9153194],bounds:[-1,-1,1,1],roads:[[4,1,0,[[0,0],[1,1]]]],water:[],parks:[],lots:[],trees:[],shorelines:[[[0,0],[0,1]]],boundaries:[]},groups:fixtureGroups})
 assert.equal(goodAudit.ok,true,goodAudit.errors.join('\n'))
 assert.equal(goodAudit.townCount,36)
 const badAudit=auditWorld({basePresent:false,base:{},groups:{fz:{places:[],hasBuild:true,hasBlocked:false},js:{places:[],hasBuild:true,hasBlocked:true,hasSurface:false}}})
 assert.equal(badAudit.ok,false)
 assert.ok(badAudit.errors.some(e=>e.includes('missing v0.3/expansion/geo/base.json')))
 assert.ok(badAudit.errors.some(e=>e.includes('blocked(id,u,v)')))
 assert.ok(badAudit.errors.some(e=>e.includes('surface(id,u,v)')))
 const mergeFixture={origin:[118.5865803,24.9153194],bounds:[0,0,1,1],credit:'fixture',
  roads:[[6,1,0,[[0,0],[1,0]]]],water:[[[[0,0],[1,0],[1,1],[0,0]]]],parks:[[[[0,0],[1,0],[1,1],[0,0]]]],
  lots:[[0,0,1,1,0,4]],trees:[[0,0,3]]}
 const rawFixture={sites:[],roads:[],water:[],parks:[],lots:[],trees:[]}
 const mergedFixture=world.mergeArea(rawFixture,mergeFixture)
 for(const field of ['roads','water','parks','lots','trees'])assert.equal(mergedFixture[field].length,1,`${field} is merged once`)
 assert.equal(rawFixture.roads.length,0,'merge does not mutate the raw baseline')

 const probePlace={id:'js-surface-fixture',name:'Rotated surface',district:'晋江市',town:'安海镇',lon:0,lat:0,yaw:Math.PI/2,
  door:[0,0],radius:20,summary:'fixture',style:{},sources:[],x:100,z:200}
 const placeWorld=(p,u,v)=>({x:p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),z:p.z-u*Math.sin(p.yaw)+v*Math.cos(p.yaw)})
 const probe=placeWorld(probePlace,5,10)
 let seenLocal=null
 assert.equal(world.surfaceAt(probe.x,probe.z,[probePlace],(id,u,v)=>{seenLocal=[u,v];return 1.62}),1.62,'world query reaches a rotated model deck')
 assert.ok(Math.abs(seenLocal[0]-5)<1e-8&&Math.abs(seenLocal[1]-10)<1e-8,'surface query uses the inverse model transform')
 assert.equal(world.surfaceAt(probe.x,probe.z,[probePlace],()=>0),0,'zero-height approaches are preserved')
 assert.equal(world.surfaceAt(probe.x,probe.z,[probePlace],()=>null),null,'model water-side blocks are preserved')
 assert.equal(world.surfaceAt(1000,1000,[probePlace],()=>1.62),undefined,'unrelated areas fall back')

 const oldMaskPoint=[100,-300]
 assert.equal(core.protectedForInfill(oldMaskPoint[0],oldMaskPoint[1],5,5),true,'old-town infill mask is active')
 assert.equal(core.protectedForInfill(4000,4000,5,5),false,'outside legacy limits remains available')

 const modelGroups=[],modelDoorMaskMismatches=[],modelGeometryIssues=[],modelTypeErrors=[],materialWarnings=[],modelGroundPreservation=[]
 const oldWarn=console.warn
 console.warn=(...args)=>{if(String(args[0]).includes("parameter 'color'"))materialWarnings.push(args.map(String).join(' '));else oldWarn(...args)}
 const modelNamespaces={}
 for(const group of ['fz','lc','jn','js']){
  let rows
  try{rows=JSON.parse(await readFile(`${root}/v0.3/expansion/${group}/places.json`,'utf8'))}catch{continue}
  let source
  try{await readFile(`${root}/v0.3/expansion/${group}/models.ts`)}catch{modelGroups.push({group,places:rows.length,apiError:'models.ts is missing'});continue}
  try{source=await vite.ssrLoadModule(`/v0.3/expansion/${group}/models.ts`)}catch(error){modelGroups.push({group,places:rows.length,loadError:String(error)});continue}
  modelNamespaces[group]=source
  const groupQuality={group,places:rows.length,lods:0}
  if(typeof source.build!=='function'||typeof source.blocked!=='function'){
   modelGroups.push({...groupQuality,apiError:'missing build or blocked export'});continue
  }
  for(const place of rows){
   for(const lod of [0,1,2]){
    try{
     const model=source.build(place.id,lod)
     const floorAtDoor=typeof source.surface==='function'?source.surface(place.id,...place.door):undefined
     if(floorAtDoor!==undefined)model.userData.preserveGroundY=true
     const rawBox=new THREE.Box3().setFromObject(model)
     core.groundModel(model)
     const box=new THREE.Box3().setFromObject(model)
     const preserve=model.userData.preserveGroundY===true
     if(!Number.isFinite(box.min.y)||(!preserve&&box.min.y<-.001)||!(box.max.y>box.min.y))modelGeometryIssues.push(`${place.id} lod ${lod} has invalid ground or height bounds`)
     if(preserve&&(Math.abs(model.position.y)>1e-8||Math.abs(box.min.y-rawBox.min.y)>1e-6))modelGeometryIssues.push(`${place.id} lod ${lod} changed its explicit ground origin`)
     if(place.id==='fz-donghai-wharf'&&lod===0&&!preserve)modelGeometryIssues.push('Fengze wharf must retain its y=0 root over submerged piles')
     if(place.id==='js-anhai-anping-bridge'&&lod===0&&typeof floorAtDoor==='number'&&!preserve)modelGeometryIssues.push('Anping bridge must preserve its y=0 model root while exporting a walking surface')
     if(place.id==='js-anhai-anping-bridge'&&lod===0&&typeof floorAtDoor==='number'){
      let deckMesh
      model.traverse(o=>{if(o instanceof THREE.Mesh&&o.name==='bridge-flat-deck')deckMesh=o})
      if(!deckMesh)modelGeometryIssues.push('Anping bridge flat walking deck mesh is missing')
      else{
       const deckBox=new THREE.Box3().setFromObject(deckMesh)
       if(Math.abs(deckBox.max.y-floorAtDoor)>.005)modelGeometryIssues.push(`Anping deck top ${deckBox.max.y.toFixed(3)}m differs from surface ${floorAtDoor.toFixed(3)}m`)
      }
     }
     if(lod===0&&['fz-donghai-wharf','js-anhai-anping-bridge','js-shenhu-port'].includes(place.id))modelGroundPreservation.push({id:place.id,preserve,rawMinY:+rawBox.min.y.toFixed(3),finalMinY:+box.min.y.toFixed(3),rootY:+model.position.y.toFixed(3),doorSurface:floorAtDoor??null})
     const span=Math.max(box.max.x-box.min.x,box.max.y-box.min.y,box.max.z-box.min.z)
     if(span>Math.max(250,place.radius*4))modelGeometryIssues.push(`${place.id} lod ${lod} span ${span.toFixed(1)}m exceeds reference radius ${place.radius}m`)
     model.traverse(o=>{
      if(!(o instanceof THREE.Mesh))return
      const positions=o.geometry.attributes.position?.array
      if(positions&&Array.from(positions).some(v=>!Number.isFinite(v)))modelGeometryIssues.push(`${place.id} lod ${lod} has non-finite vertices`)
      const materials=Array.isArray(o.material)?o.material:[o.material]
      if(materials.some(m=>m.color&&![m.color.r,m.color.g,m.color.b].every(Number.isFinite)))modelGeometryIssues.push(`${place.id} lod ${lod} has non-finite material color`)
      o.geometry.dispose()
     })
     groupQuality.lods++
    }catch(error){modelGeometryIssues.push(`${place.id} lod ${lod} failed to build: ${String(error)}`)}
   }
   if(source.blocked(place.id,place.door[0],place.door[1]))modelDoorMaskMismatches.push(place.id)
  }
  modelTypeErrors.push(...typeDiagnostics(`${root}/v0.3/expansion/${group}/models.ts`).map(e=>`${group} ${e}`))
  modelGroups.push(groupQuality)
 }
 console.warn=oldWarn

 const ring=[[0,0],[100,0],[100,100],[0,100],[0,0]]
 const riverArea={sites:[],water:[[ring]],parks:[],lots:[],trees:[],roads:[[10,2,1,[[-10,50],[110,50]]]]}
 const place={id:'fz-test',name:'Test Place',district:'丰泽区',town:'泉秀街道',lon:118.59,lat:24.91,yaw:0,
  door:[0,5],radius:20,summary:'local fixture',style:{},sources:[],x:500,z:500}
 const gradient={addColorStop(){}}
 const fakeContext=new Proxy({fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},
  {get:(target,key)=>key in target?target[key]:(()=>{})})
 globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>fakeContext})}
 const model={
  build:()=>{const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshBasicMaterial()));return g},
  blocked:(id,u,v)=>Math.abs(u)<2&&v>-2&&v<4&&!(Math.abs(u)<.9&&v>2&&v<8)
 }
 const scene=new THREE.Scene(),walls=new Bounds()
 const terrain=core.county(scene,walls,riverArea,{places:[place],models:{fz:model}})
 assert.equal(terrain.blocked(50,25),true,'river blocks wading')
 assert.equal(terrain.blocked(50,50),false,'bridge opens a water crossing')
 assert.equal(terrain.blocked(500,500),true,'model authored obstacle is included')
 assert.equal(terrain.blocked(500,505),false,'door approach remains passable')
 assert.equal(walls.obstructed(500,500,0,.2),true,'movement probes see model obstacles')
 assert.equal(walls.obstructed(500,505,0,.2),false,'movement probes can reach the door')
 const solved={x:500,z:500};walls.solve(solved,.2,0)
 assert.equal(terrain.blocked(solved.x,solved.z),false,'movement solver leaves the model footprint')
 assert.equal(core.trustedBanks(undefined).length,0,'closed polygon edges do not become bank walls')
 assert.equal(core.trustedBanks([{a:[0,0],b:[0,10]}]).length,1,'explicit shore traces are retained')
 terrain.dispose()
 assert.equal(scene.children.length,0,'dispose removes world scene content')

 const realBuildStart=performance.now(),realScene=new THREE.Scene(),realWalls=new Bounds(),blockedLandings=[]
 const realWorld=world.county(realScene,realWalls,{sites:[],water:[],parks:[],lots:[],trees:[],roads:[]})
 const realBuildMs=performance.now()-realBuildStart
 const placedGroundY=[]
 let firstPlaceStreamMs=0,maxPlaceStreamMs=0,maxPlaceStreamId=''
 for(const place of world.places.filter(p=>{
  const group=p.id.split('-',1)[0]
  return typeof modelNamespaces[group]?.build==='function'&&typeof modelNamespaces[group]?.blocked==='function'
 })){ 
  const target=world.landing(place.id)
  if(realWorld.blocked(target.x,target.z))blockedLandings.push(place.id)
  const streamStart=performance.now();realWorld.stream(place.x,place.z,320)
  const placeStreamMs=performance.now()-streamStart
  if(!firstPlaceStreamMs)firstPlaceStreamMs=placeStreamMs
  if(placeStreamMs>maxPlaceStreamMs){maxPlaceStreamMs=placeStreamMs;maxPlaceStreamId=place.id}
  let found=false;realScene.traverse(object=>{
   if(object.userData.placeId===place.id){
    found=true
    if(['fz-donghai-wharf','js-anhai-anping-bridge','js-shenhu-port'].includes(place.id))placedGroundY.push({id:place.id,rootY:object.position.y})
   }
  })
  assert.ok(found,`${place.id} streams its actual model`)
 }
 const realInfill=realWorld.infill(),infillProbe=realInfill.sampleHouses[0]
 assert.ok(realInfill.buildings>1000,`real roads gained supplementary illustrative buildings (${realInfill.buildings})`)
 assert.ok(realInfill.trees>300,`real roads gained supplementary illustrative trees (${realInfill.trees})`)
 assert.ok(infillProbe,'the generator exposes a sample for collision validation')
 assert.equal(realWalls.obstructed(infillProbe[0],infillProbe[1],0,.1),true,'synthetic buildings participate in collision')
 realWorld.setInfillVisible(false)
 assert.equal(realWalls.obstructed(infillProbe[0],infillProbe[1],0,.1),false,'hiding infill also disables synthetic collision')
 realWorld.setInfillVisible(true)
 assert.equal(realWalls.obstructed(infillProbe[0],infillProbe[1],0,.1),true,'showing infill restores its collision')
 const bridgeSurface={available:typeof modelNamespaces.js?.surface==='function'}
 if(bridgeSurface.available){
  const bridge=world.places.find(p=>p.id==='js-anhai-anping-bridge')
  assert.ok(bridge,'Anping bridge place is present')
  const at=(u,v)=>{const p=placeWorld(bridge,u,v);return world.placeSurface(p.x,p.z)}
  bridgeSurface.deck=at(0,0);bridgeSurface.rampPositive=at(0,38);bridgeSurface.rampNegative=at(0,-38)
  bridgeSurface.endPositive=at(0,42);bridgeSurface.endNegative=at(0,-42);bridgeSurface.side=at(4,0)
  assert.ok(Math.abs(bridgeSurface.deck-1.62)<.06,'Anping bridge walking deck returns its modeled height')
  for(const end of [bridgeSurface.rampPositive,bridgeSurface.rampNegative])
   assert.ok(typeof end==='number'&&end>0&&end<1.62,'both bridge ramps have intermediate heights')
  for(const end of [bridgeSurface.endPositive,bridgeSurface.endNegative])
   assert.ok(typeof end==='number'&&end<=.08,'both bridge ends return to the surrounding approach level')
  assert.equal(bridgeSurface.side,null,'bridge sides remain blocked by water or balustrades')
  const bridgeLanding=world.landing(bridge.id)
  bridgeSurface.landing=world.placeSurface(bridgeLanding.x,bridgeLanding.z)
  assert.ok(Math.abs(bridgeSurface.landing-modelNamespaces.js.surface(bridge.id,...bridge.door))<1e-8,'bridge landing uses the model-local ramp height')
  assert.equal(realWorld.blocked(bridgeLanding.x,bridgeLanding.z),false,'the Anping bridge surface opens its water landing for movement')
  const sideWorld=placeWorld(bridge,4,0)
  assert.equal(realWorld.blocked(sideWorld.x,sideWorld.z),true,'Anping bridge water-side remains collision-blocked')
 }
 const wharfSurface={available:typeof modelNamespaces.fz?.surface==='function'}
 if(wharfSurface.available){
  const wharf=world.places.find(p=>p.id==='fz-donghai-wharf')
  assert.ok(wharf,'Donghai wharf place is present')
  const at=(u,v)=>{const p=placeWorld(wharf,u,v);return {point:p,height:world.placeSurface(p.x,p.z)}}
  const apron=at(0,25),workArea=at(0,0),approach=at(0,-23)
  wharfSurface.points={apron:{x:+apron.point.x.toFixed(3),z:+apron.point.z.toFixed(3),y:apron.height},
   workArea:{x:+workArea.point.x.toFixed(3),z:+workArea.point.z.toFixed(3),y:workArea.height},
   approach:{x:+approach.point.x.toFixed(3),z:+approach.point.z.toFixed(3),y:approach.height}}
  assert.ok(Math.hypot(apron.point.x-5458.12,apron.point.z-5147.74)<.02,'configured wharf landing matches the reported world coordinates')
  for(const [name,sample] of Object.entries({apron,workArea,approach})){
   assert.equal(typeof sample.height,'number',`Donghai wharf ${name} returns a walkable model height`)
   assert.equal(realWorld.blocked(sample.point.x,sample.point.z),false,`Donghai wharf ${name} opens water collision`)
   assert.equal(realWalls.obstructed(sample.point.x,sample.point.z,sample.height,.2),false,`Donghai wharf ${name} passes movement collision`)
  }
  for(let v=-23;v<=25;v+=1){
   const sample=at(0,v)
   assert.equal(typeof sample.height,'number',`Donghai wharf local route remains on its modeled floor at v=${v}`)
   assert.equal(realWorld.blocked(sample.point.x,sample.point.z),false,`Donghai wharf local route is not blocked at v=${v}`)
  }
  const waterSide=at(6,0)
  assert.equal(waterSide.height,undefined,'outside the modeled wharf floor falls through to mapped water')
  assert.equal(realWorld.blocked(waterSide.point.x,waterSide.point.z),true,'water beyond the quay edge remains blocked')
  const landing=world.landing(wharf.id)
  wharfSurface.landing=world.placeSurface(landing.x,landing.z)
  assert.equal(typeof wharfSurface.landing,'number','configured wharf landing resolves to a modeled floor')
  assert.equal(realWorld.blocked(landing.x,landing.z),false,'configured wharf landing remains walkable over water')
 }else{
  wharfSurface.status='fz models.ts does not export optional surface(id,u,v) yet'
 }
 realWorld.dispose()

 const legacyArea=JSON.parse(await readFile(`${root}/v0.3/public/region.json`,'utf8'))
 const legacyScene=new THREE.Scene(),legacyWalls=new Bounds()
 const legacyWorld=core.county(legacyScene,legacyWalls,legacyArea)
 assert.ok(legacyArea.water[0][0].length>3,'legacy coastline polygon is available')
 assert.equal(legacyWorld.blocked(11000,-1000),true,'legacy water interior remains blocked')
 let bridgeCrossing=null
 const inLegacyWater=(x,z)=>legacyArea.water.some(body=>core.pointInRing(body[0],x,z)&&!body.slice(1).some(r=>core.pointInRing(r,x,z)))
 for(const [width,,bridge,points] of legacyArea.roads){
  if(!bridge)continue
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],mx=(x+u)/2,mz=(z+v)/2
   if(inLegacyWater(mx,mz)&&!legacyWorld.blocked(mx,mz)){bridgeCrossing={width,x:mx,z:mz};break}
  }
  if(bridgeCrossing)break
 }
 assert.ok(bridgeCrossing,'at least one legacy bridge crosses water without sealing the route')
 const legacyStatsBefore=legacyWorld.stats()
 legacyWorld.stream(0,0,250)
 const legacyStream=legacyWorld.stats()
 assert.ok(legacyStream.visited<legacyStream.cells/4,'legacy map streams by nearby cells')
 assert.equal(legacyWorld.bankSegments,0,'legacy closed rings do not produce inferred bank walls')
 legacyWorld.dispose()

 // A dense, spatially spread fixture confirms streaming examines nearby cells only.
 const lots=[],trees=[]
 for(let i=0;i<12000;i++){
  const x=(i%120)*80-4800,z=(Math.floor(i/120)%100)*80-4000
  lots.push([x,z,9,10,(i%8)*Math.PI/8,7+(i%6)*2])
 }
 for(let i=0;i<40000;i++){
  const x=(i%200)*65-6500,z=(Math.floor(i/200)%200)*65-6500
  trees.push([x,z,4+(i%7)])
 }
 const performanceScene=new THREE.Scene(),performanceWalls=new Bounds()
 const t0=performance.now()
 const streamed=core.county(performanceScene,performanceWalls,{sites:[],water:[],parks:[],roads:[],lots,trees})
 streamed.stream(0,0,300)
 const initialStreamMs=performance.now()-t0,stats=streamed.stats()
 assert.ok(stats.cells>200,'large fixture created enough spatial cells')
 assert.ok(stats.visited<stats.cells/4,`stream visited ${stats.visited} of ${stats.cells} cells`)
 const repeatStart=performance.now();streamed.stream(1,1,300)
 const repeatStreamMs=performance.now()-repeatStart
 assert.ok(repeatStreamMs<initialStreamMs,'unchanged nearby stream avoids rebuilding')
 streamed.dispose()

 const actual=world.validateWorldData()
 if(strict){
  assert.equal(actual.ok,true,actual.errors.join('\n'))
  assert.equal(modelTypeErrors.length,0,modelTypeErrors.join('\n'))
  assert.equal(modelGeometryIssues.length,0,modelGeometryIssues.join('\n'))
  assert.equal(materialWarnings.length,0,materialWarnings.join('\n'))
  assert.equal(modelDoorMaskMismatches.length,0,modelDoorMaskMismatches.join(', '))
 }
 console.log(JSON.stringify({
  ok:true,fixtureAudit:{townCount:goodAudit.townCount,placeCount:goodAudit.placeCount},
  bridge:{blockedWater:terrain.blocked(50,25),openCrossing:true},
  anpingSurface:bridgeSurface,
  models:{groups:modelGroups,directMaskDoorMismatches:modelDoorMaskMismatches,typeErrors:modelTypeErrors,geometryIssues:modelGeometryIssues,groundPreservation:modelGroundPreservation,materialWarnings:materialWarnings.length},
  legacyMap:{waterFeatures:legacyArea.water.length,bridgeCrossing,streamCells:legacyStatsBefore.cells,streamVisited:legacyStream.visited,bankSegments:legacyWorld.bankSegments},
  stream:{cells:stats.cells,visited:stats.visited,active:stats.active,initialStreamMs:+initialStreamMs.toFixed(2),repeatStreamMs:+repeatStreamMs.toFixed(3)},
  actualWorld:{ok:actual.ok,placeCount:actual.placeCount,townCount:actual.townCount,errors:actual.errors,blockedLandings,placedGroundY,infill:realInfill,countyInitMs:+realBuildMs.toFixed(2),firstPlaceStreamMs:+firstPlaceStreamMs.toFixed(2),maxPlaceStreamMs:+maxPlaceStreamMs.toFixed(2),maxPlaceStreamId},
  anpingSurface:bridgeSurface,donghaiWharfSurface:wharfSurface
 },null,2))
}finally{await vite.close()}
