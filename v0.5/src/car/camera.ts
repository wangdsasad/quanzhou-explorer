import * as T from 'three'
import type {Bounds} from '../geometry'
import {towerArmFraction} from '../clockJunction'
import {boostKmh,cruiseKmh,type SedanMotion} from './motion'

const {sin,cos,atan2,max,min,hypot,exp,abs}=Math
const {clamp,smoothstep}=T.MathUtils
const blend=(x:number,y:number,t:number)=>x+(y-x)*t
export class ChaseCamera {
 private init=true
 private zoom=1
 private index=1
 private elevation=0
 private distance=7
 private height=3
 private view=58
 private lastHeading=0
 private clear=1
 private aim=0
 private ground=0
 private hold=0
 back=0
 pitch=0
 constructor(private cam:T.PerspectiveCamera,private walls:Bounds,private occluded:(x:number,z:number,y:number)=>boolean){}
 reset(){this.init=true;this.index=this.zoom=1;this.elevation=0;this.hold=0;this.clear=1}
 wheel(d:number){this.zoom=clamp(this.zoom*exp(d*.0007),.72,1.58)}
 cycle(){
  this.index=(this.index+1)%3;this.zoom=[.78,1,1.36][this.index]
  return ['近景','标准','远景'][this.index]
 }
 tilt(d:number){this.elevation=clamp(this.elevation-d,-.23,.81)}
 follow(p:SedanMotion,y:number,yaw:number,dt:number,manual:boolean){
  const {x,z,a,speed:v}=p,cam=this.cam
  const damp=(k:number)=>this.init?1:1-exp(-dt*k)
  const kph=abs(v)*3.6
  const run=smoothstep(kph,2,cruiseKmh),fast=smoothstep(kph,cruiseKmh-5,boostKmh)
  const rev=p.reverse?1:0
  const narrow=clamp((1.44-cam.aspect)*.97,0,1)
  // Hold the higher vantage over successive short parking taps.
  this.hold=p.slow||rev?1.6:max(0,this.hold-dt)
  const park=rev||smoothstep(this.hold,0,.9)*(1-smoothstep(kph,4,14))
  // Follow most of this frame's actual rotation immediately. Damping only
  // the remainder keeps an old left turn from lingering over a right input.
  if(!manual){
   if(!this.init)yaw+=(a-this.lastHeading)*(rev?.56:.89)
   const lag=atan2(sin(a-yaw),cos(a-yaw))
   yaw=this.init?a:yaw+lag*damp(rev?10:13)
  }
  this.lastHeading=a
  const h=yaw
  this.distance=blend(this.distance,(7.12+run*.68+fast*1.08+rev*.88+narrow*2.7)*this.zoom,damp(4.8))
  this.height=blend(this.height,(3+run*.43+fast*.4+park*(1.74+rev*.88)+narrow*.51)*this.zoom,damp(5.8))
  this.ground=blend(this.ground,y,damp(11))
  this.view=blend(this.view,57.5+run*5.5+fast*5+rev*4,damp(4))
  this.aim=blend(this.aim,.203-.035*run+.233*park+.30*rev*park+narrow*.028,damp(5.8))
  if(abs(cam.fov-this.view)>.004){cam.fov=this.view;cam.updateProjectionMatrix()}
  // A roof-high, swept boom. Shorten immediately on occlusion and let
  // the camera rise over the car rather than cutting into the rear glass.
  const arm=hypot(this.distance,this.height-1.55)
  const angle=clamp(atan2(this.height-1.55,this.distance)+this.elevation,-.095,1.24)
  const dx=-sin(h)*arm*cos(angle),dz=-cos(h)*arm*cos(angle),dy=arm*sin(angle)
  let stop=towerArmFraction(x,z,dx,dz)
  const n=Math.ceil(arm/.14)
  for(let i=1;i<=n&&i/n<=stop;i++){
   const t=i/n,px=x+dx*t,pz=z+dz*t,ey=1.55+dy*t
   if(this.walls.obstructed(px,pz,ey,.29)||this.occluded(px,pz,ey)){
    stop=max(0,(i-1)/n-.12/arm);break
   }
  }
  this.clear=min(stop,blend(this.clear,stop,damp(3.8)))
  this.back=hypot(dx,dz)*this.clear
  const raised=1-smoothstep(this.back,2.6,5.2)
  const cy=1.55+dy*this.clear
  let height=cy+raised*max(0,4.9-cy)
  const ex=x+dx*this.clear,ez=z+dz*this.clear
  for(let test=cy+.16;test<height+.16;test+=.16){
   if(this.walls.obstructed(ex,ez,test,.23)||this.occluded(ex,ez,test)){height=test-.16;break}
  }
  cam.position.set(ex,this.ground+height,ez)
  // Even at the near zoom stop, reserve the lower strip for controls.
  const fit=atan2(height-.12,max(.01,this.back-2.28))-Math.atan(.67*Math.tan(this.view*Math.PI/360))
  const look=blend(max(fit,this.aim+this.elevation),atan2(height-.42,this.back+.52),raised)
  this.pitch=-clamp(look,-.28,1.5)
  cam.lookAt(ex+sin(h)*cos(this.pitch),cam.position.y+sin(this.pitch),ez+cos(h)*cos(this.pitch))
  cam.updateMatrixWorld()
  this.init=false
  return yaw
 }
}
