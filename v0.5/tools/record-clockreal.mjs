// Capture the actual offline WebGL buffer, before the browser discards it.
// Each frame advances the normal game loop once. No external imagery or audio.
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const fps=25,viewport={width:1600,height:900}
const extended=process.argv.includes('--clock300')
const out=resolve(process.env.SHOTS||(extended?'tests/clock300':'tests/clockreal'))
const file=pathToFileURL(resolve(process.env.QZ_TEST_APP||(extended?'../网上泉州·东西街300米写实版.html':'../网上泉州·东西街100米写实版.html'))).href
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const movie=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-preset','veryfast','-threads','5','-movflags','+faststart',resolve(out,extended?'东西街300米骑行.mp4':'东西街骑行.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
const closed=once(movie,'close')
const log={viewport,fps,network:[],errors:[],shots:[]}
async function shot(name,hash,lights,wet,total,warm){
 const page=await browser.newPage({viewport,offline:true})
 page.on('pageerror',e=>log.errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))log.errors.push(m.text().slice(0,1000))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))log.network.push(r.url())})
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let render,now
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!render||fn===render)){render=fn;return -1}
   return raf(fn)
  }
  let out,ctx
  window.advance=(delta,save=false)=>{
   render(now=(now??performance.now())+delta)
   if(!save)return
   const canvas=document.getElementById('world')
   if(!out){
    out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height
    ctx=out.getContext('2d')
   }
   ctx.drawImage(canvas,0,0);ctx.font='600 13px Arial';ctx.fillStyle='#0008'
   ctx.fillRect(0,out.height-26,279,26);ctx.fillStyle='#fff'
   ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',13,out.height-9)
   return out.toDataURL('image/jpeg',.964).split(',')[1]
  }
 })
 await page.goto(file+hash,{timeout:100000})
 await page.waitForFunction(()=>!!window.quanzhou&&window.advance&&!document.getElementById('loading'),null,{timeout:75000,polling:100})
 const press=k=>page.keyboard.press(k)
 const advance=(dt=40,save=false)=>page.evaluate(([dt,save])=>window.advance(dt,save),[dt,save])
 await advance();await press('u')
 for(let j=0;j<lights;j++){await press('n');await advance()}
 if(wet)await press('b')
 for(let j=0;j<warm;j++)await advance(100)
 const sample=()=>page.evaluate(()=>{
  const {x,z,hour,wet,ride,camDirection}=window.quanzhou.state
  return {x,z,hour,wet,ride,camDirection}
 })
 const start=await sample()
 await page.keyboard.down('w')
 let gas=true
 // Yield before the east crossing and at the wet approach to the gate.
 const stop=hash==='#east'?79:wet?81:total
 for(let i=0;i<total;i++){
  if(extended){
   if(i===181||i===400)await press('n')
   if(i===534)await press('b')
  }
  const speed=extended?0:await page.evaluate(()=>window.quanzhou.state.speed)
  if(gas&&speed>8.14){await page.keyboard.up('w');gas=false}
  if(!gas&&speed<7.74&&i<stop){await page.keyboard.down('w');gas=true}
  if(i===stop){
   await page.keyboard.up('w');gas=false
   await page.keyboard.down('Space')
  }
  const jpg=Buffer.from(await advance(1000/fps,true),'base64')
  if(!movie.stdin.write(jpg))await once(movie.stdin,'drain')
  if(extended?[122,242,359,493,614].includes(i):i===4||i===29||i===55||i===total-1)await writeFile(resolve(out,name+'-'+i+'.jpg'),jpg)
 }
 await page.keyboard.up('w')
 if(stop<total)await page.keyboard.up('Space')
 const end=await sample()
 assert.ok(start.ride&&end.ride&&Math.abs(end.x-start.x)>8,'Ride did not progress')
 if(extended)assert.ok(end.x>146&&start.x< -148&&end.hour>19&&end.wet)
 log.shots.push({name,total,start,end})
 console.log(name,start.x,end.x,end.z,log.errors.length)
 await page.close()
}
try{
 if(extended)await shot('ride','#west300',0,false,633,14)
 else{
  await shot('west-ride','',0,false,129,19)
  await shot('east-ride','#east',0,false,107,13)
  await shot('east-lamps','#east',2,false,108,3)
  await shot('west-rain','',2,true,106,23)
 }
}finally{
 movie.stdin.end()
 await browser.close()
 const [status]=await closed
 await writeFile(resolve(out,'ride.json'),JSON.stringify(log,null,2))
 assert.equal(status,0)
}
assert.deepEqual(log.errors,[])
assert.deepEqual(log.network,[])
