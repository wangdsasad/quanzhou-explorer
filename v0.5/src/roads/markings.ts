import * as T from 'three'
import type {Pen} from '../geometry'
import {lanes} from './section'
import {stations,type Deck} from './layout'

const flat=new T.PlaneGeometry(),white=0xf2efe1,yellow=0xeab74f,PI=Math.PI
// Painted primitives share the original road batch and terrain cuts.
export function markings(p:Pen,q:Deck){
 const {family,direction,median}=q.section
 if(q.section.walk||family==='local'||family==='country'||family==='alley')return
 const {count,edge,inside,pitch}=lanes(q.half*2,direction)
 const centre=q.from+q.length/2,y=q.top+.012
 function stripe(a:number,b:number,v:number,w:number,color:number){
  if(b-a>.018)p.primitive(flat,(a+b)/2-centre,y,v,b-a,w,1,color,-PI/2)
 }
 function dash(a:number,b:number,v:number,color:number){
  stations(a-3,b,9,0,d=>stripe(Math.max(a,d),Math.min(b,d+3),v,.126,color))
 }
 function arrow(d:number,v:number,dir:number){
  const x=d-centre
  p.primitive(flat,x-.24*dir,y,v,2.62,.16,1,white,-PI/2)
  for(const s of [-1,1])p.primitive(flat,x+dir*.83,y+.001,v+s*.26,1.26,.16,1,white,-PI/2,s*dir*.48)
 }
 for(const [a,b] of q.open){
  if(direction){
   for(let i=1;i<count;i++)dash(a,b,-edge+i*pitch,white)
  }else if(family==='collector')dash(a,b,0,yellow)
  else if(median==='none')stripe(a,b,0,.14,yellow)
  for(const side of [-1,1]){
   stripe(a,b,side*edge,.115,white)
   if(direction)continue
   if(median!=='none')stripe(a,b,side*inside,.116,yellow)
   for(let i=1;i<count;i++)dash(a,b,side*(inside+i*pitch),white)
  }
  if(family==='express'||!direction&&count===1)continue
  stations(a+2,b-2,62,17,d=>{
   for(let i=0;i<count;i++){
    if(direction)arrow(d,-edge+(i+.5)*pitch,direction)
    else for(const s of [-1,1])arrow(d,s*(inside+(i+.5)*pitch),s)
   }
  })
 }
}
