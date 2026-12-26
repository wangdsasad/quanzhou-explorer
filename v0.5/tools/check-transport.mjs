import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const read=async file=>JSON.parse(await readFile(file,'utf8'))
const baseline='验收/主路返工/基线/'
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export async function checkSceneInputs(){
 const {sources,roads,links}=JSON.parse(await readFile('tests/flight/geometry-report.json','utf8'))
 const locks=JSON.parse(await readFile('tests/flight/export-sha256.json','utf8'))
 const files={...locks.artifacts,...locks.shared,...locks.inputs}
 for(const path of ['src/sceneLinksData.json','src/sceneLinks5.json','expansion/world/sceneGeometry.json'])assert.ok(locks.artifacts[path],path+' missing scene checksum')
 const conflicts=[]
 for(const key of Object.keys(files)){
  if(sources[key]&&sources[key]!==files[key])conflicts.push(key)
  if(!sources[key]&&createHash('sha256').update(await readFile(key)).digest('hex')!==files[key])conflicts.push(key)
 }
 for(const key of new Set([...Object.keys(sources),'src/roadRouterLinks.json','src/roadRouterFerries.json','expansion/world/layers5.json','expansion/world/arcade13.json','expansion/world/frontage5.ts','expansion/world/waterCuts5.json','expansion/world/waterCrossings.json','expansion/region5/corridors.json'])){
  const digest=createHash('sha256').update(await readFile(key)).digest('hex')
  if(digest!==sources[key])conflicts.push(key)
 }
 if(conflicts.length)throw Error('Scene export out of date: '+conflicts.join(', '))
 return {roads,slabs:links.pieces,hashes:Object.fromEntries(Object.entries(locks).map(([name,record])=>[name,Object.keys(record).length]))}
}
export async function checkTransport(){
 const remaining=await read(baseline+'remaining.json')
 const targets=new Map(remaining.map(row=>[row.id,row]))
 assert.equal(targets.size,260)
 const corridors=[]
 for(const group of ['fz','lc','jn','js','region5'])corridors.push(...await read('expansion/'+group+'/corridors.json'))
 const current=new Map(corridors.map(row=>[row.id,row]))
 for(const [id,row] of targets)assert.deepEqual(current.get(id)?.entry,row.entry,'relocated original target '+id)
 assert.deepEqual(await read('src/roadRouterTowns.json'),await read(baseline+'roadRouterTowns.json'))
 const old=new Set((await read(baseline+'roadRouterLinks.json')).map(r=>r.id))
 const links=await read('src/roadRouterLinks.json')
 const network=new Map(links.map(r=>[r.id,r]))
 assert.equal(network.size,links.length)
 for(const id of old)assert.ok(network.has(id),'missing previous connector '+id)
 const added=links.filter(r=>!old.has(r.id))
 assert.deepEqual(new Set(added.flatMap(r=>r.streetIds)),new Set(targets.keys()))
 const layers=await read('expansion/world/layers5.json')
 const roads=(await read('expansion/world/sceneGeometry.json')).roads.filter(r=>r.heights)
 const decks=new Set(layers.map(row=>row.id))
 assert.deepEqual(decks,new Set(links.filter(row=>row.separated).map(row=>row.id)))
 assert.equal(layers.length,roads.length)
 const spans=new Map(),kinds={}
 for(const {id,deck,heights,start,end,width,kind,points} of layers){
  assert.ok(start>=0&&end>start&&width>0&&deck.length>1&&deck.every(point),id)
  assert.equal(heights.length,deck.length)
  assert.ok(heights.every(Number.isFinite))
  assert.deepEqual(network.get(id).points,points)
  assert.ok(['footbridge','overpass','underAqueduct'].includes(kind))
  kinds[kind]=(kinds[kind]??0)+1
  const previous=spans.get(id)??[]
  assert.ok(previous.every(([lo,hi])=>hi<=start||lo>=end),'overlapping passages '+id)
  spans.set(id,[...previous,[start,end]])
  const index=roads.findIndex(r=>r.id===id&&r.kind===kind&&JSON.stringify(r.points)===JSON.stringify(deck))
  assert.ok(index>=0,'missing scene deck '+id)
  const [road]=roads.splice(index,1)
  assert.deepEqual(road.heights,heights)
  assert.equal(road.width,width)
  for(let i=1;i<deck.length;i++){
   const metres=length(deck[i-1],deck[i])
   assert.ok(metres>0&&Math.abs(heights[i]-heights[i-1])/metres<=.351,'unsafe grade '+id)
  }
 }
 const routes=await read('src/roadRouterFerries.json')
 assert.deepEqual(new Set(routes.map(r=>r.id)),new Set(['shijing','nanpu']))
 const islands=new Set()
 for(const r of routes){
  assert.ok(r.source.includes('游戏渡运')&&point(r.main)&&point(r.island)&&r.water.length>=2&&r.water.every(point))
  assert.ok(Math.abs(length(r.main,r.water[0])-6.5)<.01&&Math.abs(length(r.island,r.water.at(-1))-6.5)<.01)
  for(const id of r.streetIds){
   assert.ok(!islands.has(id)&&targets.has(id))
   assert.equal(targets.get(id).town,r.id==='shijing'?'石井镇':'南埔镇')
   islands.add(id)
  }
 }
 assert.equal(routes.length,2)
 assert.equal(islands.size,5)
 return {targets:targets.size,existing:old.size,added:added.length,layeredRoutes:decks.size,spans:layers.length,kinds,ferryRoutes:routes.length,islands:[...islands]}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log('Transport data',await checkTransport(),await checkSceneInputs())
