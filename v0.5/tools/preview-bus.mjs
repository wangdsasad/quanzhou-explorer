// Deterministic tour using actual input and the offline game's frame loop.
// Mix the same Web Audio effects and station announcements on a virtual clock.
import {chromium} from 'playwright'
import {build} from 'vite'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const out='tests/bus',tmp='dist/test-bus'
await mkdir(out,{recursive:true});await mkdir(tmp,{recursive:true})
const fps=24,rate=24000,intro=32,plan=44,ride=7*fps,end=36
const stops=process.argv.includes('--stops')
const transfer=stops||process.argv.includes('--transfer')
const pickAfter=32,freeze=48
const destinations=transfer?['关帝庙','晋江酒厂','五店市东（石鼓庙）']:['西湖公园','蟳埔菜市']
const result=await build({configFile:false,logLevel:'error',build:{
 write:false,lib:{entry:'src/transit/audio.ts',name:'busMix',formats:['iife']}
}})
const mix=result.flatMap(b=>b.output).find(f=>f.type==='chunk').code
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
let encoder
try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 await p.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let next,now
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!next||fn===next)){next=fn;return -1}
   return raf(fn)
  }
  window.stepBus=ms=>{now??=performance.now();next(now+=ms)}
 })
 await p.addScriptTag({content:mix})
 const data=await p.evaluate(async({destinations,rate,fps,intro,plan,ride,end,stops,pickAfter,freeze})=>{
  const samples=new Float32Array(((intro+plan+ride+end)*destinations.length+(stops?freeze*2:0))*rate/fps)
  for(const [i,name] of destinations.entries()){
   const audio=new OfflineAudioContext(1,rate*7,rate)
   const area=destinations.length===3?['old','river','old'][i]:i?'coast':'lake'
   window.busMix.busAudio(audio,name,0,{area,retro:destinations.length===3?i===2:i===1,
    variant:destinations.length===3?i:0,rain:stops&&i===2,night:i===2})
   const buf=await audio.startRendering()
   const offset=(i*(intro+plan+ride+end)+intro+plan+(stops&&i?freeze:0))*rate/fps
   const wave=buf.getChannelData(0)
   if(stops&&!i){
    const split=pickAfter*rate/fps
    for(let j=0;j<240;j++){wave[split-1-j]*=j/240;wave[split+j]*=j/240}
    samples.set(wave.subarray(0,split),offset)
    samples.set(wave.subarray(split),offset+split+freeze*rate/fps)
   }else samples.set(wave,offset)
  }
  if(!samples.some(n=>Math.abs(n)>.05))throw Error('Silent output')
  const bytes=new Uint8Array(samples.buffer)
  let text=''
  for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(text)
 },{destinations,rate,fps,intro,plan,ride,end,stops,pickAfter,freeze})
 const file=tmp+'/bus.f32'
 await writeFile(file,Buffer.from(data,'base64'))
 encoder=spawn(process.env.FFMPEG||'ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y',
  '-f','f32le','-ar',String(rate),'-ac','1','-i',file,
  '-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
  '-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','17','-c:a','aac','-b:a','96k',
  '-movflags','+faststart',out+(stops?'/中途下车与逐站停靠.mp4':transfer?'/钟楼到五店市.mp4':'/泉州公交试玩.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(encoder,'close')
 const snap=async(copies=1,name)=>{
  const jpg=await p.screenshot({type:'jpeg',quality:93})
  if(name)await writeFile(out+'/'+name+'.jpg',jpg)
  for(let i=0;i<copies;i++)if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain')
 }
 const step=(ms=1000/fps)=>p.evaluate(ms=>window.stepBus(ms),ms)
 p.on('pageerror',e=>console.error(e))
 for(const [i,dest] of destinations.entries()){
  if(!transfer||!i){
   await p.goto(pathToFileURL(resolve('../网上泉州·百镇漫游.html')).href+'#bus')
   await p.waitForFunction(()=>window.quanzhou?.bus.nearby==='钟楼',null,{polling:100,timeout:45000})
  }
  if(i)await p.keyboard.press('n')
  if(stops&&i===2)await p.keyboard.press('b')
  await step(100);await step(100)
  await p.mouse.move(1,1)
  await snap(intro,i||transfer?null:'钟楼站')
  await p.keyboard.press('Enter')
  if(stops){
   const name=['海关大楼','晋江酒厂','晋江博物馆'][i]
   await p.locator('#busPanel input').fill(name)
   await p.locator('[data-bus-stop="'+name+'"]').click()
  }else if(!transfer||!i){
   if(transfer)await p.locator('#busPanel input').fill('五店市')
   await p.locator('[data-bus-stop="'+(transfer?destinations.at(-1):dest)+'"]').click()
  }
  await p.mouse.move(1,1);await p.waitForTimeout(280)
  await snap(plan,transfer&&!stops&&!i?'钟楼到五店市·换乘方案':null)
  await p.locator(stops&&i===2?'[data-bus-action=local]':'[data-bus-action=ride]').click()
  if(!(stops&&!i)&&await p.evaluate(()=>window.quanzhou.bus.current?.to)!==dest)throw Error('Unexpected destination, expected '+dest)
  await p.mouse.move(1,1)
  for(let j=0;j<ride;j++){
   if(stops&&!i&&j===pickAfter){
    await p.keyboard.press('x')
    await p.locator('[data-exit="关帝庙"]').hover()
    await p.waitForTimeout(250);await snap(freeze,'车内选站')
    await p.locator('[data-exit="关帝庙"]').click();await p.mouse.move(1,1)
   }
   await step()
   await snap(1,j===82?(stops?['古城街景','过江夕照','雨夜铛铛车'][i]:!transfer?(i?'蟳埔方向':'西湖方向'):null):null)
  }
  if(stops&&i===2){
   await p.locator('[data-alight]').hover()
   await snap(freeze,'逐站停靠')
   await p.locator('[data-alight]').click();await p.mouse.move(1,1)
  }
  await step(80);await step(80)
  if(await p.evaluate(()=>window.quanzhou.bus.nearby)!==dest)throw Error('Missed stop '+dest)
  await snap(end)
  console.log('Recorded',dest)
 }
 encoder.stdin.end()
 const [code]=await done
 if(code)throw Error('FFmpeg exit '+code)
}finally{
 if(encoder&&encoder.exitCode===null)encoder.stdin.end()
 await browser.close()
}
