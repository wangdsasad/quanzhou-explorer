import {relief,terrainY} from './height'

type Station={x:number,z:number,angle:number}
type Gap={x:number,z:number,radius:number}
const finished=new WeakSet<object>()

// The source DEM predates the station grading. Only the mapped railway
// envelope and its dry shoulders are trimmed. Do not touch the service road
// at v=45..57. Read a single surface for *all* patches before committing any.
export function eastStationFoundation(site:Station|undefined){
 const gaps:Gap[]=[]
 if(!site||!relief||finished.has(relief))return gaps
 const {x,z,angle}=site,c=Math.cos(angle),s=Math.sin(angle),datum=terrainY(x,z)
 const shoulder=(gap:number,width:number)=>{
  const t=Math.max(0,Math.min(1,1-gap/width))
  return t*t*(3-2*t)
 }
 const staged:{x:number,z:number,data:Float32Array}[]=[]
 const left=25*Math.floor((x-231)/25),back=25*Math.floor((z-311)/25)
 for(let a=left;a<x+231;a+=25)for(let b=back;b<z+311;b+=25){
  const dx=a+12.5-x,dz=b+12.5-z
  const u=dx*c+dz*s,v=dz*c-dx*s
  if(v< -153||v>65||Math.abs(u)>286)continue
  const data=new Float32Array(676)
  let changed=false
  for(let k=0;k<676;k++){
   const X=a+k%26,Z=b+Math.floor(k/26),A=X-x,B=Z-z
   const i=A*c+B*s,j=B*c-A*s
   const h=data[k]=terrainY(X,Z)
   const tracks=shoulder(Math.abs(i-4.6)-228.5,31)*shoulder(Math.abs(j+65)-34.4,30)
   const hall=shoulder(Math.abs(i)-87.8,15)*shoulder(Math.abs(j+2)-37.4,10.5)
   const fall=Math.max(tracks*Math.max(0,h-datum-2.59),hall*Math.max(0,h-datum-.48))
   if(fall<=0)continue
   data[k]=h-fall;changed=true
  }
  if(changed)staged.push({x:a,z:b,data})
 }
 for(const p of staged)relief.setPatch(p.x,p.z,p.data)
 for(let i=-223;i<=232;i+=18)for(let j=-90;j<=35;j+=17){
  if(j> -33&&Math.abs(i)>89)continue
  gaps.push({x:x+i*c-j*s,z:z+i*s+j*c,radius:14.1})
 }
 finished.add(relief)
 return gaps
}
