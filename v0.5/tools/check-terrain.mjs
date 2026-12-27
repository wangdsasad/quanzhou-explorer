// npm run test:terrain -- [--web] [--full] [--survey] [--out=directory]
// Uses the built application, including its authored walls, floor and locomotion.
import {chromium} from 'playwright'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {terrainStatus} from './terrain-gate.mjs'

const args=process.argv.slice(2),web=args.includes('--web'),full=args.includes('--full')
const out=args.find(s=>s.startsWith('--out='))?.slice(6)
const name=web?'web':'offline'
const file=resolve('../网上泉州·百镇漫游.html')
const base=web?'http://127.0.0.1:18891/':pathToFileURL(file).href
if(out)await mkdir(out,{recursive:true})
assert.equal(terrainStatus(),'')
const towns=JSON.parse(await readFile('src/roadRouterTowns.json','utf8'))
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true})
const report={name,full},errors=[]
async function save(){
 if(out)await writeFile(join(out,name+(full?'-full':'')+'.json'),JSON.stringify({...report,errors},null,2))
}
// Sample only the base relief on street axes. Wall checks and level-aware
// movement are separate. Keep the original coastline routes as regressions.
function surveyStreets(){
 // v0.5 corridors intersecting the two original gaps east of 119°E.
 const eastern=new Set(['5bb507979489a2cb','75133290cfa54b78','56a10c02fcd57f57','5c6ac404c47f3d3a',
  '938c12b739ce9dc6','ca615411dca0602e','d181427796129b44','e6b48ccc377af340'].map(s=>'q5-c-'+s))
 const q=window.quanzhou,streetIds=q.streetIds,bad=[],groups={},coast=[],h=q.terrain.at
 let maxStep=0,freq=0,samples=0,min=Infinity,max=-Infinity,steep=0,vertical=0,length=0
 for(const id of streetIds){
  const c=q.getStreet(id)
  if(!c||!Array.isArray(c.points))throw Error(id)
  const town=c.town,key=c.district+'/'+town,g=groups[key]??={roads:0,length:0,max:0,steep:0,above500:0,over54cm:0}
  const [[a,b]]=c.points
  let prev=h(a,b),low=prev,high=prev,peak=0,pitch=0,at=null,dl=0,n=0
  if(!Number.isFinite(prev))throw Error(id)
  for(let i=1;i<c.points.length;i++){
   const [x,z]=c.points[i-1],[u,v]=c.points[i],l=Math.hypot(u-x,v-z),count=Math.ceil(l/.2)
   if(l===0)continue
   dl+=l
   for(let j=1;j<=count;j++){
     const X=x+(u-x)*j/count,Z=z+(v-z)*j/count,y=h(X,Z)
     if(!Number.isFinite(y))throw Error(id)
     high=Math.max(high,y);low=Math.min(low,y)
     const delta=Math.abs(y-prev);prev=y
     if(delta>peak){peak=delta;at=[X,Z]}
     if(l>.1)pitch=Math.max(pitch,delta*count/l)
     n++
   }
  }
  samples+=n;length+=dl
  const landing=q.streetLanding(id),ground=q.floorAt(landing.x,landing.z)
  if(ground>500){g.above500++;freq++}
  g.roads++;g.max=Math.max(g.max,peak);g.length+=dl;maxStep=Math.max(maxStep,peak);min=Math.min(min,low);max=Math.max(max,high)
  if(peak>.54){vertical++;g.over54cm++}
  // 35% is a review threshold, not a rule for access or road construction.
  if(pitch>.35){steep++;g.steep++}
  const val={id,town,name:c.name,type:c.highway,n,dl,low,high,peak,at,pitch,ground}
  if(pitch>.35||peak>.54)bad.push(val)
  if(eastern.has(id))coast.push({...val,up:q.inspectPath(c.points,.2),down:q.inspectPath(c.points.slice().reverse(),.2)})
 }
 bad.sort((a,b)=>b.peak-a.peak)
 return {summary:{streets:streetIds.length,maxStep,samples,min,max,length,steep,vertical,highLandings:freq},coast,groups,bad}
}

