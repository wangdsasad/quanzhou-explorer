import * as T from 'three'
import {Pen,PI,sin,cos,random,type V} from '../geometry'
import {Burn,jet} from './festivalBurn'
import type {FestivalToy,FX} from './festivalTypes'

const scarlet=0xc21b15, vermilion=0xe62e19, wine=0x721714, foil=0xe3a32f, paper=0xd5ae76, ash=0x261a15
const gold=0xffaa26, white=0xfff6cf, silver=0xe5f6ff, tau=PI*2
const wrap=new T.MeshLambertMaterial({vertexColors:true,emissive:0x1c0803,emissiveIntensity:.42})
const ease=(lo:number,hi:number,x:number)=>T.MathUtils.smoothstep(x,lo,hi)
const crossed=(age:number,dt:number)=>age>=-1e-8&&age<dt-1e-8

function wick(p:Pen,from:V,bend:V,tip:V){
 p.line(from,bend,.008,0x928160,6,1,wrap)
 p.line(bend,tip,.008,0xb59f7a,6,.79,wrap)
 return new T.Vector3(...tip)
}

function fountain():FestivalToy{
 const p=new Pen(),rng=random(2281)
 // Rolled red paper on a shallow foot, with paired foil bands and a clay lip.
 p.cyl(0,.025,0,.252,.264,.05,wine,32,0,0,wrap)
 const width=(y:number)=>.242-(y-.05)*.397
 function sleeve(lo:number,hi:number,c:number,extra=0){
  p.cyl(0,(lo+hi)/2,0,width(hi)+extra,width(lo)+extra,hi-lo,c,32,0,0,wrap)
 }
 sleeve(.047,.52,scarlet)
 sleeve(.055,.08,foil,.002)
 sleeve(.094,.101,foil,.002)
 sleeve(.369,.376,foil,.002)
 sleeve(.39,.435,foil,.002)
 for(let i=0;i<4;i++){
  p.at(0,0,i*PI/2)
  p.box(0,.224,-width(.224),.113,.113,.007,foil,.378,0,PI/4,wrap)
  p.box(0,.224,-width(.224)-.004,.084,.084,.008,vermilion,.378,0,PI/4,wrap)
  p.box(0,.224,-width(.224)-.009,.041,.041,.007,foil,.378,0,PI/4,wrap)
 }
 p.at()
 p.cyl(0,.533,0,.054,.06,.037,paper,16,0,0,wrap)
 p.cyl(0,.551,0,.032,.032,.005,ash,16,0,0,wrap)
 const fuse=wick(p,[0,.551,0],[.042,.575,0],[.097,.562,0])
 return {model:p.finish(),fuse,animate(t,dt,fx){
  const fire=ease(0,.74,t)*(1-ease(10.47,11.35,t))
  if(!fire)return
  const change=ease(5.14,5.69,t)
  const pressure=fire*(.978+.042*sin(6.4*t)+.027*sin(15.2*t))
  const vx=.13*sin(4*t),vz=.09*cos(6*t)
  const speed=(7.58+.93*change)*pressure
  // The first charge leaves long golden arcs. The silver charge is finer,
  // more upright, with a few snapping grains in its final seconds.
  if(change<1)jet(fx,t,dt,rng,0,.554,0,vx,speed,vz,.282,535*fire*(1-change),1.36,gold,'willow')
  if(change>0)jet(fx,t,dt,rng,0,.554,0,vx,speed,vz,.218,677*fire*change,1.04,silver)
  jet(fx,t,dt,rng,0,.554,0,vx,speed*.71,vz,.426,278*fire,.87,
   change<.5?0xff8320:white,t>9.33?'crackle':'fine')
 }}
}

