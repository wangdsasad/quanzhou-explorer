import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Capture actual game frames, with the game's own camera, animation and
// effects. No shaders or scene data are overridden for this silent clip.
const dir=resolve('tests/props'),fps=30
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
const video=spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an',
 '-pix_fmt','yuv420p','-c:v','libx264','-crf','18','-preset','fast','-movflags','+faststart',resolve(dir,'西街道具试玩.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
const done=once(video,'close')
try{
 await page.addInitScript(()=>{
  const native=requestAnimationFrame.bind(window)
  let draw,now,ctx
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!draw||draw===fn)){draw=fn;return -1}
   return native(fn)
  }
  window.capture=ms=>{
   draw(now=(now??performance.now())+Math.abs(ms))
   if(ms<0)return
   const game=document.getElementById('world')
   if(!ctx){
    const out=document.createElement('canvas');out.width=game.width;out.height=game.height
    ctx=out.getContext('2d');ctx.font='14px Arial'
   }
   ctx.drawImage(game,0,0)
   ctx.fillStyle='#0008';ctx.fillRect(0,game.height-26,274,26)
   ctx.fillStyle='white';ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',8,game.height-8)
   return ctx.canvas.toDataURL('image/jpeg',.958).split(',')[1]
  }
 })
 const key=page.keyboard,press=k=>key.press(k)
 const open=async(hash='')=>{
  await page.goto('about:blank')
  await page.goto(pathToFileURL(resolve('tests/integration/west100-v05.html')).href+hash)
  await page.waitForFunction(()=>!!window.quanzhou?.props,null,{polling:100,timeout:30000})
  await press('u')
  await page.mouse.move(715,405)
 }
 const wait=ms=>page.evaluate(ms=>{for(;ms>0;ms-=60)window.capture(-Math.min(ms,60))},ms)
 const film=async(n,move)=>{
  for(let i=0;i<n;i++){
   if(move)await move(i/n)
   const frame=await page.evaluate(ms=>window.capture(ms),1000/fps)
   if(!video.stdin.write(Buffer.from(frame,'base64')))await once(video.stdin,'drain')
  }
 }
 await open()
 await press('1');await page.mouse.wheel(0,-255);await wait(650)
 await film(12);await press('j');await film(36)
 await press('l');await key.down('j');await page.mouse.down()
 await film(64,u=>page.mouse.move(715+Math.round(39*Math.sin(2*Math.PI*u)),405))
 await key.up('j');await page.mouse.up();await film(30)
 await open('#clock')
 await press('1');await page.mouse.down();await page.mouse.move(1018,405);await page.mouse.up()
 await wait(400);await key.down('j');await film(18);await key.up('j');await film(61)
 assert.equal(await page.evaluate(()=>window.quanzhou.props.soup.lastHit),'行人')
 await open()
 await press('n');await press('n');await press('2')
 await page.mouse.wheel(0,-448);await wait(650)
 await press('j');await page.mouse.down()
 await film(48,u=>page.mouse.move(715-Math.round(120*u),405))
 await press('j')
 await film(54,u=>page.mouse.move(595-Math.round(96*u),405))
 await page.mouse.up()
 await open()
 await press('n');await press('n');await press('3');await wait(760)
 await press('j');await film(69)
 await press('l');await press('l');await press('j');await film(67)
 await press('l');await press('l');await press('j');await film(126)
 assert.equal(await page.evaluate(()=>window.quanzhou.props.bursts),3)
 assert.deepEqual(errors,[])
}finally{
 video.stdin.end()
 await browser.close()
 const [code]=await done
 assert.equal(code,0)
}
