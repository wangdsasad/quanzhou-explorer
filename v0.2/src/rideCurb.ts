import * as T from 'three'
import {Pen,Bounds,PI,cos,sin,hypot,random,type V} from './geometry'

// Local +X follows the kerb. These are static street props, placed on the
// outer strip of paving to keep the tactile strip and the entire lane clear.
const rubber=0x2d3536,alloy=0x9da8a8,iron=0x343d40
const cycleTyre=new T.TorusGeometry(.291,.026,5,16)
const paints=[0x518780,0xb94d36,0xe1dbcb,0x345575,0x5b645d,0xe5b457]
function vehicle(p:Pen,i:number,cycle:boolean){
 const paint=cycle?(i%2?0xe9aa23:0x368baf):paints[i%paints.length]
 for(const sign of [-1,1]){
  const x=sign*.547
  if(cycle){
   p.primitive(cycleTyre,x,.323,0,1,1,1,rubber)
   for(let j=0;j<5;j++){
    const a=j*PI/5,dx=cos(a)*.29,dy=sin(a)*.29
    p.line([x-dx,.323-dy,0],[x+dx,.323+dy,0],.008,alloy,3)
   }
  }else{
   p.line([x,.243,-.073],[x,.243,.073],.24,rubber,14)
   p.line([x,.243,-.084],[x,.243,.084],.16,alloy,12)
   p.line([x,.243,-.098],[x,.243,.098],.083,iron)
  }
  p.line([.55,cycle?.32:.24,sign*.091],[.365,1.053,sign*.024],.024,iron,5)
  p.line([.36,1.06,0],[.29,1.04,sign*.327],.026,iron,6)
  if(!cycle){
   p.line([.337,1.042,sign*.249],[.411,1.288,sign*.358],.014,alloy,4)
   p.ball(.414,1.293,sign*.361,.036,.061,.093,iron)
  }
 }
 if(cycle){
  const crank:V=[-.059,.305,0],rear:V=[-.545,.32,0],post:V=[-.179,.813,0]
  p.line(rear,crank,.019,paint);p.line(crank,post,.029,paint);p.line(post,rear,.024,paint)
  p.line(crank,[.411,.823,0],.037,paint)
  p.ball(-.186,.86,0,.165,.051,.126,rubber,1)
  p.line([-.059,.305,-.064],[-.059,.305,.064],.108,iron,10)
  p.box(.584,.825,0,.281,.207,.327,0x525b57)
  p.box(.584,.923,0,.293,.033,.337,paint)
  p.box(-.55,.65,0,.47,.048,.13,alloy)
 }else{
  p.ball(.54,.478,0,.28,.059,.125,paint,1)
  p.box(.343,.594,0,.169,.644,.399,paint,0,0,.1)
  p.box(0,.286,0,.872,.078,.397,iron)
  p.ball(-.433,.512,0,.426,.232,.257,paint,1)
  p.ball(-.407,.706,0,.423,.117,.255,0x3d3531,1)
  p.box(-.794,.535,0,.074,.132,.237,0xad241a)
  p.ball(.389,1.044,0,.163,.149,.205,paint,1)
  p.ball(.523,1.044,0,.031,.096,.118,0xfaf1cf,1)
  p.box(-.75,.358,0,.05,.13,.23,0x30644a)
 }
 p.line([0,.268,0],[-.082,0,.218],.019,iron,5)
 p.shade(0,0,2.14,.93,.011)
}

export function curbDetails(scene:T.Scene,walls:Bounds,bays:V[]){
 const rng=random(21683)
 const cells=new Map<number,{x:number,z:number,pen:Pen}>()
 for(const [i,[x,z,a]] of bays.entries()){
  const count=i%4===1?3:1+i%2
  for(let j=0;j<count;j++){
   const d=(j-(count-1)/2)*2.12
   const u=x+d*cos(a),v=z+d*sin(a),b=a+(rng()-.5)*.32
   if([-.63,0,.63].some(r=>walls.obstructed(u+r*cos(b),v+r*sin(b),0,.52)))continue
   const key=Math.floor(v/103)
   if(!cells.has(key))cells.set(key,{x:u,z:v,pen:new Pen()})
   const p=cells.get(key)!.pen
   p.at(u,v,b,.116)
   vehicle(p,i*3+j,i%4===1||i%7===3)
   walls.add(u,v,1.7,.54,b,1.19)
  }
 }
 const blocks=Array.from(cells.values(),({x,z,pen})=>{
  const g=pen.finish();g.name='路缘停放的自行车与电动车';scene.add(g)
  return {g,x,z}
 })
 return (x:number,z:number)=>{for(const c of blocks)c.g.visible=hypot(x-c.x,z-c.z)<211}
}
