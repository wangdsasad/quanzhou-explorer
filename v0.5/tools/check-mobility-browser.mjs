// Drive actual offline Chrome frames. No substitute renderer or accelerated game clock.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const before=process.argv.includes('--before')
const file=process.env.QZ_TEST_APP||resolve(process.env.QZ_OFFLINE_PREVIEW||'..','网上泉州·百镇漫游.html')
const folder=resolve('验收/人车交通',before?'改造前':'改造后')
const places=[['建设南路',21390.61,-13443.65,.975,.222,6],['金淘镇省道',-23675.96,-22605.75,.288,-.958,8],['中兴街',32420.20,-23666.4,-.063,-.998,6]]
await mkdir(folder,{recursive:true})
const hash=createHash('sha256')
for await(const data of createReadStream(file))hash.update(data)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist']})
const viewport={width:1120,height:700}
const report={browser:browser.version(),viewport,sha256:hash.digest('hex'),sites:[],errors:[]}
try{
 const page=await browser.newPage({offline:true,viewport})
 let currentName=''
 await page.exposeFunction('captureTurn',()=>page.screenshot({
  path:resolve(folder,currentName+'-右转.jpg'),quality:93
 }).then(()=>true))
 const wait=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
 page.on('pageerror',e=>report.errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))report.errors.push(m.text().slice(0,300))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  let seed=47087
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
 for(const [name,ox,oz,a,b,w] of places){
  currentName=name
  const x=ox+a*13-b*(w/2+.9),z=oz+b*13+a*(w/2+.9),yaw=Math.atan2(ox-x,oz-z)
  const site=await page.evaluate(([x,z])=>{
   const q=window.quanzhou
   for(let i=0;i<6&&Math.abs(q.state.hour-15.5)>.025;i++)document.getElementById('time').click()
   return q.terrain.viewSite(x-5,z-5,9,5)
  },[x,z])
  assert.ok(site)
  await wait(3)
  assert.equal(await page.evaluate(()=>window.quanzhou.traffic.vehicles.length),0)
  await page.keyboard.press('Enter')
  await wait(4)
  const [u,v,d]=await page.evaluate(()=>window.quanzhou.state.camDirection)
  const da=Math.atan2(u,d)-yaw,dx=Math.round(Math.atan2(Math.sin(da),Math.cos(da))/.0041)
  const dy=Math.round((Math.asin(v)+.14)/.0034)
  const cx=560-Math.round(dx/2),cy=350-Math.round(dy/2)
  await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+dx,cy+dy);await page.mouse.up()
  await wait(10)
  await page.waitForFunction(()=>window.stream()?.pending===0,null,{timeout:60000})
  const info=()=>page.evaluate(()=>{
   const q=window.quanzhou,{x,z,god,cam,camDirection,hour,draw,tris}=q.state
   const {network,low,cars,bikes,sidewalk,town}=q.traffic
   return {x,z,cam,camDirection,god,hour,draw,tris,town,network,cars,bikes,low,sidewalk,people:q.crowd.count}
  })
  const start=await info()
  assert.ok(!start.god&&start.town&&start.draw&&start.tris>1000&&Math.hypot(start.x-x,start.z-z)<5)
  await page.screenshot({path:resolve(folder,name+'.jpg'),quality:93})
  const stats=await page.evaluate(async()=>{
   const delta=[],q=window.quanzhou
   let last=await new Promise(requestAnimationFrame),maxActors=0,onWalk=0,queued=0,walking=0
   const turns=new Set(),requests=new Set()
   for(let i=0;i<420;i++){
    const ts=await new Promise(requestAnimationFrame)
    delta.push(ts-last);last=ts
    const t=q.traffic
    maxActors=Math.max(t.vehicles.length,maxActors)
    onWalk=Math.max(onWalk,t.sidewalk)
    queued=Math.max(queued,t.network?.queued??0)
    walking=Math.max(walking,t.network?.walking??0)
    for(const a of t.vehicles)if(a.turn==='right'||a.turn==='left')turns.add(a.id)
    for(const a of q.crowd.people)if(a.permit)requests.add(a.id)
   }
   delta.sort((a,b)=>a-b)
   const quantile=p=>+delta[Math.ceil(p*delta.length)-1].toFixed(2)
   return {frames:delta.length,medianMs:quantile(.5),p95Ms:quantile(.95),maxActors,onWalk,queued,walking,
    turningVehicles:turns.size,crossingPeople:requests.size}
  })
  const end=await info()
  const entry={name,start,stats,end}
  report.sites.push(entry)
  console.log(name,stats,end.network)
  assert.ok(stats.maxActors<=14)
  if(!before){
   assert.equal(stats.onWalk,0)
   assert.ok(start.network.crossings>=1)
   assert.ok(end.network.routeCount&&end.network.walkCount)
   const layout=q=>[q.routeCount,q.walkCount,q.crossings,q.revision]
   await page.keyboard.press('Backquote');await wait(3)
   const low=await info()
   assert.equal(await page.evaluate(()=>window.stream().loaded),0)
   assert.deepEqual(layout(low.network),layout(end.network))
   await page.keyboard.press('Backquote');await wait(6)
   await page.waitForFunction(()=>window.stream().pending===0,null,{timeout:60000})
   assert.deepEqual(layout((await info()).network),layout(end.network))
   entry.qualityStable=true
   await page.screenshot({path:resolve(folder,name+'-通行.jpg'),quality:92})
   if(process.argv.includes('--watch')){
    const duration=name==='建设南路'?60:15
    entry.watch=await page.evaluate(async({duration,ox,oz})=>{
     const key=Math.round(ox*100)+','+Math.round(oz*100)
     const q=window.quanzhou,start=performance.now()
     const atStart=q.traffic.network,turning=new Map(),walkers=new Set()
     let stopped=0,peak=0,frames=0,shot
     while(performance.now()-start<duration*1000){
      await new Promise(requestAnimationFrame)
      frames++
      const {vehicles}=q.traffic
      peak=Math.max(peak,vehicles.length)
      for(const u of vehicles){
       if(u.waiting===key&&u.speed<.2)stopped++
       if(u.zone===key&&u.turn==='right'){
        turning.set(u.id,{id:u.id,road:u.road,kind:u.kind,continued:false})
        if(!shot&&u.kind==='car'&&u.speed>.6&&Math.hypot(u.x-ox,u.z-oz)<7.2){
         shot={id:u.id,x:u.x,z:u.z,speed:u.speed}
         await window.captureTurn()
        }
       }
       else if(turning.has(u.id)&&!turning.get(u.id).continued&&Math.hypot(u.x-ox,u.z-oz)>11)
        turning.get(u.id).continued=true
      }
      for(const p of q.crowd.people)if(p.permit===key)walkers.add(p.id)
     }
     return {duration,key,peak,frames,shot,stoppedFrames:stopped,walkers:walkers.size,
      turning:[...turning.values()],atStart,atEnd:q.traffic.network}
    },{duration,ox,oz})
    assert.ok(entry.watch.peak<=14)
    console.log(name,'live',entry.watch.walkers,entry.watch.turning)
   }
  }
  await writeFile(resolve(folder,'实测.json'),JSON.stringify(report,null,2)+'\n')
  assert.deepEqual(report.errors,[])
 }
 if(!before)assert.ok(report.sites.some(r=>r.stats.walking||r.end.network.walked))
}finally{await browser.close()}
