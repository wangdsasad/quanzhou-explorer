import {Pair,Bounds,V,hypot,min,max,cos,sin,abs,atan2,clamp} from './geometry'
import {length} from './navigation'
import * as r from './rideSurvey'
export const startPoint:Pair=[16.7,8.06]
type Spot={p:Pair,at:number,d:number}
const mix=(a:Pair,b:Pair,t:number):Pair=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
function lane(road:Pair[],offset:number){
 return road.map(([x,z],k):Pair=>{
  const [u,v]=road[max(0,k-1)],[a,b]=road[min(road.length-1,k+1)],s=offset/hypot(a-u,b-v)
  return [x-(b-v)*s,z+(a-u)*s]
 })
}
// Short quadratic fillets preserve actual road alignments along the long blocks.
function curve(p:Pair[]){
 const out=[p[0]]
 for(let j=1;j<p.length-1;j++){
  const a=p[j-1],b=p[j],c=p[j+1],u=length(a,b),v=length(b,c)
  if(min(u,v)<.01)continue
  const radius=min(13,u*.422,v*.422),l=mix(b,a,radius/u),h=mix(b,c,radius/v)
  const count=max(4,Math.ceil(radius*.68))
  for(let k=0;k<=count;k++){
   const t=k/count
   out.push(mix(mix(l,b,t),mix(b,h,t),t))
  }
 }
 out.push(p.at(-1)!)
 return out
}
export class Alignment{
 distance:number[]=[0]
 size=0
 constructor(public points:Pair[]){
  for(let i=1;i<points.length;i++){
   this.size+=length(points[i-1],points[i]);this.distance.push(this.size)
  }
 }
 sample(s:number):Pair{
  if(s<=0)return this.points[0]
  if(s>=this.size)return this.points.at(-1)!
  let a=0,b=this.points.length-1
  while(b>a+1){
   const i=(a+b)>>1
   if(s<this.distance[i])b=i
   else a=i
  }
  return mix(this.points[a],this.points[b],(s-this.distance[a])/(this.distance[b]-this.distance[a]))
 }
 nearest(x:number,z:number):Spot{
  let d2=Infinity,u=0,v=0,at=0
  for(let i=1;i<this.points.length;i++){
   const a=this.points[i-1],b=this.points[i]
   const m=b[0]-a[0],n=b[1]-a[1],k=clamp(((x-a[0])*m+(z-a[1])*n)/(m*m+n*n||1),0,1)
   const cx=a[0]+m*k,cz=a[1]+n*k,q=(cx-x)**2+(cz-z)**2
   if(q<d2){d2=q;u=cx;v=cz;at=this.distance[i-1]+(this.distance[i]-this.distance[i-1])*k}
  }
  return {p:[u,v],d:Math.sqrt(d2),at}
 }
 angle(s:number,radius=1.5){
  const a=this.sample(s-radius),b=this.sample(s+radius)
  return atan2(b[0]-a[0],b[1]-a[1])
 }
}
const detours:[Alignment,number][]=[
 [r.zhongshan,10],[r.beimen,8],[r.beimenBack,8],[r.quanshan,10],[r.quanshanBack,10],
 [r.puming.filter(p=>p[1]>-1900),12],[r.pumingBack.filter(p=>p[1]>-1900),12],
 [r.beiqing.slice(1),12],[r.beiqingBack.filter(p=>p[0]<310),12]
].map(([p,d])=>[new Alignment(p as Pair[]),d as number])
export function rideReserve(x:number,z:number,w=0,d=0){
 const R=(w+d)*.5
 if(z-R> -17||z+R< -2439||x-R>310||x+R< -466)return false
 if(hypot(x-91.85,z+1076.4)<43+R)return true
 if(x>=-228-R&&x<=-191+R&&z>=-2385-R&&z<=-2346+R)return true
 return detours.some(([line,k])=>line.nearest(x,z).d<k+R*.82)
}
export type Maneuver='straight'|'right'|'circle'|'leave'|'left'|'finish'|'back'
export type Cue={at:number,move:Maneuver,title:string,name:string}
export function museumWay(origin:V){
 const [x,z,a]=origin,local=(u:number,v:number):Pair=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
 // Follow the right-hand side of Zhongshan N. Rd, then the surveyed northbound
 // carriageways. Traverse the east side of Chaotianmen counterclockwise.
 const route=new Alignment(curve([
  startPoint,[12.7,7.26],[9.1,6.18],[6.64,4.48],[4.98,2.05],[4.29,-1.36],[4.59,-5.36],
  // At Aiguo Rd the centreline splits into two carriageways. Ease the
  // 2.7 m lateral shift over the approach, not across two coincident ends.
  ...lane(r.zhongshan,2.66).slice(0,-1),[133.75,-588.1],...lane(r.beimen,.4).slice(1),...r.entry.slice(2),
  ...r.circle.slice(-4),...r.circle.slice(1,5),r.exit[1],
  ...lane(r.quanshan,.9).slice(1),...lane(r.puming,1.36).slice(1,6),
  [241.51,-1814.2],...lane(r.beiqing,1.39).slice(3,13),
  local(40,214.16),local(34,215.25),local(29,215),local(25.6,213.52),local(24,209.35),
  local(24,186),local(24,112),local(23,104),local(20,100),local(15,98.5),
  local(5.9,98.5),local(2.3,97.36),local(.42,95.44),local(0,92.6)
 ]))
 const cues:Cue[]=[]
 function add(p:Pair,move:Maneuver,title:string,name:string){
  cues.push({at:route.nearest(...p).at,move,title,name})
 }
 add([7,4],'right','右转进入中山北路','钟楼')
 add([130,-588.1],'straight','穿过爱国路，直行进入北门街','爱国路口')
 add([108,-1052],'circle','靠右驶入朝天门环岛','朝天门')
 add([105,-1099],'leave','从第二个出口进入泉山路','泉山路口')
 add([180,-1558],'straight','经过西湖街口，沿泉山路直行','西湖街口')
 add([241,-1814],'left','左转进入北清东路','北清东路口')
 add(local(32,215),'right','右转进入博物馆广场','馆前广场')
 add(local(23,104),'left','沿水池前方左转','倒影池')
 add(route.points.at(-1)!,'finish','到达闽台缘博物馆','闽台缘博物馆')
 return {route,cues}
}
export const deltaAngle=(a:number,b:number)=>atan2(sin(a-b),cos(a-b))
export const metres=(d:number)=>d>999?(d/1000).toFixed(2)+' km':Math.max(0,Math.round(d))+' m'
export type Ground=(x:number,z:number)=>number|null
// A bounded local A* links a missed turn to the next part of the signed route.
// Neither activating the guide nor recovering from a deviation moves the rider.
export function connector(x:number,z:number,target:Pair,walls:Bounds,floor:Ground):Pair[]{
 const clear=(x:number,z:number)=>!walls.obstructed(x,z,0,.77)&&floor(x,z)!==null
 function visible(a:Pair,b:Pair){
  const n=Math.max(1,Math.ceil(length(a,b)*2.55))
  for(let i=1;i<=n;i++)if(!clear(...mix(a,b,i/n)))return false
  return true
 }
 const start:Pair=[x,z]
 if(visible(start,target))return [start,target]
 if(length(start,target)>132)return []
 const w=307,seed=(w*w-1)/2,point=(q:number):Pair=>[x+q%w-153,z+Math.floor(q/w)-153]
 const q=[seed],prev=new Map<number,number>(),g=new Map<number,number>([[seed,0]]),f=new Map<number,number>([[seed,0]]),done=new Set<number>()
 for(let total=0;total<7800&&q.length;total++){
  let j=0
  for(let k=1;k<q.length;k++)if(f.get(q[k])!<f.get(q[j])!)j=k
  const id=q[j];q[j]=q[q.length-1];q.pop()
  if(done.has(id))continue
  done.add(id)
  const p=point(id)
  if(length(p,target)<3&&visible(p,target)){
   const raw=[target]
   for(let n=id;n!==seed;n=prev.get(n)!)raw.push(point(n))
   raw.push(start);raw.reverse()
   const path=[start]
   for(let i=0;i<raw.length-1;){
    let k=raw.length-1
    while(k>i+1&&!visible(raw[i],raw[k]))k--
    path.push(raw[k]);i=k
   }
   return path
  }
  for(const d of [-1,1,w,-w,w-1,w+1,-w-1,-w+1]){
   const n=id+d
   if(n<0||n>=w*w||done.has(n)||abs(n%w-id%w)>1)continue
   const b=point(n),cost=g.get(id)!+length(p,b)
   if((g.get(n)??Infinity)<=cost||!visible(p,b))continue
   g.set(n,cost);f.set(n,cost+length(b,target)*1.12);prev.set(n,id);q.push(n)
  }
 }
 return []
}
export class Cycling {
 readonly way:Alignment
 readonly cues:Cue[]
 active=false
 arrived=false
 at=0
 away=0
 join?:Alignment
 joinAt=0
 joinEnd=0
 lastFix:Pair=[Infinity,Infinity]
 constructor(site:V,private walls:Bounds,private floor:Ground){
  const {route,cues}=museumWay(site)
  this.way=route;this.cues=cues
 }
 start(x:number,z:number){
  this.clear();this.active=true;this.locate(x,z,true)
 }
 clear(){
  this.active=this.arrived=false;this.at=this.away=this.joinAt=0;this.join=undefined
  this.lastFix=[Infinity,Infinity]
 }
 finish(x:number,z:number){
  if(!this.active||this.arrived||hypot(x-this.end[0],z-this.end[1])>=1.23)return false
  this.arrived=true;this.at=this.way.size;this.join=undefined;this.away=0
  return true
 }
 get end(){return this.way.points.at(-1)!}
 get distance(){return this.arrived?0:this.join?this.join.size-this.joinAt+this.way.size-this.joinEnd:this.way.size-this.at+this.away}
 get street(){
  const c=this.cues,s=this.at
  return this.arrived?'闽台缘博物馆':s<c[0].at+9?'泉州钟楼':s<c[1].at?'中山北路':s<c[2].at?'北门街':s<c[3].at?'朝天门环岛':s<c[5].at?'泉山路':s<c[6].at?'北清东路':'馆前广场'
 }
 get next(){
  if(this.join||this.away>5.5)return {at:this.at+(this.join?this.join.size-this.joinAt:this.away),name:'返回路线',title:this.join?'沿引导线回到主路':'请返回附近主路',move:'back' as Maneuver}
  return this.cues.find(c=>c.at>=this.at-3.8)??this.cues.at(-1)!
 }
 locate(x:number,z:number,force=false){
  const r=this.way.nearest(x,z)
  this.at=r.at;this.away=r.d
  if(r.d<2.65){this.join=undefined;this.lastFix=[Infinity,Infinity];return}
  if(this.join){
   const v=this.join.nearest(x,z)
   if(v.d<3.2&&v.at<this.join.size-1){this.joinAt=v.at;return}
   this.join=undefined
  }
  if(r.d<5.5||!force&&hypot(x-this.lastFix[0],z-this.lastFix[1])<4.5)return
  const goal=min(this.way.size,this.at+min(22,r.d*.65+5))
  const link=r.d<123?connector(x,z,this.way.sample(goal),this.walls,this.floor):[]
  this.lastFix=[x,z]
  if(link.length>1){this.join=new Alignment(link);this.joinAt=0;this.joinEnd=goal}
 }
 sample(d:number){
  if(!this.join)return this.way.sample(this.at+d)
  const distance=this.joinAt+d
  return distance<this.join.size?this.join.sample(distance):this.way.sample(this.joinEnd+distance-this.join.size)
 }
 steer(x:number,z:number,head:number,speed:number){
  const nearEnd=this.way.size-this.at<24
  const target=this.sample(nearEnd?2.1:clamp(1.65+abs(speed)*.38,2.2,6.9))
  const desired=atan2(target[0]-x,target[1]-z)
  let limit=12.4
  const a=this.at
  if(a<33)limit=5.25
  if(a>this.cues[2].at-19&&a<this.cues[3].at+30)limit=7.9
  if(abs(a-this.cues[5].at)<22)limit=6.4
  if(abs(a-this.cues[6].at)<21)limit=4.5
  if(a>=this.cues[6].at+21)limit=7.25
  if(a>this.cues[7].at-11)limit=3.9
  if(this.join||this.away>3)limit=min(limit,4)
  const error=deltaAngle(desired,head)
  limit=min(limit,Math.sqrt(6.4*max(.04,this.distance-.55)))
  if(abs(error)>.41)limit=min(limit,abs(error)>1.25?0:2.8)
  return {error,limit}
 }
 drive(x:number,z:number,heading:number,speed:number,dt:number,auto:boolean){
  const {error,limit}=this.steer(x,z,heading,speed)
  const assist=auto||abs(error)<1.15&&this.away<4.75
  const turn=assist?clamp(error*(1-Math.exp(-dt*(auto?11:8))),-dt*2.28,dt*2.28):0
  const goal=auto?limit:assist?max(1,limit):12.5
  return {heading:heading+turn,speed:clamp(goal,speed-dt*8.6,speed+dt*5.7)}
 }
}
