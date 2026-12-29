import * as T from 'three'
import {closestStreet} from '../streets'
import type {Pair} from '../geometry'

import type {Deck,Directed} from '../roads/layout'

export type Span=Directed&{from:number,kind:number,urban:boolean,walk:boolean,top?:number,deck?:Deck}
export function classify(x:number,z:number,width:number,roadClass:number){
 const row=closestStreet(x,z,Math.min(8,width*.49+.85))?.street as
  {highway?:string,surface?:string,surfaceTag?:string,town:string,bridge?:boolean,tunnel?:string,walkRole?:string}|undefined
 const finish=row?.surface||row?.surfaceTag||''
 const type=row?.highway||''
 const path=/^(steps|footway|pedestrian|cycleway|track|path)$/.test(type)||width<3.2
 const skip=!!row?.bridge||!!row?.tunnel&&!/^(no|false|0)$/.test(row.tunnel)||/expressway|grade-separated/.test(row?.walkRole||'')
 const urban=row?row.town.endsWith('街道')||/^(living_street|residential|pedestrian|service)$/.test(type):width>=6
 const kind=/^(ground|sand|unpaved|dirt|gravel)$/.test(finish)?0:finish==='asphalt'?1:
  /^(paved|concrete|sett|paving_stones)$/.test(finish)||path||roadClass===0?2:1
 return {kind,walk:skip||path||!kind,urban}
}
// The emitter knows the exact vertex offset of each road top in the solid
// batch. Never infer a road from a wall colour or the closest parallel street.
export function roadFaces(geo:T.BufferGeometry,decks:Deck[]){
 let lanes:Int16Array|undefined
 for(const {vertex,half,section} of decks){
  if(vertex<0||!section.kind)continue
  lanes??=new Int16Array(geo.attributes.position.count*2)
  const cm=Math.round(half*100)
  for(let j=0;j<4;j++){
   lanes[(vertex+j)*2]=j<2?-cm:cm
   lanes[(vertex+j)*2+1]=section.kind===1?cm:-cm
  }
 }
 if(!lanes)return
 geo.setAttribute('uv',new T.BufferAttribute(lanes,2))
 geo.userData.streetLanes=true
}
export function oldAxes(roads:{p:Pair[],w:number,k:number}[],accept:(s:Span)=>void){
 for(const {p,w,k} of roads)for(let i=1;i<p.length;i++){
  const [a,b]=p[i-1],[d,e]=p[i],dx=d-a,dz=e-b,length=Math.hypot(dx,dz)
  if(length<.3||w<2.6)continue
  const x=(a+d)*.5,z=(b+e)*.5
  accept({x,z,c:dx/length,s:dz/length,half:w*.5,length,...classify(x,z,w,k),urban:true,from:0,direction:0,roadId:-1})
 }
}
