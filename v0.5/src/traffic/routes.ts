import type {Lane} from './lanes'

export type Pose={x:number,z:number,y:number,dx:number,dz:number}
export type Path=Lane&{at:Float32Array,length:number}
export type Span={path:Path,start:number,end:number,x:number,z:number,weight?:number}
const cell=64
const key=(x:number,z:number)=>x*65536+z
const {floor,hypot,min,max}=Math

// Distances are measured along each centreline. Skip duplicate samples at joins.
export function locate(path:Path,d:number,out:Pose){
 const {points,at,ys}=path
 let lo=0,hi=points.length-1
 while(hi-lo>1){
  const i=(lo+hi)>>>1
  if(d<at[i])hi=i
  else lo=i
 }
 const a=points[lo],b=points[hi],len=at[hi]-at[lo]||1,t=min(1,max(0,(d-at[lo])/len))
 out.dx=(b[0]-a[0])/len;out.dz=(b[1]-a[1])/len
 out.x=a[0]+t*(b[0]-a[0]);out.z=a[1]+t*(b[1]-a[1])
 out.y=ys?ys[lo]+(ys[hi]-ys[lo])*t:path.y??.018
}
export const pose=():Pose=>({x:0,z:0,y:0,dx:0,dz:1})

// A long cross-city path is indexed once in short sections. Travelling down it
// doesn't trigger any path search, tile construction or map-data queries.
export function roadIndex(lanes:Lane[]){
 const cells=new Map<number,Span[]>()
 const mid=pose()
 for(const lane of lanes){
  const {points}=lane,at=new Float32Array(points.length)
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i],a=points[i-1]
   at[i]=at[i-1]+hypot(x-a[0],z-a[1])
  }
  const length=at[at.length-1],path={...lane,length,at}
  const span=Math.min(lane.spawnUntil??length,length)
  for(let start=0;start<span;start+=18){
   const end=min(span,start+18)
   locate(path,(start+end)/2,mid)
   const {x,z}=mid,id=key(floor(x/cell),floor(z/cell))
   let list=cells.get(id)
   if(!list)cells.set(id,list=[])
   list.push({path,start,end,x,z})
  }
 }
 const near={walk:[] as Span[],edge:[] as Span[],car:[] as Span[],foot:[] as Span[]}
 let px=Infinity,pz=Infinity,r=0
 return (x:number,z:number,radius:number)=>{
  if(Math.abs(x-px)+Math.abs(z-pz)<9&&r===radius)return near
  px=x;pz=z;r=radius
  const d=radius+19
  near.walk.length=near.edge.length=near.car.length=near.foot.length=0
  for(let i=floor((x-d)/cell);i<=floor((x+d)/cell);i++){
   for(let j=floor((z-d)/cell);j<=floor((z+d)/cell);j++){
    const list=cells.get(key(i,j))
    if(list)for(const s of list)if((s.x-x)**2+(s.z-z)**2<d*d)near[s.path.foot?'foot':s.path.kind].push(s)
   }
  }
  return near
 }
}
