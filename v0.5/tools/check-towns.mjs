import {checkCrossings} from './check-crossings.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const read=async path=>JSON.parse(await readFile(path,'utf8'))
const region=name=>read('expansion/region5/'+name+'.json')
const key=row=>row.district+'/'+row.town
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
const line=p=>Array.isArray(p)&&p.length>=2&&p.every(pair)
const expected=[28,8,19,45]
// A corridor is a survey slice. One physical road may carry many slices,
// and a few share the original public surface instead of an increment ID.
// Check coordinates directly against the rendered pavement, including cuts.
function renderedAt(roads){
 const grid=new Map(),size=100,cell=x=>Math.floor(x/size),key=(a,b)=>a*65536+b
 for(const {points,width} of roads)for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,d=dx*dx+dz*dz,r=width/2
  if(!d)continue
  const segment={x,z,dx,dz,d,r}
  for(let a=cell(Math.min(x,u)-r);a<=cell(Math.max(x,u)+r);a++)
   for(let b=cell(Math.min(z,v)-r);b<=cell(Math.max(z,v)+r);b++){
    const k=key(a,b),list=grid.get(k)
    if(list)list.push(segment)
    else grid.set(k,[segment])
   }
 }
 return ([u,v])=>grid.get(key(cell(u),cell(v)))?.some(({x,z,dx,dz,d,r})=>{
  const t=Math.max(0,Math.min(1,((u-x)*dx+(v-z)*dz)/d))
  return Math.hypot(u-x-dx*t,v-z-dz*t)<=r
 })
}
export async function verifyTowns(){
 const towns=await region('towns')
 const registered=new Map(towns.map(t=>[key(t),t]))
 assert.equal(registered.size,72,'72 distinct new towns required')
 for(let stage=1;stage<=3;stage++)assert.equal(towns.filter(t=>t.stage===stage).length,expected[stage])
 const coverage=new Map(),ids=new Set(),buildings=new Map()
 const entries=await read('src/roadRouterTowns.json')
 const matched=new Set()
 const freeze=await read('验收/基线.json')
 const {createHash}=await import('node:crypto')
 for(const group of ['fz','lc','jn','js']){
  const path='expansion/'+group+'/corridors.json'
  const digest=createHash('sha256').update(await readFile(path)).digest('hex')
  assert.equal(digest,freeze.files[path.replaceAll('/','\\')],'legacy corridor data changed: '+path)
  for(const row of await read(path)){
   const k=key(row)
   if(entries[k]===row.id)matched.add(k)
   assert.ok(!registered.has(k)&&!ids.has(row.id))
   ids.add(row.id)
   const town=coverage.get(k)??{district:row.district,town:row.town,stage:0,streets:0,buildings:0}
   town.streets++;town.buildings+=row.buildings.length
   coverage.set(k,town)
   for(const b of row.buildings)buildings.set(b.id,b)
  }
 }
 assert.equal(ids.size,4979);assert.equal(coverage.size,28);assert.equal(buildings.size,3908)
 const streets=await region('streets'),roads=new Map(streets.map(row=>[row.roadId,row]))
 const footprints=await region('footprints'),lots=new Set(footprints.map(row=>row.buildingId))
 assert.equal(roads.size,streets.length);assert.equal(lots.size,footprints.length)
 for(const f of footprints)assert.ok(f.buildingId.startsWith('q5-')&&line(f.ring)&&f.ring.length>=3,f.buildingId)
 const base=await region('base')
 assert.ok(base.roads.length&&base.boundaries.length&&base.water.length,'regional basemap missing')
 const routes=await region('corridors'),ways=new Map(),owner=new Map()
 for(const row of routes){
  const k=key(row),entry=registered.get(k),road=roads.get(row.roadId)
  if(entries[k]===row.id)matched.add(k)
  assert.ok(entry&&row.id.startsWith('q5-')&&!ids.has(row.id),'invalid new street '+row.id+' / '+k)
  assert.ok(road&&road.town===row.town&&row.roadId.startsWith('q5-'),row.id+' has no matching road')
  assert.ok(line(row.points)&&pair(row.entry)&&Number.isFinite(row.heading)&&row.width>0,row.id+' has bad geometry or entry')
  assert.deepEqual(row.points,road.points,row.id+' geometry mismatch')
  assert.ok(row.name?.trim()&&row.wayId&&Array.isArray(row.sourceIds)&&Array.isArray(row.buildings),row.id+' lacks metadata')
  assert.ok(!row.sourceIds.length,row.id+' requires evidence audit before linking footage')
  ids.add(row.id)
  const town=coverage.get(k)??{district:entry.district,town:entry.town,stage:entry.stage,streets:0,buildings:0}
  const sources=ways.get(k)??new Set()
  sources.add(row.wayId);ways.set(k,sources)
  town.streets++;town.buildings+=row.buildings.length
  coverage.set(k,town)
  for(const b of row.buildings){
   assert.ok(b.id.startsWith('q5-')&&!buildings.has(b.id),row.id+' duplicate building '+b.id)
   assert.ok([b.x,b.z,b.w,b.d,b.h,b.yaw,b.floors].every(Number.isFinite)&&b.w>0&&b.d>0&&b.h>0,b.id+' invalid model')
   assert.ok(pair(b.door)&&pair(b.roadPoint)&&(!b.doorPath||line(b.doorPath)),b.id+' invalid approach')
   assert.ok(['inferred','footprint'].includes(b.basis)&&b.sourceIds?.length===0,b.id+' no observed evidence supplied')
   if(b.footprintId)assert.ok(lots.has(b.footprintId),b.id+' unknown footprint')
   buildings.set(b.id,b)
   owner.set(b.id,row)
  }
 }
 for(const [k] of registered)assert.ok(coverage.get(k)?.streets>=2&&coverage.get(k)?.buildings>0&&ways.get(k)?.size>=2,'incomplete street coverage: '+k)
 const crossings=await checkCrossings({routes,base})
 const baseline='验收/主路返工/基线/'
 const locked=await read(baseline+'export-sha256.json')
 const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
 for(const path of ['expansion/world/waterCrossings.json','expansion/world/buildingLinks.json']){
  assert.equal(digest(await readFile(path)),locked.inputs[path],path+' changed from the validated baseline')
 }
 const network=await read('src/roadRouterLinks.json')
 const originalLinks=await read(baseline+'roadRouterLinks.json')
 assert.equal(originalLinks.length,205)
 const byNetwork=new Map(network.map(row=>[row.id,row]))
 for(const row of originalLinks){
  // Donghai's wall clearance repair changes exactly two internal easting
  // coordinates. Keep endpoints, width, provenance and all 204 other lines.
  const expected=structuredClone(row)
  if(row.id==='network:q5-path-d0a1927b6e842540'){
   assert.equal(row.points.length,4)
   for(const i of [1,2])expected.points[i][0]+=.15
  }
  assert.deepEqual(byNetwork.get(row.id),expected,'original connector changed '+row.id)
 }
 assert.equal(new Set(network.map(row=>row.id)).size,network.length,'duplicate route connectors')
 for(const row of network)assert.ok(line(row.points)&&row.width>0&&row.source?.trim()&&Array.isArray(row.streetIds),row.id+' invalid routing connector')
 const links=await read('src/sceneLinks5.json'),linked=new Set(),geometry=await read('expansion/world/sceneGeometry.json')
 const courtyard=await read('tests/rework/doors13.json')
 assert.deepEqual(courtyard.map(r=>r.id).sort(),['base-lot:1542','base-lot:1543'])
 const original=links.slice(0,36531)
 assert.equal(digest(JSON.stringify(original)+'\n'),locked.artifacts['src/sceneLinks5.json'],'original 36531 door paths changed')
 const additions=links.slice(36531)
 assert.equal(additions.length,2,'both missing courtyard approaches required')
 const rendered=new Set(geometry.buildings.map(row=>row.id)),pavement=renderedAt(geometry.roads)
 for(const row of routes)assert.ok(pavement(row.entry),row.id+' absent from 3D road geometry')
 for(const expected of courtyard){
  const link=additions.find(row=>row.id===expected.id)
  assert.ok(link&&rendered.has(link.id)&&line(link.path)&&link.roadId===expected.roadId,expected.id+' courtyard model or connection missing')
  assert.deepEqual(link.path,expected.path,link.id+' must retain the original door and all bends')
  assert.ok(pavement(link.path.at(-1)),link.id+' courtyard approach does not reach a visible road')
 }
 for(const link of original){
  const b=buildings.get(link.id)
  assert.ok(b&&rendered.has(link.id)&&!linked.has(link.id)&&line(link.path),link.id+' invalid model or path')
  const street=owner.get(link.id)
  assert.ok(street&&street.id===link.streetId&&street.roadId===link.roadId,link.id+' wrong street or road reference')
  assert.deepEqual(link.path[0],b.door,link.id+' door mismatch')
  assert.deepEqual(link.path.at(-1),b.roadPoint,link.id+' road endpoint mismatch')
  assert.ok(pavement(b.roadPoint),link.id+' has no rendered pavement at the road endpoint')
  linked.add(link.id)
 }
 assert.ok(linked.size>0,'no new retained model approaches')
 assert.equal(linked.size,owner.size,'new buildings without a map and road approach')
 const generated=await read('tests/flight/geometry-report.json')
 assert.equal(generated.links.router.count,network.length,'3D router connector export out of date')
 assert.deepEqual(generated.links.router.rejected,[],'unresolved connector geometry')
 assert.equal(generated.newStreets,routes.length,'3D street export out of date')
 assert.equal(generated.links.newLinks,links.length,'3D approach export out of date')
 assert.equal(generated.links.legacyLinks,554,'legacy approaches changed')
 assert.equal(coverage.size,100)
 assert.equal(matched.size,100,'every recommended town entry must reference a street in the same town')
 assert.equal(Object.keys(entries).length,100,'unexpected town entry keys')
 const report={towns:coverage.size,streets:ids.size,buildings:buildings.size,newStreets:routes.length,newBuildings:buildings.size-3908,
  newLinks:links.length,regionalLinks:linked.size,courtyardLinks:additions.length,crossings,network:network.length,baseRoads:base.roads.length,coverage:[...coverage.values()]}
 console.log('Town coverage',report.towns,'streets',report.streets,'buildings',report.buildings,'added links',report.newLinks,'network',report.network,'crossings',report.crossings)
 return report
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const report=await verifyTowns()
 await writeFile('tests/integration/towns-data.json',JSON.stringify(report,null,2))
}
