// Drive actual offline Chrome frames. No substitute renderer or accelerated game clock.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {cityViews} from './audit-mobility.mjs'

const before=process.argv.includes('--before')
const urban=process.argv.includes('--city-signals'),west=urban&&process.argv.includes('--west')
const file=process.env.QZ_TEST_APP||resolve(process.env.QZ_OFFLINE_PREVIEW||(west?'tests/integration':'..'),west?'west100-v05.html':'网上泉州·百镇漫游.html')
const folder=urban?resolve('验收/市区信号灯',west?'西街样板':'百镇'):resolve('验收/交通三四期',before?'改造前':'改造后')
const places=urban?cityViews.map(([name,x,z,u,v])=>[name,x,z,0,0,0,8,[u,v]]):
 [['建设南路',21390.61,-13443.65,.975,.222,6],['金淘镇省道',-23675.96,-22605.75,.288,-.958,8],['中兴街',32420.20,-23666.4,-.063,-.998,6]]
await mkdir(folder,{recursive:true})
const hash=createHash('sha256')
for await(const data of createReadStream(file))hash.update(data)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist']})
const viewport={width:1120,height:700}
const report={browser:browser.version(),viewport,sha256:hash.digest('hex'),sites:[],errors:[]}
try{
 const page=await browser.newPage({offline:true,viewport})
 const wait=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
 page.on('pageerror',e=>report.errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))report.errors.push(m.text().slice(0,300))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  let seed=47087
  window.resetTripSeed=()=>{seed=47087}
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.stream=()=>scenes.find(s=>s.userData.worldStreetStream)?.userData.worldStreetStream
 })
 await page.goto(pathToFileURL(resolve(file)).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:120000})
 await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
 report.graphics=await page.evaluate(()=>{
  const gl=document.getElementById('world').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return gl.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
 })
 if(urban)report.terrain=await page.evaluate(()=>window.quanzhou.terrain.enabled)
 if(!urban&&!before&&!process.argv.includes('--benchmark')){
  for(const h of [8,12,23.5]){
   places.push(['金淘商街-'+h,-23675.96,-22605.75,.288,-.958,8,h],['香蜜湖路-'+h,22609.26,-27991.76,.996,.085,6,h])
  }
  places.push(['双幅路',-4486.27,15454.16,0,0,13,8,[-4510.43,15426.65]],
   ['双进口匝道合流',10383.57,-11383.59,0,0,9,8,[10393.57,-11373.59]],
   ['体育街信号口',6468.6,-1536.7,0,0,9,8,[6447.74,-1545.45]])
 }
 for(const [name,ox,oz,a,b,w,h,anchor] of places){
  const signal=urban||name.includes('信号')
  const watchCycle=signal&&(!urban||!west&&name==='西湖街与新华路')
  const [x,z]=anchor??[ox+a*13-b*(w/2+.9),oz+b*13+a*(w/2+.9)],yaw=Math.atan2(ox-x,oz-z)
  const site=await page.evaluate(([x,z])=>{
   const q=window.quanzhou
   for(let i=0;i<6&&Math.abs(q.state.hour-15.5)>.025;i++)document.getElementById('time').click()
   return q.terrain.viewSite(x-5,z-5,9,5)
  },[x,z])
  assert.ok(site)
  await wait(3)
  assert.equal(await page.evaluate(()=>window.quanzhou.traffic.vehicles.length),0)
  if(h)await page.evaluate(h=>{window.resetTripSeed();window.quanzhou.terrain.setHour(h)},h)
  await page.keyboard.press('Enter')
  await wait(4)
  const [u,v,d]=await page.evaluate(()=>window.quanzhou.state.camDirection)
  const da=Math.atan2(u,d)-yaw,dx=Math.round(Math.atan2(Math.sin(da),Math.cos(da))/.0041)
  const dy=Math.round((Math.asin(v)+(signal?.02:.14))/.0034)
  const cx=560-Math.round(dx/2),cy=350-Math.round(dy/2)
  await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+dx,cy+dy);await page.mouse.up()
  await wait(10)
  await page.waitForFunction(west=>west&&!window.stream()||window.stream()?.pending===0,west,{timeout:60000})
  const info=()=>page.evaluate(()=>{
   const q=window.quanzhou,{x,z,god,cam,camDirection,hour,draw,tris}=q.state
   const {network,low,cars,bikes,sidewalk,town}=q.traffic
   return {x,z,cam,camDirection,god,hour,draw,tris,town,network,cars,bikes,low,sidewalk,people:q.crowd.count,visits:q.crowd.visits}
  })
  const start=await info()
  assert.ok(!start.god&&(urban||start.town)&&start.draw&&start.tris>1000&&Math.hypot(start.x-x,start.z-z)<5,name+' 落点')
  // At the West Street shopfront the chase camera is against a wall.
  // Use the game's own photo mode for a clear view of the lights.
  if(urban&&!start.town){await page.keyboard.press('p');await wait(4)}
  await page.screenshot({path:resolve(folder,name+'.jpg'),quality:93})
  if(urban&&!start.town){await page.keyboard.press('p');await wait(4)}
  const stats=await page.evaluate(async short=>{
   const delta=[],q=window.quanzhou
   let last=await new Promise(requestAnimationFrame),maxActors=0,onWalk=0,queued=0,walking=0
   let cars=0,bikes=0,people=0,withGoal=0
   const turns=new Set(),requests=new Set()
   for(let i=0;i<(short?220:420);i++){
    const ts=await new Promise(requestAnimationFrame)
    delta.push(ts-last);last=ts
    const t=q.traffic,c=q.crowd
    cars+=t.cars;bikes+=t.bikes;people+=c.count
    withGoal+=c.people.filter(a=>a.destination).length
    maxActors=Math.max(t.vehicles.length,maxActors)
    onWalk=Math.max(onWalk,t.sidewalk)
    queued=Math.max(queued,t.network?.queued??0)
    walking=Math.max(walking,t.network?.walking??0)
    for(const a of t.vehicles)if(a.turn==='right'||a.turn==='left')turns.add(a.id)
    for(const a of c.people)if(a.permit)requests.add(a.id)
   }
   delta.sort((a,b)=>a-b)
   const quantile=p=>+delta[Math.ceil(p*delta.length)-1].toFixed(2)
   const mean=n=>+(n/delta.length).toFixed(2)
   return {cars:mean(cars),riders:mean(bikes),people:mean(people),withGoal:mean(withGoal),frames:delta.length,medianMs:quantile(.5),p95Ms:quantile(.95),maxActors,onWalk,queued,walking,
    turningVehicles:turns.size,crossingPeople:requests.size}
  },!!h)
  const end=await info()
  const row={name,start,stats,end}
  report.sites.push(row)
  console.log(name,stats.medianMs,stats.p95Ms,stats.cars,stats.riders,stats.people,stats.withGoal,end.network?.goals,end.network?.lights?.length)
  assert.ok(stats.maxActors<=(urban&&!start.town?28:14)&&(urban&&!start.town||!stats.onWalk))
  if(urban){
   const zone=Math.round(ox*100)+','+Math.round(oz*100)
   const heads=end.network.lights
   assert.ok(heads.every(l=>l.zone===zone&&l.state),name+' 信号范围')
   assert.ok(heads.some(l=>l.foot)&&heads.filter(l=>!l.foot).length>=2,name+' 车行及步行灯具')
   assert.equal(new Set(heads.map(l=>l.axis)).size,2,name+' 信号方向')
  }
  if(h)assert.ok(Math.abs(start.hour-h)<.2)
  if(anchor&&!signal){
   const field=name==='双幅路'?'paired':'merges'
   for(let k=0;k<16;k++){
    const q=await info()
    if(q.network[field]>0){row.transit=q.network;break}
    await wait(60)
   }
   console.log(name,field,row.transit?.[field],end.network.fast,end.network.merge)
  }
  if(!before&&!h){
   const layout=q=>[q.routeCount,q.walkCount,q.crossings,q.revision]
   await page.keyboard.press('Backquote');await wait(3)
   assert.equal(await page.evaluate(()=>window.stream().loaded),0)
   assert.deepEqual(layout((await info()).network),layout(end.network))
   await page.keyboard.press('Backquote');await wait(6)
   await page.waitForFunction(()=>window.stream().pending===0,null,{timeout:60000})
   assert.deepEqual(layout((await info()).network),layout(end.network))
   row.qualityStable=true
  }
  if(watchCycle){
   const watch=row.watch={states:[],peak:0,stopped:0,frames:0}
   const at=start.network.seconds
   const states=new Set()
   for(let k=0;k<1200;k++){
    const live=await page.evaluate(async()=>{
     for(let i=0;i<6;i++)await new Promise(requestAnimationFrame)
     const q=window.quanzhou,t=q.traffic,n=t.network
     const face=n.lights.find(l=>!l.foot&&l.road===1910)??n.lights.find(l=>!l.foot)
     return {time:n.seconds,axis:face?.road,state:face?.state,count:t.vehicles.length,stops:t.vehicles.filter(v=>v.waiting===face?.zone&&v.speed<.22).length,
      passes:n.signalPasses,walked:n.signalWalks,holds:n.signalWaits}
    })
    watch.frames+=6;watch.peak=Math.max(watch.peak,live.count)
    if(live.stops)watch.stopped++
    if(!states.has(live.state)){
     states.add(live.state);watch.states.push(live)
     await page.screenshot({path:resolve(folder,name+'-'+live.state+'.jpg'),quality:93})
     console.log(live)
    }
    watch.end=live
    if(!live.state||live.time-at>=55)break
   }
   console.log(watch.end)
  }
  await writeFile(resolve(folder,'实测.json'),JSON.stringify(report,null,2)+'\n')
  assert.deepEqual(report.errors,[])
  if(anchor&&!signal)assert.ok(row.transit)
  if(watchCycle){
   assert.equal(row.watch.states.length,3)
   assert.ok(row.watch.end.holds&&row.watch.end.passes&&row.watch.stopped&&row.watch.peak<=14)
  }
 }
 if(urban){
  // Leave the last junction and check that no faces linger at the clock tower.
  await page.evaluate(()=>window.quanzhou.terrain.viewSite(0,15,9,5))
  await wait(3);await page.keyboard.press('Enter');await wait(10)
  report.tower=await page.evaluate(()=>{
   const q=window.quanzhou
   return {x:q.state.x,z:q.state.z,god:q.state.god,lights:q.traffic.network.lights.length}
  })
  assert.ok(!report.tower.god&&Math.hypot(report.tower.x,report.tower.z)<35&&!report.tower.lights)
  assert.deepEqual(report.errors,[])
  await writeFile(resolve(folder,'实测.json'),JSON.stringify(report,null,2)+'\n')
 }
 if(!urban&&!before&&!process.argv.includes('--benchmark')){
  const site=(label,h)=>report.sites.find(q=>q.name===label+'-'+h).stats
  for(const label of ['金淘商街','香蜜湖路']){
   const a=site(label,8),b=site(label,12),c=site(label,23.5)
   assert.ok(a.cars>b.cars&&b.riders>a.riders&&c.cars+c.riders<b.cars+b.riders&&a.withGoal+b.withGoal>0)
  }
 }
}finally{await browser.close()}
