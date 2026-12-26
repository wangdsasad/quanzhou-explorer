import type {Pair} from './geometry'
import type {FerryRoute} from './roadRouterFerry'

export type Boarding={route:FerryRoute,reverse:boolean,distance:number}
export const metresBetween=(a:Pair,b:Pair)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export const lineLength=(path:Pair[])=>path.reduce((n,p,i)=>i?n+metresBetween(path[i-1],p):0,0)
const point=(a:Pair,b:Pair,t:number):Pair=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const direction=(a:Pair,b:Pair)=>Math.atan2(b[0]-a[0],b[1]-a[1])
const limit=(n:number)=>Math.max(0,Math.min(1,n))

export function boardingAt(routes:FerryRoute[],p:Pair,canReach:(path:Pair[])=>boolean){
 let best:Boarding|undefined
 for(const route of routes)for(const reverse of [false,true]){
  const dock=reverse?route.island:route.main,distance=metresBetween(dock,p)
  if(distance>4||distance>=(best?.distance??Infinity)||route.water.length<2)continue
  if(canReach([p,dock]))best={route,reverse,distance}
 }
 return best
}

// Distances are measured on the original polyline. A turn changes direction
// in place, preserving the full distance already travelled and the same berth.
export class FerryTrip {
 readonly route:FerryRoute
 reverse:boolean
 readonly origin:Pair
 readonly total:number
 private readonly stations:number[]=[0]
 private readonly deck=.62
 private approach=0
 private gangway=0
 private station:number
 private turn=0
 private turnStart=0
 private gear=0
 private actualSpeed=0
 private readonly gears=[1,5,20,60]
 phase:'boarding'|'sailing'|'turning'|'arrived'|'leaving'|'landed'='boarding'
 passenger:Pair
 vessel:Pair
 yaw:number
 heading:number
 y:number
 startFloor:number
 endFloor:number
 constructor(board:Boarding,position:Pair,startFloor:number,endFloor:number){
  this.startFloor=startFloor;this.endFloor=endFloor
  this.route=board.route;this.reverse=board.reverse
  this.origin=[...position];this.passenger=[...position];this.y=startFloor
  for(let i=1;i<this.route.water.length;i++)this.stations.push(this.stations[i-1]+metresBetween(this.route.water[i-1],this.route.water[i]))
  this.total=this.stations.at(-1)!
  if(!(this.total>0))throw Error('Invalid sailing distance: '+this.route.id)
  this.station=this.reverse?this.total:0
  this.vessel=this.at(this.station)
  this.yaw=direction(this.from,this.pier)
  this.heading=direction(position,this.from)
 }
 get from(){return this.reverse?this.route.island:this.route.main}
 get to(){return this.reverse?this.route.main:this.route.island}
 get pier(){return this.reverse?this.route.water.at(-1)!:this.route.water[0]}
 get berth(){return this.reverse?this.route.water[0]:this.route.water.at(-1)!}
 get speed(){return this.actualSpeed}
 get rate(){return this.gears[this.gear]}
 get progress(){return (this.reverse?this.total-this.station:this.station)/this.total}
 get remaining(){
  const before=this.phase==='boarding'?Math.max(0,metresBetween(this.origin,this.from)-this.approach)+Math.max(0,metresBetween(this.from,this.pier)-this.gangway):0
  const after=this.phase==='leaving'||this.phase==='landed'?metresBetween(this.passenger,this.to):metresBetween(this.berth,this.to)
  return before+Math.max(0,this.total*(1-this.progress))+after
 }
 get waterLeft(){
  const result:Pair[]=[this.vessel]
  for(let n=0;n<this.stations.length;n++){
   const i=this.reverse?this.stations.length-1-n:n
   if(this.reverse?this.stations[i]<this.station:this.stations[i]>this.station)result.push(this.route.water[i])
  }
  return result
 }
 private at(d:number):Pair{
  const line=this.route.water
  if(d<=0)return [...line[0]]
  if(d>=this.total)return [...line.at(-1)!]
  let i=1,end=this.stations.length-1
  while(i<end){const mid=(i+end)>>1;if(this.stations[mid]<d)i=mid+1;else end=mid}
  return point(line[i-1],line[i],(d-this.stations[i-1])/(this.stations[i]-this.stations[i-1]||1))
 }
 private course(){
  const look=this.reverse?-1:1
  return direction(this.at(this.station-look*1.5),this.at(this.station+look*3.5))
 }
 cycleRate(){this.gear=(this.gear+1)%this.gears.length}
 returnTrip(){
  if(this.phase!=='sailing'&&this.phase!=='arrived')return false
  this.reverse=!this.reverse
  ;[this.startFloor,this.endFloor]=[this.endFloor,this.startFloor]
  this.phase='turning';this.turn=0;this.turnStart=this.yaw;this.actualSpeed=0
  return true
 }
 leave(){
  if(this.phase!=='arrived')return false
  this.phase='leaving';this.gangway=0
  return true
 }
 step(dt:number,boost=false){
  dt=Math.max(0,Math.min(.125,dt))
  if(this.phase==='boarding'){
   const length=metresBetween(this.origin,this.from)
   if(this.approach<length){
    this.approach=Math.min(length,this.approach+dt*2.2)
    this.passenger=point(this.origin,this.from,this.approach/length)
    return
   }
   this.gangway+=dt*2.4
   const t=limit(this.gangway/Math.max(.35,metresBetween(this.from,this.pier)))
   const ramp=Math.max(.05,metresBetween(this.from,this.pier)-2.74)
   this.passenger=point(this.from,this.pier,t);this.y=.06+(this.deck-.06)*limit(this.gangway/ramp)
   this.heading=direction(this.from,this.pier)
   if(t===1){this.phase='sailing';this.heading=this.yaw}
   return
  }
  if(this.phase==='turning'){
   this.turn=limit(this.turn+dt/1.25)
   const delta=this.course()-this.turnStart
   this.heading=this.yaw=this.turnStart+Math.atan2(Math.sin(delta),Math.cos(delta))*this.turn*this.turn*(3-2*this.turn)
   if(this.turn===1)this.phase='sailing'
   return
  }
  if(this.phase==='sailing'){
   const left=Math.abs(this.station-(this.reverse?0:this.total))
   const cruise=Math.min(14*(boost?60:this.rate),Math.max(3,this.total/9))
   const target=Math.min(cruise,Math.max(2,Math.sqrt(4*cruise*left)))
   this.actualSpeed+=(target-this.actualSpeed)*(1-Math.exp(-3.2*dt))
   const travel=Math.min(left,dt*this.actualSpeed)
   this.station=travel>=left?(this.reverse?0:this.total):this.station+(this.reverse?-travel:travel)
   this.passenger=this.vessel=this.at(this.station)
   const delta=this.course()-this.yaw
   this.heading=this.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-7*dt))
   if(travel>=left){this.phase='arrived';this.actualSpeed=0;this.heading=this.yaw=direction(this.berth,this.to)}
   return
  }
  if(this.phase==='leaving'){
   this.gangway+=dt*2.4
   const t=limit(this.gangway/Math.max(.35,metresBetween(this.berth,this.to)))
   this.heading=direction(this.berth,this.to);this.passenger=point(this.berth,this.to,t)
   this.y=.06+(this.deck-.06)*limit(metresBetween(this.passenger,this.to)/Math.max(.05,metresBetween(this.berth,this.to)-2.74))
   if(t===1){this.phase='landed';this.passenger=[...this.to];this.y=this.endFloor}
  }
 }
 snapshot(){
  const {id,name}=this.route
  return {id,name,reverse:this.reverse,phase:this.phase,progress:this.progress,remaining:this.remaining,total:this.total,rate:this.rate,speed:this.speed,
   from:[...this.from],to:[...this.to],x:this.passenger[0],z:this.passenger[1],height:this.y,yaw:this.yaw,vessel:[...this.vessel]}
 }
}
