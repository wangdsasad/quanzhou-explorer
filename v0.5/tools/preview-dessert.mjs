// Record this offline page only. The sound tap uses the game's output stream,
// never a microphone, desktop capture, or changes to system audio settings.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,mkdtemp,writeFile,rm,rmdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const out=resolve('tests/dessert'),tmp=await mkdtemp(resolve(tmpdir(),'qz-dessert-'))
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
 await p.addInitScript(()=>{
  const connect=AudioNode.prototype.connect
  let recorder,chunks=[],stream,begin
  AudioNode.prototype.connect=function(...args){
   if(args[0]===this.context.destination){
    if(!recorder){
     stream=this.context.createMediaStreamDestination()
     recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus'})
     recorder.ondataavailable=e=>chunks.push(e.data)
     begin=Date.now()
     recorder.start()
    }
    connect.call(this,stream)
   }
   return connect.apply(this,args)
  }
  window.captureCues=async()=>{
   const stopped=new Promise(done=>recorder.onstop=done)
   recorder.stop();await stopped
   const reader=new FileReader()
   const url=await new Promise(done=>{reader.onload=()=>done(reader.result);reader.readAsDataURL(new Blob(chunks))})
   return {begin,data:url.split(',')[1]}
  }
 })
 await p.goto(pathToFileURL(resolve('tests/integration/west100-v05.html')).href)
 await p.waitForFunction(()=>!!window.quanzhou)
 const capture=await p.context().newCDPSession(p)
 const frames=[]
 capture.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  frames.push({time:metadata.timestamp,data:Buffer.from(data,'base64')})
  void capture.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
 })
 await capture.send('Page.startScreencast',{format:'jpeg',quality:93,maxWidth:1440,maxHeight:810,everyNthFrame:1})
 const wait=t=>p.waitForTimeout(t)
 const press=async(act,num,delay=380)=>{
  const el=p.locator('[data-do="'+act+'"]'+(num===undefined?'':'[data-val="'+num+'"]')).first()
  await el.click()
  await wait(delay)
 }
 await wait(1250);await p.locator('#openDessert').click()
 await wait(1380)
 const drag=async (selector,index)=>{
  const a=await p.locator(selector).boundingBox(),z=await p.locator('[data-slot="'+index+'"]').boundingBox()
  await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down()
  for(let i=1;i<=26;i++){
   const t=.5-.5*Math.cos(Math.PI*i/26)
   await p.mouse.move((a.x+a.width/2)*(1-t)+(z.x+z.width/2)*t,
    (a.y+a.height/2)*(1-t)+(z.y+z.height/2)*t-65*Math.sin(t*Math.PI))
   await wait(19)
  }
  await p.mouse.up();await wait(480)
  assert.ok(await p.locator(selector).isHidden())
 }
 for(const n of [8,4,18,23])await press('item',n,520)
 await wait(490);await press('primary',undefined,1110)
 await press('snack',0,1500);await press('shake',undefined,730)
 await press('urn',1,2450);await press('ice',1,1140)
 await drag('#qs-bowl',1)
 await press('shake',undefined,860);await press('spice',1,860)
 await p.waitForFunction(()=>document.getElementById('qs-heatstate').textContent.startsWith('金黄'))
 await wait(1200);await press('take',undefined,1720)
 await drag('#qs-boat',0)
 await wait(390);await press('serve',undefined,4640)
 assert.match(await p.locator('#bill').innerText(),/100/)
 assert.equal(await p.locator('#cashValue').innerText(),'¥14')
 await capture.send('Page.stopScreencast')
 const cues=await p.evaluate(()=>window.captureCues())
 const sound=resolve(tmp,'shop.webm')
 await writeFile(sound,Buffer.from(cues.data,'base64'))
 const t0=frames[0].time,offset=Math.max(0,cues.begin/1000-t0)
 const fps=30
 const ff=spawn('ffmpeg',['-loglevel','error','-nostdin','-y','-f','image2pipe','-framerate',String(fps),
  '-vcodec','mjpeg','-i','pipe:0','-itsoffset',String(offset),'-i',sound,
  '-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-preset','fast','-c:a','aac','-b:a','128k',
  '-movflags','+faststart',resolve(out,'四果汤店实机试玩.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 let index=0
 for(let step=0;step/fps<=frames.at(-1).time-t0;step++){
  while(frames[index+1]&&frames[index+1].time-t0<=step/fps)index++
  if(!ff.stdin.write(frames[index].data))await once(ff.stdin,'drain')
 }
 ff.stdin.end();assert.equal((await done)[0],0)
 console.log('Recorded',frames.length,'frames with in-game sound')
}finally{
 await browser.close()
 await rm(resolve(tmp,'shop.webm'),{force:true})
 await rmdir(tmp)
}
