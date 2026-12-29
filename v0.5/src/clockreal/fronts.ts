import * as T from 'three'
import {Pen,random,cos,sin,hypot,atan2,type Pair} from '../geometry'
import {corridors,type StreetBuilding} from '../streets'
import {ShopPicker,districtChoices,type Shop} from '../shopPlan'
import {shopWindow} from '../storefront'
import {trimOpening} from './shopFinish'
import {panel} from '../junction/materials'
import {spray} from '../streetscape/materials'
import type {Corridor} from './alignment'

type Unit={x:number,z:number,a:number,s:number,w:number,height:number,i:number,shop:Shop,seed:number}
type Front={lo:number,hi:number,d0:number,d1:number}
// Use only retained OSM footprints here. The trades, decorative colours
// and openings are procedural interpretations, not surveyed businesses.
export function facingRows(axis:Corridor,footprints:string[]){
 const allow=new Set(footprints),rows:Front[]=[],units:Unit[]=[]
 const picker=new ShopPicker(districtChoices)
 for(const road of corridors)for(const raw of road.buildings){
  if(!allow.has(raw.footprintId??''))continue
  const b=raw as StreetBuilding&{ring:Pair[]}
  for(let j=1;j<b.ring.length;j++){
   const [x,z]=b.ring[j-1],[ex,ez]=b.ring[j],len=hypot(ex-x,ez-z)
   if(len<32)continue
   const p=axis.project(x,z),q=axis.project(ex,ez),mid=(p.s+q.s)/2
   if(Math.abs(p.s-q.s)<.9*len||Math.abs((p.offset+q.offset)/2)>17)continue
   const a=atan2(ez-z,ex-x)
   if(cos(a-axis.at(mid).a)*p.offset>=0)continue
   const [left,right]=p.s<q.s?[p,q]:[q,p]
   rows.push({lo:left.s,hi:right.s,d0:left.offset,d1:right.offset})
   const count=Math.round(len/4.45),w=len/count
   for(let i=0;i<count;i++){
    const cx=x+(i+.5)*w*cos(a),cz=z+(i+.5)*w*sin(a),seed=Math.round(cx*813+cz*691)
    const s=axis.project(cx,cz).s
    const shop=picker.pick(cx,cz,seed)
    units.push({x:cx,z:cz,a,s,w,height:b.h,i,shop,seed})
   }
  }
 }
 function wall(s:number,side:number){
  const f=rows.find(o=>s>=o.lo&&s<=o.hi&&Math.sign(o.d0)===side)
  return f?Math.abs(f.d0+(f.d1-f.d0)*(s-f.lo)/(f.hi-f.lo)):Infinity
 }
 return {units,wall}
}
export function shopfront(p:Pen,u:Unit,warm:T.MeshBasicMaterial){
 const {x,z,a,w,height:h,i,shop,seed}=u
 const r=random(seed),tone=[0x664335,0x294440,0x784436,0x4b3831,0x495253][Math.floor(r()*5)]
 const stone=[0xbdb29e,0xc6bba7,0xb6ab97,0xd2c7b1][Math.floor(r()*4)]
 const metal=0x4b4a43
 p.at(x,z,a)
 // Cap the old schematic glazing. The closest trim on the original
 // extruded footprint is 0.153 m from the ring.
 p.box(0,h/2,.164,w-.006,h-.035,.058,stone)
 p.box(0,.173,.237,w-.07,.345,.135,0x777365)
 p.box(0,1.47,.222,w-.18,2.85,.1,0x372f29)
 shopWindow(p,shop.tile,0,1.459,.28,w-.36,2.72)
 for(const side of [-1,1]){
  p.box(side*(w*.5-.126),1.82,.313,.19,3.64,.25,stone)
  p.box(side*(w*.5-.126),.371,.375,.21,.74,.22,0x897d6a)
 }
 p.at(x,z,a,.099)
 trimOpening(p,shop.tile,w-.36,2.72,.28,tone)
 p.at(x,z,a)
 p.box(0,3.254,.317,w-.175,.837,.223,tone)
 p.sign(0,3.247,.436,Math.min(3.52,w-.37),.673,shop.sign)
 p.box(0,3.74,.465,w-.055,.123,.74,0x4e4439)
 p.box(0,3.67,.664,w*.68,.038,.1,0xffffff,0,0,0,warm)
 p.box(0,3.856,.47,w-.012,.109,.757,stone)
 p.box(0,3.807,.836,w-.01,.046,.067,0xa99975)
 if(i%3!==1){
  p.box(0,4.16,.674,w-.052,.085,1.05,tone,.174)
  p.box(0,4.01,1.185,w-.044,.153,.041,tone)
  for(const side of [-1,1])p.line([side*w*.425,4.63,.24],[side*w*.425,4.084,1.18],.017,metal)
 }
 p.box(0,h-.158,.276,w,.244,.328,stone)
 p.box(0,h-.047,.356,w,.096,.412,0x948773)
 p.box(-w*.5+.094,(h+3.8)/2,.258,.178,h-3.8,.13,0xa2967e)
 const y=h*.749
 for(const side of [-1,1]){
  const cx=side*w*.214,width=w*.356
  p.box(cx,y,.244,width+.124,1.904,.116,0x6c655a)
  panel(p,[4,11,5,17][(i+(side>0?0:1))%4],cx,y,.309,width,1.78,0xc7d5d6,0,0,true)
  p.box(cx,y,.34,.046,1.825,.063,0xb8b1a1)
  p.box(cx,y+.495,.342,width,.048,.068,0xa69579)
  p.box(cx,y-.957,.37,width+.24,.115,.371,0xc6b69d)
  if((i+side)%4===0){
   p.box(cx,y-.8,.492,width*.61,.173,.291,0x965e40)
   for(let j=0;j<9;j++)spray(p,j%3?1:3,cx+(r()-.5)*width*.6,y-.667+r()*.18,.61,.42,.36+r()*.34,r(),-.4-r()*.8,r()*3)
  }
 }
 if(i%4===1){
  const cx=-w*.47
  p.cyl(cx,3.525,.43,.049,.049,7.05,0x827d70,8)
  for(let j=0;j<3;j++)p.cyl(cx,1.3+j*2.54,.43,.066,.066,.056,metal,8)
 }
 p.shade(0,.27,w*1.44,1.64)
 p.lightPool(0,.67,w*1.22,4.72)
}
