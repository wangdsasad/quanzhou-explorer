import * as T from 'three'
import {PI,clamp,cos,sin,random} from '../geometry'
import {Burn} from './festivalBurn'
import type {FestivalToy,FX} from './festivalTypes'

const paper=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x160903})
const coal=new T.MeshBasicMaterial({color:0xde2708,depthWrite:false})
const x=-.064,y=-.454,z=.086,drop=11.17
const unit=(v:number)=>clamp(v,0,1)
const smooth=(v:number)=>{v=unit(v);return v*v*(3-2*v)}

// A single folded sheet opens out above the fist. Below the grip the paper
// becomes a tight, slightly uneven twist, with a darkened end at the ember.
function twist(){
 const xyz:number[]=[],colors:number[]=[],indices:number[]=[],ink=new T.Color()
 function sheet(cols:number,rows:number,sample:(u:number,v:number)=>[number,number,number,number]){
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const [a,b,c,color]=sample(i/cols,j/rows),n=xyz.length/3
   xyz.push(a,b,c)
   ink.setHex(color).toArray(colors,colors.length)
   if(i&&j)indices.push(n-cols-2,n-1,n,n,n-cols-1,n-cols-2)
  }
 }
 sheet(12,96,(u,v)=>{
  const h=.067+(y-.067)*v,f=unit(h/y)
  const a=2*PI*(u+v*9.6+.055*sin(14*v))
  const r=(.0128-.004*f+.0025*cos(4*PI*u)+.0007*sin(v*42))*(1+.32*smooth((v-.89)*15))
  const base=v<.29?0xcd2320:v<.37?0xf8ba38:v<.77?0xffdea0:0xc57839
  const tint=v>.957?0x44261b:v>.92?0x915133:u>.67&&u<.88?0xb12b17:u<.13||u>.94?0xffefbc:base
  return [x*f*(1.45-.45*f)+r*cos(a),h,z*f*(1.56-.56*f)+r*sin(a),tint]
 })
 sheet(24,32,(u,v)=>{
  const w=2*u-1,open=smooth(v*1.6)
  const a=w*(2.45-1.31*open)+.58*(1-v)
  const r=.012+.037*open
  const fold=.004*cos(9*PI*u)*open
  const h=.046+.119*v+(.012*w+.003*sin(19*u))*v*v
  const band=v+.1*w
  const tint=u<.06||u>.94?0xffdf93:band>.77?0xee4930:band>.71?0xffb323:
   band>.64?0xffedbf:band>.5?0xd7191b:band>.42?0xffad35:0xb92820
  return [r*sin(a)+.015*v*v,h,(r+fold)*cos(a)-.011-.028*v*v,tint]
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 return new T.Mesh(g,paper)
}

// Each needle has a brief incandescent track. A hot tip can split again,
// with its children starting at precisely the point and time it goes dark.
type Needle={
 at:number,travel:number,after:number,width:number,color:number,
 origin:T.Vector3,delta:T.Vector3,drift:boolean
}
function makeBursts(){
 const rng=random(7048),bursts=[]
 for(let time=.94;time<10.65;){
  const pine=smooth((time-2.6)/1.35)*(1-smooth((time-7.1)/1.3))
  const late=smooth((time-7.5)/1.7),rays:Needle[]=[]
  const n=1+Math.floor(rng()*(2+pine*6)*(1-late*.82))
  const angle=2*PI*rng()
  function shoot(origin:T.Vector3,at:number,a:number,depth:number,length:number,level:number){
   const travel=(.054+.038*rng())*(1-.18*level)
   const after=.089+.04*rng(),width=(.013+.003*rng())*(1-.21*level)
   const delta=new T.Vector3(cos(a),sin(a)-.22*late,depth).setLength(length)
   delta.y-=3.8*travel*travel
   const color=rng()<.55?0xffae3a:0xffd17b
   const split=level<2&&rng()<pine*(level?.18:.92)
   rays.push({at,travel,after,width,color,origin,delta,drift:!split&&rng()<.14+.75*late})
   if(!split)return
   const tip=origin.clone().add(delta),count=level?2:2+Math.floor(rng()*3)
   for(let i=0;i<count;i++){
    const spread=(i/(count-1)-.5)*(1+1.34*rng())
    shoot(tip,at+travel,a+spread,depth*.6+rng()-.5,length*(.32+.32*rng()),level+1)
   }
  }
  for(let j=0;j<n;j++){
   const a=late>.5?-.25*PI-PI*.54*rng():angle+2*PI*(j+.4*rng())/n
   const length=(.086+.126*rng())*(.84+.22*pine-.32*late)
   shoot(new T.Vector3(),.024*rng(),a,1.44*rng()-.58,length,0)
  }
  bursts.push({time,rays,click:n>4&&rng()<.39,frame:new T.Matrix4()})
  time+=(.126+.21*rng())*(1-.62*pine+.57*late)
 }
 return bursts
}

function beadSize(t:number){
 const grow=.24+.76*smooth(t/1.47),cool=1-.35*smooth((t-8.68)/2.3)
 return .0185*grow*cool*(1+.052*sin(t*31)+.028*sin(t*53))
}
const beadY=(t:number)=>y-.81*beadSize(t)-.011*smooth((t-drop+.23)/.23)

export function makeSenko():FestivalToy{
 const model=new T.Group(),bead=new T.Mesh(new T.IcosahedronGeometry(1,2),coal)
 bead.position.set(x,y,z)
 bead.scale.setScalar(.004)
 bead.visible=false
 model.add(twist(),bead)
 const bursts=makeBursts(),inverse=new T.Matrix4(),relative=new T.Matrix4()
 const p=new T.Vector3(),q=new T.Vector3(),velocity=new T.Vector3()
 let first=0,next=0
 function lightRay(ray:Needle,age:number,dt:number,fx:FX){
  const u=age-ray.at
  if(u<0)return
  // The tip may cross both its split time and its fade time in a long frame.
  const release=ray.drift&&u>=ray.travel&&u-dt<ray.travel
  if(!release&&u>=ray.travel+ray.after)return
  const head=unit(u/ray.travel),tail=unit((u-ray.after)/ray.travel)
  const fade=1-smooth((u-ray.travel)/ray.after)
  p.copy(ray.origin).addScaledVector(ray.delta,tail*(1.5-.5*tail)).applyMatrix4(relative)
  q.copy(ray.origin).addScaledVector(ray.delta,head*(1.5-.5*head)).applyMatrix4(relative)
  fx.line(p.x,p.y,p.z,q.x,q.y,q.z,head<1?ray.color:0xff6814,ray.width,1.05*fade)
  if(head<1)fx.dot(q.x,q.y,q.z,ray.color,ray.width*2.9,.92,Burn.Hot)
  if(release){
   const d=velocity.copy(ray.delta).transformDirection(relative).multiplyScalar(2*ray.delta.length())
   fx.spark(q.x,q.y,q.z,d.x,d.y-.16,d.z,0xff9328,.031,.31,6.3,2.4,1.5,Burn.Hot,u-ray.travel)
  }
 }
 return {model,animate(t,dt,fx){
  if(t<=dt+.00001)first=next=0
  const r=beadSize(t),h=beadY(t),heat=r/.0185
  bead.visible=t<drop
  if(t<drop){
   bead.scale.set(r,r*(1.07+.68*smooth((t-drop+.23)/.23)),r)
   bead.position.set(x,h,z)
   fx.dot(x,h,z,0xff3105,.188*heat,.48,Burn.Hot)
   fx.dot(x,h-.003,z,0xff6512,.061*heat,.87,Burn.Hot)
   fx.nozzle?.(x,h,z,16*heat,0xff570d)
  }else if(t-dt<drop){
   fx.spark(x,beadY(drop),z,-.036,-.22,.045,0xff3e08,.092,.43,9.8,.32,1,Burn.Bead,t-drop)
   fx.spark(x,y,z,.02,.1,.04,0xffab72,.15,.71,-.32,1.7,0,Burn.Smoke,t-drop)
  }
  // Capture the wrist transform once per burst, so the sparks already in
  // flight stay behind when the avatar starts walking or turns around.
  while(next<bursts.length&&bursts[next].time<=t){
   const b=bursts[next++]
   b.frame.makeTranslation(x,beadY(b.time),z).premultiply(model.matrixWorld)
   if(b.click&&t-b.time<dt)fx.sound('crackle')
  }
  while(first<next&&t-bursts[first].time>.4)first++
  if(first===next)return
  inverse.copy(model.matrixWorld).invert()
  for(let i=first;i<next;i++){
   const b=bursts[i]
   relative.multiplyMatrices(inverse,b.frame)
   for(const ray of b.rays)lightRay(ray,t-b.time,dt,fx)
  }
 }}
}
