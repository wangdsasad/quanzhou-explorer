// npm run test:terrain -- [--web] [--full] [--survey] [--axes] [--out=directory]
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
const file=resolve(process.env.QZ_TEST_APP||'../网上泉州·百镇漫游.html')
const review=args.includes('--review')
if(review)assert.ok(out&&full&&args.includes('--survey'),'--review requires --full --survey --out=<directory>')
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
  if(args.includes('--axes')){
   // A street axis may cross mapped walls or water. Compare the same
   // directions in the unmodified mode before attributing a block to relief.
   r.axes=await page.evaluate(()=>{
    const q=window.quanzhou,ids=q.streetIds,failed=[]
    let samples=0
    for(const id of ids){
     const points=q.getStreet(id).points
     for(const d of [1,-1]){
      const result=q.inspectPath(d===1?points:points.slice().reverse(),.2)
      samples+=result.samples
      if(!result.ok)failed.push({id,d,reason:result.reason,point:result.point,distance:result.distance})
     }
    }
    return {total:ids.length*2,samples,failed}
   })
   console.log('centreline contacts',r.axes.total,'blocked',r.axes.failed.length,'samples',r.axes.samples)
   await save()
  }
 }
 if(on){
  if(args.includes('--survey')){
   const audit=await page.evaluate(surveyStreets)
   console.log('centreline survey',audit.summary)
   if(out)await writeFile(join(out,name+'-survey.json'),JSON.stringify(audit,null,2))
   assert.equal(audit.summary.vertical,0)
   assert.deepEqual(audit.bad.filter(c=>!['footway','path','steps'].includes(c.type)).map(c=>c.id),[],'Check road and footway junctions')
   assert.ok(audit.coast.every(v=>v.up.ok&&v.down.ok))
   if(review){
    const {reviewRoads}=await import('./terrain-road-review.mjs')
    await reviewRoads(page,out)
    const original=JSON.parse(await readFile('验收/山地地形/七期/交付/web-survey.json','utf8'))
    assert.equal(audit.summary.streets,original.summary.streets)
    assert.equal(audit.summary.samples,original.summary.samples)
    const previous=new Set(original.bad.map(v=>v.id))
    assert.deepEqual(audit.bad.filter(v=>!previous.has(v.id)),[],'New road grade warning')
   }
  }
  r.roads=await page.evaluate(()=>{
   const q=window.quanzhou
   const ids=['q5-c-b3d4d10648d2a637','jn-r2-road-f0ef30e93a537819','q5-c-9694a38fd567f03c',
    'q5-c-a0e834a8e5d46dd1','jn-r2-road-f7d22059fffc51bb']
   // Long and curved stops at Changfu, Wupushan, Xiaocuo and Aofeng.
   ids.push('q5-c-819b0e70a6f23f59','q5-c-717a66e7a96e396e','q5-c-3b336c0bc287623b','q5-c-17502cc38a05252a')
   ids.push('q5-c-11ece6da0b12e155','q5-c-a22778b3cb335a1d','q5-c-bef2540f97838c9d','q5-c-44985753596a3431')
   ids.push('q5-c-29eb82c2c2d28201','q5-c-ac16a9bb06435a94','q5-c-d79abde5e739e768')
   const limits=[.20,.35,.35,.23,.34,.35,.35,.35,.35,.68,.54,.28,.28,.32,.28,.32]
   if(limits.length!==ids.length)throw Error('Missing road grade limit')
   return ids.map((id,i)=>{
    const {points,town}=q.getStreet(id)
    let grade=0
    for(let i=1;i<points.length;i++){
     const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z),n=Math.ceil(len/.2)
     let prev=q.terrain.at(x,z)
     for(let j=1;j<=n;j++){
      const h=q.terrain.at(x+(u-x)*j/n,z+(v-z)*j/n)
      grade=Math.max(grade,Math.abs(h-prev)*n/len);prev=h
     }
    }
    return {town,id,grade,limit:limits[i],up:q.inspectPath(points),down:q.inspectPath(points.slice().reverse())}
   })
  })
  console.log('reviewed roads',r.roads.map(v=>[v.town,(v.grade*100).toFixed(2)]))
  assert.ok(r.roads.every(v=>v.up.ok&&v.down.ok&&v.grade<v.limit),JSON.stringify(r.roads.filter(v=>!v.up.ok||!v.down.ok||v.grade>=v.limit)))
  r.route=await page.evaluate(()=>{
   const q=window.quanzhou,t=q.terrain,path=t.path.map(([x,z])=>[x,z])
   const checks=[q.inspectPath(path),q.inspectPath(path.slice().reverse())],runs=[]
   const peak=t.peak,road=t.path.find(v=>v[2]===t.breaks.at(-2)),roadGap=Math.hypot(road[0]-peak[0],road[1]-peak[1])
   const summitGap=Math.hypot(path.at(-1)[0]-peak[0],path.at(-1)[1]-peak[1])
   const link=t.path.filter(v=>v[2]>=road[2]).map(p=>p.slice(0,2))
   const finalLeg={up:q.inspectPath(link,.05),down:q.inspectPath(link.slice().reverse(),.05),rise:t.at(...peak)-t.at(road[0],road[1]),summitGap}
   for(const d of [1,-1]){
    t.walkRidge(d===1?0:t.breaks.at(-1),d)
    const start=q.motion.y,end=t.advance(330000)
    runs.push({start,...end,d,gain:end.floor-start})
   }
   return {checks,runs,breaks:t.breaks,stepCount:t.stepCount,flights:t.flights.length,roadGap,finalLeg,peakHeight:t.at(...peak)}
  })
  console.log('Qingyuan',r.route.runs.map(v=>[v.s,v.gain]))
  const stops=r.route.breaks
  assert.ok(Math.abs(stops[4]-stops[3]-220)<.001&&Math.abs(stops[7]-stops[3]-1254.73)<.1)
  const completes=trip=>trip.checks.every(v=>v.ok)&&trip.runs.every(v=>
   !v.dir&&v.d*v.gain>400&&v.peak<.54&&v.drift<.8&&Math.abs(v.s-(v.d===1?trip.breaks.at(-1):0))<.1)
  assert.ok(stops.length===13&&stops.at(-2)>4450&&r.route.roadGap>75&&r.route.roadGap<90)
  const leg=r.route.finalLeg
  assert.ok(leg.summitGap<.01&&leg.up.ok&&leg.down.ok&&leg.rise>8&&leg.rise<17&&
   leg.up.distance>=r.route.roadGap&&leg.up.distance<110&&Math.abs(leg.up.distance-(stops.at(-1)-stops.at(-2)))<.01,JSON.stringify(leg))
  assert.ok(Math.abs(r.route.peakHeight-494)<12&&completes(r.route),JSON.stringify(r.route))
  r.statue=await page.evaluate(()=>{
   const q=window.quanzhou,t=q.terrain
   const original=t.path.filter(p=>p[2]>=t.breaks[6])
   t.selectRoute(1)
   const path=t.path.map(([x,z])=>[x,z]),shared=path.slice(-original.length)
   const joined=original.every(([x,z],i)=>x===shared[i][0]&&z===shared[i][1])
   const checks=[q.inspectPath(path),q.inspectPath(path.slice().reverse())],runs=[]
   const [x,z]=path[0]
   for(const d of [1,-1]){
    t.walkRidge(d===1?0:t.breaks.at(-1),d)
    const start=q.motion.y,end=t.advance(340000)
    runs.push({start,...end,d,gain:end.floor-start})
   }
   const delta=Math.abs(t.at(x,z-14)-q.floorAt(x,z))
   return {checks,runs,breaks:t.breaks,joined,x,z,delta}
  })
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  console.log('Laojun',r.statue.runs.map(v=>[v.s,v.gain]))
  assert.ok(r.statue.joined&&r.statue.breaks.length===11&&r.statue.delta<.01&&completes(r.statue),JSON.stringify(r.statue))
  r.statue.paving=await page.evaluate(()=>{
   const q=window.quanzhou,{x,y,z}=q.motion
   return q.inspectGround(x,z).filter(v=>v.parents.some(n=>n.includes('山门步道'))).map(v=>v.y-y)
  })
  assert.ok(r.statue.paving.length&&r.statue.paving.every(v=>Math.abs(v)<.08),JSON.stringify(r.statue.paving))
  await page.evaluate(()=>window.quanzhou.terrain.selectRoute(0))
  assert.ok(r.route.stepCount>0&&r.route.flights>0)
  await page.evaluate(()=>window.quanzhou.terrain.walkRidge(3265,1))
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await page.keyboard.press('w')
  r.steps=await page.evaluate(()=>{
   const q=window.quanzhou,t=q.terrain,tests=[]
   for(const f of t.flights){
    const k=f.levels.findIndex(y=>Number.isFinite(y))
    if(k<0)continue
    const s=(k+.5)*f.pitch,x=f.x+s*f.dx,z=f.z+s*f.dz
    const hit=q.inspectGround(x,z).find(h=>h.name==='清源山 · 踏面')
    tests.push({x,z,h:f.levels[k],floor:q.floorAt(x,z),mesh:hit?.y})
   }
   return tests
  })
  assert.ok(r.steps.length>0&&r.steps.every(p=>Math.abs(p.h-p.floor)<.002&&Math.abs(p.h-p.mesh)<.002))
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
  if(t.axes)report.newFailures.axes=diff(f.axes.failed,t.axes.failed,p=>p.id+' '+p.d+' '+p.reason+' '+p.distance.toFixed(2))
 }
 console.log('new failures',Object.entries(report.newFailures).map(([k,v])=>[k,v.length]))
 assert.ok(Object.values(report.newFailures).every(v=>!v.length))
 if(review){
  // A failure in both modes would escape a relative comparison.
  const old=JSON.parse(await readFile('验收/山地地形/七期/交付/offline-full.json','utf8'))
  for(const mode of ['flat','terrain']){
   const before=old[mode],after=report[mode]
   assert.deepEqual(after.towns.map(v=>[v.id,v.ok]),before.towns.map(v=>[v.id,v.ok]))
   assert.deepEqual(after.decks.map(v=>v.id),before.decks.map(v=>v.id))
   assert.ok(after.decks.every(v=>v.peak<=.54&&v.error<.001))
   assert.deepEqual(after.ferries.map(v=>v.id),before.ferries.map(v=>v.id))
   for(const k of ['streets','doors',...(args.includes('--axes')?['axes']:[])]){
    assert.equal(after[k].total,before[k].total)
    assert.deepEqual(after[k].failed,[],mode+' '+k)
   }
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS',name)
}finally{await save();await browser.close()}
