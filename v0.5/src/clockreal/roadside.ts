import {Pen,random} from '../geometry'
import {spray} from '../streetscape/materials'
import {terrainY} from '../terrain/height'
import {pairedMedian,stations} from '../roads/layout'
import {shoulder} from '../roads/section'
import type {Span} from './pavement'
import type {Lamp} from './lamps'
import type * as T from 'three'

export type Siting={
 peers:Span[]
 available:(x:number,z:number,r:number,own:Span,lamp?:boolean)=>boolean
}
export const counts=()=>({posts:0,guardMetres:0,centreMetres:0,pairedMetres:0,sideMetres:0})
type Totals=ReturnType<typeof counts>
const {min,max,abs,hypot,atan2}=Math

// All fixtures use the same local frame: +X follows the road and +Z is
// the right shoulder. Light positions go into the existing night pool.
function lantern(p:Pen,row:Span,x:number,z:number,side:number,warm:T.MeshBasicMaterial,lights:Lamp[]){
 const {c,s,half,urban}=row,y=terrainY(x,z)
 const tall=half>=4.5,h=tall?8.15:urban?6.25:5.7,arm=tall?2.68:1.72
 const iron=tall?0x364d51:0x51615c,trim=0xbca26c
 p.at(x,z,atan2(s,c),y)
 p.cyl(0,h*.5,0,.055,.115,h,iron,8)
 p.cyl(0,.31,0,.154,.198,.75,0x596366,8)
 p.cyl(0,.69,0,.156,.156,.072,trim,8)
 p.cyl(0,h-.12,0,.074,.074,.092,trim,8)
 p.line([0,h-.13,0],[0,h+.25,-arm*side],.05,iron,7,.72)
 p.line([0,h-.83,0],[0,h+.09,-arm*.61*side],.029,iron,6)
 p.box(0,h+.24,-arm*side,.43,.152,1.04,iron,.045*side)
 p.box(0,h+.156,-arm*side,.369,.045,.878,0xffffff,0,0,0,warm)
 if(tall){
  p.line([0,h*.58,0],[0,h*.58+.22,side*.82],.04,iron)
  p.box(0,h*.58+.211,side*.94,.26,.1,.59,iron)
  p.box(0,h*.58+.15,side*.94,.22,.027,.52,0xffffff,0,0,0,warm)
 }
 lights.push({x:x+s*side*arm,z:z-c*side*arm,h:y+h+.13,ground:y,
  color:tall?0xffedcb:0xffcd92,power:tall?98:64,aim:[s*side*2.41,-c*side*2.41]})
 // A subtle halo remains on level pavement beyond the live light budget.
 const u=x+s*side*(arm+1),v=z-c*side*(arm+1),base=terrainY(u,v)
 if(abs(terrainY(u+4,v)-terrainY(u-4,v))+abs(terrainY(u,v+4)-terrainY(u,v-4))<.054){
  p.at(u,v,atan2(s,c),base)
  p.lightPool(0,0,9.2,8,.043)
 }
}

// Low planting in a granite bed. Canopies and flowers share the leaf and
// solid batches already used by the rest of this 30 m street tile.
function hedge(p:Pen,n:number,width:number,dh:number,seed:number,centre:boolean){
 const r=random(seed),slope=atan2(dh,n),run=hypot(n,dh),base=centre?.168:.139
 p.box(0,base/2-.035,0,run-.008,base+.07,width,0xb7afa0,0,0,slope)
 p.box(0,base+.016,0,run-.014,.044,width-.14,0x555439,0,0,slope)
 const tufts=Math.ceil(n/.62),pitch=n/tufts
 for(let j=0;j<tufts;j++){
  const x=(j+.5)*pitch-n/2,y=base+x*dh/n,z=(r()-.5)*width*.21
  const h=(centre?.47:.35)*(.82+r()*.34),b=.49*width
  p.ball(x,y+h*.32,z,pitch*.88,h*.52,b*.81,r()>.5?0x375731:0x426232,0,undefined,r()*.66)
  for(let i=0;i<4;i++)spray(p,i===1?3:1,x,y+h*.74,z,1.64*pitch,h*1.59,
   i*.87+r()*.5,-.24-r()*.58,.24*r(),i===1?0xd4de85:0xb4cf84)
  for(const sign of [-1,1])spray(p,0,x,y+h*.94,z+b*.29*sign,pitch*1.76,b*1.69,
   r()*2.8,-1.17-r()*.32,r()*.25,sign>0?0xc7dd8e:0xaec87c)
  if(centre&&seed%7===1&&j%2)for(let k=-2;k<=2;k++)
   p.ball(x+.077*k,y+h*1.14+r()*.082,z-.16+r()*.16,.064,.054,.061,k?0xc94a66:0xf69a96)
 }
}

