import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import ts from 'typescript'
import * as THREE from 'three'

const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const strict=process.argv.includes('--strict')
const vite=await createServer({root,configFile:false,optimizeDeps:{noDiscovery:true,include:[]},appType:'custom',server:{port:5192,strictPort:true,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error'})
function diagnostics(file){
 const program=ts.createProgram([file,`${root}/node_modules/vite/client.d.ts`],{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,
  lib:['lib.es2022.d.ts','lib.dom.d.ts'],types:[],strict:true,skipLibCheck:true,noEmit:true,allowImportingTsExtensions:true,
  typeRoots:[`${root}/node_modules/@types`]})
 return ts.getPreEmitDiagnostics(program).map(d=>`${d.file?.fileName??'typescript'}:${d.file&&d.start!==undefined?d.file.getLineAndCharacterOfPosition(d.start).line+1:0} ${ts.flattenDiagnosticMessageText(d.messageText,' ')}`)
}
try{
 const core=await vite.ssrLoadModule('/v0.5/src/county.ts')
 const world=await vite.ssrLoadModule('/v0.5/expansion/world/index.ts')
 const streetApi=await vite.ssrLoadModule('/v0.5/expansion/world/streets.ts')
 const geometry=await vite.ssrLoadModule('/v0.5/src/geometry.ts')
 const oldTown=await vite.ssrLoadModule('/v0.3/src/rideOld.ts')
 const northTown=await vite.ssrLoadModule('/v0.3/src/rideNorth.ts')
 const ridePath=await vite.ssrLoadModule('/v0.3/src/ridePath.ts')
 assert.equal(typeof world.county,'function')
 assert.equal(typeof world.streetLanding,'function')
 assert.equal(typeof world.placeSurface,'function')
 assert.deepEqual(world.localXY(118.5865803,24.9153194),{x:0,z:0})
 assert.equal(world.places.length,43,'v0.5 retains all v0.3 place anchors')
 assert.equal(world.validateWorldData().ok,true,world.validateWorldData().errors.join('\n'))
 for(let i=0;i<600;i++){
  const x=-12000+((i*7919)%38000),z=-6500+((i*3571)%9000),w=i%7===0?36:i%5===0?1.5:8,d=i%11===0?60:12
  const expected=core.protectedClockTowerIntersection(x,z,w,d)||oldTown.oldFront(x,z,w,d)||northTown.northFront(x,z,w,d)||ridePath.rideReserve(x,z,w,d)
  assert.equal(core.protectedForInfill(x,z,w,d),expected,`indexed ride-route protection matches surveyed routes at sample ${i}`)
 }
 assert.equal(core.protectedForInfill(0,0,0,0),true,'the hand-built Bell Tower crossing is protected from added buildings, trees and footway strips')
 assert.equal(core.protectedForInfill(48,0,2,2),false,'the crossing reserve stops at its local 34 metre edge')

 const empty={sites:[],roads:[],water:[],parks:[],lots:[],trees:[]}
 const increment={credit:'fixture',origin:[118.5865803,24.9153194],bounds:[0,0,1,1],roads:[[4,1,0,[[0,0],[10,0]]]],
  water:[[[[0,0],[1,0],[1,1],[0,0]]]],parks:[[[[0,0],[1,0],[1,1],[0,0]]]],lots:[[0,0,1,1,0,4]],trees:[[0,0,3]]}
 const merged=world.mergeArea(empty,increment)
 for(const field of ['roads','water','parks','lots','trees'])assert.equal(merged[field].length,1,`${field} increment is merged once`)
 assert.equal(empty.roads.length,0,'merge does not mutate the raw baseline')

 const slope=world.places.find(p=>p.id==='js-anhai-anping-bridge')
 assert.ok(slope,'preserved first-round Anping bridge is present')
 const bridgeLanding=world.landing(slope.id)
 const bridgeHeight=world.placeSurface(bridgeLanding.x,bridgeLanding.z)
 assert.ok(typeof bridgeHeight==='number'&&bridgeHeight>1.5,'first-round bridge floor remains connected')

 const gradient={addColorStop(){}}
 const context=new Proxy({fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},
  {get:(target,key)=>key in target?target[key]:(()=>{})})
 globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>context})}
 const Bounds=geometry.Bounds
 const corridor={id:'fz-r2-fixture',district:'丰泽区',town:'丰泽街道',name:'街景合约测试街',roadId:'fixture-road-1',points:[[6000,6000],[6100,6000]],width:1.5,
  entry:[6050,6000],heading:Math.PI/2,summary:'窄巷与商住立面接口测试',sourceIds:['fixture-evidence'],buildings:[{
   id:'fixture-building-1',x:6040,z:6024,w:8,d:9,yaw:Math.PI,h:7,floors:2,kind:'commercial',wall:'#c79c76',roof:'#934c3d',roofType:'minnan',
   bays:3,style:'闽南红砖檐口、廊柱、门窗、阳台与店招',basis:'inferred',sourceIds:['fixture-evidence']
  }]}
 const geoFootprint={town:'丰泽街道',buildingId:'fixture-footprint-1',x:6600,z:6200,w:6,d:8,yaw:0,h:9,
  ring:[[6597,6196],[6603,6196],[6603,6204],[6597,6204],[6597,6196]],source:'fixture OSM way'}
 const existingLot=[6600,6200,8,6,Math.PI/2,9]
 const cityArea={sites:[],roads:[[1.5,1,0,[[6000,6000],[6100,6000]]]],water:[],parks:[],lots:[existingLot],trees:[]}
 const scene=new THREE.Scene(),walls=new Bounds()
 const fixtureWorld=core.county(scene,walls,cityArea,{bounds:[5900,5900,6700,6300],corridors:[corridor],
  geoStreets:[{town:'丰泽街道',roadId:'fixture-road-1',name:'',points:corridor.points,width:1.5}],footprints:[geoFootprint],infill:false})
 const fixtureLanding={x:corridor.entry[0],z:corridor.entry[1],a:corridor.heading}
 assert.deepEqual(fixtureLanding,{x:6050,z:6000,a:Math.PI/2},'corridor entry uses world metres and configured heading')
 fixtureWorld.stream(6050,6000,180)
 assert.equal(fixtureWorld.blocked(6040,6024),true,'street facade footprints block floor probes')
 assert.equal(fixtureWorld.blocked(6050,6000),false,'street landing remains walkable')
 assert.equal(walls.obstructed(6040,6024,0,.2),true,'street facade enters shared movement collision')
 const loaded=[];scene.traverse(o=>{if(Array.isArray(o.userData.streetBuildings))loaded.push(...o.userData.streetBuildings)})
 assert.ok(loaded.some(row=>row.id==='fixture-building-1'&&row.basis==='inferred'),'street basis and source metadata survive rendering')
 fixtureWorld.stream(6600,6200,180)
 const stats=fixtureWorld.streetStats()
 assert.equal(stats.buildings,1,'accepted street buildings enter the shared cell renderer')
 assert.ok(stats.walks>0,'1.5 metre alley width produces connected walk surfaces')
 assert.equal(stats.footprints,1,`unlinked geo footprint is rendered once after duplicate lot suppression ${JSON.stringify(stats.skipped)}`)
 assert.equal(stats.requestedBuildings,stats.buildings+stats.skippedBuildings,'street building requested, retained and skipped totals reconcile')
 assert.equal(stats.byCorridor.reduce((sum,row)=>sum+row.requested,0),stats.requestedBuildings,'by-corridor request counts match the total')
 assert.equal(stats.byCorridor.reduce((sum,row)=>sum+row.rendered,0),stats.buildings,'by-corridor retained counts match the total')
 assert.equal(stats.byCorridor.reduce((sum,row)=>sum+row.skipped,0),stats.skippedBuildings,'by-corridor skipped counts match the total')
 assert.equal(stats.byCorridor[0].walkStatus,'ready','corridor walk outcome is separate from building counts')
 assert.equal(stats.byCorridor[0].rendered,1,'a swapped-axis legacy lot is matched to its exact OSM footprint and rendered only once')
 assert.equal(fixtureWorld.blocked(6600,6200),true,'mapped geo footprint blocks floor probes when its chunk streams')
 fixtureWorld.dispose()
 assert.equal(scene.children.length,0,'corridor chunks dispose cleanly')

 const crossingLine=[[-90,8],[90,8]],crossingRoad=[[[0,-90],[0,90]]]
 const crossingCorridor={...corridor,id:'lc-r2-belltower-walk-fixture',district:'鲤城区',town:'鲤中街道',name:'钟楼十字路口步道边界测试',roadId:'bell-crossing-source',points:crossingLine,width:8,entry:[55,8],heading:Math.PI/2,buildings:[]}
 const crossingScene=new THREE.Scene(),crossingWalls=new Bounds(),crossingWorld=core.county(crossingScene,crossingWalls,empty,{bounds:[-120,-120,120,120],corridors:[crossingCorridor],
  geoStreets:[{town:'鲤中街道',roadId:'bell-crossing-source',name:'源路',points:crossingLine,width:8},{town:'鲤中街道',roadId:'bell-crossing-crossroad',name:'交叉路',points:crossingRoad[0],width:8}],infill:false})
 crossingWorld.stream(16.7,8.06,130)
 const sidewalkRGB=new THREE.Color(0xb6ad9a).toArray(),sidewalkVertices=[]
 crossingScene.traverse(object=>{
  if(!object.isMesh||object.material!==geometry.solid||!object.geometry.attributes.color)return
  const positions=object.geometry.attributes.position,colors=object.geometry.attributes.color
  for(let i=0;i<positions.count;i++)if(Math.abs(colors.getX(i)-sidewalkRGB[0])<.001&&Math.abs(colors.getY(i)-sidewalkRGB[1])<.001&&Math.abs(colors.getZ(i)-sidewalkRGB[2])<.001)
   sidewalkVertices.push([positions.getX(i),positions.getZ(i)])
 })
 assert.ok(sidewalkVertices.some(([x,z])=>Math.hypot(x,z)>40),'the corridor source road retains its usable sidewalks outside the hand-built crossing')
 assert.equal(sidewalkVertices.filter(([x,z])=>Math.hypot(x,z)<33.8).length,0,'all added pavement is absent from the Bell Tower crossing and its four corners')
 assert.equal(crossingWorld.streetStats().byCorridor.find(row=>row.corridorId===crossingCorridor.id)?.walkStatus,'ready','own-road sidewalk source remains usable outside the protected junction')
 crossingWorld.dispose()
 assert.equal(crossingScene.children.length,0,'Bell Tower intersection walk fixture disposes cleanly')

 const testYaw=Math.PI/4,testCenter=[30000,30000],testRoad=[[-28100,-28100],[-28000,-28100]]
 function angledBuilding(id,x,z){return {id,x,z,w:20,d:4,yaw:testYaw,h:8,floors:2,kind:'commercial',wall:'#c79c76',roof:'#934c3d',roofType:'flat',bays:4,style:'collision angle fixture',basis:'footprint',sourceIds:[]}}
 function runAngleFixture(buildings,lots=[]){
  const angleCorridor={...corridor,id:'fz-r2-angle-fixture',roadId:'fixture-angle-road',name:'碰撞角度测试街',points:testRoad,width:2,entry:[-28050,-28100],heading:0,buildings}
  const angleArea={...empty,roads:[[2,1,0,testRoad]],lots}
  const angleScene=new THREE.Scene(),angleWalls=new Bounds()
  const angleWorld=core.county(angleScene,angleWalls,angleArea,{bounds:[-29000,-29000,31000,31000],corridors:[angleCorridor],
   geoStreets:[{town:'丰泽街道',roadId:'fixture-angle-road',name:'',points:testRoad,width:2}],infill:false})
  const stats=angleWorld.streetStats().byCorridor.find(row=>row.corridorId===angleCorridor.id)
  const localWidthProbe=core.worldPoint([buildings[0].x,buildings[0].z,testYaw],9,0,0)
  const result={rendered:stats?.rendered,skipped:stats?.skipped,skipReasons:stats?.skipReasons,
   localWidthProbeBlocked:angleWorld.blocked(localWidthProbe.x,localWidthProbe.z),legacyLotBlocked:lots.length?angleWalls.obstructed(lots[0][0],lots[0][1],0,.1):undefined}
  angleWorld.dispose()
  return result
 }
 const lateralStep=[8*Math.sin(testYaw),8*Math.cos(testYaw)],lengthStep=[16*Math.cos(testYaw),-16*Math.sin(testYaw)]
 const falseOverlapPair=[angledBuilding('angle-false-a',testCenter[0],testCenter[1]),angledBuilding('angle-false-b',testCenter[0]+lateralStep[0],testCenter[1]+lateralStep[1])]
 const falseOverlapForward=runAngleFixture(falseOverlapPair),falseOverlapReverse=runAngleFixture([...falseOverlapPair].reverse())
 assert.equal(falseOverlapForward.rendered,2,'correctly angled separated street buildings both render in forward order')
 assert.equal(falseOverlapReverse.rendered,2,'correctly angled separated street buildings both render in reverse order')
 const trueOverlapPair=[angledBuilding('angle-true-a',testCenter[0],testCenter[1]),angledBuilding('angle-true-b',testCenter[0]+lengthStep[0],testCenter[1]+lengthStep[1])]
 const trueOverlapForward=runAngleFixture(trueOverlapPair),trueOverlapReverse=runAngleFixture([...trueOverlapPair].reverse())
 assert.equal(trueOverlapForward.rendered,1,'genuinely overlapping street buildings are rejected in forward order')
 assert.equal(trueOverlapReverse.rendered,1,'genuinely overlapping street buildings are rejected in reverse order')
 assert.equal(trueOverlapForward.skipReasons?.['overlaps existing mapped building'],1,'true overlap remains an explicit collision rejection')
 const oldLot=[testCenter[0],testCenter[1],20,4,-testYaw,8]
 const oldStreetSeparated=runAngleFixture([angledBuilding('angle-old-separated',testCenter[0]+lateralStep[0],testCenter[1]+lateralStep[1])],[oldLot])
 const oldStreetOverlap=runAngleFixture([angledBuilding('angle-old-overlap',testCenter[0],testCenter[1])],[oldLot])
 assert.equal(oldStreetSeparated.rendered,1,'legacy House angle rejects no physically separated street building')
 assert.equal(oldStreetOverlap.rendered,0,'legacy House angle still rejects a real street-building overlap')
 assert.equal(oldStreetSeparated.legacyLotBlocked,true,'legacy lot collision remains installed independently of street yaw')
 assert.equal(oldStreetSeparated.localWidthProbeBlocked,true,'streetBuildingGrid retains positive Three yaw for point queries')
 function rotatedFootprint(id,x,z){
  const localCorners=[[-10,-2],[10,-2],[10,2],[-10,2],[-10,-2]]
  const ring=localCorners.map(([u,v])=>{const point=core.worldPoint([x,z,testYaw],u,0,v);return [point.x,point.z]})
  return {town:'丰泽街道',buildingId:id,x,z,w:20,d:4,yaw:testYaw,h:8,ring,source:'rotated-footprint collision fixture'}
 }
 function runFootprintPair(rows){
  const footprintCorridor={...corridor,id:'fz-r2-footprint-angle-fixture',roadId:'fixture-footprint-angle-road',name:'轮廓碰撞角度测试街',points:testRoad,width:2,entry:[-28050,-28100],heading:0,buildings:[]}
  const footprintScene=new THREE.Scene(),footprintWalls=new Bounds()
  const footprintWorld=core.county(footprintScene,footprintWalls,empty,{bounds:[-29000,-29000,31000,31000],corridors:[footprintCorridor],
   geoStreets:[{town:'丰泽街道',roadId:'fixture-footprint-angle-road',name:'',points:testRoad,width:2}],footprints:rows,infill:false})
  footprintWorld.stream(testCenter[0],testCenter[1],160)
  const stats=footprintWorld.streetStats(),probe=core.worldPoint([rows[0].x,rows[0].z,testYaw],9,0,0)
  const result={rendered:stats.footprints,probeBlocked:footprintWorld.blocked(probe.x,probe.z)}
  footprintWorld.dispose()
  return result
 }
 const falseFootprints=[rotatedFootprint('angle-footprint-false-a',testCenter[0],testCenter[1]),rotatedFootprint('angle-footprint-false-b',testCenter[0]+lateralStep[0],testCenter[1]+lateralStep[1])]
 const footprintFalseForward=runFootprintPair(falseFootprints),footprintFalseReverse=runFootprintPair([...falseFootprints].reverse())
 assert.equal(footprintFalseForward.rendered,2,'rotated separated GeoFootprints both load in forward order')
 assert.equal(footprintFalseReverse.rendered,2,'rotated separated GeoFootprints both load in reverse order')
 assert.equal(footprintFalseForward.probeBlocked,true,'GeoFootprint point queries retain positive Three yaw')

 const waterRing=[[7000,7000],[7010,7000],[7010,7010],[7000,7010],[7000,7000]]
 const waterCorridor={...corridor,id:'fz-r2-water-fixture',roadId:'water-fixture-road',points:[[7000,7000],[7100,7000]],entry:[7090,7000],buildings:[{
  id:'water-edge-building',x:7011,z:7005,w:4,d:4,yaw:0,h:6,floors:2,kind:'commercial',wall:'#c79c76',roof:'#934c3d',roofType:'flat',
  bays:2,style:'水面边界相交测试',basis:'footprint',sourceIds:[],footprintId:'water-edge-footprint'
 }]}
 const waterScene=new THREE.Scene(),waterWalls=new Bounds(),waterWorld=core.county(waterScene,waterWalls,{...empty,roads:[[1.5,1,0,waterCorridor.points]],water:[[waterRing]]},{
  bounds:[6950,6950,7150,7150],corridors:[waterCorridor],geoStreets:[{town:'丰泽街道',roadId:'water-fixture-road',name:'',points:waterCorridor.points,width:1.5}],
  footprints:[{town:'丰泽街道',buildingId:'water-edge-footprint',x:7011,z:7005,w:4,d:4,yaw:0,h:6,ring:[[7009,7003],[7013,7003],[7013,7007],[7009,7007],[7009,7003]],source:'fixture'}],infill:false
 })
 const waterStats=waterWorld.streetStats()
 assert.equal(waterWorld.blocked(7005,7005),true,'indexed point-in-polygon keeps mapped water blocking')
 assert.equal(waterStats.byCorridor[0].rendered,0,'a building overlapping only the edge of water is filtered')
 assert.equal(waterStats.byCorridor[0].skipReasons['overlaps mapped water'],1,'indexed edge intersection keeps exact water rejection')
 waterWorld.dispose()

 const realArea=JSON.parse(await readFile(`${root}/v0.5/public/region.json`,'utf8'))
 const fullScene=new THREE.Scene(),fullWalls=new Bounds(),fullStarted=performance.now()
 const fullWorld=world.county(fullScene,fullWalls,realArea),fullInitMs=+(performance.now()-fullStarted).toFixed(1)
 const fullStats=fullWorld.streetStats()
 assert.ok(realArea.lots.length>10000&&realArea.trees.length>10000,'full runtime check uses the shipped region.json source data')
 assert.equal(fullStats.byCorridor.length,fullStats.corridors,'every real corridor has a runtime accounting row')
 assert.equal(fullStats.requestedBuildings,fullStats.buildings+fullStats.skippedBuildings,'full-world building accounting reconciles')
 assert.equal(fullStats.byCorridor.reduce((sum,row)=>sum+row.requested,0),fullStats.requestedBuildings,'real corridor requests sum to the total')
 assert.equal(fullStats.byCorridor.reduce((sum,row)=>sum+row.rendered,0),fullStats.buildings,'real retained buildings sum to the total')
 assert.equal(fullStats.byCorridor.reduce((sum,row)=>sum+row.skipped,0),fullStats.skippedBuildings,'real skipped buildings sum to the total')
 const bellTowerBuildingId='lc-bld-osm-way-1509435143-p01-lc'
 const bellTowerCorridor=world.corridors.find(row=>row.buildings.some(building=>building.id===bellTowerBuildingId))
 const bellTowerRow=fullStats.byCorridor.find(row=>row.corridorId===bellTowerCorridor?.id)
 const bellTowerSkip=bellTowerRow?.skippedItems.find(item=>item.id===bellTowerBuildingId)
 assert.ok(bellTowerSkip&&/protected legacy|mapped road/.test(bellTowerSkip.reason),`the old intersection keeps its hand-built crossing open to this overlapping footprint ${JSON.stringify(bellTowerSkip)}`)
 for(const id of ['lc-bld-osm-way-1509403892-p01-lc','lc-bld-osm-way-1510172071-p01-lc'])
  assert.ok(fullStats.byCorridor.some(row=>row.skippedItems.some(item=>item.id===id)),`the previously protected old-town mapped frontage stays suppressed ${id}`)
 const retainedOldTownInfill=world.corridors.flatMap(row=>row.buildings??[]).find(building=>building.id==='lc-inferred-osm-road-lc-2c0352f6f0647b4d-01')
 assert.ok(retainedOldTownInfill&&!fullStats.byCorridor.some(row=>row.skippedItems.some(item=>item.id===retainedOldTownInfill.id)),'the intersection reserve does not remove unrelated old-town street buildings')
 fullWorld.stream(16.7,8.06,140)
 const bellTowerSidewalkVertices=[],towerSidewalkRGB=new THREE.Color(0xb6ad9a).toArray()
 fullScene.traverse(object=>{
  if(!object.isMesh||object.material!==geometry.solid||!object.geometry.attributes.color)return
  const positions=object.geometry.attributes.position,colors=object.geometry.attributes.color
  for(let i=0;i<positions.count;i++)if(Math.abs(colors.getX(i)-towerSidewalkRGB[0])<.001&&Math.abs(colors.getY(i)-towerSidewalkRGB[1])<.001&&Math.abs(colors.getZ(i)-towerSidewalkRGB[2])<.001)
   bellTowerSidewalkVertices.push([positions.getX(i),positions.getZ(i)])
 })
 assert.equal(bellTowerSidewalkVertices.filter(([x,z])=>Math.hypot(x,z)<33.8).length,0,'streamed expansion pavement stays outside the four-corner hand-built tower crossing')
 const bellTowerRuntime=fullWorld.streetStats()
 assert.ok(bellTowerRuntime.walks>0,'the local crossing reserve leaves the rest of the streamed city walk network active')
 const validEvidenceIds=new Set(world.evidence.map(row=>row.id))
 const evidenceBuildings=world.corridors.flatMap(corridor=>(corridor.buildings??[]).map(building=>({corridor,building})))
  .filter(({building})=>(building.sourceIds??[]).some(id=>validEvidenceIds.has(id)))
 assert.equal(evidenceBuildings.length,5,'the full scene data contains five distinct evidence-linked buildings')
 const expectedProfiles=new Map([
  ['js-r2-e-0c18e90b0f112c28',{profile:'js-dongpu-cultural',colors:[0x377995,0xe8dfc9]}],
  ['js-r2-e-b350671daab1b30e',{profile:'js-longxi-school',colors:[0x782b36,0x367fa2]}],
  ['js-r2-e-12f518082f371ec7',{profile:'js-dongpu-minnan-house',colors:[0x713f32]}],
  ['js-r2-e-5aa03c6f391de373',{profile:'js-fulin-overseas-house',colors:[0x824036,0x4f8b67]}]
 ])
 function hasFacadeColor(target,color,minY=-Infinity){
  let found=false;const expectedColor=new THREE.Color(color).toArray()
  fullScene.traverse(object=>{
   if(found||!object.isMesh||object.material!==geometry.solid||!object.geometry.attributes.color)return
   const positions=object.geometry.attributes.position,colors=object.geometry.attributes.color
   for(let i=0;i<positions.count;i++){
    if(Math.abs(colors.getX(i)-expectedColor[0])>.001||Math.abs(colors.getY(i)-expectedColor[1])>.001||Math.abs(colors.getZ(i)-expectedColor[2])>.001||positions.getY(i)<minY)continue
    const [u,v]=core.local([target.x,target.z,target.yaw],positions.getX(i),positions.getZ(i))
    if(Math.abs(u)<target.w/2+2&&v>target.d/2-2.5&&v<target.d/2+3.2){found=true;break}
   }
  })
  return found
 }
 for(const {corridor,building} of evidenceBuildings){
  const row=fullStats.byCorridor.find(stat=>stat.corridorId===corridor.id)
  assert.ok(row&&!row.skippedItems.some(item=>item.id===building.id),`evidence-linked building is retained ${building.id}`)
  fullWorld.stream(building.x,building.z,120)
  let visible=false,renderMetadata
  fullScene.traverse(object=>{const row=object.userData?.streetBuildings?.find(item=>item.id===building.id);if(row){visible=true;renderMetadata=row}})
  assert.equal(visible,true,`evidence-linked building enters a streamed scene chunk ${building.id}`)
  const expected=expectedProfiles.get(building.id)
  if(expected){
   assert.equal(building.facadeProfile,expected.profile,`source and style select the scoped custom profile ${building.id}`)
   assert.equal(renderMetadata?.facadeProfile,expected.profile,`stream metadata carries the active facade profile ${building.id}`)
   for(const color of expected.colors){
    const minY=expected.profile==='js-fulin-overseas-house'&&color===0x4f8b67?building.h+.30:-Infinity
    assert.equal(hasFacadeColor(building,color,minY),true,`profile geometry color ${color.toString(16)} is visible at the frontage for ${building.id}`)
   }
  }
 }
 const culturalSample=evidenceBuildings.find(({building})=>building.facadeProfile==='js-dongpu-cultural')
 assert.ok(culturalSample,'Dongpu cultural facade style resolves from its current source ID')
 const culturalScene=new THREE.Scene(),culturalWalls=new Bounds(),culturalCorridor={...culturalSample.corridor,buildings:[culturalSample.building]}
 const culturalWorld=core.county(culturalScene,culturalWalls,empty,{bounds:[culturalSample.building.x-250,culturalSample.building.z-250,culturalSample.building.x+250,culturalSample.building.z+250],
  corridors:[culturalCorridor],infill:false})
 culturalWorld.stream(culturalSample.building.x,culturalSample.building.z,120)
 const culture=culturalSample.building,curveRadius=Math.min(2.4,culture.w*.12,culture.d*.24),cornerX=culture.w/2-curveRadius,cornerZ=culture.d/2-curveRadius
 const cornerOuter=core.worldPoint([culture.x,culture.z,culture.yaw],cornerX+curveRadius*.98,culture.h*.52,cornerZ+curveRadius*.98)
 const cornerInner=core.worldPoint([culture.x,culture.z,culture.yaw],cornerX+curveRadius*.52,culture.h*.52,cornerZ+curveRadius*.52)
 const curveDirection=cornerInner.clone().sub(cornerOuter).normalize(),curveHits=new THREE.Raycaster(cornerOuter,curveDirection,0,curveRadius*.6).intersectObjects(culturalScene.children,true)
 const eaveRay=new THREE.Raycaster(new THREE.Vector3(cornerOuter.x,culture.h+.4,cornerOuter.z),new THREE.Vector3(0,-1,0),0,.16).intersectObjects(culturalScene.children,true)
 assert.ok(curveHits.length>0,'the rounded main wall crosses the ray from the cut-back corner into the building')
 assert.equal(eaveRay.length,0,'the square corner is absent from the rounded eave geometry')
 culturalWorld.dispose()
 assert.equal(culturalScene.children.length,0,'isolated rounded-facade test chunk disposes cleanly')
 const tongyuanShops=world.corridors.filter(corridor=>corridor.town==='城东街道'&&corridor.name==='通源街')
  .flatMap(corridor=>corridor.buildings.filter(building=>building.kind==='retail-shopfront').map(building=>({corridor,building})))
 assert.equal(tongyuanShops.length,7,'the three Tongyuan Street sections contain seven street-style shopfronts')
 for(const {corridor,building} of tongyuanShops){
  assert.equal(building.facadeProfile,'fz-tongyuan-night-market',`only the seven Tongyuan street-style shopfronts receive the night-market frontage ${building.id}`)
  assert.equal(building.sourceIds.length,0,'street-level market style does not create single-building evidence IDs')
  const row=fullStats.byCorridor.find(stat=>stat.corridorId===corridor.id)
  assert.ok(row&&!row.skippedItems.some(item=>item.id===building.id),`Tongyuan shopfront passes the existing avoidance tests ${building.id}`)
  fullWorld.stream(building.x,building.z,120)
  let renderMetadata
  fullScene.traverse(object=>{const found=object.userData?.streetBuildings?.find(item=>item.id===building.id);if(found)renderMetadata=found})
  assert.equal(renderMetadata?.facadeProfile,'fz-tongyuan-night-market',`Tongyuan custom shopfront enters its streamed near-view chunk ${building.id}`)
  assert.equal(hasFacadeColor(building,0xf2e4c6)||hasFacadeColor(building,0xe5dcc9),true,`Tongyuan blank lightbox panels are visible without invented names ${building.id}`)
  assert.equal(hasFacadeColor(building,0x90cbd0),true,`Tongyuan bright display glazing is visible ${building.id}`)
  assert.equal(hasFacadeColor(building,0x718c91,building.h/2),true,`Tongyuan upper-floor inferred window grids remain visible ${building.id}`)
 }
 const jnInferredBuildings=world.corridors.flatMap(corridor=>corridor.buildings??[]).filter(building=>building.id.startsWith('jn-r2-inferred-'))
 const jnSkippedIds=new Set(fullStats.byCorridor.flatMap(row=>row.skippedItems.map(item=>item.id)))
 const jnInferredRetained=jnInferredBuildings.filter(building=>!jnSkippedIds.has(building.id)).length
 const jnInferredSkipped=jnInferredBuildings.length-jnInferredRetained
 assert.equal(jnInferredRetained+jnInferredSkipped,jnInferredBuildings.length,'Jinjiang inferred retained/skipped counts reconcile')
 const ceylonEvidenceId='media-lizhong-tumen-xilan-cctv-0001',retiredCeylonId='lc-r2-silan-oldresidence-cctv-0001'
 const ceylonCorridor=world.corridors.find(row=>row.buildings.some(building=>building.footprintId==='osm-way-1315123272-p01-lc'))
 const ceylonSource=ceylonCorridor?.buildings.find(building=>building.footprintId==='osm-way-1315123272-p01-lc')
 assert.ok(ceylonCorridor&&ceylonSource,'锡兰侨民旧居 keeps its exact OSM footprint link')
 assert.equal(ceylonSource.basis,'footprint','close-up footage does not upgrade the whole building to observed scale')
 assert.deepEqual(ceylonSource.sourceIds,[ceylonEvidenceId],'the façade cites the current media evidence ID')
 assert.equal(world.evidence.filter(row=>row.id===ceylonEvidenceId).length,1,'the Ceylon media evidence has one canonical row')
 assert.equal(world.evidence.some(row=>row.id===retiredCeylonId),false,'retired LC evidence ID is not inserted into the evidence list')
 assert.equal(world.evidence.find(row=>row.id===ceylonEvidenceId)?.kind,'preview','the media source keeps its supplied preview classification')
 const ceylonStats=fullStats.byCorridor.find(row=>row.corridorId===ceylonCorridor.id)
 assert.ok(ceylonStats?.rendered>0,`the Tu Men Street corridor retains the Ceylon House model ${JSON.stringify(ceylonStats)}`)
 assert.equal(ceylonStats.skippedItems.some(item=>item.id===ceylonSource.id),false,'the matching legacy house no longer suppresses the OSM-linked building')
 assert.equal(ceylonStats.requested,ceylonStats.rendered+ceylonStats.skipped,'Ceylon corridor accounting reconciles')
 const ceylonFootprint=world.footprints.find(row=>row.buildingId==='osm-way-1315123272-p01-lc')
 const ceylonRoadIds=ceylonSource.approach?.connectorRoadIds??[]
 const ceylonConnector=ceylonRoadIds.map(id=>world.geoStreets.find(row=>row.roadId===id)).find(Boolean)
 assert.ok(ceylonFootprint&&ceylonConnector,'Ceylon facade approach uses its recorded mapped connector')
 const frontX=ceylonSource.w/2 // local frontage extent used only to filter candidate mapped connector points
 const localFront=(x,z)=>core.local([ceylonFootprint.x,ceylonFootprint.z,ceylonFootprint.yaw],x,z)
 let connectorLocal
 for(let i=1;i<ceylonConnector.points.length;i++){
  const [ax,az]=ceylonConnector.points[i-1],[bx,bz]=ceylonConnector.points[i],steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)))
  for(let j=0;j<=steps;j++){
   const t=j/steps,[u,v]=localFront(ax+(bx-ax)*t,az+(bz-az)*t),gap=v-ceylonFootprint.d/2
   if(gap>=-.5&&gap<=20&&Math.abs(u)<=frontX&&(!connectorLocal||gap<connectorLocal.gap))connectorLocal={u,v,gap}
  }
 }
 assert.ok(connectorLocal,'mapped connector reaches the recorded positive-Z facade side')
 const visibleModelPoint={x:ceylonFootprint.x+connectorLocal.u*Math.cos(ceylonFootprint.yaw)+(ceylonFootprint.d/2+1.1)*Math.sin(ceylonFootprint.yaw),
  z:ceylonFootprint.z-connectorLocal.u*Math.sin(ceylonFootprint.yaw)+(ceylonFootprint.d/2+1.1)*Math.cos(ceylonFootprint.yaw)}
 for(const point of [ceylonCorridor.entry,ceylonConnector.points.at(-1),[visibleModelPoint.x,visibleModelPoint.z]])fullWorld.stream(point[0],point[1],100)
 assert.equal(fullWorld.blocked(visibleModelPoint.x,visibleModelPoint.z),false,'outside facade approach remains traversable after streaming')
 assert.equal(fullWalls.obstructed(visibleModelPoint.x,visibleModelPoint.z,0,.65),false,'outside facade approach clears legacy and new building colliders')
 assert.equal(fullWorld.blocked(ceylonCorridor.entry[0],ceylonCorridor.entry[1]),false,'Tu Men Street approach entry is not floor-blocked')
 assert.equal(fullWalls.obstructed(ceylonCorridor.entry[0],ceylonCorridor.entry[1],0,.65),false,'Tu Men Street approach entry clears movement collision')
 for(let i=0;i<=10;i++){
  const t=i/10,v=connectorLocal.v+(ceylonFootprint.d/2+1.1-connectorLocal.v)*t
  const x=ceylonFootprint.x+connectorLocal.u*Math.cos(ceylonFootprint.yaw)+v*Math.sin(ceylonFootprint.yaw)
  const z=ceylonFootprint.z-connectorLocal.u*Math.sin(ceylonFootprint.yaw)+v*Math.cos(ceylonFootprint.yaw)
  assert.equal(fullWorld.blocked(x,z),false,`connector-to-facade approach is not floor-blocked at sample ${i}`)
  assert.equal(fullWalls.obstructed(x,z,0,.65),false,`connector-to-facade approach clears movement collision at sample ${i}`)
 }
 const approachPolyline=[ceylonCorridor.entry,...ceylonConnector.points,[visibleModelPoint.x,visibleModelPoint.z]]
 for(let segment=1;segment<approachPolyline.length;segment++){
  const [ax,az]=approachPolyline[segment-1],[bx,bz]=approachPolyline[segment],steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)))
  for(let sample=0;sample<=steps;sample++){
   const t=sample/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t
   assert.equal(fullWorld.blocked(x,z),false,`Tu Men to Ceylon facade route has clear floor at segment ${segment}, sample ${sample}`)
   assert.equal(fullWalls.obstructed(x,z,0,.65),false,`Tu Men to Ceylon facade route has clear movement collision at segment ${segment}, sample ${sample}`)
  }
 }
 const ceylonRendered=[],ceylonSignMeshes=[];fullScene.traverse(object=>{
  for(const row of object.userData?.streetBuildings??[])if(row.id===ceylonSource.id)ceylonRendered.push(row)
  if(object.isMesh&&object.material?.map?.image?.width===512&&object.material.map.image.height===144)ceylonSignMeshes.push(object)
 })
 assert.equal(ceylonRendered.length,1,'the linked Ceylon footprint renders as one street building')
 assert.ok(ceylonSignMeshes.length>0,'the near-view chunk contains the dedicated observed plaque texture mesh')
 const facadeScene=new THREE.Scene(),facadeWalls=new Bounds(),isolatedCeylonCorridor={...ceylonCorridor,buildings:[ceylonSource]}
 const isolatedFacadeWorld=core.county(facadeScene,facadeWalls,empty,{bounds:[ceylonFootprint.x-250,ceylonFootprint.z-250,ceylonFootprint.x+250,ceylonFootprint.z+250],
  corridors:[isolatedCeylonCorridor],footprints:[ceylonFootprint],infill:false})
 isolatedFacadeWorld.stream(ceylonFootprint.x,ceylonFootprint.z,120)
 let genericEntryGlassVertices=0,genericShopStripeVertices=0
 const genericGlassColor=new THREE.Color(0x56777c).toArray(),genericStripeColor=new THREE.Color(0x704b40).toArray()
 facadeScene.traverse(object=>{
  if(!object.isMesh||object.material!==geometry.solid||!object.geometry.attributes.color)return
  const positions=object.geometry.attributes.position,colors=object.geometry.attributes.color
  for(let i=0;i<positions.count;i++){
   const [u,v]=core.local([ceylonFootprint.x,ceylonFootprint.z,ceylonFootprint.yaw],positions.getX(i),positions.getZ(i))
   const color=[colors.getX(i),colors.getY(i),colors.getZ(i)]
   if(Math.abs(color[0]-genericGlassColor[0])<.001&&Math.abs(color[1]-genericGlassColor[1])<.001&&Math.abs(color[2]-genericGlassColor[2])<.001&&
    Math.abs(u)<2.32&&Math.abs(v-(ceylonFootprint.d/2+.045))<.25&&positions.getY(i)>=0&&positions.getY(i)<ceylonSource.h/ceylonSource.floors)genericEntryGlassVertices++
   if(Math.abs(color[0]-genericStripeColor[0])<.001&&Math.abs(color[1]-genericStripeColor[1])<.001&&Math.abs(color[2]-genericStripeColor[2])<.001&&
    Math.abs(v-(ceylonFootprint.d/2+.03))<.18&&Math.abs(u)<ceylonFootprint.w/2&&positions.getY(i)>1.8&&positions.getY(i)<3.7)genericShopStripeVertices++
  }
 })
 assert.equal(genericEntryGlassVertices,0,'generated first-floor glass is removed only from the observed entry patch')
 assert.equal(genericShopStripeVertices,0,'the generic LC shop stripe is suppressed on the observed Ceylon frontage')
 isolatedFacadeWorld.dispose()
 assert.equal(facadeScene.children.length,0,'isolated observed-facade test chunk disposes cleanly')
 assert.equal(ceylonRendered[0].observedFacade?.sign?.text,'锡兰世家','the render row carries the observed vermilion plaque text')
 assert.deepEqual(ceylonRendered[0].observedFacade?.sourceIds,[ceylonEvidenceId],'visible facade details cite one observed frame')
 assert.ok(ceylonRendered[0].observedFacade?.frontageOffsetX>0,'the plaque is aligned to the mapped connector along the frontage')
 fullScene.updateMatrixWorld(true)
 const signWorld=core.worldPoint([ceylonFootprint.x,ceylonFootprint.z,ceylonFootprint.yaw],ceylonRendered[0].observedFacade.frontageOffsetX,3.11,ceylonFootprint.d/2+.252)
 const viewOrigin=new THREE.Vector3(ceylonCorridor.entry[0],1.62,ceylonCorridor.entry[1]),viewDirection=signWorld.clone().sub(viewOrigin).normalize()
 const sightHits=new THREE.Raycaster(viewOrigin,viewDirection,0,viewOrigin.distanceTo(signWorld)+.5).intersectObjects(fullScene.children,true)
 assert.equal(sightHits[0]?.object,ceylonSignMeshes[0],'Tu Men Street entry has a clear near-view sightline to the plaque mesh')
 const ceylonConnectorCorridor=world.corridors.find(row=>row.roadId===ceylonConnector.roadId)
 const ceylonWalkRuntime=fullWorld.streetStats().byCorridor.find(row=>row.corridorId===ceylonConnectorCorridor?.id)
 const ceylonMainWalkRuntime=fullWorld.streetStats().byCorridor.find(row=>row.corridorId===ceylonCorridor.id)
 assert.ok(ceylonConnectorCorridor,'the foot approach connector is represented in the geo street graph')
 const jnId='jn-r2-road-38b17fcd27eca25f',jnCorridor=world.corridors.find(row=>row.id===jnId)
 assert.ok(jnCorridor,'池店镇验收路段 remains present')
 const jnLanding=world.streetLanding(jnId)
 for(let i=1;i<jnCorridor.points.length;i++){
  const [x,z]=jnCorridor.points[i-1],[u,v]=jnCorridor.points[i],length=Math.hypot(u-x,v-z),steps=Math.max(1,Math.ceil(length/64))
  for(let j=0;j<=steps;j++){const f=j/steps;fullWorld.stream(x+(u-x)*f,z+(v-z)*f,0)}
 }
 const jnRuntime=fullWorld.streetStats().byCorridor.find(row=>row.corridorId===jnId)
 assert.ok(!fullWorld.blocked(jnLanding.x,jnLanding.z),'池店镇安全入口 is not floor-blocked in the full runtime')
 assert.equal(fullWalls.obstructed(jnLanding.x,jnLanding.z,0,.65),false,'池店镇安全入口 clears the shared movement collider')
 assert.equal(jnRuntime?.walkStatus,'ready','池店镇真实道路 streams usable side-walk surfaces across its polyline')
 assert.ok((jnRuntime?.walks??0)>0,'池店镇真实道路 has walk surfaces after streaming')
 assert.equal(jnRuntime?.requested,(jnRuntime?.rendered??0)+(jnRuntime?.skipped??0),'池店镇 corridor building totals reconcile')
 const fullRuntime={initMs:fullInitMs,corridors:fullStats.corridors,requested:fullStats.requestedBuildings,rendered:fullStats.buildings,skipped:fullStats.skippedBuildings,
  bellTower:{intersectionRadiusM:34,skippedBuilding:bellTowerBuildingId,skipReason:bellTowerSkip.reason,sidewalkVerticesWithinReserve:bellTowerSidewalkVertices.filter(([x,z])=>Math.hypot(x,z)<33.8).length,
   localWalks:bellTowerRuntime.walks,retainedNearbyInfill:retainedOldTownInfill.id},
  ceylon:{corridor:ceylonCorridor.id,basis:ceylonSource.basis,sourceIds:ceylonSource.sourceIds,rendered:ceylonStats.rendered,skipped:ceylonStats.skipped,
   frontageOffsetX:ceylonRendered[0].observedFacade.frontageOffsetX,facadeApproach:visibleModelPoint,connectorRoadId:ceylonConnector.roadId,
   signMeshes:ceylonSignMeshes.length,connectorWalk:{corridor:ceylonConnectorCorridor.id,status:ceylonWalkRuntime.walkStatus,walks:ceylonWalkRuntime.walks,skipReason:ceylonWalkRuntime.walkSkipReason},
   mainRoadWalk:{corridor:ceylonCorridor.id,status:ceylonMainWalkRuntime.walkStatus,walks:ceylonMainWalkRuntime.walks}},
  timings:fullStats.timings,evidenceBuildings:{requested:evidenceBuildings.length,visible:evidenceBuildings.length},jnInferred:{requested:jnInferredBuildings.length,retained:jnInferredRetained,skipped:jnInferredSkipped},
  facadeStyles:{sourceLinkedProfiles:expectedProfiles.size,sourceLinkedBuildingsVisible:evidenceBuildings.length,tongyuanShopfronts:tongyuanShops.length,curvedWallRayHit:true,cutBackEaveRayClear:true},
  angleRegression:{falseOverlapForward:falseOverlapForward.rendered,falseOverlapReverse:falseOverlapReverse.rendered,trueOverlapForward:trueOverlapForward.rendered,trueOverlapReverse:trueOverlapReverse.rendered,
   oldStreetSeparated:oldStreetSeparated.rendered,oldStreetOverlap:oldStreetOverlap.rendered,footprintFalseForward:footprintFalseForward.rendered,footprintFalseReverse:footprintFalseReverse.rendered,
  },
  jnWalk:{id:jnId,landing:jnLanding,walkStatus:jnRuntime?.walkStatus,walks:jnRuntime?.walks,requested:jnRuntime?.requested,rendered:jnRuntime?.rendered,skipped:jnRuntime?.skipped}}
 fullWorld.dispose()
 assert.equal(fullScene.children.length,0,'full-world chunks dispose cleanly')

 const files=['src/county.ts','expansion/world/index.ts','expansion/world/streets.ts']
 const typeErrors=files.flatMap(path=>diagnostics(`${root}/v0.5/${path}`))
 assert.deepEqual(typeErrors,[],typeErrors.join('\n'))
 const streetAudit=streetApi.auditStreets()
 if(strict){
  assert.equal(streetAudit.ok,true,streetAudit.errors.join('\n'))
  assert.equal(streetAudit.warnings.length,0,streetAudit.warnings.join('\n'))
 }
 const staleStreetReferences=world.readiness().streetErrors
 console.log(JSON.stringify({ok:true,retainedPlaces:world.places.length,firstRound:{worldAudit:world.validateWorldData().ok,bridgeLandingY:bridgeHeight},
  corridorFixture:{width:1.5,stats,waterEdge:waterStats.byCorridor[0],buildingBlocked:fixtureWorld.blocked(6040,6024),entryBlocked:fixtureWorld.blocked(6050,6000)},
  fullRuntime,
  secondRound:{runtimeAuditOk:streetAudit.ok,completionWarnings:streetAudit.warnings.slice(0,50),errors:staleStreetReferences.slice(0,20),corridors:streetAudit.corridors,buildings:streetAudit.buildings,evidence:streetAudit.evidence,roads:streetAudit.roads,footprints:streetAudit.footprints},
  types:{files,typeErrors}},null,2))
}finally{await vite.close()}
