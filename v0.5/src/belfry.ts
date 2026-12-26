import * as T from 'three'
import {Pen, Bounds, PI, cos, sin, lit} from './geometry'
import {corniceWidth,spireHeight} from './clockJunction'
import {footageForBuilding} from '../expansion/footage'
import {recordFootage,footageColor} from './footageFacade'

// Dimensions other than the published 13.8 m height are photo estimates.
// The compass sits above the roof. All four clocks share local game time.
export function clockTower(scene:T.Scene,bounds:Bounds){
 const p=new Pen(), pivots:T.Group[]=[]
 const shot=footageForBuilding('old:0')
 const white=shot?footageColor(shot,'wall',0xf4f1e9):0xf4f1e9, stone=0xe7e4db, shadow=0xbebbb2, dark=0x253234
 const bezel=shot?new T.TorusGeometry(.535,.013,7,72):undefined
 const turn=.186
 p.at(0,0,turn)
 p.shade(0,0,6,6);p.lightPool(0,0,14,14)
 p.cyl(0,.088,0,1.74,1.79,.176,0x918373,56)
 p.cyl(0,.195,0,1.65,1.68,.055,0xdecdb5,56)
 p.cyl(0,.235,0,1.45,1.46,.04,stone,48)
 for(let j=0;j<12;j++){
  const a=j*PI/6
  bounds.add(1.18*cos(a),1.18*sin(a),1.17,.86,a,.25)
 }
 // The freestanding posts bracket an open well with a narrow maintenance ladder.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=sx*.66,z=sz*.66
  p.box(x,2.25,z,.428,4.05,.428,white)
  p.box(x,.36,z,.49,.23,.49,stone)
  bounds.add(...p.point(x,z),.46,.46,turn,4.6)
  for(let j=0;j<5;j++){
   const step=.56+j*.176
   p.box(x+sx*j*.046,3.83+j*.184,z+sz*j*.046,step,.195,step,white)
   p.box(x+sx*j*.046,3.75+j*.184,z+sz*j*.046,step+.035,.042,step+.035,stone)
  }
 }
 for(const s of [-1,1])p.line([s*.225,.245,-.18],[s*.225,4.7,-.18],.026,dark)
 for(let i=0;i<15;i++)p.line([-.23,.43+.279*i,-.18],[.23,.43+.279*i,-.18],.016,dark)
 bounds.add(0,0,.51,.1,turn,4.6)
 p.box(0,4.67,0,corniceWidth,.24,corniceWidth,stone)
 p.box(0,4.88,0,3.31,.24,3.31,white)
 p.box(0,7.04,0,2.6,4.15,2.6,stone)
 p.box(0,9.12,0,3.3,.12,3.3,white)
 p.box(0,9.73,0,1.91,1.14,1.91,white)
 p.cyl(0,10.37,0,1.13,1.35,.35,white,4,0,PI/4)
 p.box(0,11.51,0,1.61,2.04,1.61,white)
 p.box(0,12.54,0,1.76,.11,1.76,stone)
 p.box(0,12.64,0,1.52,.08,1.52,white)
 if(shot){
  p.box(0,12.467,0,1.7,.035,1.7,shadow)
  p.box(0,12.611,0,1.675,.031,1.675,white)
 }
 p.box(0,13.13,0,1.04,.96,1.04,white)
 p.box(0,13.64,0,1.22,.1,1.22,stone)
 p.cyl(0,13.745,0,.12,.85,.11,white,4,0,PI/4)
 p.line([0,13.76,0],[0,spireHeight,0],.021,dark)
 p.ball(0,13.91,0,.066,.066,.066,0x957347,1)
 for(let i=0;i<4;i++){
  const a=turn+i*PI/2
  p.at(0,0,a)
  p.line([0,14.18,0],[0,14.18,.53],.015,dark)
  p.sign(0,14.225,.52,.2,.2,120+i)
  p.box(0,13.13,.525,.424,.732,.038,dark)
  for(const s of [-1,1]){
   p.box(.244*s,13.13,.557,.049,.799,.091,shadow)
   p.box(s*1.19,7.03,1.19,.924,4.16,.924,white)
   p.box(s*.78,11.5,.796,.069,1.93,.066,stone)
   p.box(s*.46,5.59,1.32,.09,.64,.08,white)
   p.box(1.19*s,5.14,1.71,.53,.08,.23,shadow)
   p.box(1.19*s,5.19,1.76,.49,.075,.128,0x525857)
   p.cyl(.64*s,9.29,.82,.07,.105,.13,dark,8,PI/2)
   p.cyl(.67*s,12.73,.706,.054,.074,.12,dark,8,PI/2)
  }
  p.box(0,6.4,1.31,.83,.925,.048,0x453f36)
  p.box(0,6.4,1.344,.742,.83,.027,0x695f49)
  for(const k of [-1,0,1]){
   p.box(k*.339,6.4,1.372,.035,.84,.039,0x978064)
   p.box(0,6.4+k*.385,1.37,.76,.037,.04,0x978064)
   p.box(k*.356,5.55,1.317,.22,.458,.049,0x454340)
   p.box(k*.356,5.316,1.35,.263,.041,.104,white)
  }
  if(i===2)p.sign(-1.12,7.29,1.656,.158,1.51,119)
  // Horizontal three-lens signals. Static opposite pairs, no traffic simulation.
  p.box(0,4.83,1.721,1.16,.39,.18,stone)
  for(let j=-1;j<=1;j++){
   p.cyl(j*.368,4.84,1.886,.164,.17,.243,0xd2d0c8,24,PI/2)
   p.cyl(j*.368,4.84,2.012,.142,.145,.031,0x222627,24,PI/2)
   const active=j===(i%2?-1:1)
   if(active)p.cyl(j*.368,4.84,2.038,.12,.127,.026,j<0?0xff2319:0x20e1a8,24,PI/2,0,lit)
  }
  p.cyl(0,11.63,.81,.574,.586,.051,0x998e7e,64,PI/2)
  p.cyl(0,11.63,.846,.536,.54,.031,dark,64,PI/2)
  p.sign(0,11.63,.866,1.049,1.049,84)
  if(shot&&bezel)p.primitive(bezel,0,11.63,.868,1,1,1,footageColor(shot,'trim',dark))
  for(let j=0;j<2;j++){
   const group=new T.Group(),hand=new Pen()
   const [x,z]=p.point(0,.88+j*.011)
   group.position.set(x,11.63,z);group.rotation.y=-a
   hand.box(0,j?.15:.106,0,j?.021:.033,j?.492:.344,.012,0x121919)
   hand.ball(0,j?.28:.205,0,.028,.046,.009,0x121919,1)
   const pivot=hand.finish()
   group.add(pivot);scene.add(group);pivots.push(pivot)
  }
  p.cyl(0,11.63,.91,.035,.035,.025,dark,18,PI/2)
 }
 bezel?.dispose()
 const model=p.finish()
 if(shot){
  recordFootage(shot,['wall','trim','eave'],{edge:0,x:-sin(turn)*.805,z:cos(turn)*.805,yaw:-turn,width:1.61},{at:[3.8,11.87,4.65],target:[0,11.63,0]},0)
  model.userData.footageId=shot.buildingId
 }
 scene.add(model)
 return (hour:number)=>pivots.forEach((h,i)=>h.rotation.z=-2*PI*(i%2?hour:hour/12))
}

