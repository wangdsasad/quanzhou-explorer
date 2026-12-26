// Optional local preview. Captures the playable build at a fixed presentation
// rate, keeping attribution visible and browser-dependent audio out of the recording.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
export async function recordPreview(page,advance,frames,dir){
 const key=page.keyboard,fps=30
 const encode=spawn(process.env.FFMPEG||'ffmpeg',[
  '-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
  '-vcodec','mjpeg','-i','pipe:0','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast',
  '-crf','17','-movflags','+faststart',dir+'/walking.mp4'
 ],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const exit=once(encode,'close')
 let total=0
 async function shoot(n){
  for(let i=0;i<n;i++){
   await advance(1000/fps)
   const jpeg=await page.screenshot({type:'jpeg',quality:95})
   if(!encode.stdin.write(jpeg))await once(encode.stdin,'drain')
   total++
  }
 }
 async function start(site){
  await page.evaluate(k=>k==='steps'?window.quanzhou.landAt(2):window.quanzhou.spawn(k),site)
  if(!await page.evaluate(()=>document.body.classList.contains('clean')))await key.press('u')
  await frames(260)
 }
 try{
  await start(1)
  await shoot(12);await key.down('w');await shoot(50)
  await key.down('Shift');await shoot(59)
  await key.up('w');await key.down('s');await shoot(39)
  await key.up('s');await key.up('Shift');await shoot(24)
  await start(1)
  // Turn the orbit through a quarter circle and follow the street side-on.
  await page.mouse.move(870,410);await page.mouse.down()
  await page.mouse.move(487,410,{steps:6});await page.mouse.up()
  await key.press('t');await key.press('t');await frames(720)
  await key.down('d');await frames(1380);await shoot(37)
  await key.down('Shift');await shoot(30);await key.press('Space');await shoot(38)
  await key.up('d');await key.up('Shift');await shoot(23)
  await start('steps')
  await key.down('w');await key.down('Shift');await frames(1620)
  await key.up('Shift');await shoot(62)
  await key.up('w');await shoot(13)
  await start(1)
  await key.down('s');await key.down('Shift')
  for(let j=0;j<125;j++){
   const {x,z}=await advance(120)
   if(x*Math.cos(.15)+z*Math.sin(.15)>-40.2)break
  }
  await key.up('s');await key.up('Shift');await frames(650)
  await key.down('d');await key.down('q');await frames(550)
  await shoot(40)
  await key.press('Space');await shoot(31)
  await key.up('q');await key.up('d');await shoot(18)
  console.log('Preview frames',total)
 }finally{
  encode.stdin.end()
  const [status]=await exit
  if(status!==0)throw new Error('FFmpeg returned '+status)
 }
}
