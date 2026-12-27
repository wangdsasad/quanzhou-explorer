import {relief} from './height'

export const names=['泉山路','环岛东弧','清朋路','步道入口','入山 220 米']
const clamp=(s:number,n:number)=>Math.max(0,Math.min(s,n))

// All points and stationing come from the four matching v0.5 corridor
// geometries. The guide produces a direction, never a new player position.
export function mountainRoute(){
 const path=relief?.path??[],stops=relief?.breaks??[],end=stops.at(-1)??0
 const parts=path.slice(1).map(([u,v,e],i)=>{
  const [x,z,s]=path[i],n=Math.hypot(u-x,v-z)
  return {x,z,s,e,n,dx:(u-x)/n,dz:(v-z)/n}
 })
 let dir=0,delay=0,station=0
 function at(s:number){
  s=clamp(s,end)
  const q=parts.find(p=>p.e>=s)??parts.at(-1)!
  const d=q.n*(s-q.s)/(q.e-q.s)
  return {x:q.x+d*q.dx,z:q.z+d*q.dz,dx:q.dx,dz:q.dz}
 }
 function nearest(x:number,z:number){
  let s=0,best=Infinity
  for(const a of parts){
   const u=x-a.x,v=z-a.z,d=clamp(a.dx*u+a.dz*v,a.n)
   const r=(u-a.dx*d)**2+(v-a.dz*d)**2
   if(r<best){best=r;s=a.s+d*(a.e-a.s)/a.n}
  }
  return {s,offset:Math.sqrt(best)}
 }
 function yaw(s:number,sign:number){
  const a=at(s-1.6*sign),b=at(s+1.6*sign)
  return Math.atan2(b.x-a.x,b.z-a.z)
 }
 function start(s:number,sign:number){
  station=s;dir=sign;delay=0
 }
 function steer(x:number,z:number,speed:number,dt:number){
  if(!dir)return
  const {s,offset}=nearest(x,z),remaining=dir>0?end-s:s
  if(Math.abs(s-station)>.03){station=s;delay=0}else delay+=dt
  if(offset>2.1||delay>3){dir=0;return '前方受阻，已停止带路'}
  const q=yaw(s+dir*3,dir)-yaw(s,dir),turn=Math.abs(Math.atan2(Math.sin(q),Math.cos(q)))
  if(turn>.32)speed=Math.min(speed,turn>.85?1.56:2.48)
  let goal=at(s+dir*(.6+speed*.32))
  if(remaining<2){
   goal=at(dir>0?end:0)
   const run=((goal.x-x)*goal.dx+(goal.z-z)*goal.dz)*dir
   if(run<.008&&Math.hypot(goal.x-x,goal.z-z)<.32){
    const name=dir>0?names[4]:names[0]
    dir=0;return '已到达 · '+name+'　按 L 可反向试走'
   }
   goal.x+=goal.dx*dir*.025;goal.z+=goal.dz*dir*.025
   speed=Math.min(speed,Math.max(.37,run*1.95))
  }
  const a=Math.atan2(goal.x-x,goal.z-z)
  return {yaw:a,speed}
 }
 return {at,yaw,nearest,start,steer,stop:()=>{dir=0},get direction(){return dir},end,stops}
}
