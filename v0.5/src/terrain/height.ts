import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import packed from './height.json?raw'

export type RoutePoint=[number,number,number]
export type GroundEdit=(sample:(x:number,z:number)=>number)=>Float32Array|undefined
type GridDetail={origins:[number,number][],delta:string}
type Campus={id:string,sill?:[number,number],lot:number[],former:[number,number][],ring:[number,number][],path:[number,number][],source:string,pond:string}
type Pack={
 campus?:Campus|null
 version:number,step:number,bounds:[number,number,number,number],cells:number,fingerprint:string,
 grid:string,centimetres:string,core:[number,number,number,number],
 woods:string,grove:string,groveBounds:number[],treeCount:number,
 crest:[number,number,number,string]
 gates?:Record<string,[number,number]>
 benches:[string,[number,number][]][]
 covers:[number,number,[number,number][]][]
 branch:{path:RoutePoint[],breaks:number[],peak:[number,number]}
 patches:GridDetail&{sheets?:GridDetail|null},path:RoutePoint[],breaks:number[]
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
 if(p.version!==3||p.step!==25||!Number.isInteger(n)||!Number.isInteger(m)||len<=0)throw Error('Invalid lattice')
 const offline=(globalThis as typeof globalThis & {__qzData?:{takeGrid?:()=>Uint8Array,takePatch?:()=>Uint8Array}}).__qzData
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
 const detail=new Map<number,Float32Array|number>(),key=(x:number,z:number)=>x+131072*z
 const size=p.patches.origins.length*676
 const raw=p.patches.delta?unzip(p.patches.delta,size*2):offline?.takePatch?.()
 if(!raw||raw.byteLength!==size*2)throw Error('Height patch length mismatch')
 const dy=new Int16Array(raw.buffer,raw.byteOffset,size)
 // Most river patches are kilometres away at startup. Decode a 26x26
 // cell only when a renderer, foot solver or inspection visits it.
 p.patches.origins.forEach(([x,z],k)=>detail.set(key(x,z),k))
 function originalPatch(x:number,z:number){
  const id=key(x,z),entry=detail.get(id)
  if(typeof entry!=='number')return entry
  const a=new Float32Array(676)
  for(let i=0;i<676;i++)a[i]=coarse(x+i%26,z+Math.floor(i/26))+dy[entry*676+i]*.001
  detail.set(id,a)
  return a
 }
 // Station foundations can overlap. Every tile reads the same untouched
 // survey, including the right and bottom edges sampled from its neighbours.
 const edits=new Map<number,GroundEdit|Float32Array>()
 // A background pavement pass reads the immutable survey before the
 // station foundations exist. Record every 25 m cell used by that pass.
 let traced:Set<number>|undefined
 const trace=(cells?:Set<number>)=>{traced=cells}
 const edited=(id:number)=>edits.has(id)
 function patch(x:number,z:number){
  const id=key(x,z),edit=edits.get(id)
  traced?.add(id)
  if(!edit)return originalPatch(x,z)
  if(typeof edit!=='function')return edit
  const grid=edit(originalSample)
  if(grid){edits.set(id,grid);return grid}
  edits.delete(id)
  return originalPatch(x,z)
 }
 // Wet cells store a signed displacement from the independent, walkable
 // terrain. Decode lazily. A water correction must never depress a bridge.
 const sheets=p.patches.sheets
 const layers=new Map<number,number>(),wetCells=new Map<number,Float32Array>()
 sheets?.origins.forEach(([x,z],i)=>layers.set(key(x,z),i))
 const wetBytes=sheets?unzip(sheets.delta,layers.size*676*2):undefined
 const depth=wetBytes&&new Int16Array(wetBytes.buffer,wetBytes.byteOffset,layers.size*676)
 function waterPatch(x:number,z:number){
  const id=key(x,z),slot=layers.get(id)
  if(slot===undefined||!depth)return patch(x,z)
  const cached=wetCells.get(id)
  if(cached)return cached
  const ground=patch(x,z),a=new Float32Array(676)
  for(let i=0;i<676;i++){
   const offset=depth[slot*676+i]
   if(offset>0)throw Error('Water surface above solid terrain')
   a[i]=(ground?ground[i]:coarse(x+i%26,z+Math.floor(i/26)))+offset*.001
  }
  wetCells.set(id,a)
  return a
 }
 function read(x:number,z:number,cell:typeof patch){
  const X=Math.floor(x/25)*25,Z=Math.floor(z/25)*25,a=cell(X,Z)
  if(!a)return coarse(x,z)
  const u=x-X,v=z-Z,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,k=i+j*26
  return f+g<=1?a[k]*(1-f-g)+a[k+1]*f+a[k+26]*g:
   a[k+27]*(f+g-1)+a[k+1]*(1-g)+a[k+26]*(1-f)
 }
 const originalSample=(x:number,z:number)=>read(x,z,originalPatch)
 const sample=(x:number,z:number)=>read(x,z,patch)
 const waterSample=(x:number,z:number)=>read(x,z,waterPatch)
 const deferPatch=(x:number,z:number,edit:GroundEdit)=>{
  const id=key(x,z)
  wetCells.delete(id)
  edits.set(id,edit)
 }
 const setPatch=(x:number,z:number,grid:Float32Array)=>{
  if(grid.length!==676||x%25||z%25)throw Error('Invalid ground patch')
  const id=key(x,z)
  wetCells.delete(id)
  edits.set(id,grid)
 }
 // Compare the actual two surfaces on each edge. This also covers local
 // platform edits installed after loading the base field.
 function inspectSeams(){
  let worst=0,edges=0
  // Materialize pending tiles first. Some only touched a candidate's
  // bounding box and have no edited samples to count.
  for(const id of edits.keys()){
   const z=Math.round(id/131072)
   patch(id-131072*z,z)
  }
  const ids=new Set([...detail.keys(),...edits.keys()])
  for(const id of ids){
   const z=Math.round(id/131072),x=id-131072*z,cell=patch(x,z)!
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
  return {count:ids.size,edges,worst}
 }
 const mask=unzip(p.woods,Math.ceil(len/8)),trees=unzip(p.grove,p.treeCount*12)
 const [west,north,width,bits]=p.crest,canopy=unzip(bits,Math.ceil(width*width/8))
 function wooded(x:number,z:number){
  const [a,b,c,d]=p.groveBounds
  if((x>=a&&x<c&&z>=b&&z<d)||x<x0||x>x1||z<z0||z>z1)return false
  const i=Math.round((x-west)/2),j=Math.round((z-north)/2)
  if(i>=0&&i<width&&j>=0&&j<width){
   const at=i+j*width
   return !!(canopy[at>>3]&(128>>(at&7)))
  }
  const k=Math.round((x-x0)/25)+n*Math.round((z-z0)/25)
  return !!(mask[k>>3]&(128>>(k&7)))
 }
 const grove=new Float32Array(trees.buffer,trees.byteOffset,3*p.treeCount)
 return {sample,coarse,patch,trace,edited,setPatch,deferPatch,waterPatch,waterSample,waterCount:layers.size,campus:p.campus,inspectSeams,wooded,grove,bounds:p.bounds,cells:p.cells,fingerprint:p.fingerprint,path:p.path,breaks:p.breaks,branch:p.branch,covers:p.covers,benches:p.benches,gates:p.gates}
}

const off=typeof location!=='undefined'&&(new URLSearchParams(location.search).get('terrain')==='0'||location.hash==='#west100')
function init(){
 if(off||!packed||import.meta.env.VITE_WEST100==='on')return
 try{return decode()}catch(e){console.warn('高程解码失败，保留当前版本平地',e)}
}
export const relief=init()
export const terrainY=relief?.sample??((_x:number,_z:number)=>0)
export const waterY=relief?.waterSample??terrainY
export const waterCell=(x:number,z:number)=>relief?.waterPatch(x,z)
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
