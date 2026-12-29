import {crossingSetback,type Section} from './section.ts'
type Pair=[number,number]
type Line={roadId:number,a:Pair,b:Pair,width:number,bridge:number}
export type Axis={x:number,z:number,c:number,s:number,half:number,length:number,from:number,roadId:number}
export type Deck=Axis&{section:Section,open:Pair[],top:number,vertex:number}
const {min,max,abs,hypot}=Math

// Clip the other centreline to this road's cross-section before projecting
// it onto chainage. This includes T-junctions and oblique crossings without
// cutting the whole length of an adjacent parallel carriageway.
export function openings(q:Axis,nearby:Iterable<Line>,separated:(id:number)=>boolean){
 const first=q.from,end=first+q.length,centre=first+q.length/2
 const cuts:Pair[]=[]
 for(const r of nearby){
  // Survey-only copies have negative IDs. Only rendered roads own a cut.
  if(r.roadId<0||r.roadId===q.roadId||r.bridge||separated(r.roadId))continue
  const dx=r.b[0]-r.a[0],dz=r.b[1]-r.a[1],n=hypot(dx,dz)
  const cross=dz*q.c-dx*q.s
  if(n<.1||abs(cross)<.19*n)continue
  const x=r.a[0]-q.x,z=r.a[1]-q.z,t=z*q.c-x*q.s
  const reach=q.half+.7,lo=(-reach-t)/cross,hi=(reach-t)/cross
  const a=max(0,min(lo,hi)),b=min(1,max(lo,hi))
  if(b<a)continue
  const d=centre+x*q.c+z*q.s,along=dx*q.c+dz*q.s
  const pad=r.width*.5*n/abs(cross)+(r.width>=4.5&&q.half>=2.25?crossingSetback:1.45)
  const left=d+min(along*a,along*b)-pad,right=d+max(along*a,along*b)+pad
  if(left<end&&right>first)cuts.push([left,right])
 }
 const open:Pair[]=[]
 let start=first
 for(const [a,b] of cuts.sort((a,b)=>a[0]-b[0])){
  if(a>start)open.push([start,a])
  start=max(start,b)
 }
 if(start<end)open.push([start,end])
 return open
}

// Half-open station ranges assign a point on a split to exactly one owner.
export function stations(from:number,to:number,step:number,phase:number,emit:(at:number,index:number)=>void){
 if(step<=0)return
 for(let i=Math.ceil((from-phase-1e-6)/step);i<Math.ceil((to-phase-1e-6)/step);i++)emit(i*step+phase,i)
}

// Two directed carriageways can share a median only on their left sides.
// Project on the neighbouring line at this station, not at its midpoint.
export type Directed={x:number,z:number,c:number,s:number,half:number,length:number,roadId:number,direction:number}
export function pairedMedian(q:Directed,at:number,peers:Directed[]){
 if(!q.direction)return
 let gap=Infinity,owner=-1
 const x=q.x+at*q.c,z=q.z+at*q.s
 for(const p of peers){
  if(!p.direction||p.roadId===q.roadId||p.half<3.2)continue
  const dot=q.c*p.c+q.s*p.s
  if(dot*q.direction*p.direction>-.986)continue
  const d=((p.x-x)*p.s-(p.z-z)*p.c)*q.direction/dot
  if(d<=0)continue
  const along=(x+q.s*q.direction*d-p.x)*p.c+(z-q.c*q.direction*d-p.z)*p.s
  if(abs(along)>p.length*.5+.04)continue
  const free=d-q.half-p.half/abs(dot)
  if(free<gap){gap=free;owner=p.roadId}
 }
 if(gap<1.5||gap>6.2||owner<0)return
 return {owner:q.roadId<owner,offset:-q.direction*(q.half+gap/2),width:min(1.46,gap-.68)}
}
