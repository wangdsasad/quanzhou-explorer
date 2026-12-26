import {corridors} from '../expansion/world/streets'
import type {House,Region} from './geometry'
import type {Survey} from './street'
import {oldFront} from './rideOld'
import parcelData from './oldCityParcels.json?raw'

// Offsets are for inferred west-house infill only. The offline fit reserves
// rendered street/lot rings, pavement, gates and pedestrian approaches. Keep
// width, depth, yaw, floor seed, facade and collider together on the new lot.
// Source positions guard against applying a stale seed after a survey update.
const lots=new Map((JSON.parse(parcelData) as [number,number,number,number,number][])
 .map(([seed,x,z,u,v])=>[seed,{x,z,u,v}]))

type Axis={x:number,z:number,c:number,s:number,len:number,r:number,name:string,id:string}
type Change={seed:number,from:House,to?:House}
type Fit={changes:Change[],extensions:Axis[],onRoad:(x:number,z:number,r:number)=>boolean}
const cache=new WeakMap<Region,Fit>()
const {abs,hypot,cos,sin,max,min}=Math

// All dimensions are in world metres, with positive angles in the XZ plane
// (the same convention as Pen.at, Bounds and the old-town map).
function axesFor(houses:House[]){
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 for(const [x,z,w,d] of houses){
  const r=hypot(w,d)/2+2
  x0=min(x0,x-r);x1=max(x1,x+r);z0=min(z0,z-r);z1=max(z1,z+r)
 }
 const grid=new Map<number,Axis[]>(),segments:Axis[]=[],step=32
 for(const row of corridors){
  if(row.bridge===true||row.bridge==='yes'||row.bridge===1||Number(row.layer)>0||
   (row.tunnel&&row.tunnel!=='no')||row.walkRole==='grade-separated-road-see-structure-tags')continue
  for(let i=1;i<row.points.length;i++){
   const [x,z]=row.points[i-1],[u,v]=row.points[i],r=row.width/2
   if(min(x,u)>x1+r||max(x,u)<x0-r||min(z,v)>z1+r||max(z,v)<z0-r)continue
   const len=hypot(u-x,v-z)
   if(len<.05)continue
   const axis={x,z,c:(u-x)/len,s:(v-z)/len,len,r,name:row.name,id:row.id}
   segments.push(axis)
   const pad=r+2
   for(let j=Math.floor((min(x,u)-pad)/step);j<=Math.floor((max(x,u)+pad)/step);j++)
    for(let k=Math.floor((min(z,v)-pad)/step);k<=Math.floor((max(z,v)+pad)/step);k++){
     const key=j*10000+k,list=grid.get(key)??[]
     list.push(axis);grid.set(key,list)
    }
  }
 }
 function nearby(x:number,z:number,r:number){
  const result=new Set<Axis>()
  for(let i=Math.floor((x-r)/step);i<=Math.floor((x+r)/step);i++)
   for(let j=Math.floor((z-r)/step);j<=Math.floor((z+r)/step);j++)
    for(const axis of grid.get(i*10000+j)??[])result.add(axis)
  return result
 }
 return {nearby,segments}
}

// Separating axes for a finite street strip and an oriented parcel. The two
// end planes prevent a short street from erasing the rest of the block.
function intersects([x,z,w,d,a]:House,axis:Axis,r:number){
 const {c,s,len}=axis,u=cos(a),v=sin(a)
 const dx=x-axis.x-c*len/2,dz=z-axis.z-s*len/2
 const along=abs(u*c+v*s),across=abs(v*c-u*s),half=len/2+.8
 return abs(dx*c+dz*s)<half+(w*along+d*across)/2&&
  abs(dz*c-dx*s)<r+(w*across+d*along)/2&&
  abs(dx*u+dz*v)<w/2+half*along+r*across&&
  abs(dz*u-dx*v)<d/2+half*across+r*along
}

