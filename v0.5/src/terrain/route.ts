import {relief,terrainY,type RoutePoint} from './height'

const upper=['上段路口','石级尽头','山路转角','岭上岔口','峰旁公路','峰点·模拟']
// Single-route consumers use the original five stops. Full guides expose their active names.
export const names=['泉山路','环岛东弧','清朋路','步道入口','入山 220 米']
const town=[...names,'林间石径','山腰岔口',...upper]
const statue=['老君岩像前','林缘接道','石径东段','山腰小径','山腰岔口',...upper]
const clamp=(s:number,n:number)=>Math.max(0,Math.min(s,n))

// Switching walks only changes the guide. Position is never advanced here.
export function mountainRoute(){
 const branch=relief?.branch,stops=relief?.breaks??[],path=relief?.path??[]
 const routes=branch
  ?[walk(path,stops,town,4),walk(branch.path,branch.breaks,statue,0)]
  :[walk(path,stops.slice(0,names.length),names,4)]
 let index=0,active=routes[0]
 return {
  select(i:number){
   if(!routes[i]||i===index)return
   active.stop();index=i;active=routes[i]
  },
  get index(){return index},get names(){return active.names},get path(){return active.path},
  get stops(){return active.stops},get end(){return active.end},get direction(){return active.direction},
  at:(s:number)=>active.at(s),yaw:(s:number,d:number)=>active.yaw(s,d),
  nearest:(x:number,z:number)=>active.nearest(x,z),start:(s:number,d:number)=>active.start(s,d),
  steer:(x:number,z:number,speed:number,dt:number)=>active.steer(x,z,speed,dt),
  stop:()=>active.stop()
 }
}
function walk(path:RoutePoint[],stops:number[],names:string[],hillside:number){
 const end=stops.at(-1)??0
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
  if(s>stops[hillside]){
   const a=at(s-2),b=at(s+2)
   const slope=Math.abs(terrainY(b.x,b.z)-terrainY(a.x,a.z))/4
   speed=Math.min(speed,Math.max(1.04,2.94-slope*(dir>0?2.92:2.52)))
  }
  const q=yaw(s+dir*3,dir)-yaw(s,dir),turn=Math.abs(Math.atan2(Math.sin(q),Math.cos(q)))
  if(turn>.32)speed=Math.min(speed,turn>.85?1.56:2.48)
  let goal=at(s+dir*(.6+speed*.32))
  if(remaining<2){
   goal=at(dir>0?end:0)
   const run=((goal.x-x)*goal.dx+(goal.z-z)*goal.dz)*dir
   if(run<.008&&Math.hypot(goal.x-x,goal.z-z)<.32){
    const name=dir>0?names[names.length-1]:names[0]
    dir=0;return '已到达 · '+name+'　按 L 可反向试走'
   }
   goal.x+=goal.dx*dir*.025;goal.z+=goal.dz*dir*.025
   speed=Math.min(speed,Math.max(.37,run*1.95))
  }
  const a=Math.atan2(goal.x-x,goal.z-z)
  return {yaw:a,speed}
 }
 return {at,yaw,nearest,start,steer,names,path,stop:()=>{dir=0},get direction(){return dir},end,stops}
}
