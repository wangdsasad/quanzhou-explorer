import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

// Step the photo controls at fixed intervals and copy the live framebuffer.
// The distance readout and licence are confined to the exported demonstration.
export async function recordApproach(page,dir){
 const fps=24,changes=[]
 const proc=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),
  '-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','16',
  '-pix_fmt','yuv420p','-movflags','+faststart',resolve(dir,'从西街走近钟楼.mp4')],
  {windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(proc,'exit')
 let previous
 try{
  for(let i=0;i<fps*10;i++){
   const {jpeg,level,metres}=await page.evaluate(({i,fps})=>{
    const canvas=document.getElementById('world'),q=window.quanzhou
    const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
    if(i===0){
     window.movie=document.createElement('canvas')
     movie.width=canvas.width;movie.height=canvas.height
    }
    if(i===12)key('KeyW',true)
    if(i===178)key('KeyW',false)
    if(i===187)key('KeyD',true)
    if(i===218)key('KeyD',false)
    const {yaw,cam:[x,y,z]}=q.state
    const r=Math.hypot(x,z)
    const pitch=Math.atan2(6.61-y,r),dy=Math.round((window.tilt-pitch)/.0034)
    window.tilt-=dy*.0034
    canvas.dispatchEvent(new PointerEvent('pointermove',{movementX:Math.round((yaw-Math.atan2(-x,-z))/.0041),movementY:dy}))
    const fov=32+22*Math.pow(Math.min(1,Math.max(0,(57.68-r)/41.5)),2.35)
    canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:(fov-q.motion.fov)/.036}))
    step(1000/fps)
    const state=q.belfry
    if(state.light===state.detail||!state.visible)throw Error('Inconsistent layers')
    const ctx=movie.getContext('2d',{alpha:false})
    ctx.drawImage(canvas,0,0)
    ctx.fillStyle='rgba(12,28,31,.80)'
    ctx.beginPath();ctx.roundRect(38,35,322,65,13);ctx.fill()
    ctx.fillStyle=state.detail?'#ffd091':'#aee5cd'
    ctx.beginPath();ctx.arc(65,68,7,0,Math.PI*2);ctx.fill()
    ctx.font='600 22px "Microsoft YaHei"'
    ctx.fillText(state.detail?'精细模型':'轻量模型',85,76)
    ctx.fillStyle='rgba(255,255,255,.34)';ctx.fillRect(194,55,1,26)
    ctx.fillStyle='#fff';ctx.font='600 22px "Microsoft YaHei"'
    ctx.fillText('距离',214,76)
    ctx.font='bold 24px Consolas';ctx.fillText(state.distance.toFixed(1)+'m',273,76)
    ctx.fillStyle='#0009';ctx.fillRect(0,movie.height-29,288,29)
    ctx.font='15px Arial';ctx.fillStyle='white';ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',8,movie.height-9)
    return {jpeg:movie.toDataURL('image/jpeg',.955).split(',')[1],level:state.detail?'detail':'light',metres:state.distance}
   },{i,fps})
   if(previous!==level){changes.push({frame:i,level,metres});previous=level;console.log('Frame',i,level,metres)}
   if(!proc.stdin.write(Buffer.from(jpeg,'base64')))await once(proc.stdin,'drain')
  }
 }finally{proc.stdin.end()}
 assert.equal((await done)[0],0)
 assert.deepEqual(changes.map(c=>c.level),['light','detail'])
 assert.ok(changes[1].metres<=46&&changes[1].metres>45.73)
 return changes
}