// Keep the largest usable rectangle INSIDE the original parcel. Each side
// of the road allows a width/depth budget A*w+B*d<=q measured from the
// farthest corner. The optimum uses half the budget on each dimension,
// clamped to the original sides and a buildable frontage. Never translate a
// filler into a neighbour, and never turn a tiny remainder into a tower.
function retreat(h:House,axis:Axis):House|undefined{
 const [x,z,w,d,a,k]=h,u=cos(a),v=sin(a),{c,s,len,r}=axis
 if(!intersects(h,axis,r+.3))return h
 let best:House|undefined,area=0
 for(const [nx,nz,offset] of [[-s,c,r],[s,-c,r],[c,s,len+.8],[-c,-s,.8]]){
  const ax=nx*u+nz*v,az=nz*u-nx*v,A=abs(ax),B=abs(az)
  const q=(x-axis.x)*nx+(z-axis.z)*nz+(A*w+B*d)/2-offset-.32
  if(q<3.2*A+3.2*B)continue
  const width=A<1e-8?w:min(w,(q-3.2*B)/A,max(3.2,q/(2*A),(q-B*d)/A))
  const depth=B<1e-8?d:min(d,(q-A*width)/B)
  if(width*depth<=area)continue
  const du=Math.sign(ax)*(w-width)/2,dv=Math.sign(az)*(d-depth)/2
  best=[x+du*u-dv*v,z+du*v+dv*u,width,depth,a,k]
  area=width*depth
 }
 return best
}

function distance(x:number,z:number,axis:Axis){
 const dx=x-axis.x,dz=z-axis.z,t=min(axis.len,max(0,dx*axis.c+dz*axis.s))
 return hypot(dx-axis.c*t,dz-axis.s*t)
}

/** Update the loaded survey once before city cells, Bounds and map tiles are
 * created. Source JSON stays untouched. Seed IDs, including those after a
 * fully consumed procedural parcel, remain stable across every detail level. */
export function fitOldCity(data:Survey):Fit{
 const previous=cache.get(data)
 if(previous)return previous
 const {nearby,segments}=axesFor(data.houses),affected=new Set<string>()
 const rows=data.houses.map((h,i)=>{
  const [x,z,w,d,,k]=h,seed=data.seedIds?.[i]??i
  const axes=k>=100||hypot(x,z)<40||oldFront(x,z,w,d)?[]:
   [...nearby(x,z,hypot(w,d)/2+1)].filter(line=>intersects(h,line,line.r+.3))
  for(const line of axes)if(intersects(h,line,.95))affected.add(line.id)
  return {h,seed,axes}
 })
 const changes:Change[]=[],houses:House[]=[],seeds:number[]=[]
 for(const {h,seed,axes} of rows){
  let adjusted:House|undefined=h
  for(const line of axes)if(adjusted&&affected.has(line.id))adjusted=retreat(adjusted,line)
  if(adjusted!==h)changes.push({seed,from:h,to:adjusted})
  if(adjusted){
   const lot=lots.get(seed)
   const [x,z,w,d,a,k]=adjusted
   if(lot&&k<100&&hypot(x-lot.x,z-lot.z)<.001&&!oldFront(x,z,w,d)&&!oldFront(lot.u,lot.v,w,d))
    adjusted=[lot.u,lot.v,w,d,a,k]
   houses.push(adjusted);seeds.push(seed)
  }
 }
 data.houses=houses
 data.seedIds=seeds
 // Only extend missing parts of streets which actually crossed generated
 // parcels. The original road meshes and the clock-tower junction stay put.
 const extensions:Axis[]=[]
 for(const axis of segments){
  if(!affected.has(axis.id))continue
  const {x,z,c,s,len}=axis,mx=x+c*len/2,mz=z+s*len/2
  if(data.roads.some(road=>road.p.some(([u,v],i)=>{
   if(!i)return false
   const [a,b]=road.p[i-1],dx=u-a,dz=v-b,t=max(0,min(1,((mx-a)*dx+(mz-b)*dz)/(dx*dx+dz*dz)))
   return hypot(mx-a-dx*t,mz-b-dz*t)<.8
  })))continue
  extensions.push(axis)
 }
 for(const [i,{x,z,c,s,len,id,r,name}] of extensions.entries()){
  data.roads.push({id:id+'-extension-'+i,n:name,w:r*2,k:r>=3?1:2,p:[[x,z],[x+c*len,z+s*len]]})
 }
 const onRoad=(x:number,z:number,r:number)=>{
  for(const axis of nearby(x,z,r))if(distance(x,z,axis)<axis.r+r)return true
  return false
 }
 const result={changes,extensions,onRoad}
 cache.set(data,result)
 return result
}
