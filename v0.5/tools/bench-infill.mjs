import {chromium} from 'playwright'
import {readFile,writeFile,stat} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const name=process.argv[2]||'优化样区',trace=process.argv.includes('--trace'),flight=process.argv.includes('--flight')
const root=resolve('验收/百镇补密P1.6')
const path=resolve(name==='原样区'?'验收/街区补密P1.6/样区':name==='正式'?'..':resolve(process.env.QZ_INFILL_STAGE||root,name),'网上泉州·百镇漫游.html')
const output=resolve(root,name+(process.env.QZ_TAG||'')+(trace?'-分析':flight?'-飞行':'-步行')+'.json')
const rounds=+(process.env.QZ_ROUNDS||2)
const ms=+(process.env.QZ_MS||10400)
const errors=[],runs=[],checks=[]
const stamp=await stat(path)
const fingerprint=async()=>createHash('sha256').update(await readFile(path)).digest('hex')
const results={sha256:await fingerprint(),ms,rounds,errors,runs,checks}
// A parallel packager may replace the entry between the two page loads.
// Never compare the old control to the new build under a single checksum.
async function verifySource(){
 const current=await stat(path)
 if(current.mtimeMs===stamp.mtimeMs&&current.size===stamp.size&&current.ino===stamp.ino)return
 if(await fingerprint()!==results.sha256){
  const message='The offline file changed during sampling. Use a fixed build for both passes.'
  errors.push(message)
  throw Error(message)
 }
}
const views=JSON.parse(await readFile('tools/density-views.json','utf8'))
const browser=await chromium.launch({channel:'chrome',args:['--enable-precise-memory-info']})
try{
 for(const off of (trace||process.argv.includes('--programs')?[false]:process.argv.includes('--reverse')?[false,true]:[true,false])){
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:1})
 page.on('pageerror',e=>{if(errors.length<8){console.error(e.message);errors.push(e.message)}})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text())){console.log(m.text().slice(0,1300));errors.push(m.text().slice(0,1300))}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 if(process.argv.includes('--programs')||process.argv.includes('--observe-programs'))await page.addInitScript(()=>{
  window.programs=[]
  const api=WebGL2RenderingContext.prototype,link=api.linkProgram,inspect=api.getProgramInfoLog
  const info=new WeakMap()
  api.linkProgram=function(p){
   if(window.programLog){
    const shaders=this.getAttachedShaders(p).map(s=>this.getShaderSource(s))
    info.set(p,{linked:performance.now(),shaders})
   }
   return link.call(this,p)
  }
  api.getProgramInfoLog=function(p){
   const at=performance.now(),result=inspect.call(this,p),dt=performance.now()-at
   if(window.programLog&&info.has(p))window.programs.push({...info.get(p),at,dt})
   return result
  }
 })
 const wait=n=>page.evaluate(n=>window.framesFor(n),n)
 await verifySource()
 const t=Date.now()
 await page.goto(pathToFileURL(path).href+'?terrainTest'+(off?'&densityBaseline':''),{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:120000})
 const boot=Date.now()-t
 await verifySource()
 const gpu=await page.evaluate(()=>{const gl=document.querySelector('canvas#world').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
 const chrome=browser.version()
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


 const info={off,boot,gpu,chrome}
 runs.push(info)
 const cdp=trace?await page.context().newCDPSession(page):null
 for(let round=0;round<rounds;round++)for(const i of (flight?[0,1,2]:round%2?[2,0]:[0,2])){
  const [key,x,z,h,a,tilt]=views[i*4+(flight?2:1)]
  if(!flight){
   await visit(x-4,z-4,14,4)
   await turn(-Math.PI*.75,a)
   await page.keyboard.press('Enter');await wait(16)
   await turn((await stats()).yaw,a,tilt)
  }else{
   await visit(x-5,z-5,h,5)
   await turn(-Math.PI*.75,a,Math.round((Math.atan2(1-h,5*Math.SQRT2)+tilt)/.0034))
  }
  await wait(63)
  if(cdp){ await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start') }
  if(cdp)await cdp.send('Tracing.start',{categories:'devtools.timeline,v8,blink.user_timing,disabled-by-default-v8.gc',transferMode:'ReturnAsStream'})
  if(flight)await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  const sample=await page.evaluate(async({ms,flight})=>{
   const q=window.quanzhou,scene=window.city()
   const snapshot=()=>{const {x,z,cam,god,yaw}=q.state;return {x,z,cam,god,yaw,density:{...scene.userData.densityTrial},heap:performance.memory.usedJSHeapSize}}
   const frames=[],draw=[],tris=[],spikes=[],pauses=[],before=snapshot()
   const observer=new PerformanceObserver(list=>{
    for(const e of list.getEntries())pauses.push({at:e.startTime-start,duration:e.duration,blocking:e.blockingDuration,scripts:e.scripts?.map(v=>[v.invokerType,v.duration,v.sourceFunctionName])})
   })
   if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame'))observer.observe({type:'long-animation-frame'})
   let start=performance.now(),t=start
   window.programLog=true
   performance.mark('walk-start')
   while(t<start+ms){
    await new Promise(requestAnimationFrame)
    const n=performance.now(),delta=n-t
    if(delta>33.34)spikes.push({at:n-start,dt:delta,...snapshot()})
    if(frames.length%40===0){const s=q.state;draw.push(s.draw);tris.push(s.tris)}
    frames.push(+delta.toFixed(2));t=n
   }
   window.programLog=false
   observer.disconnect()
   const after=snapshot()
   const dist=flight?Math.hypot(after.cam[0]-before.cam[0],after.cam[2]-before.cam[2]):Math.hypot(after.x-before.x,after.z-before.z)
   const rank=(arr,f)=>[...arr].sort((x,y)=>x-y)[Math.ceil(f*arr.length)-1]
   return {wallStart:Math.round(performance.timeOrigin+start),programs:window.programs?.splice(0),before,after,dist,frames,spikes,pauses,median:rank(frames,.5),p95:rank(frames,.95),p99:rank(frames,.99),max:rank(frames,1),long:frames.filter(d=>d>50).length,draw:rank(draw,.5),tris:rank(tris,.5)}
  },{ms,flight})
  await page.keyboard.up('w')
  if(flight)await page.keyboard.up('Shift')
  if(cdp){
   const profile=(await cdp.send('Profiler.stop')).profile
   const finished=new Promise(r=>cdp.once('Tracing.tracingComplete',r))
   await cdp.send('Tracing.end')
   const {stream}=await finished
   let text=''
   for(;;){const {data,eof}=await cdp.send('IO.read',{handle:stream});text+=data;if(eof)break}
   await cdp.send('IO.close',{handle:stream})
   const ev=JSON.parse(text).traceEvents
   const start=ev.find(e=>e.name==='walk-start')
   const nodes=new Map(profile.nodes.map(r=>[r.id,r]))
   for(const node of nodes.values())for(const ch of node.children??[])nodes.get(ch).parent=node
   const ticks=[];let tick=profile.startTime
   for(let i=0;i<profile.samples.length;i++){
    tick+=profile.timeDeltas[i]
    const at=(tick-start.ts)/1000
    if(!sample.spikes.some(s=>at<=s.at+1&&at>=s.at-s.dt-1))continue
    let node=nodes.get(profile.samples[i]),stack=[]
    while(node){
     const c=node.callFrame
     stack.push([c.functionName,c.lineNumber+1,c.columnNumber+1].join(':'))
     node=node.parent
    }
    ticks.push([Math.round(at*10)/10,Math.round(profile.timeDeltas[i]/100)/10,stack.join(' ')])
   }
   sample.ticks=ticks
   sample.events=ev.filter(e=>e.dur>8500&&e.ph==='X'&&e.ts>=start.ts&&e.pid===start.pid)
    .map(e=>[Math.round((e.ts-start.ts)/1000),e.tid===start.tid?'main':e.tid,e.name,Math.round(e.dur/100)/10])
   console.log('trace',sample.events.sort((a,b)=>b[3]-a[3]).slice(0,12))
  }
  checks.push({off,round,key,...sample})
  console.log(off?'对照':'补密',round,key,sample.dist.toFixed(1),sample.median,sample.p95,sample.p99,sample.max,sample.long,sample.draw,sample.tris,sample.before.density)
  await writeFile(output,JSON.stringify(results,null,1))
  assert.equal(sample.before.god,flight)
  assert.ok(sample.dist>=ms*(flight?.013:.00128),key+' movement')
  if(!off)assert.ok(sample.before.density.added>0)
 }
 await page.close()
 }
}finally{
 await browser.close()
 await writeFile(output,JSON.stringify(results,null,1))
}
assert.deepEqual(errors,[])
