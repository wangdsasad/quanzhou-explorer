import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import packed from './height.json?raw'

export type RoutePoint=[number,number,number]
type Pack={
 version:number,step:number,bounds:[number,number,number,number],cells:number,fingerprint:string,
 grid:string,centimetres:string,core:[number,number,number,number],
 woods:string,grove:string,groveBounds:number[],treeCount:number,
 patches:{origins:[number,number][],delta:string},path:RoutePoint[],breaks:number[]
}
function unzip(text:string,length:number){
 const decode=(Uint8Array as typeof Uint8Array&{fromBase64?:(s:string)=>Uint8Array}).fromBase64
 let bytes:Uint8Array
 if(decode)bytes=decode.call(Uint8Array,text)
 else{
  const s=atob(text)
  bytes=new Uint8Array(s.length)
  for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)
 }
 const out=unzlibSync(bytes)
 if(out.length!==length)throw Error('Invalid height buffer')
 return out
}
function decode(){
 const p:Pack=JSON.parse(packed)
 const [x0,z0,x1,z1]=p.bounds,n=(x1-x0)/25+1,m=(z1-z0)/25+1,len=n*m
 if(p.version!==1||p.step!==25||!Number.isInteger(n)||!Number.isInteger(m)||len<=0)throw Error('Invalid lattice')
 const offline=(globalThis as typeof globalThis & {__qzData?:{takeGrid?:()=>Uint8Array}}).__qzData
 const bytes=p.grid?unzip(p.grid,len*2):offline?.takeGrid?.()
 if(!bytes||bytes.length!==len*2)throw Error('Height grid length mismatch')
 const dm=new Int16Array(len),row=new Int32Array(n)
 for(let j=0,k=0;j<m;j++){
  let y=0
  for(let i=0;i<n;i++,k++){
   row[i]+=((bytes[k]|bytes[k+len]<<8)<<16)>>16
   dm[k]=y+=row[i]
  }
 }
 const [cx,cz,w,h]=p.core,cmBytes=unzip(p.centimetres,w*h*4)
 const cm=new Int32Array(cmBytes.buffer,cmBytes.byteOffset,w*h)
 function node(i:number,j:number){
  const a=i-(cx-x0)/25,b=j-(cz-z0)/25
  return a>=0&&b>=0&&a<w&&b<h?cm[a+b*w]*.01:dm[i+j*n]*.1
 }
 function coarse(x:number,z:number){
  const u=Math.max(0,Math.min(n-1,(x-x0)/25)),v=Math.max(0,Math.min(m-1,(z-z0)/25))
  const i=Math.min(n-2,Math.floor(u)),j=Math.min(m-2,Math.floor(v)),f=u-i,g=v-j
  return f+g<=1?node(i,j)*(1-f-g)+node(i+1,j)*f+node(i,j+1)*g:
   node(i+1,j+1)*(f+g-1)+node(i+1,j)*(1-g)+node(i,j+1)*(1-f)
 }
 const detail=new Map<number,Float32Array>(),key=(x:number,z:number)=>x+131072*z
 const size=p.patches.origins.length*676,raw=unzip(p.patches.delta,size*2)
 const dy=new Int16Array(raw.buffer,raw.byteOffset,size)
 p.patches.origins.forEach(([x,z],k)=>{
  const a=new Float32Array(676)
  for(let i=0;i<676;i++)a[i]=coarse(x+i%26,z+Math.floor(i/26))+dy[k*676+i]*.001
  detail.set(key(x,z),a)
 })
 const patch=(x:number,z:number)=>detail.get(key(x,z))
 function sample(x:number,z:number){
  const X=Math.floor(x/25)*25,Z=Math.floor(z/25)*25,a=patch(X,Z)
  if(!a)return coarse(x,z)
  const u=x-X,v=z-Z,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,k=i+j*26
  return f+g<=1?a[k]*(1-f-g)+a[k+1]*f+a[k+26]*g:
   a[k+27]*(f+g-1)+a[k+1]*(1-g)+a[k+26]*(1-f)
 }
 const setPatch=(x:number,z:number,grid:Float32Array)=>{
  if(grid.length!==676||x%25||z%25)throw Error('Invalid ground patch')
  detail.set(key(x,z),grid)
 }
 // Compare the actual two surfaces on each edge. This also covers local
 // platform edits installed after loading the base field.
 function inspectSeams(){
  let worst=0,edges=0
  for(const [id,cell] of detail){
   const z=Math.round(id/131072),x=id-131072*z
   for(const [dx,dz] of [[25,0],[-25,0],[0,25],[0,-25]]){
    const next=patch(x+dx,z+dz)
    edges++
    for(let i=0;i<=25;i++){
     const u=dx===0?i:dx>0?25:0,v=dz===0?i:dz>0?25:0
     const y=next?next[u-dx+(v-dz)*26]:coarse(x+u,z+v)
     worst=Math.max(worst,Math.abs(cell[u+26*v]-y))
    }
   }
  }
  return {count:detail.size,edges,worst}
 }
 const mask=unzip(p.woods,Math.ceil(len/8)),trees=unzip(p.grove,p.treeCount*12)
 function wooded(x:number,z:number){
  const [a,b,c,d]=p.groveBounds
  if((x>=a&&x<c&&z>=b&&z<d)||x<x0||x>x1||z<z0||z>z1)return false
  const k=Math.round((x-x0)/25)+n*Math.round((z-z0)/25)
  return !!(mask[k>>3]&(128>>(k&7)))
 }
 const grove=new Float32Array(trees.buffer,trees.byteOffset,3*p.treeCount)
 return {sample,patch,setPatch,inspectSeams,wooded,grove,bounds:p.bounds,cells:p.cells,fingerprint:p.fingerprint,path:p.path,breaks:p.breaks}
}

const off=typeof location!=='undefined'&&(new URLSearchParams(location.search).get('terrain')==='0'||location.hash==='#west100')
function init(){
 if(off||!packed||import.meta.env.VITE_WEST100==='on')return
 try{return decode()}catch(e){console.warn('高程解码失败，保留当前版本平地',e)}
}
export const relief=init()
export const terrainY=relief?.sample??((_x:number,_z:number)=>0)
export const fineCell=(x:number,z:number)=>relief?.patch(x,z)
// Heading uses Three.js +Z. Positive grade means the front wheel is uphill.
export function grade(x:number,z:number,yaw:number,r=.56){
 if(!relief)return 0
 const dx=Math.sin(yaw)*r,dz=Math.cos(yaw)*r
 return (terrainY(x+dx,z+dz)-terrainY(x-dx,z-dz))/(2*r)
}
export function lift(x:number,z:number,level:number|null){
 return level===null?null:terrainY(x,z)+level
}