function firecrackers():FestivalToy{
 const p=new Pen(),rng=random(2403),count=56
 const charges=Array.from({length:count},(_,i)=>{
  const u=i/(count-1),x=(u-.5)*2.92,z=.107*sin(7.1*u)-.049*cos(11*u)
  const yaw=i%2?PI-.22+rng()*.23:.22-rng()*.23
  return {x,z,yaw,at:.208+7.13*u+.061*(rng()-.5),X:x+.109*sin(yaw),Z:z+.109*cos(yaw)}
 })
 for(let i=1;i<count;i++){
  const a=charges[i-1],b=charges[i]
  p.line([a.x,.035,a.z],[b.x,.035,b.z],.015,0x9b4430,6,1,wrap)
 }
 const start=charges[0]
 const fuse=wick(p,[start.x,.035,start.z],[-1.505,.046,start.z],[-1.596,.033,start.z-.02])
 const model=p.finish()
 // All paper rolls share one mesh, stored in reverse order so a detonation
 // removes only the spent roll without a mesh allocation or re-batch.
 function tube(a:number,b:number,r:number,c:number){
  p.line([0,0,a],[0,0,b],r,c,12,1,wrap)
 }
 tube(.014,.209,.039,vermilion)
 tube(.034,.049,.04,foil)
 tube(.177,.193,.04,foil)
 tube(.205,.213,.039,scarlet)
 tube(.212,.214,.031,paper)
 tube(.214,.215,.02,wine)
 const rolls=new T.InstancedMesh((p.finish().children[0] as T.Mesh).geometry,wrap,count)
 const m=new T.Matrix4(),euler=new T.Euler(),scale=new T.Vector3()
 for(let i=0;i<count;i++){
  const {x,z,yaw}=charges[i]
  rolls.setMatrixAt(count-i-1,m.makeRotationY(yaw).setPosition(x,.04,z))
 }
 // Two folded faces make each scrap read as red wrapper even after landing.
 p.box(-.011,.002,0,.024,.002,.035,0xff4824,0,0,.2,wrap)
 p.box(.011,.002,0,.024,.002,.035,0xf52c13,0,0,-.2,wrap)
 const per=10
 const scraps=new T.InstancedMesh((p.finish().children[0] as T.Mesh).geometry,wrap,count*per)
 scraps.count=0;scraps.frustumCulled=false;scraps.instanceMatrix.setUsage(T.DynamicDrawUsage)
 model.add(rolls,scraps)
 const travel=(u:number)=>(1-Math.exp(-3.2*u))/3.2
 const height=(u:number,vy:number)=>.046+vy*travel(u)-9.8*(u-travel(u))/3.2
 const flight=Array.from({length:count*per},()=>{
  const a=tau*rng(),v=.55+2.76*rng()
  // Precompute the time of first ground contact including air drag.
  const vy=.87+rng()*2.61
  let lo=0,hi=1
  for(let k=0;k<10;k++){
   const mid=(lo+hi)*.5
   if(height(mid,vy)>0)lo=mid;else hi=mid
  }
  return {vx:v*cos(a),vz:v*sin(a),vy,land:hi,spin:12+rng()*19,
   turn:tau*rng(),size:.49+rng()*.96}
 })
 let spent=0
 return {model,fuse,animate(t,dt,fx){
  while(spent<count&&t>=charges[spent].at){
   const {X,Z,at}=charges[spent++],lag=t-at
   if(lag>dt+.00001)continue
   fx.sound('pop')
   for(let i=0;i<24;i++){
    const a=tau*rng(),v=.69+rng()*2.81
    fx.spark(X,.061,Z,v*cos(a),.31+3.36*rng(),v*sin(a),i%3?gold:white,
     .043+.09*rng(),.07+.209*rng(),9.8,1.85,1.86,Burn.Hot,lag)
   }
   for(let i=0;i<7;i++)fx.spark(X,.068,Z,2*rng()-1,.32+rng()*2.1,2*rng()-1,
    white,.43+.52*rng(),.74+1.17*rng(),-.83,2.48,0,Burn.Smoke,lag)
  }
  rolls.count=count-spent
  scraps.count=spent*per
  for(let i=spent-1;i>=0;i--){
   const {X,Z,at}=charges[i],age=t-at
   if(age>1+dt)break
   if(age<.052){
    fx.dot(X,.069,Z,white,.79,1-age/.052)
    fx.nozzle?.(X,.069,Z,370*(1-age/.052),gold)
   }
   for(let j=i*per;j<(i+1)*per;j++){
    const {vx,vy,vz,spin,turn,size,land}=flight[j]
    const time=Math.min(land,age),y=Math.max(0,height(time,vy)),tilt=ease(0,.04,y)
    m.makeRotationFromEuler(euler.set(tilt*sin(time*spin),turn+time*3.55,tilt*cos(time*spin*.58),'YXZ'))
    m.scale(scale.set(size,1,.92*size))
    m.setPosition(X+vx*travel(time),y+.003,Z+vz*travel(time))
    scraps.setMatrixAt(j,m)
   }
  }
  scraps.instanceMatrix.needsUpdate=true
 }}
}

