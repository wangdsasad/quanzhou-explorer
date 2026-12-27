import * as T from 'three'
import {Pen,PI,cos,sin,clamp,random,type V} from '../geometry'
import {Burn} from './festivalBurn'
import type {FestivalToy} from './festivalTypes'

const red=0xd72a19,yellow=0xffcd33,butter=0xffe27a,cream=0xffefd1
const tau=2*PI

// Small single-colour strokes for the three characters 小 彩 菊 on the label.
// The flat artwork shares the paper's mesh and does not require fonts or a DOM.
const lettering=[
 [[5,.4,5,9.1,4.4,9.55,2.9,9],[2.3,3,.5,7.3],[7.55,3,9.6,7.2]],
 [[.25,1.2,5.5,.3],[.8,2,1.55,3.45],[2.75,1.72,3.18,3],[5.51,1.62,4.42,3.53],
  [.18,4.63,5.75,4.63],[2.94,3.72,2.94,9.62],[2.71,4.87,.08,8.37],[3.36,5.49,5.24,7.38],
  [9.27,.41,7.92,1.84,6.45,2.76],[9.3,3.46,7.95,4.86,6.11,5.95],[9.64,6.46,8.03,8.04,5.74,9.4]],
 [[.2,1.22,9.8,1.22],[3,0,3,2.35],[7,0,7,2.35],[2.16,2.57,.21,5.13],
  [1.85,3.17,9.2,3.17,8.84,8.93,8.39,9.64,6.76,9.47],[2.26,4.21,3.17,5.42],
  [7.06,4.08,5.99,5.38],[1.6,6.19,7.63,6.19],[4.64,3.95,4.64,9.38],
  [4.47,6.42,3.28,7.71,1.17,8.87],[5.02,6.53,7.27,8.22]]
]

function printLid(p:Pen){
 const border=new T.RingGeometry(.092,.095,56)
 p.primitive(border,0,.0413,0,1,1,1,yellow,-PI/2)
 border.dispose()
 const petal=new T.Shape()
 petal.moveTo(0,.025)
 petal.bezierCurveTo(-.009,.042,-.014,.075,-.005,.081)
 petal.bezierCurveTo(.009,.086,.015,.069,0,.025)
 const leaf=new T.ShapeGeometry(petal,6)
 for(let i=0;i<16;i++){
  const a=tau*i/16
  p.primitive(leaf,0,.0413,0,1,1,1,yellow,-PI/2,a)
  p.primitive(leaf,0,.0416,0,.76,.76,1,butter,-PI/2,a+PI/16)
  p.cyl(.084*sin(a),.0412,.084*cos(a),.00225,.00225,.00045,butter,9)
 }
 leaf.dispose()
 p.box(0,.04185,0,.112,.0003,.041,yellow)
 p.box(0,.0421,0,.107,.0003,.036,0xb92719)
 for(let i=0;i<lettering.length;i++){
  for(const stroke of lettering[i])for(let k=2;k<stroke.length;k+=2){
   const dx=stroke[k-2]-stroke[k],dz=stroke[k-1]-stroke[k+1]
   const x=(1-i)*.033+(5-stroke[k]-.5*dx)*.00272
   const z=(5-stroke[k+1]-.5*dz)*.00272
   p.box(x,.04239,z,.00272*Math.hypot(dx,dz)+.0013,.00025,.00213,butter,0,-Math.atan2(dz,dx))
  }
 }
}

function smooth(t:number,a:number,b:number){
 const u=clamp((t-a)/(b-a),0,1)
 return u*u*(3-2*u)
}
// Integral of a linear spin-up, giving the exact phase at a grain's birth.
function ramp(t:number,start:number,width:number){
 const u=Math.max(0,t-start)
 return u<width?.5*u*u/width:u-width*.5
}
function spin(t:number){
 return -44*ramp(t,.09,.66)-7*ramp(t,.78,.48)+9*ramp(t,2.14,.28)
  -12*ramp(t,2.79,.47)+5*ramp(t,4.66,.31)-6*ramp(t,5.01,.31)
  +15*ramp(t,6.38,.28)+40*ramp(t,6.92,.69)
}
const colours=[
 {flame:0xff2517,grain:0xff381c,haze:0xf0ba85},
 {flame:0x42ff68,grain:0x65f64b,haze:0xc8d59b},
 {flame:0xffb22a,grain:0xffc748,haze:0xffcc92}
]
const stage=(t:number)=>colours[t<2.58?0:t<4.93?1:2]

