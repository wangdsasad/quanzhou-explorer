import type {Bounds,Pair} from '../geometry'
import type {Lane} from './lanes'
import {rideSamples} from './sampling'

type Road=[number,number,number,Pair[]]
type Cuts=Map<number,Map<number,{start:number,end:number}[]>>
export type TownMap={
 roads:Road[],offset:number,cuts:Cuts,access?:Uint8Array,directions?:Int8Array
 corridors:readonly {points:Pair[],originalPoints?:Pair[],baseIndex?:number}[]
 floor:(x:number,z:number)=>number|null
}
type Run={points:Pair[],width:number,walk:boolean,score:number,direction:number}
const {abs,min,max,hypot,floor,sin,cos}=Math
const grid=256,reach=176
const key=(i:number,j:number)=>i*65536+j
const square=(x:number,z:number)=>key(floor(x/grid),floor(z/grid))

// Store only road numbers in the coarse index. No offscreen paths, actors,
// timers or copies of the county geometry. Long survey lines cross many tiles.
export function townLanes(map:TownMap,walls:Pick<Bounds,'obstructed'>){
 const {roads,access,cuts,offset,directions}=map
 const cells=new Map<number,number[]>(),walks=new Uint8Array(roads.length)
 // Newer surveys have a stable road ID. Legacy street walks use the same
 // survey vertices as the pavement, but sometimes in reverse order.
 const ends=new Set<number>()
 const vertex=([x,z]:Pair)=>Math.round(x*100)*16777216+Math.round(z*100)
 for(const c of map.corridors){
  if(c.baseIndex!==undefined){
   if(c.baseIndex>=0)walks[offset+c.baseIndex]=1
  }else{
   const p=c.originalPoints??c.points
   if(p.length>1){ends.add(vertex(p[0]));ends.add(vertex(p[p.length-1]))}
  }
 }
 for(let i=0;i<roads.length;i++){
  const [w,,bridge,p]=roads[i]
  if(w<3.5||bridge||access?.[i]||p.length<2)continue
  if(ends.has(vertex(p[0]))&&ends.has(vertex(p[p.length-1])))walks[i]=1
  let last=Infinity
  for(let j=1;j<p.length;j++){
   const [x,z]=p[j-1],dx=p[j][0]-x,dz=p[j][1]-z
   const n=max(1,Math.ceil(max(abs(dx),abs(dz))/grid))
   for(let k=j===1?0:1;k<=n;k++){
    const id=square(x+dx*k/n,z+dz*k/n)
    if(id===last)continue
    last=id
    let ids=cells.get(id)
    if(!ids)cells.set(id,ids=[])
    if(ids[ids.length-1]!==i)ids.push(i)
   }
  }
 }
 ends.clear()

 // Clip before smoothing. Never connect across a cut in the paved surface,
 // an overpass, or the far side of an offscreen bend.
 function collect(id:number,cx:number,cz:number,runs:Run[]){
  const [width,,,path]=roads[id],gaps=cuts.get(id)
  let points:Pair[]=[],length=0,near=Infinity
  function flush(){
   if(length>=32&&near<=reach){
    const score=near+max(0,8-width)*4+max(0,120-length)*.25
    runs.push({points,width,walk:!!walks[id],score,direction:directions?.[id]??0})
   }
   points=[];length=0;near=Infinity
  }
  for(let j=1;j<path.length;j++){
   const [x,z]=path[j-1],[u,v]=path[j]
   if(min(x,u)>cx+reach||max(x,u)<cx-reach||min(z,v)>cz+reach||max(z,v)<cz-reach){
    if(points.length)flush()
    continue
   }
   const n=hypot(u-x,v-z)
   if(n<.1)continue
   const dx=(u-x)/n,dz=(v-z)/n,t=dx*(cx-x)+dz*(cz-z)
   const cross=dx*(cz-z)-dz*(cx-x)
   if(abs(cross)>reach){if(points.length)flush();continue}
   const span=Math.sqrt(reach*reach-cross*cross)
   function append(from:number,to:number){
    const a=max(from,t-span),b=min(to,t+span)
    if(b-a<.05)return
    const ax=x+a*dx,az=z+a*dz,last=points.at(-1)
    if(last&&hypot(last[0]-ax,last[1]-az)>.12)flush()
    if(!points.length)points.push([ax,az])
    points.push([x+b*dx,z+b*dz])
    length+=b-a;near=min(near,hypot(cross,max(0,a-t,t-b)))
   }
   let from=0
   const slices=gaps?.get(j-1)
   if(slices)for(const part of slices){
    append(from,part.start);flush();from=part.end
   }
   append(from,n)
  }
  flush()
 }

 function* build({points,width,walk,direction}:Run,out:Lane[]){
  const samples=rideSamples(points,null,0)
  const half=width/2
  for(const side of [1,-1]){
   if(direction&&direction!==side)continue
   // Riders use the kerb side of the 1.38 m pavement, leaving the shop
   // side for walkers. A doorway, river or wall splits the usable strip.
   function add(kind:Lane['kind'],offset:number,speed:number){
    const car=kind==='car',r=car?.96:.42
    let trace:Pair[]=[],start=0,end=0
    function finish(){
     if(end-start>=(car?32:22))out.push({kind,points:side>0?trace:trace.reverse(),speed,y:.018})
     trace=[]
    }
    for(const s of samples){
     const x=s.x-sin(s.a)*side*offset,z=s.z+cos(s.a)*side*offset
     if(walls.obstructed(x,z,.018,r)||map.floor(x,z)!==0){
      if(trace.length)finish()
      continue
     }
     if(!trace.length)start=s.d
     end=s.d
     trace.push([x,z])
    }
    if(trace.length)finish()
   }
   if(width>=6)add('car',direction?width*.11:min(2.65,max(1.05,half-2.06)),width>=9?8.2:6.5)
   else if(width>=5&&(direction||side===1))add('car',0,5.6)
   if(walk)add('walk',half+.43,3.55)
   add('edge',half-.42,width>=6?4.35:3.3)
   yield
  }
 }
 return function* localRoads(x:number,z:number){
  const ids=new Set<number>(),runs:Run[]=[],lanes:Lane[]=[]
  // One tile of padding covers diagonal corner crossings between index samples.
  const d=reach+grid/2
  for(let i=floor((x-d)/grid);i<=floor((x+d)/grid);i++){
   for(let j=floor((z-d)/grid);j<=floor((z+d)/grid);j++){
    const list=cells.get(key(i,j))
    if(list)for(const id of list)ids.add(id)
   }
  }
  for(const id of ids)collect(id,x,z,runs)
  runs.sort((a,b)=>a.score-b.score)
  for(let i=0;i<min(5,runs.length);i++){
   if(i>=3&&lanes.some(l=>l.kind==='car')&&lanes.some(l=>l.kind==='walk'))break
   yield* build(runs[i],lanes)
  }
  return lanes
 }
}