function peony():FestivalToy{
 const p=new Pen(),rng=random(2609),mouth=.49
 p.box(0,.218,0,.742,.436,.742,scarlet,0,0,0,wrap)
 p.box(0,.031,0,.763,.062,.763,wine,0,0,0,wrap)
 p.box(0,.438,0,.752,.036,.752,0x9f2016,0,0,0,wrap)
 for(const h of [.069,.396,.418])p.box(0,h,0,.747,.011,.747,foil,0,0,0,wrap)
 p.box(0,.453,0,.71,.007,.71,paper,0,0,0,wrap)
 for(let i=0;i<4;i++){
  p.at(0,0,i*PI/2)
  // Small foil flower on the red paper wrap.
  for(let k=0;k<8;k++){
   const a=k*PI/4
   p.box(.074*cos(a),.23+.074*sin(a),-.373,.094,.039,.006,foil,0,0,a,wrap)
  }
  p.cyl(0,.23,-.38,.046,.046,.011,wine,16,PI/2,0,wrap)
  p.cyl(0,.23,-.387,.027,.027,.005,foil,12,PI/2,0,wrap)
  for(const x of [-.307,.307])p.box(x,.237,-.372,.008,.309,.006,foil,0,0,0,wrap)
 }
 p.at()
 const fuse=wick(p,[.238,.127,-.374],[.249,.105,-.435],[.295,.081,-.492])
 const g=9.8,drag=.225,red=0xff1309
 const times=[.29,2.21,4.08,5.96,7.87,9.68,12.06,12.4,12.79]
 const shots=times.map((at,i)=>{
  const row=Math.floor(i/3),col=(i%3-1)*(row===1?-1:1)
  const x=col*.228,z=(row-1)*.228
  p.cyl(x,.466,z,.105,.105,.037,0x9e713f,22,0,0,wrap)
  p.cyl(x,.485,z,.104,.104,.008,0xedc689,22,0,0,wrap)
  p.cyl(x,.489,z,.084,.084,.002,ash,22,0,0,wrap)
  const vy=14.82+.34*row+(col===0?.18:0)+rng()*.21
  const vx=col*(row===2?2.16:1.34)+rng()*.22-.11,vz=(row-1)*.49+.19*(rng()-.5)
  const apex=Math.log1p(drag*vy/g)/drag
  return {at,x,z,vx,vy,vz,apex,color:[1,4,7].includes(i)?gold:red}
 })
 // Each shell breaks on a single spherical surface. The short stars keep
 // their colour; a small velocity variation softens the otherwise even gaps.
 function burst(fx:FX,x:number,y:number,z:number,c:number,lag:number){
  fx.sound('bloom')
  const n=117,phase=tau*rng(),speed=6.37+.61*rng()
  for(let k=0;k<n;k++){
   const up=1-2*(k+.17+.66*rng())/n,a=phase+2.399963*k+.124*(rng()-.5)
   const v=speed*(.934+.127*rng()),radial=v*Math.sqrt(1-up*up)
   fx.spark(x,y,z,radial*cos(a),v*up,radial*sin(a),c,.389+.173*rng(),
    1.01+.26*rng(),g,1.39,.81,1,lag)
  }
  for(let i=0;i<8;i++)fx.spark(x,y,z,3*rng()-1.5,2*rng()-1,3*rng()-1.5,
    white,.84+rng(),1.1+.5*rng(),-.38,1.94,0,Burn.Smoke,lag)
 }
 return {model:p.finish(),fuse,animate(t,dt,fx){
  for(const {x,z,vx,vy,vz,apex,at,color} of shots){
   const age=t-at
   if(age< -1e-8||age>apex+.14)continue
   if(crossed(age,dt)){
    fx.sound('lift')
    fx.spark(x,mouth,z,vx,vy,vz,white,.269,apex+.03,g,drag,3.74,Burn.Bead,Math.max(0,age))
    for(let j=0;j<7;j++)fx.spark(x,mouth,z,1.6*rng()-.8,1+2.7*rng(),1.6*rng()-.8,
      gold,.49+.59*rng(),1.26+rng(),-.78,2.3,0,Burn.Smoke)
   }
   if(age<.11)jet(fx,t,dt,rng,x,mouth,z,vx*.33,4.21,vz*.33,.42,520,.39,gold)
   // Evaluate the same drag law as festivalFX so the break and rising
   // ember remain coincident even on a frame that straddles the apex.
   const u=Math.min(apex,Math.max(0,age)),travel=(1-Math.exp(-drag*u))/drag
   const X=x+vx*travel,Y=mouth+vy*travel-g*(u-travel)/drag,Z=z+vz*travel
   const since=age-apex
   if(since<0){
    for(let j=Math.floor(34*dt+rng());j>0;j--)fx.spark(X,Y,Z,.68*rng()-.34,.83*rng(),.68*rng()-.34,
      gold,.084+.045*rng(),.17+.21*rng(),g,1.24,1.36,Burn.Hot)
   }
   if(crossed(since,dt))burst(fx,X,Y,Z,color,Math.max(0,since))
   if(since>=0)fx.dot(X,Y,Z,white,1.54,.78*(1-since/.14)**3)
  }
 }}
}

export function makeTraditional(id:number):FestivalToy{
 switch(id){
  case 22:return fountain()
  case 24:return firecrackers()
  case 26:return peony()
  default:throw new RangeError('未知经典烟花 '+id)
 }
}