export function makeDaisy():FestivalToy{
 const model=new T.Group(),p=new Pen()
 p.cyl(0,.003,0,.103,.097,.006,0xd6bc8f,48)
 p.cyl(0,.021,0,.105,.105,.033,cream,48)
 p.cyl(0,.038,0,.101,.105,.005,0xefdfbe,48)
 p.cyl(0,.0402,0,.099,.099,.0016,red,56)
 // Pale crimp lines where the wrapper folds over the cardboard edge.
 for(let j=0;j<36;j++){
  const a=tau*j/36
  p.line([.1049*cos(a),.033,.1049*sin(a)],[.1*cos(a+.013),.04,.1*sin(a+.013)],
   .00082,j%3?0xe3ceb0:0xf7ead7,5,.71)
 }
 printLid(p)
 const outlet:V=[.107,.02,-.01]
 p.line([.099,.02,.005],outlet,.009,0xb38b53,12)
 p.line(outlet,[.1076,.02,-.0112],.0063,0x412e1a,12)
 const disc=p.finish()
 disc.name='小彩菊 · 纸饼'
 model.add(disc)
 const fuse=new T.Vector3(.127,.058,-.084)
 const curve=new T.CatmullRomCurve3([
  new T.Vector3(...outlet),new T.Vector3(.119,.021,-.034),
  new T.Vector3(.132,.033,-.057),fuse
 ])
 const cord=new T.TubeGeometry(curve,12,.0036,7,false)
 p.primitive(cord,0,0,0,1,1,1,0x358540)
 cord.dispose()
 p.ball(fuse.x,fuse.y,fuse.z,.0027,.0032,.0031,0xc9a96b)
 const wick=p.finish()
 wick.name='绿纸引线'
 disc.add(wick)

 // The disc wobbles around a patch only a few centimetres wide. The shot
 // leaves tangentially, opposite the motion of the little side vent.
 let x=0,z=0,nx=0,nz=0,dx=0,dz=0,heat=0
 function sample(time:number){
  const t=Math.min(7.61,time),a=spin(t),c=cos(a),s=sin(a)
  const move=smooth(t,.21,.92)*(1-smooth(t,6.95,7.61))
  x=move*(.048*sin(2.25*t)+.012*c)+.032*smooth(t,.4,4.9)
  z=move*(.037*sin(2.94*t)+.011*s)-.026*smooth(t,3.3,7.34)
  nx=x+outlet[0]*c+outlet[2]*s
  nz=z-outlet[0]*s+outlet[2]*c
  dx=.366*c-.931*s
  dz=-.366*s-.931*c
  heat=(.19+.81*smooth(t,.05,.63))*(1-smooth(t,6.73,7.3))
   *(.94+.041*sin(t*35)+.032*cos(t*57))
   *(1-.23*Math.exp(-85*(t-2.55)**2)-.15*Math.exp(-105*(t-4.89)**2))
  return a
 }

 return {model,fuse,animate(t,dt,fx){
  wick.visible=t<=0
  disc.rotation.y=sample(t)
  disc.position.set(x,0,z)
  if(heat>.01){
   const color=stage(t).flame
   fx.nozzle?.(nx,.02,nz,183*heat,color)
   fx.dot(nx,.02,nz,color,.2*heat,.56,Burn.Hot)
   fx.dot(nx,.02,nz,0xfff6cf,.065*heat,.91)
   fx.line(nx,.02,nz,nx+dx*.071*heat,.02+.013*heat,nz+dz*.071*heat,color,.021,.95)
  }
  // Samples live on a fixed clock, not one spray direction per video frame.
  // The shared particle stream advances them by their subframe age in world space.
  const frequency=672,last=Math.floor(Math.min(t,7.3)*frequency+1e-8)
  for(let k=Math.max(1,Math.floor((t-dt)*frequency+1e-8)+1);k<=last;k++){
   const at=k/frequency,lag=Math.max(0,t-at),rng=random(3971+7919*k)
   sample(at)
   if(rng()>heat)continue
   const color=stage(at),a=(rng()-.5)*.49,c=cos(a),s=sin(a)
   const speed=(1.71+2.97*rng())*(.48+.52*heat)
   const vx=(dx*c-dz*s)*speed,vz=(dx*s+dz*c)*speed
   const vy=(.24+.89*rng())*heat
   const grain=rng(),size=.028+.044*rng()**2
   const tint=grain<.69?color.grain:grain<.81?0xffebbd:0xff8a28
   fx.spark(nx,.02,nz,vx,vy,vz,tint,size,.155+.201*rng(),9.8,.75+.91*rng(),
    1.12+1.36*rng(),grain<.54?Burn.Silver:Burn.Hot,lag)
   if(rng()<.031)fx.spark(nx,.023,nz,vx*.22,.32+.42*rng(),vz*.22,color.haze,
    .39+.37*rng(),1.13+.84*rng(),-.87,2.2,0,Burn.PearlSmoke,lag)
  }
 }}
}
