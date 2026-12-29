// Force an actual WebGL loss during a ride, then reload the same document.
// Deliberate events are verified here, separately from the zero-event sweeps.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {appendFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const out=process.argv.find(x=>x.startsWith('--out='))?.slice(6)
assert.ok(out,'Use --out=<new directory>')
mkdirSync(out)
const file=resolve(process.env.QZ_TEST_APP||'../网上泉州·百镇漫游.html')
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',
 args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const events=[],errors=[]
function log(type,data){
 const row={at:new Date().toISOString(),type,data}
 appendFileSync(resolve(out,'browser.jsonl'),JSON.stringify(row)+'\n')
 if(['pageerror','error','external','crash','webglcontextcreationerror'].includes(type))errors.push(row)
 if(type==='warning'&&/WebGL.*(?:INVALID_|OUT_OF_MEMORY|too many errors|CONTEXT_LOST|shader error)/i.test(data))errors.push(row)
}
try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
 p.on('pageerror',e=>log('pageerror',e.stack||String(e)))
 p.on('console',m=>log(m.type(),m.text()))
 p.on('crash',()=>log('crash','renderer'))
 p.on('request',r=>{if(/^https?:/i.test(r.url()))log('external',r.url())})
 await p.exposeFunction('recordGL',name=>{events.push(name);log(name,'#world')})
 await p.addInitScript(()=>{
  for(const name of ['webglcontextlost','webglcontextrestored','webglcontextcreationerror'])
   addEventListener(name,e=>window.recordGL(e.target.id==='world'?name:'unexpected '+name),true)
 })
 const ready=()=>p.waitForFunction(()=>!document.querySelector('#loading')&&window.quanzhou?.bus.nearby==='钟楼')
 const key=k=>p.keyboard.press(k)
 const ride=async()=>{
  await key('Enter')
  await p.locator('[data-bus-stop="闽台缘博物馆"]').click()
  await p.locator('[data-bus-action="ride"]').click()
  await p.waitForFunction(()=>window.quanzhou.bus.time>=.25)
 }
 const arrive=async()=>{
  await key('Space')
  await p.waitForFunction(()=>!window.quanzhou.bus.current&&window.quanzhou.bus.nearby==='泉州华侨历史博物馆')
  assert.equal(await p.evaluate(()=>window.quanzhou.bus.transfer.at(-1)?.to),'闽台缘博物馆')
  await key('Enter')
  await p.locator('[data-bus-action="ride"]').click()
  await p.waitForFunction(()=>window.quanzhou.bus.time>=.25)
  await key('Space')
  await p.waitForFunction(()=>!window.quanzhou.bus.current&&window.quanzhou.bus.nearby==='闽台缘博物馆')
 }
 await p.goto(pathToFileURL(file).href+'#bus')
 await ready()
 await ride()
 const before=await p.evaluate(async()=>{
  const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl2')
  const ext=gl.getExtension('WEBGL_lose_context')
  if(!ext)throw Error('WEBGL_lose_context unavailable')
  window.testLoss=ext
  const lost=new Promise(resolve=>canvas.addEventListener('webglcontextlost',()=>resolve(),{once:true}))
  ext.loseContext()
  await lost
  return {lost:gl.isContextLost(),time:window.quanzhou.bus.time,destination:window.quanzhou.bus.destination}
 })
 log('paused',before)
 assert.ok(before.lost&&before.time>=.25)
 assert.equal(before.destination,'泉州华侨历史博物馆')
 await p.waitForTimeout(650)
 assert.equal(await p.evaluate(()=>window.quanzhou.bus.time),before.time)
 await p.evaluate(()=>window.testLoss.restoreContext())
 await p.waitForFunction(t=>window.quanzhou.bus.time>t+.2,before.time)
 const after=await p.evaluate(()=>({
  lost:document.querySelector('#world').getContext('webgl2').isContextLost(),
  destination:window.quanzhou.bus.destination,time:window.quanzhou.bus.time
 }))
 log('resumed',after)
 assert.ok(!after.lost&&after.destination===before.destination)
 await p.screenshot({path:resolve(out,'restored.png')})
 await arrive()
 for(let i=1;i<=2;i++){
  await p.reload()
  await ready()
  await ride()
  await arrive()
  log('reloaded',i)
 }
 assert.deepEqual(events,['webglcontextlost','webglcontextrestored'])
 assert.deepEqual(errors,[])
 log('passed',{events,errors})
 console.log('WebGL recovery, arrival and two reloads passed')
}finally{await browser.close()}
