import type {Pair} from './geometry'
import type {StreetCorridor} from './streets'
import {roadSlices} from '../expansion/world/crossings'
import type {Area} from './area'
import {roadTags} from './roads/catalog'
export {buildingLinks,sceneGeometry} from './streets'

export type AccessLink={id:string,path:Pair[],roadId:string}
export type RoadLink={id:string,points:Pair[],width:number,source:string,streetIds:string[],separated?:boolean,structureId?:string}
const repairs=import.meta.glob<RoadLink[]>('./roadRouterLinks.json',{eager:true,import:'default'})
export const roadLinks=Object.values(repairs).flat()

type LegacyAccess={start:number,end:number,ban:number[],trunk:number[],raised:number[]}
type SourceRoad={baseIndex:number,walkable:boolean,highway:string,layer:string|number,bridge:boolean,tunnel:boolean,oneway?:string}
const restrictions=import.meta.glob<LegacyAccess>('./roadRouterAccess.json',{eager:true,import:'default'})
const metadata=import.meta.glob<string>('../expansion/region5/roadMeta.json',{eager:true,query:'?raw',import:'default'})
// Store one byte per source road, retaining the original stable indices. Do
// not ship a second copy of all surveyed polylines as part of the graph.
export const FORBIDDEN=1,SEPARATE=2
let access:Uint8Array|undefined
let directions:Int8Array|undefined
// Read vehicle directions in the same pass as the pedestrian restrictions.
// Keep these separate so a one-way street is still walkable both ways.
export function roadDirections(count:number){
 roadAccess(count)
 return directions?.length===count?directions:undefined
}
export function mappedCuts(roads:Area['roads']){
 const policy=Object.values(restrictions)[0]
 if(!policy||roads.length<policy.end)return
 return roadSlices(roads,policy.start,roads.length>policy.end)
}
export function roadAccess(count:number){
 const legacy=Object.values(restrictions)[0]
 if(!legacy||count<legacy.end)return new Uint8Array(count)
 if(access?.length===count)return access
 const flags=new Uint8Array(count)
 directions=new Int8Array(count)
 for(let i=legacy.start;i<legacy.end;i++)directions[i]=roadTags(i)?.direction??0
 for(const k of legacy.ban)flags[k]|=FORBIDDEN
 for(const k of legacy.trunk)flags[k]|=FORBIDDEN
 for(const k of legacy.raised)flags[k]|=SEPARATE
 if(count>legacy.end){
  const meta:SourceRoad[]=JSON.parse(Object.values(metadata)[0]??'[]')
  if(meta.length+legacy.end!==count)throw Error('新增底图与步行属性数量不一致')
  for(let i=0;i<meta.length;i++){
   const r=meta[i],index=i+legacy.end
   if(r.baseIndex!==index-legacy.start)throw Error('步行道路索引不一致 '+index)
   if(!r.walkable)flags[index]|=FORBIDDEN
   directions[index]=r.oneway==='yes'?1:r.oneway==='-1'?-1:0
   if(r.bridge||r.tunnel||Number(r.layer))flags[index]|=SEPARATE
  }
 }
 return access=flags
}

// Street metadata is available at runtime even where the legacy view only
// exposes the centreline. Bridge and underpass interiors are not junctions.
export function separated(c:StreetCorridor){
 const row=c as StreetCorridor&{layer?:number|string,bridge?:boolean|string|number,tunnel?:string,walkRole?:string}
 return row.bridge===true||row.bridge===1||row.bridge==='yes'||!!Number(row.layer)||
  !!row.tunnel&&row.tunnel!=='no'||row.walkRole==='grade-separated-road-see-structure-tags'
}

type Axis={x:number,z:number,u:number,v:number,n:number}
const axes=(p:Pair[]):Axis[]=>{
 const out:Axis[]=[]
 for(let i=1;i<p.length;i++){
  const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,n=Math.hypot(dx,dz)
  if(n>.001)out.push({x,z,u:dx/n,v:dz/n,n})
 }
 return out
}
function gap(x:number,z:number,a:Axis){
 const u=x-a.x,v=z-a.z,t=Math.max(0,Math.min(a.n,u*a.u+v*a.v))
 return Math.hypot(u-a.u*t,v-a.v*t)
}

// A re-surveyed street can have another copy in the regional base, often with
// fewer vertices. Suppress just its retired stretches, keeping crossing roads
// and shared unchanged approaches. Never edit the source arrays.
export function retiredRoads(corridors:StreetCorridor[]){
 type Part={axis:Axis,replacement:Axis[]}
 const grid=new Map<number,Part[]>()
 const bounds:{x0:number,x1:number,z0:number,z1:number}[]=[]
 const cell=(x:number,z:number)=>Math.floor(x/64)*65536+Math.floor(z/64)
 for(const c of corridors)if(c.originalPoints&&c.originalPoints!==c.points){
  const replacement=axes(c.points)
  const xs=c.originalPoints.map(p=>p[0]),zs=c.originalPoints.map(p=>p[1])
  bounds.push({x0:Math.min(...xs)-1.5,x1:Math.max(...xs)+1.5,z0:Math.min(...zs)-1.5,z1:Math.max(...zs)+1.5})
  for(const axis of axes(c.originalPoints)){
   const {x,z,u,v,n}=axis,part={axis,replacement}
   for(let i=Math.floor((Math.min(x,x+u*n)-1.5)/64);i<=Math.floor((Math.max(x,x+u*n)+1.5)/64);i++)
    for(let j=Math.floor((Math.min(z,z+v*n)-1.5)/64);j<=Math.floor((Math.max(z,z+v*n)+1.5)/64);j++){
     const key=i*65536+j,rows=grid.get(key)??[]
     rows.push(part);grid.set(key,rows)
    }
  }
 }
 return (a:Pair,b:Pair)=>{
  if(!grid.size)return false
  if(!bounds.some(r=>!(a[0]<r.x0&&b[0]<r.x0||a[0]>r.x1&&b[0]>r.x1||
   a[1]<r.z0&&b[1]<r.z0||a[1]>r.z1&&b[1]>r.z1)))return false
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),steps=Math.ceil(d/2)
  for(let i=0;i<steps;i++){
   const t=(i+.5)/steps,x=a[0]+dx*t,z=a[1]+dz*t
   const rows=grid.get(cell(x,z))
   if(!rows)continue
   for(const {axis,replacement} of rows){
    if(Math.abs(dx*axis.u+dz*axis.v)<.965*d||gap(x,z,axis)>1.4)continue
    if(!replacement.some(r=>gap(x,z,r)<1.6))return true
   }
  }
  return false
 }
}
