import * as T from 'three'
import {Pen,PI,sin,random} from '../geometry'
import {spray} from './materials'

type Plant='banana'|'fern'|'sansevieria'|'blossom'
// Folded, tapered leaf blades. X across the leaf, Y up, Z outwards.
// A second face uses the existing solid batch in place of a separate
// two-sided material. Small leaves only need three segments along the stem.
function blade(length:number,height:number,drop:number,breadth:number,steps=3){
 const g=new T.BufferGeometry(),points:number[]=[],idx:number[]=[]
 for(let j=0;j<=steps;j++){
  const f=j/steps,v=height*(f*1.6-.6*f*f)-drop*f*f*f
  const w=breadth*(.045+sin(PI*Math.pow(f,1.14))**.56)
  for(const k of [-1,0,1])points.push(w*k+.127*f*f*length,v+Math.abs(k)*w*.32,length*f)
  if(j===steps)continue
  for(let k=0;k<2;k++){
   const i=j*3+k
   idx.push(i,i+3,i+1,i+1,i+3,i+4)
  }
 }
 const back=points.length/3
 points.push(...points)
 idx.push(...idx.slice().reverse().map(i=>i+back))
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
const leaves={banana:blade(.88,1.08,.49,.139,7),fern:blade(.54,.66,.38,.079),sansevieria:blade(.22,.88,.024,.067)}
const greens=[0x69922d,0x4f781f,0x83a138,0x40601f,0x95a638,0x588133]
export function plant(p:Pen,x:number,y:number,z:number,s:number,kind:Plant,seed:number){
 const r=random(seed)
 if(kind==='blossom'){
  for(let i=0;i<5;i++)spray(p,i%2?3:2,x+s*(r()-.5)*.41,y+s*(.26+r()*.2),z+s*(r()-.5)*.29,s*.82,s*.87,i*2.4,r()-.65,r()-.5)
  return
 }
 const n=kind==='banana'?10:kind==='fern'?12:9
 for(let i=0;i<n;i++){
  const f=i/n,a=i*2.4+r()*.51,t=s*(.72+r()*.39)
  p.primitive(leaves[kind],x,y,z,t,t*(.72+f*.57),t*(1.15-f*.68),greens[Math.floor(r()*greens.length)],r()*.21-.11,a,r()*.25-.125)
 }
}
export function pot(p:Pen,x:number,base:number,z:number,s:number,kind:Plant,seed:number){
 const jade=kind==='sansevieria',color=jade?0x42655a:seed%2?0xa05431:0x935039
 const h=(jade?.53:.43)*s,rad=s*(jade?.234:.28)
 p.cyl(x,base+h*.48,z,rad,rad*.72,h*.92,color,10)
 p.cyl(x,base+h*.95,z,rad*1.08,rad*1.08,h*.15,jade?0x6e8a71:0xbe7046,10)
 p.cyl(x,base+h*1.04,z,rad*.95,rad*.95,.017*s,0x493825,10)
 plant(p,x,base+h,z,s,kind,seed)
}
export function cascading(p:Pen,x:number,y:number,z:number,s:number,seed:number){
 const r=random(seed)
 // Sparse individual shoots break up the outline of the flowering mass.
 for(let j=-1;j<=1;j++){
  const dx=j*.28*s,dy=(.75+r()*.59)*s
  p.line([x+dx,y+.2*s,z-.16],[x+dx*.8,y-dy,z+.21],.018*s,0x685633,4,.33)
  for(let k=0;k<6;k++){
   const f=k/5,w=(.73-.31*f+r()*.25)*s
   spray(p,k===4&&j===1?0:2,x+dx*(1-f*.34)+(r()-.5)*s*.24,y+.33*s-f*dy,z+r()*.33,w,w*(.9+.42*r()),(r()-.5)*1.85,r()-.45,(r()-.5)*1.6+PI*(k>2?1:0))
  }
 }
 for(let i=0;i<8;i++)spray(p,i%3?2:0,x+(r()-.5)*1.76*s,y+r()*.37*s,z+r()*.27,.63*s,.71*s,r()*2-.83,-r()*.92,r()*2-1)
}
export function bed(p:Pen,w:number,seed:number){
 const r=random(seed)
 p.box(0,.248,0,w,.45,.62,0xa39481)
 p.box(0,.47,0,w+.06,.086,.68,0xc2b5a3)
 p.box(0,.51,0,w-.11,.016,.53,0x574638)
 for(let i=0;i<7;i++){
  const x=(i-3)*w/7
  plant(p,x,.53,0,.52+r()*.21,i%3===1?'fern':'blossom',seed+i*875)
  if(i%3===1)continue
  spray(p,seed%2?2:3,x,.81+r()*.13,.14,.67,.57,r()-.5,-.3,r()-.5)
 }
}
export function bananaBed(p:Pen,seed:number){
 p.shade(0,0,3.64,1.79)
 p.box(0,.234,0,2.16,.44,.872,0xaa9984)
 p.box(0,.472,0,2.21,.064,.918,0xc5b59d)
 p.box(0,.515,0,2.05,.053,.781,0x604c34)
 for(const j of [-1,1]){
  const x=j*.337,s=j===1?1.76:1.24
  p.cyl(x,.54+s*.275,0,.056,.124,.558*s,0x7d852f,7)
  plant(p,x,.54+s*.533,0,s,'banana',seed+j*137)
 }
 for(let i=-2;i<=2;i++)plant(p,i*.426,.53,.238,.607,i%2?'fern':'blossom',seed*3+i)
}
