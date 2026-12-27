import * as T from 'three'
import {Pen,PI,cos,sin,random,clamp} from '../geometry'
import {Burn} from './festivalBurn'
import type {FestivalToy} from './festivalTypes'

const paper=new T.MeshLambertMaterial({vertexColors:true,emissive:0x150b06})
const foil=new T.MeshPhongMaterial({vertexColors:true,specular:0xa8a49b,shininess:29})
const left=new T.Vector3(-.37,0,0),right=new T.Vector3(.37,0,0)
const tip=.505
const smooth=(x:number)=>{const u=clamp(x,0,1);return u*u*(3-2*u)}

// Two slender paper fountains. The short section below the print is the
// handhold. The sleeve, rolled rim and dark recess move as a single piece.
function stick(color:number,hand:T.Vector3){
 const p=new Pen()
 p.cyl(0,.068,0,.012,.011,.34,0xe9cd99,16,0,0,paper)
 p.cyl(0,.354,0,.022,.021,.295,color,24,0,0,paper)
 p.cyl(0,.21,0,.021,.013,.024,0xebd3a7,20,0,0,paper)
 for(const y of [.225,.461,.475])p.cyl(0,y,0,.0225,.0225,.006,0xf4c766,24,0,0,foil)
 for(let j=0;j<4;j++){
  p.at(0,0,j*PI/2)
  p.box(0,.336,.0212,.003,.204,.001,0xffd69e,0,0,0,paper)
  for(let k=0;k<3;k++)p.box(0,.265+.071*k,.0217,.012,.012,.001,0xf2ce77,0,0,PI/4,foil)
 }
 p.at()
 p.cyl(0,.494,0,.022,.022,.019,0xbc9564,24,0,0,paper)
 p.cyl(0,.504,0,.018,.018,.002,0x483027,24,0,0,paper)
 const tube=p.finish()
 tube.position.copy(hand)
 return tube
}

export function makeDuo():FestivalToy{
 const model=new T.Group(),rng=random(2707)
 const rods=[stick(0xba2820,left),stick(0x167c77,right)]
 model.add(...rods)
 const point=new T.Vector3(),velocity=new T.Vector3()
 function tilt(i:number,t:number,swing:number){
  const roll=.59+.15*sin(1.6*t+1.1*i)+.26*swing
  rods[i].rotation.set(.32+.13*cos(1.81*t+i),0,i?-roll:roll,'YXZ')
 }
 for(let i=0;i<2;i++)tilt(i,0,0)
 return {model,grip:left,support:right,animate(t,dt,f,action){
  const swing=sin(PI*action)
  for(let i=0;i<2;i++){
   tilt(i,t,swing)
   const age=t-(i?.53:.04),end=i?11.62:10.9
   const power=smooth(age/.47)*smooth((end-t)/.82)
   if(!power)continue
   const rod=rods[i],q=rod.quaternion
   const {x,y,z}=point.set(0,tip,0).applyQuaternion(q).add(rod.position)
   const tint=i&&age>2.1&&age<8.9?0xff4240:0xffd589
   const strength=power*(.86+.1*sin(t*28+i)+.04*sin(17*age))
   f.nozzle?.(x,y,z,91*strength,tint)
   f.dot(x,y,z,tint,.39,.55*strength,Burn.Hot)
   f.dot(x,y,z,0xfff5dc,.115,1.1*strength,1)
   velocity.set(0,.117*strength,0).applyQuaternion(q)
   f.line(x,y,z,x+velocity.x,y+velocity.y,z+velocity.z,0xfff3de,.042,strength)
   // A soft, coloured base under short silver streaks and occasional
   // hotter grains. Detached sparks keep their own heading as the hand turns.
   for(let j=Math.floor((t-dt)*168)+1;j<=Math.floor(t*168);j++){
    if(rng()>power)continue
    const a=2*PI*rng(),r=Math.sqrt(rng()),lag=t-j/168
    const v=(.43+.57*power)*(.85+3.35*rng()),wide=j%5===0
    const spread=v*r*(wide?.76:.32)
    velocity.set(spread*cos(a),v,spread*sin(a)).applyQuaternion(q)
    const silver=rng()<.57
    f.spark(x,y,z,velocity.x,velocity.y+.72,velocity.z,silver?0xfff6d5:tint,
     silver?.028+.034*rng():.061+.025*rng(),.29+.32*rng(),9.35,1.54,1.5+rng()*1.5,
     silver?Burn.Silver:Burn.Hot,lag)
    if(j%10===0)f.spark(x,y,z,velocity.x*.22,.57+rng()*.39,velocity.z*.27,
     tint,.44+.32*rng(),1.4+.8*rng(),-.64,1.4,0,Burn.PearlSmoke,lag)
   }
  }
 }}
}
