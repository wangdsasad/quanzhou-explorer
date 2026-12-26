// Straight cuts between the playable third-person view and the built-in
// photo camera. No offline rendering, colour grading or motion interpolation.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {westPoint} from './west-views.mjs'
import assert from 'node:assert/strict'

const dir=resolve('tests/west100'),fps=30
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
const encode=spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an',
 '-pix_fmt','yuv420p','-c:v','libx264','-crf','19','-preset','medium','-movflags','+faststart',resolve(dir,'西街实机漫游.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
const exit=once(encode,'close')
let total=0
try{
 await page.addInitScript(()=>{
  const native=requestAnimationFrame.bind(window)
  let draw,now,out,ctx,pitch
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!draw||draw===fn)){draw=fn;return -1}
   return native(fn)
  }
  const step=ms=>{draw(now=(now??performance.now())+ms)}
  window.capture=ms=>{
   step(ms)
   const game=document.getElementById('world')
   if(!out){
    out=document.createElement('canvas');out.width=game.width;out.height=game.height
    ctx=out.getContext('2d');ctx.font='14px Arial'
   }
   ctx.drawImage(game,0,0)
   ctx.fillStyle='#0008';ctx.fillRect(0,out.height-26,274,26)
   ctx.fillStyle='white';ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',8,out.height-8)
   return out.toDataURL('image/jpeg',.963).split(',')[1]
  }
  window.moveView=([x,z,tx,tz,y,ty,fov])=>{
   const game=document.getElementById('world'),q=window.quanzhou
   const turn=(yaw,angle)=>{
    pitch??=q.state.pitch
    const dy=Math.round((pitch-angle)/.0034)
    pitch-=dy*.0034
    game.dispatchEvent(new PointerEvent('pointermove',{movementX:Math.round((q.state.yaw-yaw)/.0041),movementY:dy}))
   }
   const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
   const move=(code,d)=>{
    if(d<.001)return
    key('ShiftLeft',true);key(code,true)
    for(let ms=d*1000/21;ms>0;ms-=125)step(Math.min(ms,125))
    key(code,false);key('ShiftLeft',false)
   }
   const [cx,cy,cz]=q.state.cam
   turn(Math.atan2(x-cx,z-cz),0)
   move('KeyW',Math.hypot(x-cx,z-cz))
   move(y>cy?'KeyE':'KeyQ',Math.abs(y-cy))
   turn(Math.atan2(tx-x,tz-z),Math.atan2(ty-y,Math.hypot(tx-x,tz-z)))
   game.dispatchEvent(new WheelEvent('wheel',{deltaY:(fov-q.motion.fov)/.036}))
   step(20)
   if(Math.hypot(q.state.cam[0]-x,q.state.cam[2]-z,q.state.cam[1]-y)>.2)throw Error('Camera drift')
  }
 })
 await page.goto(pathToFileURL(resolve('tests/integration/west100-v05.html')).href)
 await page.waitForFunction(()=>!!window.quanzhou,null,{polling:100,timeout:30000})
 const key=page.keyboard
 async function shoot(seconds,button,speed=1){
  if(button)await key.down(button)
  for(let i=0;i<seconds*fps;i++){
   const s=await page.evaluate(ms=>window.capture(ms),1000*speed/fps)
   if(!encode.stdin.write(Buffer.from(s,'base64')))await once(encode.stdin,'drain')
   total++
  }
  if(button)await key.up(button)
  console.log(total)
 }
 const view=(m,v,t,f,y,ty,fov)=>page.evaluate(p=>window.moveView(p),[...westPoint(m,v),...westPoint(t,f),y,ty,fov])
 await key.press('u')
 await shoot(1)
 await shoot(5,'w')
 await key.press('p')
 await page.mouse.move(720,405);await page.mouse.down()
 await view(86.7,-1.4,78.3,8.45,1.84,4.58,52)
 // The photo camera normally flies at 6 m/s. Sample it at 1.2 m/s.
 await shoot(4,'a',.2)
 await view(88.8,3.48,82.91,-9.61,1.79,4.66,58)
 await shoot(3,'w',.2)
 await view(52.19,-2.3,43.93,8.77,1.72,4.82,55)
 await shoot(3,'d',.2)
 await view(98.6,2.96,104.1,-6.8,1.72,4.04,57)
 await shoot(3,'a',.2)
 await key.press('n');await key.press('n')
 await view(94.1,-1.65,82.2,7.82,1.67,3.97,54)
 await shoot(4,'w',.2)
 await page.mouse.up()
 assert.deepEqual(errors,[])
}finally{
 encode.stdin.end()
 await browser.close()
 const [status]=await exit
 assert.equal(status,0)
}
