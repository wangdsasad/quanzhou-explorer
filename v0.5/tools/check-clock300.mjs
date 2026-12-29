// From v0.5. Native game loop, real WebGL and normal W key input. No
// screenshots or synchronous GPU readback in either timed ride.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve(process.env.QZ_PERF||'tests/clock300/perf'),shots=resolve(root,'..')
await mkdir(root,{recursive:true})
const app=resolve('../网上泉州·东西街300米写实版.html')
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist']})
const errors=[],network=[],report={browser:browser.version(),errors,network,visits:[]}
const page=await browser.newPage({offline:true,viewport:{width:1920,height:1080}})
page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,720))})
page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
await page.addInitScript(()=>{
 const bus=window.__THREE_DEVTOOLS__=new EventTarget()
 bus.addEventListener('observe',e=>{
  const o=e.detail
  if(o.isScene)(window.scenes??=[]).push(o)
  if(o.isWebGLRenderer)window.gpu=o
 })
 window.readStreet=()=>window.scenes.find(o=>o.userData?.streetStream).userData.streetStream
})
const save=()=>writeFile(resolve(root,'stream.json'),JSON.stringify(report,null,2)+'\n')
async function visit(name,screen=true){
 await page.waitForTimeout(625)
 const state=await page.evaluate(()=>{
  const s=window.readStreet(),{x,z,hour,cam,ride,tris}=window.quanzhou.state
  return {...s,x,z,hour,cam,ride,tris,programs:gpu.info.programs.length,geometries:gpu.info.memory.geometries}
 })
 console.log(name,state.station.toFixed(2),state.resident,state.lod,state.built,state.released)
 assert.equal(state.built-state.released,state.resident.length)
 report.visits.push({name,...state})
 if(screen)await page.screenshot({path:resolve(shots,name+'.jpg'),quality:94})
 return state
}
async function ride(dir){
 const m=await page.evaluate(dir=>new Promise(resolve=>{
  const rows=[],events=[],tiles=new Set()
  let t0,last,prev=''
  function tick(){
   const now=performance.now(),s=window.readStreet()
   const {x,z,ride,speed,tris}=window.quanzhou.state
   if(!last){
    t0=now
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}))
   }else rows.push([+(now-last).toFixed(2),+s.station.toFixed(2),+x.toFixed(2),+z.toFixed(2),+speed.toFixed(2),tris])
   last=now
   if(prev!==s.resident.join(',')){
    prev=s.resident.join(',')
    for(const key of s.resident)tiles.add(key)
    events.push({index:rows.length,...structuredClone(s),programs:gpu.info.programs.length})
   }
   if(s.station*dir<150.1&&now-t0<32000){requestAnimationFrame(tick);return}
   window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}))
   const dt=now-t0,ms=rows.map(r=>r[0]).sort((a,b)=>a-b)
   resolve({dir,ride,tiles:[...tiles],events,columns:['intervalMs','station','x','z','speed','triangles'],rows,
    duration:dt,frames:rows.length,fps:rows.length*1000/dt,p95:ms[Math.ceil(.95*ms.length)-1],
    p99:ms[Math.ceil(.99*ms.length)-1],over25:ms.filter(t=>t>25).length,over50:ms.filter(t=>t>50).length,
    worst:rows.slice().sort((a,b)=>b[0]-a[0]).slice(0,6)})
  }
  requestAnimationFrame(tick)
 }),dir)
 console.log('ride',dir,m.fps,m.p95,m.over25,m.over50,m.rows.at(-1),m.worst.slice(0,3))
 return m
}
const jump=label=>page.getByRole('button',{name:label,exact:true}).click({timeout:5000})
const press=key=>page.keyboard.press(key)
try{
 await page.goto(pathToFileURL(app).href+'#west300',{timeout:90000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:60000})
 await page.waitForTimeout(900)
 const start=await visit('west-hud')
 assert.ok(start.active&&start.station< -140&&start.ride)
 if(!process.argv.includes('--views')){
  report.forward=await ride(1);await save()
 }
 await jump('东端')
 await press('u');await visit('east-end')
 // Also measure a native N key at a street end, outside both timed rides.
 await page.evaluate(()=>{
  window.duskSample=new Promise(resolve=>{
   window.addEventListener('keydown',()=>{
    const t0=performance.now(),ms=[],programs=gpu.info.programs.length
    const sample=()=>{
     const gl=document.getElementById('world').getContext('webgl2')
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
     ms.push(+(performance.now()-t0).toFixed(2))
     if(ms.length<10)requestAnimationFrame(sample)
     else resolve({ms,programs,endPrograms:gpu.info.programs.length,hour:window.quanzhou.state.hour})
    }
    requestAnimationFrame(sample)
   },{once:true})
  })
 })
 await press('n')
 report.tap=await page.evaluate(()=>window.duskSample)
 assert.equal(Math.floor(report.tap.hour),18)
 console.log('east end N',report.tap)
 await visit('east-dusk')
 await press('n');await visit('east-dark')
 await press('u')
 if(process.argv.includes('--return')){
  report.reverse=await ride(-1);await save()
 }
 await jump('西端');await press('u');await visit('west-dark')
 await press('n');await press('n');await visit('west-end')
 await press('u');await jump('钟楼');await visit('middle',false)
 await press('Backquote')
 const off=await visit('off',false)
 assert.equal(off.resident.length,0);assert.equal(off.active,false)
 await press('Backquote')
 const on=await visit('restored',false)
 assert.ok(on.active&&on.resident.length>0)
 await save()
 if(report.forward){
  assert.equal(report.forward.tiles.length,start.tiles)
  assert.ok(report.forward.rows.at(-1)[1]>=150,'Did not reach east end')
 }
 if(report.reverse)assert.ok(report.reverse.rows.at(-1)[1]<=-150,'Did not reach west end')
 assert.ok(on.peak<start.tiles)
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
}finally{await save();await browser.close()}
