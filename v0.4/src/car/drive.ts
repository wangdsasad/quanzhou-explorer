import * as T from 'three'
import type {Region,Bounds} from '../geometry'
import type {makeFootsteps} from '../footsteps'
import {createSedan} from './sedan'
import {ChaseCamera} from './camera'
import {createContact} from './contact'
import {createEngineAudio} from './audio'
import {advance,idle,SedanMotion,wheelbase,type Pose} from './motion'

const {abs,cos,sin,hypot,atan2,max,min}=Math
export const starts=[
 {name:'东街 · 钟楼',note:'到斑马线附近按住 D，右转进中山北路',x:45,z:11.62,a:atan2(-42.28,-9.21)},
 {name:'镇抚司',note:'按住 Z 缓行，试试直线倒车',x:35.46,z:-189.11,a:atan2(-81.44,-21.75)},
 {name:'中山北路',note:'沿华侨新村北行，练习变道和刹车',x:137.75,z:-470,a:atan2(-2.91,-87.47)},
 {name:'北门街 · 朝天门',note:'靠右进环岛，短按 A 绕到第二个出口',x:97.5,z:-988,a:atan2(4.15,-51.52)},
 {name:'泉山路',note:'长直道，按 Shift + W 加速到 100 km/h',x:169.5,z:-1498,a:atan2(21.9,-100)},
 {name:'西街入口',note:'斑马线前停车，按 E 下车逛西街',x:-11.35,z:.2,a:atan2(-13.11,-2.56)}
]

