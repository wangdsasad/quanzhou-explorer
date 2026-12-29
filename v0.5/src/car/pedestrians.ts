import type {Group} from 'three'
import type {Bounds} from '../geometry'
import type {SedanMotion} from './motion'

const {sin,cos,abs,atan2,sign,hypot,max,min,PI}=Math
type Phase='air'|'land'|'rise'
type Walker={
 root:Group
 shadow:Group
 pose:(phase:number,step:number,jump:number)=>void
 tumble:(state:Phase,progress:number,side:number)=>void
}
type Flight={
 start:number,air:number,x:number,z:number,dx:number,dz:number,side:number,heading:number,
 angle:number,phase:Phase|'walk',last:number,walk:number
}
const land=.48,rise=1.03
const angle=(a:number)=>atan2(sin(a),cos(a))

// The street still computes each walker's usual path while an action is
// active. After getting back up they can run towards that moving target.
export function carImpacts(walls?:Bounds){
 const actors=new Map<Group,Walker>(),flights=new Map<Group,Flight>()
 let count=0,recovered=0
 function register(walker:Walker){actors.set(walker.root,walker)}
 function bump(car:SedanMotion,people:Group[]){
  const s=sin(car.a),c=cos(car.a),speed=abs(car.speed),dir=sign(car.speed)
  let hit=false
  for(const root of people){
   const previous=flights.get(root)
   if(!root.visible||previous&&previous.phase!=='walk')continue
   const p=root.position,u=p.x-car.x,v=p.z-car.z
   const forward=dir*(u*s+v*c),lateral=u*c-v*s
   // Rounded bumper corners, sampled at every motion substep. Exclude
   // passers beside the rear wheels as the car moves away from them.
   if(forward<1.25||forward>2.69||abs(lateral)>1.285)continue
   if(max(0,forward-2.37)**2+max(0,abs(lateral)-.965)**2>.32**2)continue
   const side=sign(lateral)||1
   const air=min(1.78,1.02+speed*.039),distance=3.6+speed*air*.94
   const out=side*min(4.3,1.85+.14*speed+abs(lateral)*.6)
   // Check a landing corridor before launching. Prefer the impact side,
   // but take the clear side of an alley if the first path hits a wall.
   let dx=0,dz=0,best=0
   for(const across of [out,-out,0]){
    const x=s*distance*dir+c*across,z=c*distance*dir-s*across
    const steps=Math.ceil(hypot(x,z)/.24)
    let n=0
    while(n<steps&&!walls?.obstructed(p.x+x*(n+1)/steps,p.z+z*(n+1)/steps,0,.45))n++
    if(n>best){dx=x*n/steps;dz=z*n/steps;best=n}
    if(n===steps)break
   }
   const heading=atan2(-dx,-dz)
   flights.set(root,{start:-1,air,x:p.x,z:p.z,dx,dz,side,heading,angle:root.rotation.y,phase:'air',last:0,walk:0})
   count++;hit=true
  }
  return hit
 }
 function update(root:Group,time:number){
  const f=flights.get(root)
  if(!f)return false
  const actor=actors.get(root)!
  if(f.start<0){f.start=time;f.last=time}
  const t=time-f.start,dt=min(.125,max(0,time-f.last))
  f.last=time
  const p=root.position
  if(t>=f.air+land+rise){
   if(f.phase!=='walk'){
    f.x+=f.dx;f.z+=f.dz;f.angle=f.heading;f.phase='walk';recovered++
   }
   const dx=p.x-f.x,dz=p.z-f.z,d=hypot(dx,dz)
   if(d<.18){flights.delete(root);return false}
   const speed=min(3.15,1.8+.6*d),dist=min(d,speed*dt)
   f.walk+=dist
   f.angle+=angle(atan2(dx,dz)-f.angle)*min(1,dt*12)
   f.x+=dx*dist/d;f.z+=dz*dist/d
   walls?.solve(f,.28,0)
   p.set(f.x,0,f.z);root.rotation.y=f.angle
   actor.pose(f.walk*PI/.73,.76,0)
   return false
  }
  const air=min(1,t/f.air),slide=min(1,max(0,(t-f.air)/land))
  const travel=.94*air+.06*(1-(1-slide)**2)
  const height=4.905*t*max(0,f.air-t)+.15*sin(PI*slide)*(1-slide)
  const phase=t<f.air?'air':t<f.air+land?'land':'rise'
  f.phase=phase
  p.set(f.x+f.dx*travel,height,f.z+f.dz*travel)
  const turn=min(1,air*3)
  root.rotation.y=f.angle+angle(f.heading-f.angle)*turn*(2-turn)+f.side*.52*sin(PI*air)
  actor.tumble(phase,phase==='air'?air:phase==='land'?slide:(t-f.air-land)/rise,f.side)
  actor.shadow.position.y=-height/root.scale.y
  return true
 }
 function prune(){
  for(const root of flights.keys())if(!root.visible)flights.delete(root)
 }
 function snapshot(){
  return {count,recovered,active:Array.from(flights,([root,f])=>({
   x:root.position.x,y:root.position.y,z:root.position.z,phase:f.phase,age:f.last-f.start,duration:f.air
  }))}
 }
 return {register,bump,update,prune,snapshot,release:(root:Group)=>flights.delete(root),clear:()=>flights.clear()}
}
