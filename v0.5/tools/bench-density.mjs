import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const root='验收/街区补密P1.6'
const path=resolve(root,'样区','网上泉州·百镇漫游.html')
const views=JSON.parse(await readFile('tools/density-views.json','utf8'))
const reports={sha256:createHash('sha256').update(await readFile(path)).digest('hex'),runs:[],sites:[]}
const points=JSON.parse(await readFile(resolve(root,'通行抽查点.json'),'utf8'))
// --walk lengthens the same route with less sampling. --direct reverses
// order and skips the layer-toggle stress test before walking.
const control=new Map()
const direct=process.argv.includes('--direct')
const longWalk=direct||process.argv.includes('--walk')
const output=direct?'直接步行.json':longWalk?'楼后延长实走.json':'性能与通行.json'
const browser=await chromium.launch({channel:'chrome'})
try{
for(const target of (direct?['样区','同源对照']:['同源对照','样区'])){
 const report={target,errors:[],checks:[]}
 reports.runs.push(report)
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:1})
try{
 page.on('pageerror',e=>{console.error(e.message);report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text())){console.log(m.text().slice(0,1300));report.errors.push(m.text().slice(0,1300))}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 const wait=n=>page.evaluate(n=>window.framesFor(n),n)
 const t=Date.now()
 await page.goto(pathToFileURL(path).href+'?terrainTest'+(target==='同源对照'?'&densityBaseline':''),{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:120000})
 report.boot=Date.now()-t
 report.gpu=await page.evaluate(()=>{const gl=document.querySelector('canvas#world').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
 report.chrome=browser.version()
 await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
 await wait(8)
 const stats=()=>page.evaluate(()=>{
  const q=window.quanzhou.state,{neighborhoods}=window.city().userData
  return {cam:q.cam,heading:q.camDirection,walk:!q.god,draw:q.draw,tris:q.tris,hour:q.hour,rain:q.wet,fov:q.camFov,x:q.x,z:q.z,yaw:q.yaw,neighborhoods,density:window.city().userData.densityTrial}
 })
 const visit=async(x,z,h,shift=0)=>{
  assert.ok(await page.evaluate(([x,z,h,shift])=>{
   const q=window.quanzhou
   for(let k=0;k<6&&q.state.hour!==15.5;k++)document.getElementById('time').click()
   return q.terrain.viewSite(x,z,h,shift)
  },[x,z,h,shift]))
  await wait(40)
 }
 const turn=async(from,to,dy=0)=>{
  const delta=from-to,dx=Math.round(Math.atan2(Math.sin(delta),Math.cos(delta))/.0041)
  await page.mouse.move(720-dx/2,450-dy/2);await page.mouse.down()
  await page.mouse.move(720+dx/2,450+dy/2);await page.mouse.up()
 }

 const enhanced=target==='样区'
 for(const [i,id] of ['chidian','xiaozuo','jinlong'].entries()){
  const vi=views[i*4+1]
  if(!direct){
   const [,x,z,yaw]=[[0,-2498.2,3981.1,.636],[0,41088.8,-4657.96,1.041],[0,-3568,333,-2.82]][i]
   await visit(x-4,z-4,14,4)
   await turn(-Math.PI*.75,yaw)
   await page.keyboard.press('Enter');await wait(18)
   await turn((await stats()).yaw,yaw,-48)
   await wait(40)
   const probe=async()=>page.evaluate(({routes,houses})=>{
    const q=window.quanzhou
    const route=routes.map(([x,z])=>Number(q.isWalkable(x,z)))
    const blocked=houses.map(([x,z])=>+q.wallAt(x,z,.12))
    const state=window.city().userData.densityTrial
    return {route,blocked,state,corner:q.isWalkable(-3522,284)}
   },points[id])
   const base=await probe()
   const difference=(a,b)=>a.flatMap((n,i)=>n!==b[i]?[i]:[])
   if(!enhanced)control.set(id,base)
   const ref=control.get(id)
   const check={id,routePoints:base.route.length,initiallyFree:ref.route.filter(Boolean).length,
    changed:difference(ref.route,base.route),centres:base.blocked.length,blocked:base.blocked.filter(Boolean).length,stats:base.state,corner:base.corner}
   if(enhanced){
    const flip=async()=>{await page.evaluate(()=>document.querySelector('[data-layer="infill"]').click());await wait(47)}
    await flip();const off=await probe()
    await flip();const on=await probe()
    check.disabled=off.state;check.restored=on.state
    check.disabledHits=off.blocked.filter(Boolean).length
    check.toggledDifferences=difference(base.route,off.route)
    check.unrestored=difference(base.blocked,on.blocked)
   }
   reports.sites.push({target,...check})
   console.log(target,id,'road',check.routePoints,'changed',check.changed.length,'centres',check.blocked,check.centres,'off',check.disabledHits,check.stats?.rejected)
  }
  for(const air of longWalk?[false]:[false,true]){
   const [key,px,pz,h,angle,tilt]=air?views[i*4+2]:vi
   if(air){
    await visit(px-5,pz-5,h,5)
    await turn(-Math.PI*.75,angle,Math.round((Math.atan2(1-h,5*Math.SQRT2)+tilt)/.0034))
   }else{
    await visit(px-4,pz-4,14,4)
    await turn(-Math.PI*.75,angle)
    await page.keyboard.press('Enter');await wait(15)
    await turn((await stats()).yaw,angle,tilt)
   }
   await wait(44)
   if(air)await page.keyboard.down('Shift')
   await page.keyboard.down('w')
   const r=await page.evaluate(async({air,ms,sparse})=>{
    const sample=()=>{
     const {x,z,god,ride,yaw,cam}=window.quanzhou.state
     const {densityTrial,neighborhoods}=window.city().userData
     return {x,z,god,ride,yaw,cam,tiles:densityTrial?.tiles,queued:densityTrial?.queued,built:densityTrial?.built,released:densityTrial?.released,near:neighborhoods.active}
    }
    const frames=[],before=sample(),calls=[],tris=[],pauses=[],spikes=[]
    const observer=new PerformanceObserver(list=>{
     for(const entry of list.getEntries())pauses.push({duration:entry.duration,blocking:entry.blockingDuration,
      scripts:entry.scripts.map(v=>({kind:v.invokerType,ms:v.duration,fn:v.sourceFunctionName}))})
    })
    if(sparse&&PerformanceObserver.supportedEntryTypes.includes('long-animation-frame'))observer.observe({type:'long-animation-frame'})
    let t=performance.now(),start=t
    while(t-start<ms){
     await new Promise(requestAnimationFrame)
     const now=performance.now()
     if(now-t>45)spikes.push({n:frames.length,dt:now-t,stats:{...window.city().userData.densityTrial},heap:performance.memory?.usedJSHeapSize})
     if(!sparse||frames.length%30===0){
      const q=window.quanzhou.state
      calls.push(q.draw);tris.push(q.tris)
     }
     frames.push(+(now-t).toFixed(2));t=now
    }
    observer.disconnect()
    const after=sample()
    const dist=air?Math.hypot(after.cam[0]-before.cam[0],after.cam[2]-before.cam[2]):Math.hypot(after.x-before.x,after.z-before.z)
    const q=(a,f)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*f)-1]
    return {before,after,dist,frames,pauses,spikes,median:q(frames,.5),p95:q(frames,.95),p99:q(frames,.99),
     max:q(frames,1),long:frames.filter(v=>v>50).length,draw:q(calls,.5),tris:q(tris,.5)}
   },{air,ms:longWalk?10400:4400,sparse:longWalk})
   await page.keyboard.up('w')
   if(air)await page.keyboard.up('Shift')
   report.checks.push({id,key,air,...r})
   console.log(target,key,r.dist.toFixed(1),r.frames.length,r.median,r.p95,r.long,r.draw,r.tris)
   assert.equal(r.before.god,air);assert.equal(r.after.god,air)
   assert.ok(!r.before.ride&&!r.after.ride)
   await writeFile(resolve(root,output),JSON.stringify(reports,null,1))
  }
 }
 if(enhanced){
  await visit(1200,1200,90)
  report.away=(await stats()).density
  assert.equal(report.away.tiles,0)
 }
 assert.deepEqual(report.errors,[])
}finally{
 await writeFile(resolve(root,output),JSON.stringify(reports,null,1))
 await page.close()
}
}
}finally{await browser.close()}
for(const c of reports.sites.filter(c=>c.target==='样区')){
 assert.deepEqual(c.changed,[]);assert.equal(c.stats.rejected,0)
 assert.equal(c.blocked,c.centres)
 assert.equal(c.disabledHits,0)
 assert.equal(c.disabled.tiles,0)
 assert.deepEqual(c.unrestored,[])
 if(c.id==='jinlong')assert.equal(c.corner,true)
}
for(const r of reports.runs)for(const c of r.checks)assert.ok(c.dist>(c.air?55:longWalk?12:5),c.key+' 行程过短')