function barrier(p:Pen,n:number,dh:number,edge:boolean){
 const slope=atan2(dh,n),run=hypot(n,dh)
 for(const side of [-1,1]){
  const x=side*(n*.5-.076),y=x*dh/n
  p.box(x,y+.41,0,.095,.91,.103,edge?0x899799:0x354e52)
  p.box(x,y+.073,0,.145,.14,.228,0x586465)
  p.box(x,y+.86,0,.102,.095,.115,side>0?0xf2b547:0xf4e6c2)
 }
 if(edge){
  p.box(0,.59,0,run,.283,.111,0x869599,0,0,slope)
  for(const y of [.487,.683])p.box(0,y,0,run,.065,.164,0xbac4be,0,0,slope)
 }else{
  for(const y of [.221,.792])p.box(0,y,0,run,.068,.091,0x466265,0,0,slope)
  const bars=Math.ceil(n/.31)
  for(let j=1;j<bars;j++){
   const x=n*(j/bars-.5)
   p.box(x,.51+x*dh/n,0,.033,.56,.039,0x9baea9)
  }
 }
}

export function roadside(p:Pen,row:Span,guard:Siting,warm:T.MeshBasicMaterial,lights:Lamp[],total:Totals){
 const {deck,walk,half,x,z,c,s,from,length,direction,roadId}=row
 if(!deck||walk||length<.1)return
 const {side,median,lamps}=deck.section
 if(!lamps&&side==='none'&&median==='none')return
 const centre=from+length/2,a=atan2(s,c)
 const point=(d:number,v:number)=>({x:x+c*(d-centre)-s*v,z:z+s*(d-centre)+c*v})
 function band(start:number,end:number,v:number,width:number,kind:'rail'|'garden',paired=false){
  const n=end-start,d=(start+end)*.5,q=point(d,v),r=width*.5+.09
  if(n<.56||!guard.available(q.x,q.z,r,row))return
  const l=point(start+.04,v),h=point(end-.04,v)
  if(!guard.available(l.x,l.z,r,row)||!guard.available(h.x,h.z,r,row))return
  const y0=terrainY(l.x,l.z),y1=terrainY(h.x,h.z),y=(y0+y1)/2,dh=y1-y0
  if(abs(dh)>.145*n||abs(terrainY(q.x,q.z)-y)>.068||
   abs(terrainY(q.x-s*r,q.z+c*r)-terrainY(q.x+s*r,q.z-c*r))>.19)return
  p.at(q.x,q.z,a,y)
  if(kind==='rail'){
   barrier(p,n,dh,v!==0)
   total.guardMetres+=n
  }else{
   hedge(p,n,width,dh,Math.imul(roadId,4111)+Math.floor(d/3.2)+491,v===0||paired)
   if(paired)total.pairedMetres+=n
   else if(v===0)total.centreMetres+=n
   else total.sideMetres+=n
  }
 }
 for(const [lo,hi] of deck.open){
  const start=max(lo,from),end=min(hi,from+length)
  if(start>=end)continue
  const phase=lamps*(.25+(roadId*37%41)/100)
  for(const sign of [-1,1]){
   if(direction&&sign!==direction)continue
   const offset=half+(side==='rail'?shoulder.railLamp:side==='garden'?shoulder.gardenLamp:shoulder.lamp)
   stations(start,end,lamps,phase+(sign<0?lamps*.5:0),d=>{
    const q=point(d,sign*offset)
    if(!guard.available(q.x,q.z,.44,row,true))return
    if(abs(terrainY(q.x+.62*c,q.z+.62*s)-terrainY(q.x-.62*c,q.z-.62*s))>.142)return
    lantern(p,row,q.x,q.z,sign,warm,lights)
    total.posts++
   })
  }
  if(side==='none'&&median==='none')continue
  // Clip continuous modules at the cell boundary. Long runs retain the
  // same 3.2 m rhythm through polyline vertices, cuts and cell reloads.
  stations(start-3.2,end,3.2,0,d=>{
   const l=max(start,d),h=min(end,d+3.2),mid=(l+h)/2
   if(h-l<.56)return
   if(median!=='none'&&(mid%64)>4.8)band(l,h,0,median==='rail'?.24:1.09,median)
   const pair=direction&&half>=3.2?pairedMedian(row,mid-centre,guard.peers):undefined
   if(pair?.owner)band(l,h,pair.offset,pair.width,'garden',true)
   if(side==='none')return
   for(const sign of [-1,1]){
    if(pair&&sign===-direction)continue
    if(side==='rail')band(l,h,sign*(half+shoulder.rail),.26,'rail')
    else{
     const at=phase+(sign<0?lamps*.5:0)
     if(lamps&&(!direction||direction===sign)&&abs(mid-at-Math.round((mid-at)/lamps)*lamps)<(h-l)*.5+.39)continue
     if((mid+sign*4+32)%25>20)continue
     band(l,h,sign*(half+shoulder.garden),.97,'garden')
    }
   }
  })
 }
}
