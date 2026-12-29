import {advance,type Contact,type Controls,type Pose,type SedanMotion} from './motion'
import {createEngineAudio} from './audio'
import type {makeFootsteps} from '../footsteps'
import type {CarSpec} from '../market/garage'

// The trial shares the purchased car's dimensions, terrain and driving limits.
// Input taps, parking probes and recovery points last for just one loan.
export function trialAssistance(steps:ReturnType<typeof makeFootsteps>,contact:Contact,
 bump:(car:SedanMotion)=>boolean){
 const audio=createEngineAudio(steps),sample={x:0,z:0,a:0}
 const history:Pose[]=[]
 let nextMark=0,pulse=0,turnPulse=0,pedal=0,steering=0,precise=false
 let impact=false,checkIn=0,gap=Infinity
 function pause(){
  pulse=turnPulse=steering=checkIn=0
  gap=Infinity;impact=false;audio.pause()
 }
 function reset(){
  pause();history.length=0;nextMark=2
 }
 function press(car:SedanMotion,code:string,slow:boolean){
  if(code==='Space'){pulse=0;return}
  const side=code==='KeyA'||code==='ArrowLeft'?1:code==='KeyD'||code==='ArrowRight'?-1:0
  if(side){turnPulse=1/30;steering=side;return}
  const sign=code==='KeyW'||code==='ArrowUp'?1:code==='KeyS'||code==='ArrowDown'?-1:0
  if(!sign)return
  pulse=!car.speed&&!car.parking?(slow?.135:.075):0
  pedal=sign;precise=slow
 }
 function step(car:SedanMotion,dt:number,controls:Controls,both:boolean){
  const input={...controls}
  if(input.stop||car.parking)pulse=0
  if(pulse>0&&!input.w&&!input.s){
   input.w=pedal>0;input.s=pedal<0;input.slow=precise||input.slow
  }
  if(both||turnPulse>1e-8)input.turn=steering
  pulse=Math.max(0,pulse-dt);turnPulse=Math.max(0,turnPulse-dt)
  car.step(dt,input,contact)
  if(Math.abs(car.speed)>.55&&bump(car))impact=true
  if(car.travel>nextMark&&!car.blocked){
   const {x,z,a}=car
   if(contact.test(x,z,a,.23)){nextMark=car.travel+.35;return}
   history.push({x,z,a})
   if(history.length>24)history.shift()
   nextMark=car.travel+3
  }
 }
 function recover(car:SedanMotion){
  pause()
  while(history.length){
   const p=history.pop()!
   if(Math.hypot(p.x-car.x,p.z-car.z)>1.8&&!contact.test(p.x,p.z,p.a)){
    nextMark=2
    return p
   }
  }
 }
 function parkingGap(car:SedanMotion,spec:CarSpec){
  const curvature=Math.tan(car.steer)/(spec.front-spec.rear)
  for(let i=1;i<=24;i++){
   advance(car,(car.reverse?-1:1)*i*.1,curvature,sample,-spec.rear)
   if(contact.test(sample.x,sample.z,sample.a))return (i-1)*.1
  }
  return Infinity
 }
 function render(car:SedanMotion,spec:CarSpec,wet:boolean,dt:number){
  if(Math.abs(car.speed)>3.5){gap=Infinity;checkIn=0}
  else if((checkIn-=dt)<=0){gap=parkingGap(car,spec);checkIn=.075}
  if(document.hasFocus())audio.update({speed:car.speed,accel:car.accel,throttle:car.throttle,
   brake:car.brake,reverse:car.reverse,wet,driving:true,blocked:car.blocked,gap,impact},dt)
  else audio.pause()
  impact=false
 }
 return {press,step,render,reset,pause,recover,get gap(){return gap}}
}
