// Record the offline build at fixed time intervals. No external models or audio.
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const folder='tests/actions',fps=24,nearby=process.argv.includes('--nearby'),direct=process.argv.includes('--street')
const duel=nearby||direct||process.argv.includes('--duel')
const output=nearby?'附近邀请与瓶装啤酒':direct?'街头实时划拳':duel?'嘉豪串烧与闽南划拳':'人物动作展示'
const tmp=nearby?'dist/test-nearby':'dist/test-duel',rate=24000,dest=folder+'/'+output+'.mp4'
await mkdir(folder,{recursive:true})
if(duel)await mkdir(tmp,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:[
 '--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader',
 ...(nearby?['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']:[])
]})
try{
 const context=await browser.newContext({offline:true,viewport:{width:1440,height:810}})
 await context.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let loop,now
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!loop||fn===loop)){loop=fn;return -1}
   return raf(fn)
  }
  window.advance=ms=>{now??=performance.now();loop(now+=ms)}
 })
 // Schedule the in-game sound effects on the very same timeline as the
 // fixed-step frames. Never record desktop, microphone or ambient audio.
 if(duel)await context.addInitScript(rate=>{
  window.audioTime=0
  window.AudioContext=class extends OfflineAudioContext{
   constructor(){super(1,rate*48,rate);window.mix=this}
   get currentTime(){return window.audioTime}
   get state(){return 'running'}
   createOscillator(){
    const oscillator=super.createOscillator(),start=oscillator.start.bind(oscillator)
    oscillator.start=(when=window.audioTime)=>start(when)
    return oscillator
   }
   createBufferSource(){
    const source=super.createBufferSource(),start=source.start.bind(source)
    source.start=(when=window.audioTime,...args)=>start(when,...args)
    return source
   }
  }
 },rate)
 async function load(page){
  page.on('pageerror',error=>console.error(error))
  await page.goto(pathToFileURL(resolve('../网上泉州·西街100米样板.html')).href)
  await page.waitForFunction(()=>!!window.quanzhou,null,{polling:100,timeout:45000})
 }
 const p=await context.newPage()
 await load(p)
 const peer=nearby?await context.newPage():null
 if(peer){
  // Shoot both sides at full resolution. The host (泉叔) opens the wheel
  // and the first tab supplies the walk-up, the round and the audio track.
  const {template}=await import('../src/avatar.ts')
  await peer.addInitScript(avatar=>localStorage.setItem('quanzhou.avatar.v1',JSON.stringify(avatar)),template(4))
  await load(peer)
  const looks=await Promise.all([p,peer].map(page=>page.evaluate(()=>window.quanzhou.avatar.template)))
  if(looks[1]!==4||looks[0]===looks[1])throw Error('Expected two different avatars including 泉叔')
  await peer.evaluate(()=>window.advance(100))
  // Stage the host just beyond joining range, offset from the walker's head.
  for(const [k,n] of [['w',28],['a',8]]){
   await peer.keyboard.down(k)
   await peer.evaluate(frames=>{for(let i=0;i<frames;i++)window.advance(100)},n)
   await peer.keyboard.up(k)
  }
  await peer.evaluate(()=>{for(let i=0;i<5;i++)window.advance(100)})
 }
 const encode=spawn(process.env.FFMPEG||'ffmpeg',[
  '-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
  '-vcodec','mjpeg','-i','pipe:0','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast',
  '-crf','17','-movflags','+faststart',duel?tmp+'/visual.mp4':dest
 ],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const exit=once(encode,'close')
 let total=0
 async function shot(copies=1,page=p){
  if(copies>1)await page.evaluate(()=>Promise.all(document.querySelector('#actionDialog').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))))
  const jpeg=await page.screenshot({type:'jpeg',quality:94})
  for(let i=0;i<copies;i++){
   if(!encode.stdin.write(jpeg))await once(encode.stdin,'drain')
   total++
  }
 }
 // The duel shares the street renderer, simulation clock and pointer input.
 const street=async (n,page=p)=>{
  const background=page===p?peer:p
  let state
  for(let j=0;j<n;j++){
   // One background step per three recorded frames, capped at 125 ms.
   if(background&&total%3===2)await background.evaluate(({total,fps})=>{
    window.audioTime=(total-2)/fps
    window.advance(3000/fps)
    window.audioTime=(total+1)/fps
   },{total,fps})
   state=await page.evaluate(({total,fps,duel})=>{
    if(duel)window.audioTime=total/fps
    window.advance(1000/fps)
    if(duel){
     window.audioTime=(total+1)/fps
     const {phase,time,turn,winner}=window.quanzhou.duel
     return {phase,time,turn,winner}
    }
   },{total,fps,duel})
   await shot(1,page)
  }
  return state
 }
 async function overhead(page,selector){
  const rect=await page.locator(selector).boundingBox()
  const {width,height}=page.viewportSize()
  if(!rect||rect.width<=0||rect.height<=0||rect.x<0||rect.y<0||
    rect.x+rect.width>width||rect.y+rect.height>height)throw Error('Head prompt out of frame: '+selector)
 }
 async function host(page){
  await page.bringToFront()
  await street(8,page)
  await page.keyboard.press('y');await shot(13,page)
  await page.keyboard.press('8')
  if(!await page.locator('#wheelSlots button:nth-child(8)[data-clip="duel"][aria-pressed="true"]').isVisible())
   throw Error('Wheel slot 8 was not selected')
  await shot(32,page)
  await page.keyboard.press('Space')
  await street(8,page)
  if(!await page.evaluate(()=>window.quanzhou.nearby.phase==='hosting'&&!window.quanzhou.duel.active))
   throw Error('Wheel did not start a street gathering')
  await overhead(page,'#nearHost')
  await street(29,page)
 }
 const key=k=>p.keyboard.press(k)
 async function clip(id,seconds){
  await p.selectOption('#previewClip',id)
  for(let j=0;j<seconds*fps;j++){
   await p.evaluate(t=>{
    const slider=document.querySelector('#previewTime')
    slider.value=t%Number(slider.max)
    slider.dispatchEvent(new Event('input',{bubbles:true}))
   },j/fps)
   await shot()
  }
 }
 async function match(){
  const pick=async (hand,call)=>{
   await key('asdfgh'[hand]);await street(10)
   await key(String(call%10));await street(17)
   await key('Space')
  }
  if(direct){
   await p.keyboard.down('w');await street(38);await p.keyboard.up('w');await key('i')
  }else{
   await host(p)
   await key('i')
  }
  await street(13);await key('m');await street(19)
  await pick(2,5)
  if((await street(20)).phase!=='pass')throw Error('Missing private handoff')
  await key('Space')
  const right=await street(11)
  if(right.phase!=='pick'||right.turn!==1)throw Error('Missing second player')
  await pick(3,4)
  await reveal(0)
  await key(direct?'w':'Escape')
  if((await street(20)).phase!=='closed')throw Error('Duel did not return to roaming')
 }
 async function reveal(winner){
  let state=await street(1)
  if(state.phase!=='countdown')throw Error('Missing countdown')
  // Ease into a small orbit while both players reveal their hands. Stop
  // moving before the pour to keep the bottle and the reaction in clear view.
  let origin,dragging=false,drink=false
  for(let j=0;j<fps*12&&state.phase!=='result';j++){
   if(state.phase==='throw'&&!origin){
    origin=await p.locator('#world').evaluate(canvas=>{
     const rect=canvas.getBoundingClientRect()
     for(const row of [.45,.36,.56,.28,.64]){
      const x=rect.left+rect.width*.4,y=rect.top+rect.height*row
      if(document.elementFromPoint(x,y)===canvas)return {x,y}
     }
     throw Error('Street view blocked by HUD')
    })
    await p.mouse.move(origin.x,origin.y);await p.mouse.down();dragging=true
   }
   if(dragging){
    const u=state.phase==='throw'?Math.min(1,state.time/1.8):1
    await p.mouse.move(origin.x+(winner===1?-70:70)*u*u*(3-2*u),origin.y)
    if(u===1){await p.mouse.up();dragging=false}
   }
   if(state.phase==='drink')drink=true
   state=await street(1)
  }
  if(!drink||state.phase!=='result'||state.winner!==winner)throw Error('Missing pour or incorrect verdict')
  await street(30)
 }
 async function encounter(){
  const wait=(page,phase)=>page.waitForFunction(expected=>{
   const {nearby,duel}=window.quanzhou
   if(expected==='idle')return nearby.phase==='idle'&&nearby.nearest===null&&!duel.active
   return nearby.phase==='playing'&&duel.mode==='nearby'&&duel.phase===expected
  },phase,{polling:35,timeout:7000})
  const both=phase=>Promise.all([wait(p,phase),wait(peer,phase)])
  async function ready(){
   const {phase,nearest}=await p.evaluate(()=>window.quanzhou.nearby)
   if(phase!=='idle'||!Number.isFinite(nearest)||nearest>4)
    throw Error('Host not in joining range: '+JSON.stringify({phase,nearest}))
   await overhead(p,'button.nearJoin[data-ready="true"]')
   return nearest
  }
  await both('idle')
  await host(peer)
  await p.bringToFront()
  await street(9)
  await p.keyboard.down('w')
  let first
  try{
   await street(18)
   first=await ready()
   await street(22)
  }finally{await p.keyboard.up('w')}
  await street(10)
  const last=await ready()
  if(first-last<.45)throw Error('Visitor did not approach the host')
  await street(23)
  await key('Space')
  await both('pick')
  const seat=await street(22)
  if(seat.turn!==1||!await p.evaluate(()=>!!window.mix))throw Error('Expected right seat and game audio')
  await key('f');await street(13);await key('5');await street(16);await key('Space')
  if((await street(18)).phase!=='wait')throw Error('Expected to wait for the host')
  for(const k of ['d','4','Space'])await peer.keyboard.press(k)
  await both('countdown')
  await reveal(1)
  await key('Space')
  await both('idle')
  if((await street(16)).phase!=='closed')throw Error('Nearby round did not end')
  await p.keyboard.down('w');await street(24);await p.keyboard.up('w')
  if(await p.evaluate(()=>window.quanzhou.motion.mode)!=='walk')throw Error('Walking did not resume')
  await street(10)
 }
 try{
  await p.evaluate(()=>window.advance(100))
  if(nearby){
   await encounter()
  }else if(direct){
   await match();await p.keyboard.down('w');await street(25);await p.keyboard.up('w')
  }else if(duel){
   await match();console.log('Duel',total)
   await key('y');await key('j');await key('7');await shot(30);await key('Escape')
   await key("c");await p.click('[data-view="action"]');await clip("jiahao-medley",20.33)
   console.log("Medley",total)
   await p.click('#cancelCast')
  }else{
   await key('y');await shot(23)
   await key('1');await key('Space');await street(14)
   await key('p');await p.click('#faceLens');await p.click('#playPose');await street(60)
   await key('p');await key('c');await p.click('[data-view="action"]')
   for(const [id,n] of [['wave',3.16],['clap',2.01],['cheer',2.98],['squat',.91],['sit',1.67],['twirl',2.96],['puppet',4.95]]){
    await clip(id,n)
    if(id==='squat'||id==='sit')await shot(12)
    console.log(id,total)
   }
   await p.click('#customize')
   await p.selectOption('#look-hat','1');await p.selectOption('#look-jacket','3')
   await p.selectOption('#look-face','3');await p.selectOption('#look-trousers','2')
   await p.click('#look-glasses')
   await clip('dance',4.3)
   await p.click('#editClip');await shot(24)
  }
 }finally{
  encode.stdin.end()
  const [status]=await exit
  if(status!==0)throw Error('FFmpeg returned '+status)
  console.log('Recorded frames',total)
 }
 if(duel){
  const pcm=await p.evaluate(async seconds=>{
   const buf=await window.mix.startRendering()
   const data=buf.getChannelData(0).subarray(0,Math.round(buf.sampleRate*seconds))
   if(!data.some(v=>Math.abs(v)>.05))throw Error('Missing game sounds')
   if(data.some(v=>!Number.isFinite(v)||Math.abs(v)>=1))throw Error('Clipped game audio')
   const bytes=new Uint8Array(data.buffer,0,data.byteLength)
   let text=''
   for(let j=0;j<bytes.length;j+=8192)text+=String.fromCharCode(...bytes.subarray(j,j+8192))
   return btoa(text)
  },total/fps)
  await writeFile(tmp+'/effects.f32',Buffer.from(pcm,'base64'))
  const mux=spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-nostdin','-loglevel','error','-y',
   '-i',tmp+'/visual.mp4','-f','f32le','-ar',String(rate),'-ac','1','-i',tmp+'/effects.f32',
   '-c:v','copy','-c:a','aac','-b:a','96k','-movflags','+faststart',dest
  ],{windowsHide:true,stdio:['ignore','ignore','inherit']})
  if((await once(mux,'close'))[0])throw Error('Could not add game effects')
 }
}finally{await browser.close()}
