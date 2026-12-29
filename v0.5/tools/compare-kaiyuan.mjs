// Run from v0.5. Compare the frozen release to the Kaiyuan standalone sample.
import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {mkdir,stat,writeFile,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const name='网上泉州·百镇漫游.html'
const root=resolve('验收/开元街道100米'),variant=process.argv[2]||'样段'
const file=process.env.QZ_KAIYUAN_FILE?resolve(process.env.QZ_KAIYUAN_FILE):resolve(process.env.QZ_KAIYUAN_DIR||root,variant,name)
const out=resolve(process.env.QZ_KAIYUAN_RESULT||root,variant)
await mkdir(out,{recursive:true})
const fast=process.argv.includes('--quick'),original=variant==='基线'||variant==='同源对照'
const warm=process.argv.includes('--warm')
const release=process.argv.includes('--play')
const trace=process.argv.includes('--trace')
const rush=release&&process.argv.includes('--rush')
const profile=release&&process.argv.includes('--profile-landing')
const viewport={width:1600,height:900}
const digest=createHash('sha256')
for await(const block of createReadStream(file))digest.update(block)
const browser=await chromium.launch({channel:'chrome'})
const report={variant,sha256:digest.digest('hex'),bytes:(await stat(file)).size,browser:browser.version(),viewport,errors:[],warnings:[],shots:[],runs:[]}
const ref=[-191.7628,-1280.7556,1.68,-1.54,.123]
const heading=Math.atan2(-448.1,156.8)
try{
 const page=await browser.newPage({viewport,offline:true,deviceScaleFactor:1})
 const add=(list,m)=>{if(list.length<6){list.push(m.slice(0,1900));console.log(m.slice(0,550))}}
 page.on('pageerror',e=>add(report.errors,e.stack||e.message))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error/.test(m.text()))add(report.errors,m.text())
  else if(m.type()==='warning')add(report.warnings,m.text())})
 page.on('request',r=>{if(/^https?:/i.test(r.url()))add(report.errors,r.url())})
 await page.addInitScript(()=>{
  const events=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  events.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.skip=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 if(release)await page.addInitScript(()=>{
  // Bracket the entire switch, including the key handler and first render.
  // The first animation callback alone can still precede the first walk frame.
  window.addEventListener('keydown',e=>{
   if(e.code!=='Enter'||window.kyLanding)return
   const start=performance.now(),frames=[],data=window.kyLanding={start,frames}
   const t=window.kyTrace
   if(t){t.stats={};t.ground=[];t.fences=[]}
   let prev=start
   function onFrame(){
    const now=performance.now()
    frames.push(+(now-prev).toFixed(2));prev=now
    if(t){
     const s=window.city()?.userData
     t.ground.push({at:Math.round(now),stats:t.stats,build:s?.buildingStream?.built,trees:s?.kaiyuan?.trees})
     if(frames.length<10){
      const gl=document.querySelector('#world').getContext('webgl2')
      const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),id=frames.length
      function poll(){
       if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-now<700)setTimeout(poll,4)
       else{t.fences[id]=Math.round(performance.now()-now);gl.deleteSync(fence)}
      }
      setTimeout(poll,5)
     }
     t.stats={}
    }
    if(frames.length<90)requestAnimationFrame(onFrame)
    else data.end=now
   }
   requestAnimationFrame(onFrame)
   queueMicrotask(()=>data.listener=performance.now()-start)
  },{capture:true})
  // Count the settling frames separately so a stutter before the first
  // movement isn't hidden by waiting for the camera/screenshot to settle.
  const series=window.kySettling=[]
  function observe(){
   if(window.quanzhou&&!document.getElementById('loading')){
    series.push(performance.now())
    const tr=window.kyTrace
    if(tr){
     const s=window.city()?.userData
     ;(tr.opening??=[]).push({t:series.at(-1),stats:tr.stats,faces:s?.kaiyuanProbe?.faces,built:s?.buildingStream?.built})
     tr.stats={}
    }
   }
   if(series.length<65)requestAnimationFrame(observe)
  }
  requestAnimationFrame(observe)
 })
 if(trace)await page.addInitScript(()=>{
  const seen=new WeakMap()
  const describe=(m,o,g)=>{
   if(seen.has(o))return seen.get(o)
   const stack=[]
   for(let p=o;p;p=p.parent)stack.push(p.name||p.type)
   const tag=[stack.join('/'),m.name||m.type,g.attributes.position?.count,o.isSkinnedMesh?'skin':'',m.map?.name,Object.keys(o.userData).slice(0,4).join(',')].join('|')
   seen.set(o,tag);return tag
  }
  window.__THREE_DEVTOOLS__.addEventListener('observe',event=>{
   const r=event.detail
   if(!r.isWebGLRenderer)return
   const draw=r.renderBufferDirect
   r.renderBufferDirect=function(c,s,g,m,o,group){
    if(!window.kyLanding||window.kyLanding.end)return draw.apply(this,arguments)
    const t=performance.now(),links=times.links.length
    const result=draw.apply(this,arguments),ms=performance.now()-t
    if(ms>4||times.links.length!==links){
     times.costs.push([Math.round(t),+ms.toFixed(2),times.links.length-links,m.type,describe(m,o,g)])
    }
    return result
   }
  })
  const times=window.kyTrace={rows:[],links:[],longTasks:[],stats:{},inputs:[],audio:[],sounds:[]}
  for(const type of ['pointerdown','pointerup','keydown'])window.addEventListener(type,e=>{
   times.inputs.push([type,e.code??e.button,Math.round(performance.now())])
  },true)
  if(window.AudioContext){
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    times.sounds.push([Math.round(performance.now()),this.context.state,this.buffer?.duration])
    return start.apply(this,args)
   }
   const Base=window.AudioContext
   window.AudioContext=class extends Base{
    constructor(...args){
     const t=performance.now()
     super(...args)
     times.audio.push([Math.round(t),+(performance.now()-t).toFixed(2)])
    }
   }
  }
  times.costs=[]
  const writes=new WeakMap()
  window.kyOwners=()=>{
   const unique=new Set(),out=[]
   window.city().traverse(o=>{
    if(!o.geometry)return
    const {attributes,index}=o.geometry
    for(const [k,v] of Object.entries({...attributes,index})){
     if(!v||unique.has(v))continue
     unique.add(v)
     const info=writes.get(v.array)
     if(info)out.push({...info,key:k,label:[o.name,o.parent?.name,o.parent?.parent?.name,o.material?.name,o.material?.type].join('/')})
    }
   })
   return out
  }
  new PerformanceObserver(list=>{for(const e of list.getEntries())times.longTasks.push([Math.round(e.startTime),Math.round(e.duration)])})
   .observe({type:'longtask',buffered:true})
  for(const key of ['linkProgram','compileShader','bufferData','texImage2D','texStorage2D','texSubImage2D','bufferSubData','getProgramParameter','getProgramInfoLog','generateMipmap']){
   const target=WebGL2RenderingContext.prototype,fn=target[key]
   target[key]=function(...args){
    const now=performance.now(),v=fn.apply(this,args),dt=performance.now()-now
    if(key==='bufferData'&&args[1]?.byteLength>16000&&times.rows.length)writes.set(args[1],{t:Math.round(now),size:args[1].byteLength})
    if(key==='linkProgram')times.links.push(Math.round(now))
    const metric=times.stats[key]??=[0,0,0]
    metric[0]++;metric[1]+=dt
    metric[2]+=args[1]?.byteLength||args[2]?.byteLength||0
    return v
   }
  }
 })
 const wait=n=>page.evaluate(n=>window.skip(n),n)
 const t=Date.now()
 await page.goto(pathToFileURL(file).href+(release?'':'?terrainTest'),{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading')||document.querySelector('#loading')?.innerText.includes('失败'),null,{timeout:85000})
 assert.equal(await page.locator('#loading').count(),0,'加载失败')
 report.boot=Date.now()-t
 if(!rush)await wait(8)
 report.bootStages=await page.evaluate(()=>window.quanzhou.terrain.startup)
 report.device=await page.evaluate(()=>{
  const gl=document.querySelector('#world').getContext('webgl2'),dbg=gl.getExtension('WEBGL_debug_renderer_info')
  return {gpu:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):null,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],firstFrame:window.quanzhou.terrain.startup.firstFrame}
 })
 console.log(variant,report.device)
 assert.deepEqual(report.device.size,[viewport.width,viewport.height],'WebGL lost or drawing buffer scaled before measurement')
 assert.ok(report.device.gpu,'Missing hardware device for the comparison')
 assert.equal(report.errors.length,0)
 async function pose([x,z,h,yaw,pitch],hour=15.5){
  await page.evaluate(([x,z,h,hour])=>{
   const q=window.quanzhou
   q.terrain.setHour(hour)
   if(!q.terrain.viewSite(x-1,z-1,h,1))throw Error('camera outside map')
  },[x,z,h,hour])
  await wait(15)
  const a=-Math.PI*.75-yaw,dx=Math.atan2(Math.sin(a),Math.cos(a))/.0041
  const dy=(Math.atan2(1-h,Math.SQRT2)-pitch)/.0034
  await page.mouse.move(800-dx/2,450-dy/2);await page.mouse.down()
  await page.mouse.move(800+dx/2,450+dy/2);await page.mouse.up()
  await wait(48)
 }
 async function shot(id,save=true){
  const meta=await page.evaluate(()=>{
   const {cam,camDirection,camFov,hour,draw,tris,wet,god,ride}=window.quanzhou.state
   const {buildingStream,kaiyuan,kaiyuanProbe,kaiyuanFlight}=window.city().userData
   const {audio,audioActive,contacts,surface}=window.quanzhou.motion
   return {cam,camDirection,camFov,hour,draw,tris,wet,god,ride,buildingStream,kaiyuan,kaiyuanProbe,kaiyuanFlight,
    steps:{audio,audioActive,contacts,surface}}
  })
  report.shots.push({id,...meta})
  console.log(id,meta.cam,meta.camDirection,meta.hour,meta.tris,meta.draw,meta.kaiyuan)
  if(save)await page.screenshot({path:resolve(out,id+'.png'),timeout:25000})
  assert.equal(report.errors.length,0)
  return meta
 }
 async function run(id,move=false){
  const r=await page.evaluate(async([move,id])=>{
   const record=()=>{const {cam,draw,tris,god}=window.quanzhou.state;return {cam,draw,tris,god}}
   const before=record(),calls=[],tris=[],raw=[]
   const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,key:code==='KeyW'?'w':'Shift',bubbles:true,shiftKey:type==='keydown'}))
   const frame=()=>new Promise(requestAnimationFrame)
   await frame()
   if(move){key('keydown','ShiftLeft');key('keydown','KeyW')}
   let prev=performance.now(),start=prev,check=before
   const samples=window.kyTrace,delays=[]
   if(samples)samples.stats={}
   try{
    do{
     await frame()
     const now=performance.now()
     const elapsed=now-prev
     raw.push(elapsed);prev=now
     if(move||raw.length%8===0){check=record();calls.push(check.draw);tris.push(check.tris)}
     if(elapsed>33.33)delays.push([raw.length,+(now-start).toFixed(1),+elapsed.toFixed(1),check.cam[0],check.cam[2]])
     if(samples){
      const {buildingStream,arbor,meadow,kaiyuan,kaiyuanProbe,kaiyuanFlight}=window.city().userData
      samples.rows.push({id,t:Math.round(now),frame:raw.length,dt:+elapsed.toFixed(1),x:check.cam[0],z:check.cam[2],
       draw:check.draw,tris:check.tris,built:buildingStream.built,released:buildingStream.released,
       heap:Math.round((performance.memory?.usedJSHeapSize||0)/1048576),probe:kaiyuanProbe?.faces,
       flight:kaiyuanFlight?{...kaiyuanFlight}:null,trees:arbor?.active,grass:meadow?.active,near:kaiyuan?.fine,stats:samples.stats})
      samples.stats={}
     }
     if(!move&&raw.length>=165||move&&Math.hypot(check.cam[0]-before.cam[0],check.cam[2]-before.cam[2])>=100)break
    }while(prev-start<35000)
   }finally{if(move){key('keyup','KeyW');key('keyup','ShiftLeft')}}
   if(samples)samples.owners=window.kyOwners()
   const after=record(),distance=Math.hypot(after.cam[0]-before.cam[0],after.cam[2]-before.cam[2])
   const q=(a,k)=>+[...a].sort((a,b)=>a-b)[Math.ceil(k*a.length)-1].toFixed(2)
   return {id,startMs:Math.round(start),delays,seconds:+((prev-start)/1000).toFixed(2),fps:+(1000*raw.length/(prev-start)).toFixed(2),p50:q(raw,.5),p95:q(raw,.95),p99:q(raw,.99),over50:raw.filter(v=>v>50).length,
    medianDraw:q(calls,.5),medianTris:q(tris,.5),distance:+distance.toFixed(2),before,after,frames:raw.map(n=>+n.toFixed(2))}
  },[move,id])
  report.runs.push(r)
  console.log(id,r.fps,r.p95,r.over50,r.medianDraw,r.medianTris,r.distance)
  if(move)assert.ok(r.distance>=99&&r.distance<=103)
  else assert.ok(r.distance<.001&&r.frames.length===165)
  assert.ok(r.before.god&&r.after.god)
  assert.equal(report.errors.length,0)
 }
 if(release){
  if(!rush)await wait(65)
  report.rush=rush
  report.settling=await page.evaluate(()=>{
   const s=window.kySettling
   return {start:Math.round(s[0]),frames:s.slice(1).map((n,i)=>+(n-s[i]).toFixed(2))}
  })
  if(!rush)assert.equal(report.settling.frames.length,64)
  const entry=await shot('启动',!rush)
  assert.ok(entry.god&&entry.kaiyuan?.trees>0)
  if(entry.kaiyuanProbe)assert.ok(entry.kaiyuanProbe.completed>0&&entry.kaiyuanProbe.weight===1)
  const baseline=JSON.parse(await readFile(resolve(root,'基线/report.json'),'utf8'))
  for(const key of ['cam','camDirection','camFov','hour','wet'])assert.deepEqual(entry[key],baseline.shots[0][key],key)
  if(rush||process.argv.includes('--start-path')){
   // Turn from the actual default spawn without teleporting via terrainTest.
   const dx=(ref[3]-heading)/.0041,dy=ref[4]/.0034
   await page.mouse.move(800,450);await page.mouse.down()
   await page.mouse.move(800+dx,450+dy);await page.mouse.up()
   if(!rush)await wait(3)
   await run('开场直飞',true)
   if(rush)report.settling=await page.evaluate(()=>{
    const s=window.kySettling
    return {start:Math.round(s[0]),frames:s.slice(1).map((n,i)=>+(n-s[i]).toFixed(2))}
   })
  }
  if(process.argv.includes('--isolate-ui')){
   await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
   await wait(12)
  }
  if(process.argv.includes('--isolate-radar')){
   await page.addStyleTag({content:'#radar{visibility:hidden!important}'})
   await wait(12)
  }
  if(process.argv.includes('--isolate-blur')){
   await page.addStyleTag({content:'#hud *{backdrop-filter:none!important}'})
   await wait(12)
  }
  let session
  if(profile){
   session=await page.context().newCDPSession(page)
   await session.send('Profiler.enable')
   await session.send('Profiler.setSamplingInterval',{interval:350})
   await session.send('Profiler.start')
  }
  await page.evaluate(()=>window.addEventListener('keydown',e=>{
   if(e.code==='Enter'&&window.kyLanding)window.kyLanding.handler=performance.now()-window.kyLanding.start
  },{once:true}))
  await page.keyboard.press('Enter');await wait(92)
  if(trace)await page.evaluate(()=>{window.kyTrace.landedOwners=window.kyOwners().filter(t=>t.t>=window.kyLanding.start)})
  if(session){
   const {profile}=await session.send('Profiler.stop')
   await writeFile(resolve(out,'landing.cpuprofile'),JSON.stringify(profile))
   await session.detach()
  }
  report.landing=await page.evaluate(()=>window.kyLanding)
  assert.equal(report.landing.frames.length,90)
  console.log('落地帧耗时',report.landing.frames.slice(0,7),'最大',Math.max(...report.landing.frames))
  const start=await shot('落地')
  assert.equal(start.god,false)
  await page.keyboard.down('w');await wait(50);await page.keyboard.up('w')
  const moved=await shot('步行')
  assert.ok(Math.hypot(moved.cam[0]-start.cam[0],moved.cam[2]-start.cam[2])>.1)
  if(process.argv.includes('--repeat-landing')){
   await page.keyboard.press('v');await wait(75)
   assert.ok((await shot('复飞',false)).god)
   await page.evaluate(()=>{window.kyLanding=null})
   await page.keyboard.press('Enter');await wait(93)
   report.repeat=await page.evaluate(()=>window.kyLanding)
   assert.equal((await shot('再次落地',false)).god,false)
   console.log('再次落地',report.repeat.frames.slice(0,6),Math.max(...report.repeat.frames))
  }
 }else{
  await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
  await pose(ref)
  if(warm){
   await pose([-187.39,-1276.84,2.6,heading,.038])
   await run('预热',true)
   report.warmup=report.runs.pop()
   await pose(ref);await wait(95)
  }
  const primary=await shot(warm?'预热后':'开元街道')
  if(variant!=='基线'||warm){
   const base=JSON.parse(await readFile(resolve(root,'基线/report.json'),'utf8'))
   for(const k of ['cam','camDirection','camFov','hour','wet'])assert.deepEqual(primary[k],base.shots[0][k],k)
  }
  if(!fast){
   for(let i=1;i<=(warm?3:2);i++){
    if(i>1){await pose(ref);if(warm)await wait(95)}
    await run('固定'+i)
    await pose([-187.39,-1276.84,2.6,heading,.038])
    if(warm)await wait(45)
    await run('穿行'+i,true)
   }
  }
  if(!fast&&(!warm||process.argv.includes('--tour'))){
   await pose([-217,-1276.8,1.78,-2.54,.33]);await shot('立面')
   await pose([-196.6,-1273.1,20,heading,-.59]);await shot('俯视')
   await pose(ref,18);await shot('黄昏')
   await pose(ref,20);await shot('夜晚')
   if(!original){
    await pose([1015,746,2.2,2.24,.06]);const away=await shot('离开')
    assert.equal(away.kaiyuan.trees,0)
    await pose(ref);const back=await shot('返回')
    assert.ok(back.kaiyuan.trees>0)
    await page.locator('#world-look').evaluate(b=>b.click());await wait(32)
    assert.equal((await shot('关写实')).kaiyuan.trees,0)
    await page.locator('#world-look').evaluate(b=>b.click());await wait(72)
    assert.ok((await shot('重新开启')).kaiyuan.trees>0)
   }
  }
 }
 if(trace)report.trace=await page.evaluate(()=>window.kyTrace)
 assert.equal(report.errors.length,0)
 report.completed=true
}finally{
 await mkdir(out,{recursive:true})
 await writeFile(resolve(out,trace?'trace.json':release?'entry.json':warm?'warm.json':fast?'quick.json':'report.json'),JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
