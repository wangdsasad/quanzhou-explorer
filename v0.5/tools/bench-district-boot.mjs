import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=resolve('验收/全图街区P1.5'),all=[]
const versions=process.argv.slice(2)
for(const variant of versions.length?versions:['P1','全图','全图','P1']){
 let preview
 const web=variant==='网页'
 if(web){
  const {preview:serve}=await import('vite')
  preview=await serve({configFile:false,build:{outDir:'dist'},preview:{host:'127.0.0.1',port:0,open:false}})
 }
 const file=variant==='P1'?'验收/新华路P1.5/P1/网上泉州·百镇漫游.html':'../网上泉州·百镇漫游.html'
 const url=web?'http://127.0.0.1:'+preview.httpServer.address().port+'/':pathToFileURL(resolve(file)).href
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},offline:!web})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))errors.push(m.text().slice(0,400))})
  p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url())})
  await p.addInitScript(()=>{
   const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
   bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
   window.city=()=>scenes.find(s=>s.userData.buildingStream)
  })
  const start=performance.now()
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:60000})
  await p.waitForSelector('#loading',{state:'detached',timeout:50000})
  const external=Math.round(performance.now()-start)
  const snap=await p.evaluate(()=>{
   const q=window.quanzhou,s=q.state
   const gl=document.querySelector('#world').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {boot:q.terrain.startup,phases:q.streetRenderStats?.timings,
    gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',ride:s.ride,
    x:s.x,z:s.z,tris:s.tris,districts:window.city()?.userData.districts,ready:Math.round(performance.now())}
  })
  console.log(variant,external,JSON.stringify(snap.boot),snap.gpu)
  assert.ok(snap.ride&&snap.tris>0)
  if(variant!=='P1')assert.ok(snap.districts?.plans>0)
  if(web){
   await p.keyboard.press('v')
   await p.waitForFunction(()=>window.quanzhou.state.god)
   await p.keyboard.press('Enter')
   await p.waitForFunction(()=>!window.quanzhou.state.god)
  }
  assert.deepEqual(errors,[])
  all.push({variant,external,...snap,errors})
  await writeFile(resolve(root,web?'网页实测.json':'离线启动.json'),JSON.stringify(web?all.at(-1):all.filter(r=>r.variant!=='网页'),null,1)+'\n')
 }finally{
  await browser.close()
  if(preview)await preview.close()
 }
}