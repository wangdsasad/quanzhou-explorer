import * as T from 'three'
import {Pen,random,PI} from '../geometry'
import {Burn,jet} from './festivalBurn'
import type {FestivalToy} from './festivalTypes'

const ink=0x162539,foil=0xd99d47,teal=0x0e7885,paper=0xefe0bb,red=0xac3323
const print=new T.MeshLambertMaterial({vertexColors:true,emissive:0x20150e,emissiveIntensity:.22})

// A folded, printed sleeve over three paper tubes. The guard and the tip are
// separate sources. No geometry follows the sparks after they leave the ports.
export function sword():FestivalToy{
 const p=new Pen(),rng=random(853425)
 p.cyl(0,-.028,0,.035,.032,.288,ink,16,0,0,print)
 for(let j=0;j<11;j++)p.cyl(0,-.142+j*.0215,0,.036,.035,.006,j%5?teal:foil,16)
 p.cyl(0,-.17,0,.046,.037,.038,foil,12)
 p.cyl(0,-.19,0,.037,.03,.012,red,12)
 p.box(0,.109,0,.36,.06,.087,ink,0,0,0,print)
 p.box(0,.112,0,.37,.035,.089,foil,0,0,0,print)
 p.box(0,.41,0,.136,.566,.06,ink,0,0,0,print)
 p.cyl(0,.411,0,.042,.042,.59,teal,18,0,0,print)
 for(const s of [-1,1]){
  p.box(.059*s,.412,0,.012,.551,.062,foil,0,0,0,print)
  p.box(.040*s,.406,0,.025,.52,.067,teal,0,0,0,print)
  p.box(0,.109,.05*s,.086,.086,.016,red,0,0,PI/4,print)
  p.cyl(0,.109,.06*s,.023,.023,.008,foil,12,PI/2,0,print)
  for(let j=0;j<7;j++){
   const y=.215+j*.062
   for(const d of [-1,1])p.line([0,y,.043*s],[d*.042,y-.039,.036*s],.004,j%3?foil:paper,5,1,print)
  }
  p.cyl(s*.127,.155,0,.026,.029,.116,red,14,0,0,print)
  p.cyl(s*.127,.196,0,.027,.027,.016,foil,14)
  p.cyl(s*.127,.214,0,.019,.019,.005,ink,14)
 }
 for(let j=0;j<3;j++)p.cyl(0,.659+j*.022,0,.044,.044,.015,j===1?red:foil,18)
 p.cyl(0,.715,0,.043,.043,.012,paper,18)
 p.cyl(0,.722,0,.032,.032,.004,0x2b2119,16)
 const model=p.finish()
 return {model,animate(t,dt,fx){
  const fade=T.MathUtils.smoothstep(t,.02,.52)*(1-T.MathUtils.smoothstep(t,10.89,11.85))
  const white=1-T.MathUtils.smoothstep(t,1.24,2.36)
  const pulse=.86+.075*Math.sin(t*5)+.06*Math.cos(t*19)+.045*Math.sin(37*t)
  const power=(.21+.79*fade)*pulse
  const rate=fade*(.84+.16*Math.cos(6*t))
  const speed=power*8.1
  if(t<.36)fx.dot(0,.73,0,0xff6124,.16+.14*t,.95)
  if(t<.42||t>11.3)jet(fx,t,dt,rng,0,.72,0,0,1.36,.15,.72,65,.23,0xff7828)
  jet(fx,t,dt,rng,0,.724,0,0,speed,.13,.39,890*rate,1.01,white>.48?0xfff5da:0xff861e,white>.48?'crackle':'fine')
  // Dense white smoke on ignition quickly gives way to a longer golden fan.
  if(white>.01){
   for(let i=Math.floor(64*white*dt+rng());i>0;i--){
    fx.spark(0,.722,0,rng()-.5,2.6+3*rng(),rng()-.5,0xfff6df,.87+.47*rng(),1.1+1.53*rng(),-1.65,2.54,0,Burn.Smoke,rng()*dt)
   }
  }
  for(const s of [-1,1]){
   const delay=s<0?.44:1.09
   const a=T.MathUtils.smoothstep(t,delay,delay+.29)
   const h=power*(s<0?6.15:7.12)
   jet(fx,t,dt,rng,s*.127,.216,0,s*h*.31,h,.28,.28,416*rate*a,.91,0xff9d27,'fine')
   if(t>delay&&t<delay+dt)fx.sound('light')
   if(t>delay&&t<11.5)fx.dot(s*.127,.226,0,0xff4919,.206,.73*power)
  }
 }}
}
