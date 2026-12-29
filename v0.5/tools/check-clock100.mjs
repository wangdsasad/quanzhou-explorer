// Real WebGL frames from the offline game. In photo mode the camera travels
// with the game's normal mouse and keyboard inputs. Freeze time for A/B.
import {chromium} from 'playwright'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'

const baseOnly=process.argv.includes('--reference'),bench=process.argv.includes('--bench')
const file=resolve(process.env.QZ_TEST_APP||(baseOnly?'../网上泉州·百镇漫游.html':'../网上泉州·东西街100米试验.html'))
const dir=resolve(process.env.SHOTS||(baseOnly?'tests/clock100/reference':'tests/clock100'))
await mkdir(dir,{recursive:true})
const viewport={width:1440,height:810},errors=[],network=[]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport,offline:true})
page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,1800))}})
page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
const report={viewport,browser:browser.version(),views:[],bench:[],network}
try{
 await page.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window)
  let render,now,photoPitch
  window.requestAnimationFrame=f=>{
   if(window.quanzhou&&(!render||f===render)){render=f;return -1}
   return raf(f)
  }
  const step=ms=>render(now=(now??performance.now())+ms)
  const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
  window.moveToShot=([x,z,tx,tz,y,ty,fov])=>{
   const q=window.quanzhou,canvas=document.getElementById('world')
   const turn=(yaw,angle)=>{
    photoPitch??=Math.asin(Math.max(-1,Math.min(1,q.state.camDirection[1])))
    const dy=Math.round((photoPitch-angle)/.0034)
    photoPitch-=dy*.0034
    canvas.dispatchEvent(new PointerEvent('pointermove',{
     movementX:Math.round((q.state.yaw-yaw)/.0041),movementY:dy
    }))
   }
   const move=(code,d)=>{
    if(d<.0001)return
    key('ShiftLeft',true);key(code,true)
    for(let ms=d*1000/21;ms>0;ms-=125)step(Math.min(ms,125))
    key(code,false);key('ShiftLeft',false)
   }
   const [cx,cy,cz]=q.state.cam
   turn(Math.atan2(x-cx,z-cz),0)
   move('KeyW',Math.hypot(x-cx,z-cz))
   move(y>cy?'KeyE':'KeyQ',Math.abs(y-cy))
   turn(Math.atan2(tx-x,tz-z),Math.atan2(ty-y,Math.hypot(tx-x,tz-z)))
   canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:(fov-q.state.camFov)/.036}))
   step(10)
   if(Math.hypot(q.state.cam[0]-x,q.state.cam[2]-z,q.state.cam[1]-y)>.25)throw Error('Camera drift '+q.state.cam.join(','))
  }
  window.frameCheck=(save=false,dt=0)=>{
   step(dt)
   const canvas=document.getElementById('world'),q=window.quanzhou
   const {cam,camDirection,camFov,hour,wet,draw,tris}=q.state
   let jpg
   if(save){
    const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height
    const ctx=out.getContext('2d')
    ctx.drawImage(canvas,0,0);ctx.font='13px Arial';ctx.fillStyle='#0009'
    ctx.fillRect(0,out.height-24,274,24);ctx.fillStyle='white'
    ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',8,out.height-7)
    jpg=out.toDataURL('image/jpeg',.951).split(',')[1]
   }
   return {cam,camDirection,camFov,hour,wet,draw,tris,jpg}
  }
  window.measureClock=()=>new Promise(done=>{
   let last=0,warm=30
   const times=[]
   function tick(ts){
    step(16.667)
    if(warm-->0){last=ts;raf(tick);return}
    times.push(ts-last);last=ts
    if(times.length<120){raf(tick);return}
    times.sort((a,b)=>a-b)
    const mean=times.reduce((a,b)=>a+b,0)/times.length
    const {draw,tris}=window.quanzhou.state
    done({frames:times.length,fps:+(1000/mean).toFixed(2),p50:+times[60].toFixed(2),p95:+times[114].toFixed(2),slow:times.filter(ms=>ms>33.6).length,draw,tris})
   }
   raf(tick)
  })
  // Break through the 60 Hz cap. Read back a single pixel after each batch
  // to include GPU completion. This is throughput, not a displayed FPS.
  window.batchClock=()=>{
   const gl=document.getElementById('world').getContext('webgl2'),buf=new Uint8Array(4)
   const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf)
   for(let i=0;i<7;i++)step(0)
   sync()
   const start=performance.now(),count=36
   for(let i=0;i<count;i++)step(0)
   sync()
   return +((performance.now()-start)/count).toFixed(3)
  }
 })
 const t=performance.now()
 await page.goto(pathToFileURL(file).href+'#clock',{timeout:90000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{polling:120,timeout:60000})
 report.loadMs=Math.round(performance.now()-t)
 report.gpu=await page.evaluate(()=>{
  const gl=document.getElementById('world').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
  return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'
 })
 console.log(report.gpu,report.loadMs)
 const step=(n=0)=>page.evaluate(n=>window.frameCheck(false,n),n)
 const press=k=>page.keyboard.press(k)
 await step(25);await press('u');await press('p');await step(25)
 await page.mouse.move(720,405);await page.mouse.down()
 const shot=async(id,pose,perf=false)=>{
  await page.evaluate(p=>window.moveToShot(p),pose)
  const versions=baseOnly?['before']:['after','before']
  let prev
  for(const version of versions){
   if(!baseOnly)assert.equal(await page.getAttribute('#clock100-toggle','aria-pressed'),String(version==='after'))
   if(file.includes('300米')&&version==='after')await page.evaluate(()=>{for(let j=0;j<9;j++)window.frameCheck()})
   await step()
   const {jpg,...m}=await page.evaluate(save=>window.frameCheck(save),!bench)
   if(prev)for(const k of ['cam','camDirection','camFov','hour','wet'])assert.deepEqual(m[k],prev[k])
   prev=m
   if(jpg)await writeFile(resolve(dir,id+'-'+version+'.jpg'),Buffer.from(jpg,'base64'))
   report.views.push({id,version,...m})
   console.log(id,version,m.draw,m.tris)
   if(!baseOnly)await press('Backquote')
  }
  if(bench&&perf){
   for(let k=0;k<3;k++)for(const version of versions){
    const batchMs=await page.evaluate(()=>window.batchClock())
    const metrics=await page.evaluate(()=>window.measureClock())
    report.bench.push({id,version,k,...metrics,batchMs});console.log(id,version,k,metrics.fps,metrics.p95,batchMs)
    if(!baseOnly)await press('Backquote')
   }
  }
 }
 const west=[-43,-5.4,-1,0,1.74,5.6,56],east=[41,13,1,1,1.77,5.3,58]
 await shot('west',west,true)
 await shot('arcade',[-26,-1.3,-35,-15.5,1.75,4.34,54])
 await shot('east',east)
 await shot('clock',[-21.1,-1.3,2.3,1.2,1.71,6.25,56])
 await press('n');await step(22)
 await shot('sunset',[-15,-.2,-38,-4.9,1.75,3.8,54])
 await press('n');await step(22)
 await shot('night',west,true)
 await shot('east-night',east)
 await press('b')
 for(let n=0;n<17;n++)await step(125)
 await shot('rain',[-35,-3.2,-1,0,1.3,4.4,55],true)
 await page.mouse.up()
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
 const html=await readFile(file)
 report.bytes=html.length;report.gzip=gzipSync(html).length
 if(bench){
  const {viewport,browser,gpu,bytes,gzip,network}=report
  await writeFile(resolve(dir,'benchmark.json'),JSON.stringify({viewport,browser,gpu,bytes,gzip,network,bench:report.bench},null,2)+'\n')
 }else await writeFile(resolve(dir,baseOnly?'reference.json':'results.json'),JSON.stringify(report,null,2))
}finally{await browser.close()}