export function createDrive(scene:T.Scene,cam:T.PerspectiveCamera,walls:Bounds,ground:(x:number,z:number)=>number|null,
 bounds:number[],data:Region,occluded:(x:number,z:number,y:number)=>boolean,steps:ReturnType<typeof makeFootsteps>,bump:(car:SedanMotion)=>boolean){
 const contact=createContact(walls,ground,bounds,data)
 const chase=new ChaseCamera(cam,walls,occluded),car=new SedanMotion(),audio=createEngineAudio(steps)
 const control=idle(),sample={x:0,z:0,a:0}
 let pulse=0,pedal=0,precise=false,steering=0,turnPulse=0
 let gap=Infinity,checkIn=0
 let model:ReturnType<typeof createSedan>|undefined
 let driving=false,location=0,nextMark=0,impact=false
 const history:Pose[]=[]
 function point(p:Pose){return {x:p.x,z:p.z,a:p.a}}
 function park(){
  driving=false;car.halt();car.reverse=false;audio.pause()
  pulse=turnPulse=0
 }
 function resume(){
  if(!model){
   model=createSedan();scene.add(model.root)
  }
  driving=true;gap=Infinity;pulse=turnPulse=checkIn=0;chase.reset()
 }
 function start(i:number){
  const p=starts[i]
  if(!p||contact.test(p.x,p.z,p.a))return false
  location=i;car.place(p);nextMark=2;history.length=0;history.push(point(p))
  resume()
  return true
 }
 function recover(){
  let p:Pose|undefined
  while(history.length){
   const h=history.pop()!
   if(hypot(h.x-car.x,h.z-car.z)>1.8&&!contact.test(h.x,h.z,h.a)){p=h;break}
  }
  if(!p)return start(location)
  car.place(p);chase.reset();nextMark=2
  gap=Infinity;pulse=turnPulse=checkIn=0
  return true
 }
 function inside(x:number,z:number,r:number){
  if(!model)return false
  const u=x-car.x,v=z-car.z,s=sin(car.a),c=cos(car.a)
  return abs(u*s+v*c)<2.29+r&&abs(u*c-v*s)<.9+r
 }
 function door(x:number,z:number){
  if(!model||driving)return false
  const u=x-car.x,v=z-car.z,s=sin(car.a),c=cos(car.a)
  return abs(u*s+v*c-.22)<2.15&&abs(u*c-v*s)<2.25
 }
 // A short key tap can start and end between two WebGL frames. Preserve
 // tiny corrections from rest, never extend braking or a sustained turn.
 function press(code:string,z:boolean){
  if(code==='Space'){pulse=0;return}
  const side=code==='KeyA'||code==='ArrowLeft'?1:code==='KeyD'||code==='ArrowRight'?-1:0
  if(side){turnPulse=1/30;steering=side;return}
  const sign=code==='KeyW'||code==='ArrowUp'?1:code==='KeyS'||code==='ArrowDown'?-1:0
  if(!sign)return
  pulse=!car.speed&&!car.parking?(z?.135:.075):0
  pedal=sign;precise=z
 }
 function input(keys:Set<string>){
  const held=(first:string,other:string)=>keys.has(first)||keys.has(other)
  control.w=held('KeyW','ArrowUp');control.s=held('KeyS','ArrowDown')
  // Keep the latest key in charge through the overlap in a quick A/D swap.
  const left=held('KeyA','ArrowLeft'),right=held('KeyD','ArrowRight')
  control.turn=left&&right?steering:+left-+right
  control.stop=keys.has('Space');control.slow=keys.has('KeyZ');control.fast=held('ShiftLeft','ShiftRight')
  if(control.stop||car.parking)pulse=0
 }
 function step(dt:number){
  let input=control
  if(pulse>0||turnPulse>0){
   input={...control}
   if(pulse>0&&!control.w&&!control.s){
    input.w=pedal>0;input.s=pedal<0;input.slow=precise||control.slow
   }
   // Even a tap between frames must win over a still-held opposite key.
   if(turnPulse>1e-8)input.turn=steering
   pulse=max(0,pulse-dt);turnPulse=max(0,turnPulse-dt)
  }
  car.step(dt,input,contact)
  if(abs(car.speed)>.55&&bump(car))impact=true
  if(car.travel>nextMark&&!car.blocked){
   if(contact.test(car.x,car.z,car.a,.23)){nextMark=car.travel+.35;return}
   history.push(point(car));if(history.length>24)history.shift()
   nextMark=car.travel+3
  }
 }
 // Check the swept footprint, including the outside front corner in
 // reverse. The displayed distance is rear axle travel until first contact.
 function parkingGap(){
  const k=Math.tan(car.steer)/wheelbase
  for(let i=1;i<=24;i++){
   advance(car,(car.reverse?-1:1)*i*.1,k,sample)
   if(contact.test(sample.x,sample.z,sample.a))return (i-1)*.1
  }
  return Infinity
 }
 function render(dt:number,hour:number,wet:boolean,active:boolean){
  if(!model)return
  if(!driving||!active||abs(car.speed)>3.5){gap=Infinity;checkIn=0}
  else if((checkIn-=dt)<=0){
   gap=parkingGap();checkIn=.075
  }
  const y=contact.ground(car.x,car.z)
  const night=hour>=18||hour<6
  model.root.position.set(car.x,y+.035,car.z);model.root.rotation.y=car.a
  const state={speed:active?car.speed:0,steer:car.steer,accel:car.accel,lateral:car.lateral,brake:car.brake,
   reverse:car.reverse,throttle:car.throttle,blocked:car.blocked,driving,wet,night,gap,impact}
  model.update(state,dt)
  impact=false
  if(active&&document.hasFocus())audio.update(state,dt)
  else audio.pause()
 }
 function pause(){audio.pause();pulse=turnPulse=0;if(driving)car.halt()}
 function snapshot(){
  return {driving,placed:!!model,index:location,...point(car),speed:car.speed,kmh:abs(car.speed)*3.6,
   gear:car.gear,steer:car.steer,travel:car.travel,accel:car.accel,brake:car.brake,slow:car.slow,parking:car.parking,
   blocked:car.jam,gap,clearance:contact.test(car.x,car.z,car.a),back:chase.back,pitch:chase.pitch}
 }
 return {car,chase,start,park,resume,recover,render,press,input,step,inside,door,pause,snapshot,
  get active(){return driving},get gap(){return gap},get placed(){return !!model},get index(){return location}}
}
