import {chromium} from 'playwright'
import {preview} from 'vite'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'

export const out=resolve('验收/精细建筑按需加载')
export async function withGame(run,{offline=false,west=false,pack=false,hash='bingzhengtang',solo=false}={}){
 await mkdir(out,{recursive:true})
 const server=offline?null:await preview({configFile:false,build:{outDir:process.env.QZ_BENCH_WEB||'dist'},
  preview:{host:'127.0.0.1',port:5420,open:false}})
 const browser=await chromium.launch({
  ...(process.env.QZ_BROWSER_PATH?{executablePath:process.env.QZ_BROWSER_PATH}:{channel:process.env.BROWSER||'chrome'}),
  args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling']
 })
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,offline})
  const errors=[],requests=[]
  p.setDefaultTimeout(45000)
  const fatal=new Promise((_,reject)=>p.on('pageerror',e=>{errors.push(String(e));reject(e)}))
  p.on('console',m=>{if(m.type()==='error'||/CONTEXT_LOST_WEBGL/.test(m.text())){const s=m.text().slice(0,260);errors.push(s);console.log(s)}})
  p.on('response',r=>{if(r.url().includes('/landmarks/'))requests.push(new URL(r.url()).pathname.split('/').pop())})
  await p.addInitScript(()=>{
   const bus=window.__THREE_DEVTOOLS__=new EventTarget()
   bus.addEventListener('observe',e=>{
    if(typeof e.detail.renderBufferDirect==='function')window.renderer=e.detail
   })
   window.waitFrames=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
  })
  const file=pack?'离线分包/网上泉州·百镇漫游.html':west?'tests/integration/west100-v05.html':'../网上泉州·百镇漫游.html'
  const url=server?.resolvedUrls.local[0]??pathToFileURL(resolve(file)).href
  await p.goto(url+'?terrainTest'+(solo?'&singleDetail':'')+'#'+hash,{waitUntil:'commit'})
  await Promise.race([fatal,p.waitForFunction(()=>window.quanzhou?.detailBuildings&&!document.getElementById('loading'),null,{timeout:90000})])
  const hardware=await p.evaluate(()=>{
   const gl=window.renderer.getContext()
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,viewport:[innerWidth,innerHeight]}
  })
  console.log('game ready',browser.version(),hardware)
  const result=await run(p,{hardware:{...hardware,browser:browser.version()},requests,errors})
  if(errors.length)throw Error(errors.slice(0,3).join(' / '))
  return result
 }finally{await browser.close();await server?.close()}
}
