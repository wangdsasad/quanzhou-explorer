// From v0.5 run node tools/bench-clockreal.mjs. Compare two shipped files,
// each in a new browser. No recording, screenshots or hot switches in timed sections.
import {chromium} from 'playwright'
import {mkdir,writeFile,readFile,copyFile,mkdtemp,unlink,rmdir} from 'node:fs/promises'
import {tmpdir,cpus,totalmem} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const extended=process.argv.includes('--clock300')
const names=extended?{base:'网上泉州·东西街100米写实版.html',real:'网上泉州·东西街300米写实版.html'}:{base:'网上泉州·百镇漫游.html',real:'网上泉州·东西街100米写实版.html'}
const diagnose=process.argv.includes('--diagnose')
// Reuse only unchanged baselines when iterating on a build. Always record
// provenance, and verify camera poses against the archived base run below.
const baseline=extended&&process.argv.includes('--reuse-base')?resolve('tests/clock300/prewarm-reference',diagnose?'diagnose.json':'render.json'):null
const out=resolve(process.env.QZ_PERF||(extended?'tests/clock300/perf':'tests/clockreal/perf'))
const rounds=Number(process.env.ROUNDS||3),viewport={width:1920,height:1080}
await mkdir(out,{recursive:true})
const dir=await mkdtemp(join(tmpdir(),'qz-ab-'))
const loadFile=k=>join(dir,k+'.html')
const report={date:new Date().toISOString(),cpu:cpus()[0].model,ram:totalmem(),viewport,files:{},runs:[]}
function gpu(){
 try{return Number(execFileSync('nvidia-smi',['--query-gpu=memory.used','--format=csv,noheader,nounits'],{encoding:'utf8',windowsHide:true}).trim().split('\n')[0])}
 catch{return null}
}
function priv(pids){
 if(process.platform!=='win32')return null
 try{return Number(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','(Get-Process -Id '+pids.join(',')+' -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum'],{encoding:'utf8',windowsHide:true}).trim())}
 catch{return null}
}
function harness(){
 const raf=requestAnimationFrame.bind(window)
 let game,now,pitch
 window.requestAnimationFrame=fn=>{
  if(window.quanzhou&&(!game||fn===game)){game=fn;return -1}
  return raf(fn)
 }
 const step=ms=>game(now=(now??performance.now())+ms)
 const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
 const canvas=()=>document.getElementById('world')
 const state=()=>window.quanzhou.state
 const snap=()=>{
  const {cam,camFov,camDirection,hour,wet,draw,tris}=state()
  return {cam,camFov,camDirection,hour,wet,draw,tris}
 }
 const turn=(yaw,angle)=>{
  pitch??=Math.asin(Math.max(-1,Math.min(1,state().camDirection[1])))
  const dy=Math.round((pitch-angle)/.0034)
  pitch-=dy*.0034
  canvas().dispatchEvent(new PointerEvent('pointermove',{movementX:Math.round((state().yaw-yaw)/.0041),movementY:dy}))
 }
 const sync=()=>{const gl=canvas().getContext('webgl2');gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))}
 window.prep=n=>{for(let i=0;i<n;i++)step(100);sync();return snap()}
 window.cost=()=>{
  for(let i=0;i<6;i++)step(0)
  sync();const t=performance.now()
  for(let i=0;i<48;i++)step(0)
  sync();return {ms:(performance.now()-t)/48,...snap()}
 }
 window.firstPass=()=>{
  const t=performance.now()
  step(16.667);const submitted=performance.now()-t
  sync();const complete=performance.now()-t
  return {submitted,complete,hour:state().hour,programs:window.inspected?.find(o=>o.isWebGLRenderer)?.info.programs.length}
 }
 window.place=([x,z,tx,tz,y,ty,fov])=>{
  const [cx,cy,cz]=state().cam
  const move=(code,m)=>{
   if(m<.0001)return
   key('ShiftLeft',true);key(code,true)
   for(let left=1000*m/21;left>1e-6;left-=125)step(Math.min(125,left))
   key(code,false);key('ShiftLeft',false)
  }
  turn(Math.atan2(x-cx,z-cz),0);move('KeyW',Math.hypot(x-cx,z-cz))
  move(y>cy?'KeyE':'KeyQ',Math.abs(y-cy))
  turn(Math.atan2(tx-x,tz-z),Math.atan2(ty-y,Math.hypot(tx-x,tz-z)))
  canvas().dispatchEvent(new WheelEvent('wheel',{deltaY:(fov-state().camFov)/.036}))
  step(5);sync()
  const c=state().cam
  if(Math.hypot(c[0]-x,c[1]-y,c[2]-z)>.26)throw Error('Wrong camera '+JSON.stringify(c))
  return snap()
 }
 window.runShot=async moving=>{
  const gl=canvas().getContext('webgl2')
  for(let i=0;i<15;i++)step(16.667)
  sync()
  let batchMs
  if(!moving){
   const start=performance.now()
   for(let i=0;i<48;i++)step(16.667)
   sync();batchMs=(performance.now()-start)/48
  }
  const ms=[],draw=[],tris=[],start=snap()
  const ticks=moving?150:112
  await new Promise(resolve=>{
   let last,elapsed=0
   function tick(){
    const t=performance.now()
    if(last!==undefined)ms.push(t-last)
    if(ms.length===ticks){resolve();return}
    last=t
    if(!elapsed&&moving)key('KeyW',true)
    step(moving?40:1000/60)
    const s=state()
    draw.push(s.draw);tris.push(s.tris);elapsed++
    raf(tick)
   }
   raf(tick)
  })
  if(moving)key('KeyW',false)
  sync()
  const end=snap(),sorted=ms.slice().sort((a,b)=>a-b)
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
  const perc=p=>sorted[Math.ceil(ms.length*p)-1]
  return {start,end,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],ticks,
   fps:1000/mean(ms),p50:perc(.5),p95:perc(.95),p99:perc(.99),max:perc(1),over25:ms.filter(t=>t>25).length,
   avgDraw:mean(draw),avgTris:mean(tris),batchMs,ms:ms.map(v=>+v.toFixed(2))}
 }
}
async function diagnosePasses(page,rec){
 const press=key=>page.keyboard.press(key)
 rec.transitions=[]
 rec.variants=[]
 rec.coverage=await page.evaluate(()=>{
  const {corridors,requestedBuildings,buildings,skippedBuildings,walks,footprints}=window.quanzhou.streetRenderStats
  return {corridors,requestedBuildings,buildings,skippedBuildings,walks,footprints}
 })
 async function measure(key=''){
  if(key)await press(key)
  const timing=await page.evaluate(()=>window.firstPass())
  console.log(rec.version,key,timing.hour,Math.round(timing.complete),timing.programs)
  rec.transitions.push({key,...timing})
 }
 await measure()
 for(let i=0;i<6;i++)await measure('n')
 if(!extended&&rec.version==='real'){
  rec.objects=await page.evaluate(()=>{
   const world=window.inspected.find(o=>o.userData?.streetPass)
   const root=world.getObjectByName('东西街 · 近景乔木、路缘和檐下灯带')
   const trees=root.children.filter(o=>o.isGroup&&o.children.length===3&&o.children.every(m=>m.isMesh)&&o.children[2].geometry.index?.count>30000)
   const lights=world.children.filter(o=>o.isSpotLight&&o.castShadow&&o.shadow.mapSize.x===1536)
   window.selectCost=label=>{
    for(const tree of trees){
     tree.visible=label!=='hideTrees'
     tree.children[2].castShadow=label!=='skipLeafShadows'&&label!=='mixed'
    }
    for(const light of lights)light.shadow.autoUpdate=label!=='cacheSpot'&&label!=='mixed'
    return window.cost()
   }
   return {trees:trees.length,lights:lights.length}
  })
  console.log('checked',rec.objects)
  assert.equal(rec.objects.trees,11);assert.equal(rec.objects.lights,2)
  const groups=['all','cacheSpot','skipLeafShadows','mixed','hideTrees']
  for(let i=0;i<3;i++)for(const variant of i===1?groups.slice().reverse():groups){
   const row=await page.evaluate(t=>window.selectCost(t),variant)
   rec.variants.push({i,variant,...row})
   console.log(variant,row.ms.toFixed(3),row.tris)
  }
  await page.evaluate(()=>window.selectCost('all'))
 }
 await press('b');for(let n=0;n<18;n++)await measure()
}
async function run(version,k){
 const rec={version,k,gpuIdleMiB:gpu(),network:[],errors:[],shots:{}}
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist']})
 try{
  report.browser=browser.version()
  const page=await browser.newPage({viewport,offline:true,deviceScaleFactor:1})
  const cdp=await browser.newBrowserCDPSession()
  page.on('pageerror',e=>rec.errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))rec.errors.push(m.text().slice(0,512))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))rec.network.push(r.url())})
  if(diagnose||extended)await page.addInitScript(()=>{
   window.inspected=[]
   const bus=window.__THREE_DEVTOOLS__=new EventTarget()
   bus.addEventListener('observe',e=>window.inspected.push(e.detail))
  })
  await page.addInitScript(harness)
  const start=performance.now()
  await page.goto(pathToFileURL(loadFile(version)).href+'#clock',{timeout:120000,waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:80000,polling:50})
  rec.loadMs=performance.now()-start
  const hardware=await page.evaluate(()=>{
   const gl=document.getElementById('world').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',boot:window.quanzhou.terrain.startup}
  })
  Object.assign(rec,hardware)
  assert.ok(!/SwiftShader|llvmpipe/i.test(rec.gpu),rec.gpu)
  console.log(version,k,'load',rec.loadMs.toFixed(0),'first',rec.boot?.firstFrame,rec.gpu)
  const step=n=>page.evaluate(n=>window.prep(n),n)
  const press=key=>page.keyboard.press(key)
  await step(1);await press('u');await press('p');await step(1)
  await page.mouse.move(960,540);await page.mouse.down()
  const west=[-43,-5.4,-1,0,1.74,5.6,56],east=[41,13,1,1,1.77,5.3,58],road=[-43.6,-5.37,0,1.5,1.59,1.59,64]
  if(diagnose){
   await page.evaluate(p=>window.place(p),west)
   await diagnosePasses(page,rec)
   await page.mouse.up()
   assert.deepEqual(rec.errors,[]);assert.deepEqual(rec.network,[])
   report.runs.push(rec)
   await writeFile(join(out,'diagnose.json'),JSON.stringify(report,null,2)+'\n')
   return
  }
  async function shot(id,pose,moving=false){
   await page.evaluate(p=>window.place(p),pose)
   const s=await page.evaluate(m=>window.runShot(m),moving)
   assert.deepEqual(s.buffer,[viewport.width,viewport.height])
   if(moving)assert.ok(s.end.cam[0]-s.start.cam[0]>34)
   rec.shots[id]=s
   console.log(k,version,id,s.fps.toFixed(2),s.p95.toFixed(2),s.batchMs?.toFixed(2),Math.round(s.avgTris))
  }
  await shot('west',west);await shot('east',east);await shot('dayMove',road,true)
  const dawn=performance.now()
  if(extended){
   rec.dusk=await page.evaluate(()=>{
    const programs=window.inspected.find(o=>o.isWebGLRenderer).info.programs.length
    const t=performance.now()
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyN',key:'n',bubbles:true}))
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyN',key:'n',bubbles:true}))
    const first=window.firstPass(),ms=performance.now()-t
    const following=Array.from({length:9},()=>window.firstPass().complete)
    return {programs,first,ms,following}
   })
   assert.equal(rec.dusk.first.hour,18)
   console.log('dusk',rec.dusk.ms.toFixed(1),rec.dusk.programs,rec.dusk.first.programs,'next9',Math.max(...rec.dusk.following).toFixed(1))
   await press('n');await step(10)
  }else{
   await press('n');await step(1);await press('n');await step(2)
  }
  rec.toNightMs=performance.now()-dawn
  await shot('night',west)
  await press('b');await step(23)
  await shot('rain',[-35,-3.2,-1,0,1.3,4.4,55]);await shot('rainMove',road,true)
  rec.gpuLoadedMiB= gpu()
  const pids=(await cdp.send('SystemInfo.getProcessInfo')).processInfo.map(x=>x.id)
  rec.chromePrivateBytes=priv(pids)
  await page.mouse.up()
  assert.deepEqual(rec.errors,[]);assert.deepEqual(rec.network,[])
  for(const [id,s] of Object.entries(rec.shots)){
   const ref=report.runs[0]?.shots[id]
   if(!ref)continue
   for(const stage of ['start','end']){
    for(const k of ['cam','camDirection'])assert.ok(Math.hypot(...s[stage][k].map((v,j)=>v-ref[stage][k][j]))<.02,'Mismatched camera '+id)
    for(const k of ['camFov','wet','hour'])assert.equal(s[stage][k],ref[stage][k])
   }
  }
  report.runs.push(rec)
  await writeFile(join(out,'render.json'),JSON.stringify(report,null,2)+'\n')
 }finally{await browser.close()}
}
try{
 for(const [version,name] of Object.entries(names)){
  await copyFile(resolve('..',name),loadFile(version))
  const bytes=await readFile(loadFile(version))
  report.files[version]={name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
 }
 if(baseline){
  const original=JSON.parse(await readFile(baseline,'utf8'))
  assert.deepEqual(original.files.base,report.files.base)
  assert.deepEqual(original.viewport,viewport)
  assert.equal(original.cpu,report.cpu)
  report.referenceDate=original.date
  report.runs=original.runs.filter(r=>r.version==='base')
  assert.equal(report.runs.length,diagnose?1:rounds)
  for(let k=0;k<(diagnose?1:rounds);k++)await run('real',k+1)
  assert.equal(original.browser,report.browser)
  for(const r of report.runs)assert.equal(r.gpu,report.runs[0].gpu)
 }else{
  for(let k=0;k<(diagnose?1:rounds);k++)for(const tag of k%2?['real','base']:['base','real'])await run(tag,k+1)
 }
}finally{
 for(const k of Object.keys(names))await unlink(loadFile(k)).catch(()=>{})
 await rmdir(dir).catch(()=>{})
}
