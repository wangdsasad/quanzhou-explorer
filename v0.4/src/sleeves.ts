import type {Avatar} from './avatar'
import type {Pen} from './geometry'
import {standard} from './rig'

// Distances run down each arm from its joint. A single band can taper or flare.
function band(p:Pen,from:number,to:number,top:number,bottom:number,color:number){
 p.cyl(0,-(from+to)/2,0,top,bottom,to-from,color,12)
}

// 0 uses the jacket's original sleeves in actors.ts. 1–5 are independent.
export function customUpper(p:Pen,a:Avatar,style:number){
 const {skin,sleeveColor:cloth,accent}=a,end=standard.arm
 if(style!==2&&style!==3){
  p.ball(0,-.025,0,.059,.063,.064,skin,2)
  band(p,.025,.17,.057,.049,skin)
 }
 if(style===1||style===2){
  if(style===2){
   const cuff=.077*a.cuffWidth/100
   p.ball(0,-.026,0,.074,.076,.081,cloth,2)
   band(p,.026,.145,.074,cuff,cloth)
   band(p,.145,.156,cuff+.002,cuff+.002,accent)
   band(p,.156,.168,cuff,cuff,cloth)
  }
  band(p,.166,end,.049,.041,skin)
  p.ball(0,-end,0,.042,.044,.043,skin,1)
  return
 }
 if(style===3){
  p.ball(0,-.026,0,.074,.076,.081,cloth,2)
  band(p,.026,end,.074,.059,cloth)
 }else{
  // Detached sleeves leave the shoulder bare and start with a contrasting welt.
  band(p,.138,.155,.064,.064,accent)
  band(p,.155,end,.063,.058,cloth)
 }
 p.ball(0,-end,0,.059,.059,.059,cloth,2)
}

// actors.ts already supplies the forearm and hand beneath the fabric.
export function customLower(p:Pen,a:Avatar,style:number){
 if(style<3)return
 const {sleeveColor:cloth,accent}=a
 const bell=style===5,end=standard.forearm-(bell?.001:.015)
 const cuff=(bell?.106:style===4?.059:.05)*a.cuffWidth/100
 const mid=bell?.065:.059
 band(p,0,.087,.058,mid,cloth)
 band(p,.087,end-.027,mid,cuff,cloth)
 band(p,end-.027,end-.015,cuff+.002,cuff+.002,accent)
 band(p,end-.015,end,cuff,cuff,cloth)
}
