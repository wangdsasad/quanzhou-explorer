import './style.css'
import {actionWheel} from './wheel'
import {ActionPlayer,duration} from './motion'

const $=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
export function actionControls(pause:()=>void,blocked:()=>string,prepare:()=>void,duel:(local?:boolean)=>void){
 const player=new ActionPlayer()
 const timeline=$<HTMLInputElement>('poseTime'),yaw=$<HTMLInputElement>('poseYaw')
 let photo=false
 const {open,close,dialog}=actionWheel(pause,blocked,duel,clip=>{
  prepare();player.play(clip)
  if(photo)player.seek(.5*duration(clip))
  sync()
 })
 $('emote').onclick=$('choosePose').onclick=()=>open()
 $('stopPose').onclick=()=>player.stop()
 $('playPose').onclick=()=>{player.paused=!player.paused;sync()}
 timeline.oninput=()=>{player.seek(+timeline.value);sync()}
 let previous=''
 function sync(){
  const c=player.clip
  const key=(c?.id??'')+photo+player.paused+player.stopping
  if(previous!==key){
   previous=key
   $('stopPose').hidden=!c||player.stopping
   $('stopPose').textContent=(c?.name??'')+'　结束 X'
   $('photoPose').hidden=!photo||!c
   $('playPose').textContent=player.paused?'播放':'定格'
   if(c)timeline.max=String(duration(c))
  }
  if(photo&&c){
   timeline.value=String(player.time)
   $('poseClock').textContent=player.time.toFixed(2)+' s'
  }
 }
 return {player,open,close,get active(){return dialog.open},
  get angle(){return photo&&player.clip?+yaw.value*Math.PI/180:0},
  setPhoto(on:boolean,available:boolean){
   photo=on;yaw.value='0';$('choosePose').hidden=!available
   if(player.stopping)player.stop(true)
   if(player.clip)player.paused=on
   sync()
  },
  face(angle:number){yaw.value=String(Math.round(Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI))},
  tick(dt:number){const sample=player.tick(dt,photo);sync();return sample}
 }
}
