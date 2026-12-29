import type {Pair} from '../geometry'
const {sin,cos,hypot,min,max,atan2}=Math
const clamp=(v:number,a:number,b:number)=>max(a,min(b,v))
// Shared by the road builder and vehicle paths, so transitions line up with kerbs.
type Sample={x:number,z:number,a:number,d:number,half:number,median:number}
const between=(a:Pair,b:Pair,f:number):Pair=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
function length(a:Pair,b:Pair){return hypot(b[0]-a[0],b[1]-a[1])}
function lineDistance(p:Pair,path:Pair[]){
 let best=Infinity
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z
  const t=clamp(((p[0]-x)*dx+(p[1]-z)*dz)/(dx*dx+dz*dz),0,1)
  best=min(best,hypot(p[0]-x-t*dx,p[1]-z-t*dz))
 }
 return best
}
function sample(right:Pair[],left:Pair[]|null,width:number){
 const path:Pair[]=[right[0]]
 for(let i=1;i<right.length-1;i++){
  const a=right[i-1],b=right[i],c=right[i+1]
  const d=min(6,length(a,b)*.36,length(b,c)*.36)
  const u=between(b,a,d/length(a,b)),v=between(b,c,d/length(b,c))
  path.push(u,between(b,between(u,v,.5),.5),v)
 }
 path.push(right[right.length-1])
 const pts:Pair[]=[path[0]]
 for(let i=1;i<path.length;i++){
  const n=Math.ceil(length(path[i-1],path[i])/3.26)
  for(let k=1;k<=n;k++)pts.push(between(path[i-1],path[i],k/n))
 }
 const result:Sample[]=[]
 let d=0
 for(let i=0;i<pts.length;i++){
  const u=pts[max(0,i-1)],v=pts[min(pts.length-1,i+1)]
  const a=atan2(v[1]-u[1],v[0]-u[0])
  const distance=left?lineDistance(pts[i],left):0
  const centre=distance*.5,half=centre+width
  if(i)d+=length(pts[i],pts[i-1])
  result.push({x:pts[i][0]+sin(a)*centre,z:pts[i][1]-cos(a)*centre,d,a,half,median:max(0,centre-width)})
 }
 return result
}
type Portal=[number,number,number]
// Openings at mapped side streets and pedestrian approaches. Include cross streets
// beyond a given road's last station to keep terminal curbs clear.
const openings:Portal[]=[
 [17,-62,5],[59.6,-183,7],[99,-233,5],[101,-250,4],[127,-392,5],[133,-477,5],
 [131,-588,12],[132,-664,9],[120,-813,10],[110,-869,8],[93,-981,10],
 [170,-1310,9],[155,-1398,12],[151,-1379,7],[154,-1448,9],[171,-1557,15],
 [208,-1721,12],[221,-1733,12],[233,-1816,42],[96,-2065,12],[-141,-2324,10],
 [-215,-2362,28],[-238,-2368,17]
]
function open(s:Sample,extra=0){
 return openings.some(([x,z,d])=>hypot(x-s.x,z-s.z)<d+extra)
}
export type {Sample}
export {lineDistance,sample as rideSamples,open as rideOpening}
