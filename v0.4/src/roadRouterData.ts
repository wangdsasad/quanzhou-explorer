import type {Pair} from './geometry'
import type {StreetCorridor} from './streets'
export {buildingLinks,sceneGeometry} from './streets'

export type AccessLink={id:string,path:Pair[],roadId:string}
export type RoadLink={id:string,points:Pair[],width:number,source:string,streetIds:string[]}
const repairs=import.meta.glob<RoadLink[]>('./roadRouterLinks.json',{eager:true,import:'default'})
export const roadLinks=Object.values(repairs).flat()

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
 const cell=(x:number,z:number)=>Math.floor(x/64)*65536+Math.floor(z/64)
 for(const c of corridors)if(c.originalPoints&&c.originalPoints!==c.points){
  const replacement=axes(c.points)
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
