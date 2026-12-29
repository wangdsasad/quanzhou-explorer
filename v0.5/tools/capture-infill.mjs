import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const target=process.argv[2]||'正式'
const root='验收/百镇补密P1.6'
const file='网上泉州·百镇漫游.html'
const source=process.env.QZ_CAPTURE_BUILD||'正式'
const path=resolve(source==='正式'?'..':resolve(process.env.QZ_INFILL_STAGE||root,source),file)
const out=resolve(root,target)
await mkdir(out,{recursive:true})
const report={target,source,errors:[],shots:[],rounds:[]}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:1})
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
  await wait(32)
 }
 const shot=async key=>{
  const state=await stats()
  const sample=await page.evaluate(async()=>{
   const samples=[],tris=[],draw=[]
   let t=performance.now()
   for(let i=0;i<48;i++){
    await new Promise(requestAnimationFrame)
    const now=performance.now(),q=window.quanzhou.state
    samples.push(now-t);t=now;tris.push(q.tris);draw.push(q.draw)
   }
   const rank=(a,f=.5)=>a.sort((a,b)=>a-b)[Math.floor(a.length*f)]
   return {median:rank(samples),p95:rank(samples,.95),max:Math.max(...samples),over33:samples.filter(x=>x>33.33).length,tris:rank(tris),draw:rank(draw)}
  })
  report.shots.push({key,...state,sample})
  console.log(key,state.neighborhoods?.byType.join(','),sample.draw,sample.tris,sample.p95.toFixed(1))
  await page.screenshot({path:resolve(out,key+'.jpg'),quality:94})
  await writeFile(resolve(out,'机位.json'),JSON.stringify(report,null,1))
 }

 const turn=async(from,to,dy=0)=>{
  const delta=from-to,dx=Math.round(Math.atan2(Math.sin(delta),Math.cos(delta))/.0041)
  await page.mouse.move(720-dx/2,450-dy/2);await page.mouse.down()
  await page.mouse.move(720+dx/2,450+dy/2);await page.mouse.up()
 }
 const views=JSON.parse(await readFile('tools/density-views.json','utf8'))
 const districts=JSON.parse(await readFile(resolve(root,'全图核查.json'),'utf8')).byTown
 for(const name of (process.env.QZ_TOWNS??'').split(',').filter(Boolean)){
  const town=Object.keys(districts).find(v=>v.endsWith('/'+name))
  const [x,z,bx,bz]=districts[town].sample
  const yaw=Math.atan2(bx-x,bz-z)
  views.push([name+'-街头',x,z,0,yaw,-62],[name+'-俯瞰',x-Math.sin(yaw)*82,z-Math.cos(yaw)*82,97,yaw,.68])
 }
 for(const [key,x,z,h,yaw,tilt] of views){
  if(process.argv[3]&&!new RegExp(process.argv[3]).test(key))continue
  if(!h){
   await visit(x-4,z-4,14,4)
   await turn(-Math.PI*.75,yaw)
   await page.keyboard.press('Enter');await wait(16)
   await turn((await stats()).yaw,yaw,tilt)
  }else{
   await visit(x-5,z-5,h,5)
   await turn(-Math.PI*.75,yaw,Math.round((Math.atan2(1-h,5*Math.SQRT2)+tilt)/.0034))
  }
  await wait(38)
  await page.waitForFunction(()=>!window.city().userData.densityTrial?.queued,null,{timeout:12000})
  await wait(8)
  await shot(key)
  assert.equal(report.shots.at(-1).walk,!h)
 }
 assert.deepEqual(report.errors,[])
}finally{
 await writeFile(resolve(out,'机位.json'),JSON.stringify(report,null,1))
 await browser.close()
}