async function run(on){
 const started=Date.now()
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:!web})
 page.setDefaultTimeout(120000)
 page.on('pageerror',error=>errors.push(String(error)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,512))})
 if(web)await page.route(base+'**',route=>{
  const path=new URL(route.request().url()).pathname
  if(!/^\/(assets\/[\w.-]+|region.json|west.json)?$/.test(path))return route.abort()
  return route.fulfill({path:resolve('dist',path==='/'?'index.html':path.slice(1))})
 })
 await page.goto(base+'?terrainTest=1&terrain='+Number(on)+'#west',{waitUntil:'commit'})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading'))
 const r=report[on?'terrain':'flat']={loadMs:Date.now()-started}
 r.model=await page.evaluate(()=>{
  const q=window.quanzhou,t=q.terrain
  return {enabled:t.enabled,cells:t.cells,fingerprint:t.fingerprint,seams:t.seams?.(),...q.worldSummary}
 })
 console.log(name,on?'3D':'flat',r.loadMs,'ms',r.model.cells,'tiles')
 assert.equal(r.model.enabled,on)
 if(on){
  assert.equal(r.model.cells,JSON.parse(await readFile('src/terrain/height.json','utf8')).cells)
  assert.ok(r.model.seams.worst<.001,JSON.stringify(r.model.seams))
 }
 r.towns=await page.evaluate(towns=>{
  const q=window.quanzhou,a=[]
  for(const [name,id] of Object.entries(towns)){
   const p=q.streetLanding(id)
   if(!p){a.push({name,id,ok:false});continue}
   const h=q.floorAt(p.x,p.z)
   a.push({name,id,x:p.x,z:p.z,ok:Number.isFinite(h)&&q.isWalkable(p.x,p.z),h})
  }
  return a
 },towns)
 r.ferries=await page.evaluate(()=>{
  const q=window.quanzhou
  return q.ferryRoutes.map(v=>({id:v.id,ports:[v.main,v.island].map(([x,z])=>[q.terrain.at(x,z),q.floorAt(x,z)]),
   peak:Math.max(...v.water.map(([x,z])=>Math.abs(q.terrain.at(x,z))))}))
 })
 r.decks=await page.evaluate(()=>{
  const q=window.quanzhou
  return q.layers.map(d=>{
   let peak=0,error=0
   for(let i=1;i<d.deck.length;i++){
    const [x,z]=d.deck[i-1],[u,v]=d.deck[i],n=Math.ceil(Math.hypot(u-x,v-z)/.2)
    let prior
    for(let j=0;j<=n;j++){
     const t=j/n,a=x+(u-x)*t,b=z+(v-z)*t,h=d.heights[i-1]*(1-t)+d.heights[i]*t
     const level=q.layerFloorAt(a,b,h)
     error=Math.max(error,Math.abs((level??-100)-h))
     const y=h+q.terrain.at(a,b)
     if(j)peak=Math.max(peak,Math.abs(prior-y))
     prior=y
    }
   }
   return {id:d.id,peak,error}
  })
 })
 console.log('towns',r.towns.filter(p=>p.ok).length,'decks',r.decks.length,'ferries',r.ferries.length)
 if(full){
  // Both passes start from the same load state, before any camera teleport.
  r.streets=await page.evaluate(()=>{
   const q=window.quanzhou,failed=[],ids=q.streetIds
   let min=Infinity,max=-Infinity
   for(const id of ids){
    const p=q.streetLanding(id)
    if(!p||!q.isWalkable(p.x,p.z)||!Number.isFinite(q.floorAt(p.x,p.z))){failed.push(id);continue}
    const h=q.floorAt(p.x,p.z)
    min=Math.min(min,h);max=Math.max(max,h)
   }
   return {total:ids.length,failed,min,max}
  })
  console.log('street landings',r.streets.total,'failed',r.streets.failed.length)
  await save()
  r.doors=await page.evaluate(()=>{
   const q=window.quanzhou,failed=[],links=q.buildingLinks
   let samples=0
   for(const {id,path} of links){
    for(const d of [1,-1]){
     const result=q.inspectPath(d===1?path:path.slice().reverse(),.2)
     samples+=result.samples
     if(!result.ok)failed.push({id,d,reason:result.reason,point:result.point})
    }
   }
   return {total:links.length*2,failed,samples}
  })
  console.log('entrances',r.doors.total,'failed',r.doors.failed.length)
  await save()
 }
 if(on){
  if(args.includes('--survey')){
   const audit=await page.evaluate(surveyStreets)
   console.log('centreline survey',audit.summary)
   if(out)await writeFile(join(out,name+'-survey.json'),JSON.stringify(audit,null,2))
   assert.equal(audit.summary.vertical,0)
   assert.ok(audit.coast.every(v=>v.up.ok&&v.down.ok))
  }
  r.route=await page.evaluate(()=>{
   const q=window.quanzhou,t=q.terrain,path=t.path.map(([x,z])=>[x,z])
   const checks=[q.inspectPath(path),q.inspectPath(path.slice().reverse())],runs=[]
   for(const d of [1,-1]){
    t.walkRidge(d===1?0:t.breaks.at(-1),d)
    const start=q.motion.y,end=t.advance(140000)
    runs.push({start,...end,d,gain:end.floor-start})
   }
   return {checks,runs}
  })
  console.log('Qingyuan',r.route.runs.map(v=>[v.s,v.gain]))
  assert.ok(r.route.checks.every(v=>v.ok)&&r.route.runs.every(v=>!v.dir&&v.d*v.gain>28&&v.peak<.54&&v.drift<.8))
  await page.keyboard.press('l')
  await page.locator('#terrainPanel[open]').waitFor()
  await page.locator('#terrainPanel [data-start]').click()
  await page.waitForFunction(()=>window.quanzhou.terrain.direction===1&&window.quanzhou.motion.velocity>.3)
  await page.keyboard.press('w')
  assert.equal(await page.evaluate(()=>window.quanzhou.terrain.direction),0)
  r.contact=await page.evaluate(()=>{
   const q=window.quanzhou,{x,z,y}=q.motion,hits=q.inspectGround(x,z)
   return {x,z,y,pavement:hits.filter(h=>h.kind==='road').map(h=>h.y-y),land:hits.find(h=>h.name.startsWith('地表 '))?.y-y}
  })
  assert.ok(Math.abs(r.contact.land+.073)<.005&&r.contact.pavement.some(d=>Math.abs(d)<.035))
  const high=r.towns.filter(v=>v.ok).sort((a,b)=>b.h-a.h)[0]
  await page.evaluate(id=>window.quanzhou.walkStreet(id),high.id)
  await page.waitForFunction(()=>window.quanzhou.state.floor>400&&window.quanzhou.terrain.eye[1]>.2)
  await page.keyboard.press('v')
  await page.waitForFunction(()=>window.quanzhou.state.god&&window.quanzhou.terrain.eye[1]>30)
  const clearance=await page.evaluate(()=>window.quanzhou.terrain.eye[1])
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>!window.quanzhou.state.god)
  r.flight=await page.evaluate(()=>{const q=window.quanzhou,{x,z,y}=q.motion;return {x,z,y,ground:q.floorAt(x,z)}})
  r.flight.clearance=clearance
  assert.ok(Math.abs(r.flight.ground-r.flight.y)<.01&&r.flight.y>400)
 }
 r.elapsedMs=Date.now()-started
 await save()
 await page.close()
}
try{
 await run(false)
 await run(true)
 const {terrain:t,flat:f}=report
 const diff=(base,next,key)=>{
  const original=new Set(base.map(key))
  return next.filter(v=>!original.has(key(v)))
 }
 report.newFailures={
  towns:t.towns.filter((p,i)=>!p.ok&&f.towns[i].ok),
  layers:t.decks.filter((p,i)=>p.peak>.54&&f.decks[i].peak<=.54||p.error>f.decks[i].error+.001),
  ferries:t.ferries.filter(v=>v.peak>.01||v.ports.some(h=>Math.abs(h[0])>.01))
 }
 if(full){
  report.newFailures.streets=diff(f.streets.failed,t.streets.failed,id=>id)
  report.newFailures.doors=diff(f.doors.failed,t.doors.failed,p=>p.id+' '+p.d)
 }
 console.log('new failures',Object.entries(report.newFailures).map(([k,v])=>[k,v.length]))
 assert.ok(Object.values(report.newFailures).every(v=>!v.length))
 assert.deepEqual(errors,[])
 console.log('PASS',name)
}finally{await save();await browser.close()}
