import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'

const viewport={width:1500,height:844},dir='tests/props'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[],runs=[]
const page=await browser.newPage({viewport,offline:true})
page.on('pageerror',e=>errors.push(String(e)))
const key=k=>page.keyboard.press(k)
const wait=ms=>page.waitForTimeout(ms)
try{
 await page.goto(pathToFileURL(resolve('tests/integration/west100-v05.html')).href)
 await page.waitForFunction(()=>!!window.quanzhou?.props,null,{timeout:30000})
 const gpu=await page.evaluate(()=>{
  const gl=document.getElementById('world').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
 })
 // Native browser animation frames only. Keep the player at the West Street
 // spawn. Camera framing varies by prop as it does during normal gameplay.
 async function measure(name,ms,rockets=false){
  const stats=await page.evaluate(({ms,rockets})=>new Promise(resolve=>{
   const deltas=[]
   let start,last,next=0
   function frame(t){
    if(!start)start=t
    if(last)deltas.push(t-last)
    last=t
    if(rockets&&t>=next){
     next=t+1880
     for(const code of ['KeyL','KeyJ'])for(const ev of ['keydown','keyup'])
      window.dispatchEvent(new KeyboardEvent(ev,{code,bubbles:true}))
    }
    if(t-start<ms){requestAnimationFrame(frame);return}
    const elapsed=t-start,n=deltas.length
    deltas.sort((a,b)=>a-b)
    const percentile=f=>+deltas[Math.floor(f*n)].toFixed(2)
    const {draw,tris}=window.quanzhou.state,{id,soup,bursts}=window.quanzhou.props
    resolve({elapsedMs:Math.round(elapsed),frames:n,fps:+(n*1000/elapsed).toFixed(2),p50Ms:percentile(.5),
     p95Ms:percentile(.95),p99Ms:percentile(.99),over33ms:deltas.filter(d=>d>33.6).length,
     endDraw:draw,endTriangles:tris,id,shots:soup?.shots??0,bursts})
   }
   requestAnimationFrame(frame)
  }),{ms,rockets})
  console.log(name,stats)
  runs.push({name,...stats})
 }
 await wait(1350)
 await measure('daylight',4000)
 await key('1');await key('l');await page.keyboard.down('j');await wait(1500)
 await measure('continuous soup',6000)
 await page.keyboard.up('j');await key('x')
 await key('n');await key('n');await wait(2400)
 await measure('night',4000)
 await key('2');await key('j');await wait(800)
 await measure('sparkler',4000)
 await key('3');await key('j');await wait(1850)
 await measure('fireworks',6000,true)
 await key('x');await wait(4500)
 assert.ok(runs[1].shots>20&&runs[4].bursts>=3)
 const {id,soup,sparks,rockets}=await page.evaluate(()=>window.quanzhou.props)
 assert.ok(id===0&&!sparks&&!rockets&&soup.debris+soup.airborne+soup.pools===0)
 assert.deepEqual(errors,[])
 await mkdir(dir,{recursive:true})
 await writeFile(dir+'/performance.json',JSON.stringify({viewport,gpu,browser:browser.version(),runs},null,2)+'\n')
}finally{await browser.close()}
