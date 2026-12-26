import {game,fixTrial,trialDir} from '../../tools/footage-candidate.mjs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {verifyJourneys} from './journeys.mjs'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const offline=process.argv.includes('--offline'),name=(fixTrial?trialDir+'/':'tests/integration/')+(offline?'offline-':'')+'ferry'
const server=offline?null:await createServer({server:{host:'127.0.0.1',port:5196,strictPort:true,hmr:false,watch:null}})
let browser
const report={offline,errors:[],tests:[]}
try{
 await server?.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline,viewport:{width:1366,height:800}})
 p.on('pageerror',e=>{console.error(e);report.errors.push(String(e))})
 if(offline)p.on('request',r=>{if(/^https?:/i.test(r.url()))report.errors.push(r.url())})
 await p.goto((offline?pathToFileURL(resolve(game)).href:'http://127.0.0.1:5196/')+'#west',{waitUntil:'commit'})
 await p.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:90000})
 const key=k=>p.keyboard.press(k),click=id=>p.locator('#'+id).click({timeout:10000})
 const snap=async id=>p.screenshot({path:name+'-'+id+'.jpg',quality:90})
 const phase=state=>p.waitForFunction(state=>window.quanzhou.ferry?.phase===state,state,{timeout:65000})
 const focus=async id=>{
  await key('m');await p.locator('#explorer[open]').waitFor()
  assert.ok(await p.evaluate(id=>window.quanzhouMap.focus(id),id),'unknown POI '+id)
 }
 report.journeys=await verifyJourneys(p)
 const routes=await p.evaluate(()=>window.quanzhou.ferryRoutes)
 assert.equal(routes.length,2)
 assert.equal(routes.flatMap(r=>r.streetIds).length,5)
 for(const [i,r] of routes.entries()){
  const test={id:r.id}
  report.tests.push(test)
  if(i)await p.setViewportSize({width:1280,height:800})
  // The dock card is used only to arrange the boarding test. The independent
  // routing tests must prove the walks from the original clock-tower origin.
  await focus('dock:'+r.id+':0')
  await p.locator('#explorer [data-action="walk"]').click()
  await p.locator('#ferryBoard').waitFor({timeout:5000})
  test.start=await p.evaluate(()=>{const s=window.quanzhou.state;return [s.x,s.z]})
  assert.ok(Math.hypot(test.start[0]-r.main[0],test.start[1]-r.main[1])<.01)
  test.dock=await p.evaluate(r=>{
   const q=window.quanzhou,s=q.state,[x,z]=r.water[0]
   const bearing=Math.atan2(x-s.x,z-s.z)
   const ship=q.inspectGround(x,z).some(h=>h.kind==='ferry'&&h.flags.ferryId===r.id)
   const dock=q.inspectGround((s.x*2+x)/3,(s.z*2+z)/3).some(h=>h.kind==='dock'&&h.flags.ferryId===r.id)
   return {ship,dock,yawError:Math.abs(Math.atan2(Math.sin(s.yaw-bearing),Math.cos(s.yaw-bearing)))}
  },r)
  assert.ok(test.dock.ship&&test.dock.dock&&test.dock.yawError<.001,JSON.stringify(test.dock))
  assert.equal(await p.locator('#location-name').textContent(),r.name+' · 大陆侧')
  await snap(r.id+'-dock')
  await focus(r.streetIds[0])
  await p.locator('#explorer [data-action="route"]').click()
  test.planned=await p.evaluate(()=>{const route=window.quanzhou.state.live.route;return {ok:route.ok,reason:route.reason,distance:route.distance,walk:route.path.length,ferry:route.ferries?.[0]?.id,after:route.ferries?.[0]?.after?.length}})
  console.log('planned',r.id,test.planned)
  await snap(r.id+'-route')
  await key('Escape')
  await p.evaluate(()=>{
   const trace=window.ferryTrack=[]
   const sample=()=>{
    if(trace!==window.ferryTrack)return
    const trip=window.quanzhou.ferry
    if(trip)window.ferryTrack.push([trip.x,trip.z,trip.progress,trip.phase,trip.reverse,trip.height,trip.vessel])
    if(trace===window.ferryTrack&&trace.length<30000)requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  })
  if(i)await click('ferryBoard');else await key('b')
  await phase('boarding');await phase('sailing')
  await snap(r.id+'-at-sea')
  if(!i){
   await key('Space');await key('Space')
   await p.waitForFunction(()=>window.quanzhou.ferry.progress>.035)
   await click('ferryReturn');await phase('turning');await phase('sailing')
   assert.ok(await p.evaluate(()=>window.quanzhou.ferry.reverse))
   await key('r');await phase('turning');await phase('sailing')
  }
  await click('ferryMap')
  await p.locator('#explorer[open]').waitFor()
  const paused=await p.evaluate(()=>window.quanzhou.ferry)
  await p.waitForTimeout(400)
  assert.deepEqual(await p.evaluate(()=>window.quanzhou.ferry),paused)
  await snap(r.id+'-map')
  await key('Escape')
  await key('v');await key('g');await key('w')
  assert.ok(await p.evaluate(()=>{const s=window.quanzhou.state;return !s.air&&!s.god&&s.ferry&&s.x===s.live.x&&s.z===s.live.z&&s.live.ferry?.id===s.ferry.id}))
  for(let n=0;n<3&&await p.evaluate(()=>window.quanzhou.ferry.rate<60);n++)await click('ferryRate')
  await phase('arrived')
  await snap(r.id+'-arrived')
  await click('ferryLeave')
  await p.waitForFunction(()=>!window.quanzhou.ferry)
  test.landing=await p.evaluate(()=>{const q=window.quanzhou,s=q.state;return {x:s.x,z:s.z,ok:q.isWalkable(s.x,s.z),nav:s.navOk,steps:s.live.route?.path.length,transfers:s.live.route?.ferries?.length??0,waypoint:s.waypoint?.id}})
  console.log('landed',test.landing)
  assert.ok(test.landing.ok&&Math.hypot(test.landing.x-r.island[0],test.landing.z-r.island[1])<.01)
  await p.waitForFunction(name=>document.querySelector('#location-name').textContent===name,r.name+' · 岛侧')
  await snap(r.id+'-landing')
  const track=await p.evaluate(()=>{const t=window.ferryTrack;window.ferryTrack=null;return t})
  test.samples=track.length
  const sailing=track.filter(row=>row[3]==='sailing')
  test.sailingSamples=sailing.length
  assert.ok(sailing.length>15)
  const length=r.water.slice(1).reduce((sum,b,i)=>sum+Math.hypot(b[0]-r.water[i][0],b[1]-r.water[i][1]),0)
  const position=([x,z,progress,,reverse])=>{
   let left=length*(reverse?1-progress:progress)
   for(let i=1;i<r.water.length;i++){
    const [a,b]=r.water[i-1],[c,d]=r.water[i]
    const span=Math.hypot(c-a,d-b)
    if(left<=span+.000001)return Math.hypot(x-a-(c-a)*left/span,z-b-(d-b)*left/span)
    left-=span
   }
   return Infinity
  }
  test.maxRouteError=Math.max(...sailing.map(position))
  assert.ok(test.maxRouteError<.001)
  for(let j=1;j<track.length;j++){
   const [x,z]=track[j],[u,v]=track[j-1]
   assert.ok(Math.hypot(x-u,z-v)<=length/9*.125+.01,'non-continuous motion')
  }
  assert.ok(sailing.every(([x,z,,,,y,vessel])=>Math.hypot(x-vessel[0],z-vessel[1])<.001&&Math.abs(y-.62)<.001))
  assert.ok(track.some(t=>t[3]==='boarding')&&track.some(t=>t[3]==='leaving'))
  await writeFile(name+'-'+r.id+'-track.json',JSON.stringify(track))
  await key('b');await phase('sailing')
  assert.ok(await p.evaluate(()=>window.quanzhou.ferry.reverse))
  await p.keyboard.down('Shift')
  await phase('arrived')
  await p.keyboard.up('Shift')
  await key('b');await p.waitForFunction(()=>!window.quanzhou.ferry)
  const end=await p.evaluate(()=>{const s=window.quanzhou.state;return [s.x,s.z]})
  test.returnError=Math.hypot(end[0]-r.main[0],end[1]-r.main[1])
  assert.ok(test.returnError<.01)
 }
 assert.ok(report.tests.every(t=>t.planned.ok&&t.planned.ferry===t.id&&t.landing.nav&&t.landing.transfers===0))
 for(const id of ['base-lot:1542','base-lot:1543']){
  await focus(id)
  await p.locator('#explorer [data-action="walk"]').click()
  await p.waitForFunction(name=>document.querySelector('#location-name').textContent===name,'底图楼 · '+id.slice(9),{timeout:5000})
  await snap('door-'+id.slice(9))
 }
 assert.deepEqual(report.errors,[])
 console.log('Ferry boarding, travel, map pause, navigation and return PASS')
}finally{
 await writeFile(name+'.json',JSON.stringify(report,null,2))
 await browser?.close();await server?.close()
}
