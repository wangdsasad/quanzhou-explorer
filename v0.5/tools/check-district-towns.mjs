// One real, on-map inferred frontage per town. Compare passability on mapped
// entrance paths with live detail switched off/on; never teleport the actor.
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const trees=process.argv.includes('--trees')
const meadow=trees||process.argv.includes('--meadow')
const neighborhoods=meadow||process.argv.includes('--neighborhoods')
const root=resolve(trees?'验收/全图树木P1.8':meadow?'验收/自然植被P1.7':neighborhoods?'验收/全图街区P1.6':'验收/全图街区P1.5'),json=async p=>JSON.parse(await readFile(p,'utf8'))
const packed=Buffer.from((await json('src/districtCodes.json')).data,'base64')
const records=new Map(),towns=new Map()
for(let i=0;i<packed.length;i+=7){
 const k=packed.readUInt32LE(i)
 assert.ok(!records.has(k)&&(!i||k>packed.readUInt32LE(i-7)))
 records.set(k,{zone:packed[i+4]&15,bits:packed.readUInt16LE(i+5)})
}
function lookup(id){
 let k=2166136261
 for(let i=0;i<id.length;i++)k=Math.imul(k^id.charCodeAt(i),16777619)
 return records.get(k>>>0)
}
const links=new Map((await json('src/sceneLinks5.json')).map(r=>[r.id,[r.path]]))
for(const r of await json('src/sceneLinksData.json')){
 if(r[6]!=='building'||r[0].startsWith('q5-')&&links.has(r[0]))continue
 if(!links.has(r[0]))links.set(r[0],[])
 links.get(r[0]).push([[r[1],r[2]],[r[3],r[4]]])
}
const local=[]
for(const group of ['lc','fz','jn','js','region5'])for(const c of await json('expansion/'+group+'/corridors.json')){
 const town=c.district+'/'+c.town
 for(const b of c.buildings){
  if(b.basis!=='inferred'||b.facadeProfile||b.observedFacade||b.footprintId||b.sourceIds?.length)continue
  const d=lookup(b.id)
  if(!d)continue
  const {id,x,z,w,h}=b,paths=links.get(id)??[]
  const score=(paths.length?28:0)+[0,2,4,6,8,10].reduce((a,k)=>a+((d.bits>>k)&3),0)+Math.min(w,12)/4+Math.min(h,23)/7
  if(!towns.has(town)||towns.get(town).score<score)towns.set(town,{town,id,x,z,score,...d})
  if(!paths.length){
   const at=offset=>[x+Math.sin(b.yaw)*(b.d/2+offset),z+Math.cos(b.yaw)*(b.d/2+offset)]
   paths.push([at(.52),at(4.52)])
  }
  for(const path of paths)local.push({x,z,path})
 }
}
assert.equal(towns.size,100)
function probes(x,z){
 const pts=[]
 for(const item of local)if(Math.hypot(x-item.x,z-item.z)<64){
  for(let i=1;i<item.path.length;i++){
   const [a,b]=item.path[i-1],[c,d]=item.path[i]
   const n=Math.max(1,Math.min(60,Math.ceil(Math.hypot(c-a,d-b)/.64)))
   for(let k=0;k<=n;k++)pts.push([a+(c-a)*k/n,b+(d-b)*k/n])
  }
 }
 return pts
}
const report={addresses:records.size,towns:[],errors:[],samples:0,diffs:[],solidsTested:0,removed:0}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1024,height:640},offline:true})
 page.on('pageerror',e=>report.errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))report.errors.push(m.text().slice(0,320))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 const file=pathToFileURL(neighborhoods?resolve(process.argv.includes('--preview')?root+(meadow?'/近景':'/新版'):'..','网上泉州·百镇漫游.html'):resolve(root,'全图','网上泉州·百镇漫游.html')).href
 await page.goto(file+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:120000})
 const wait=n=>page.evaluate(n=>window.framesFor(n),n)
 const measure=()=>page.evaluate(meadowTest=>{
  const q=window.quanzhou,{buildingStream,districts}=window.city().userData
  return {districts,active:buildingStream.active,loaded:buildingStream.cells,tris:q.state.tris,
   neighborhood:window.city().userData.neighborhoods,meadow:meadowTest?window.city().userData.meadow:undefined,
   arbor:window.city().userData.arbor}
 },meadow)
 const probe=pts=>page.evaluate(pts=>pts.map(([x,z])=>window.quanzhou.isWalkable(x,z)),pts)
 await wait(8)
 for(const spot of towns.values()){
  const {x,z,zone,town}=spot,points=probes(x,z)
  const ok=await page.evaluate(([x,z,h])=>window.quanzhou.terrain.viewSite(x,z,h,17),[x,z,meadow?3:26])
  assert.ok(ok,town)
  await wait(22)
  let status=await measure()
  if(!status.districts.types[zone]||!status.active||status.neighborhood?.queued){await wait(28);status=await measure()}
  if(neighborhoods)assert.ok(status.neighborhood,'missing neighbourhood layer')
  if(meadow){
   if(status.meadow.pending){
    await page.waitForFunction(()=>window.city().userData.meadow.pending===0,null,{timeout:30000})
    status=await measure()
   }
   assert.equal(status.meadow.pending,0,town)
   assert.ok(status.meadow.active<=110,town)
  }
  if(trees){
   await page.waitForFunction(()=>{
    const {arbor,neighborhoods,buildingStream}=window.city().userData
    return !arbor.pending&&!neighborhoods.queued&&!buildingStream.queued
   },null,{timeout:30000})
   status=await measure()
   const a=status.arbor
   assert.ok(a&&a.full<=12&&a.full+a.medium<=50&&a.active<=192,town)
   assert.equal(a.full+a.medium+a.simple,a.active,town)
   assert.equal(a.created-a.released,a.registered,town)
  }
  const row={...spot,...status,checks:points.length}
  report.towns.push(row)
  const on=await probe(points)
  // Sample intersections of ground furniture with the foot solver. Terrain
  // and the original buildings stay loaded while the detail layer is off.
  const grid=[]
  if(meadow||status.districts.props>0&&report.towns.length%5===0)
   for(let i=-45;i<=45;i++)for(let j=-45;j<=45;j++)grid.push([x+i*.68,z+j*.68])
  const before=await probe(grid)
  const toggle=()=>trees?page.evaluate(()=>document.querySelector('[data-layer="trees"]').click()):meadow?page.evaluate(()=>document.querySelector('[data-layer="meadow"]').click()):page.keyboard.press('Backquote')
  await toggle();await wait(3)
  const off=await measure(),was=await probe(points)
  if(trees){
   assert.equal(off.arbor.active,0,town);assert.equal(off.arbor.batches,0,town)
  }else if(meadow){
   assert.equal(off.meadow.active,0,town);assert.equal(off.meadow.meshes,0,town)
  }else{
   assert.ok(!off.districts.props&&!off.districts.panels&&!off.active,'release '+town)
   if(neighborhoods)assert.ok(!off.neighborhood.active&&off.neighborhood.byType.every(v=>!v),'neighbourhood release '+town)
  }
  if(grid.length){
   const now=await probe(grid)
   if(meadow)assert.equal(now.filter((v,i)=>v!==before[i]).length,0,town+' 植被改变通行')
   row.blocked=now.filter((v,i)=>v&&!before[i]).length
   report.solidsTested+=grid.length;report.removed+=row.blocked
  }
  for(let i=0;i<on.length;i++)if(on[i]!==was[i])report.diffs.push({town,point:points[i],before:was[i],on:on[i]})
  report.samples+=on.length
  await toggle();await wait(3)
  if(report.towns.length%10===0){
   console.log(report.towns.length,town,status.districts.plans,status.districts.panels,report.samples,report.diffs.length)
   await writeFile(resolve(root,'百镇加载与通行.json'),JSON.stringify(report,null,1)+'\n')
  }
  assert.deepEqual(report.errors,[])
 }
 report.unmatched=report.towns.filter(q=>!q.districts.types[q.zone]||!q.active).map(q=>q.town)
 report.withYards=report.towns.filter(q=>q.districts.panels>0).length
 if(neighborhoods){
  report.withNeighborhood=report.towns.filter(q=>q.neighborhood.byType.some(Boolean)).length
  report.withInfill=report.towns.filter(q=>q.neighborhood.byType[1]>0).length
  assert.ok(report.withNeighborhood>0&&report.withInfill>0)
 }
 console.log('loaded',report.towns.length,'unmatched',report.unmatched,'with panels',report.withYards,'probes',report.samples,'changed',report.diffs.length,'removed',report.removed)
 assert.equal(report.diffs.length,0)
 assert.deepEqual(report.unmatched,[])
 if(meadow){
  if(trees){
   report.withTrees=report.towns.filter(q=>q.arbor.active>0).length
   report.peakTrees=Math.max(...report.towns.map(q=>q.arbor.active))
   report.sources=[...new Set(report.towns.flatMap(q=>Object.keys(q.arbor.bySource)))]
   report.forms=[...new Set(report.towns.flatMap(q=>Object.keys(q.arbor.forms)))]
   console.log('Tree samples',report.withTrees,'peak',report.peakTrees,report.sources,report.forms)
   assert.ok(report.withTrees>0)
  }
  report.withGrass=report.towns.filter(q=>q.meadow.counts.sward>0).length
  console.log('Grass sites',report.withGrass,'ground probes',report.solidsTested)
  assert.ok(report.withGrass>0);assert.equal(report.removed,0)
 }else assert.ok(report.removed>0)
}finally{
 await writeFile(resolve(root,'百镇加载与通行.json'),JSON.stringify(report,null,1)+'\n')
 await browser.close()
}
