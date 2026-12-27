import * as T from 'three'
import {Pen, PI, clamp, cos, random, sin, type V} from '../geometry'
import {jet} from './festivalBurn'
import type {FestivalToy,FX} from './festivalTypes'

const red=0xc92212, vermilion=0xf4431e, gold=0xfcbf37, paper=0xd2a067
const ink=0x30241e, cork=0x8c5531, ember=0xff9b24, ivory=0xffe8b2
function ease(t:number,start:number,end:number){
 const u=clamp((t-start)/(end-start),0,1)
 return u*u*(3-2*u)
}
// Angle accumulated during a linear change of spin rate. The constant-speed
// part starts with the angle already covered during the ramp.
function ramp(t:number,start:number,span:number){
 const u=Math.max(0,t-start)
 return u<span?u*u/(2*span):u-span*.5
}

function paperFuse(body:T.Group,base:V,knee:V,tip:V){
 const p=new Pen()
 p.line(base,knee,.009,0x454532,6)
 p.line(knee,tip,.008,0x637040,6)
 const cord=p.finish()
 body.add(cord)
 return {cord,fuse:new T.Vector3(...tip).add(body.position)}
}

// A rotating nozzle travels a substantial distance in one video frame.
// Backdate each ejected grain to the barrel's direction at its actual birth.
function spinningJet(body:T.Group,seed:number){
 const rng=random(seed),p=new T.Vector3(),v=new T.Vector3()
 let omega=0,fx:FX
 const source:FX={
  sound(cue){fx.sound(cue)},
  nozzle(...args){fx.nozzle?.(...args)},
  dot(...args){fx.dot(...args)},
  line(...args){fx.line(...args)},
  spark(x,y,z,vx,vy,vz,color,size,life,g,drag,trail,style,lag=0){
   const a=omega*lag,c=cos(a),s=sin(a),origin=body.position
   const dx=x-origin.x,dz=z-origin.z
   fx.spark(origin.x+c*dx-s*dz,y,origin.z+s*dx+c*dz,c*vx-s*vz,vy,s*vx+c*vz,
    color,size,life,g,drag,trail,style,lag)
  }
 }
 return (f:FX,t:number,dt:number,rate:number,outlet:V,velocity:V,
  spread:number,grains:number,life:number,color:number)=>{
  fx=f;omega=rate
  p.set(...outlet).applyQuaternion(body.quaternion).add(body.position)
  v.set(...velocity).applyQuaternion(body.quaternion)
  jet(source,t,dt,rng,p.x,p.y,p.z,v.x,v.y,v.z,spread,grains,life,color)
 }
}

// A single sideways vent drives this short paper roll along the ground.
function groundMouse():FestivalToy{
 const model=new T.Group(),p=new Pen()
 const sleeve=(x:number,width:number,r:number,color:number)=>
  p.line([x-width/2,0,0],[x+width/2,0,0],r,color,24)
 sleeve(0,.444,.074,red)
 sleeve(0,.163,.075,vermilion)
 for(const side of [-1,1]){
  sleeve(.224*side,.012,.068,paper)
  sleeve(.231*side,.006,.053,cork)
  sleeve(.235*side,.004,.046,paper)
  sleeve(.211*side,.018,.076,gold)
  sleeve(.189*side,.007,.076,paper)
  sleeve(.093*side,.029,.076,gold)
  sleeve(.072*side,.005,.076,ivory)
 }
 // A printed diamond and a narrow overlap seam in the wrapper.
 for(const a of [0,PI/2,PI]){
  p.box(0,.075*sin(a),-.075*cos(a),.079,.079,.005,gold,a,0,PI/4)
  p.box(0,.078*sin(a),-.078*cos(a),.04,.04,.005,red,a,0,PI/4)
 }
 p.line([-.19,.051,.052],[.19,.051,.052],.003,0x952713)
 const outlet:V=[.148,.009,-.088]
 p.line([.148,.006,-.056],outlet,.026,paper,12)
 p.line(outlet,[.148,.009,-.09],.017,ink,12)
 const body=p.finish()
 body.name='红纸地转筒'
 body.position.y=.077
 model.add(body)
 const {cord,fuse}=paperFuse(body,outlet,[.178,.045,-.138],[.132,.074,-.204])
 const spray=spinningJet(body,2307)
 // Three spurts of uneven torque, with a quieter interval between runs.
 const angle=(t:number)=>-18*ramp(t,.28,.67)+9*ramp(t,1.79,.31)-14*ramp(t,2.36,.45)
  +12*ramp(t,3.75,.4)-11*ramp(t,4.36,.37)+8*ramp(t,5.57,.32)
  -6*ramp(t,5.99,.32)+20*ramp(t,6.82,.68)
 const skids=[
  [0,0,0],[.49,0,0],[1.38,.39,-.43],[2.24,-.71,-.18],[2.73,-.84,.23],
  [3.67,.58,.56],[4.26,.78,.29],[5.54,-.45,-.55],[6.45,.53,-.31],[7.43,-.12,.19]
 ]
 return {model,fuse,animate(t,dt,f){
  cord.visible=false
  const q=angle(t),omega=dt>0?(q-angle(t-dt))/dt:0
  let i=1
  while(i<skids.length-1&&skids[i][0]<t)i++
  const [t0,x0,z0]=skids[i-1],[t1,x1,z1]=skids[i]
  const u=ease(t,t0,t1),run=ease(t,.28,.7)*(1-ease(t,6.83,7.41))
  const roll=.044*run*sin(q*.83),tilt=.034*run*sin(17.1*t)
  body.rotation.set(roll,q,tilt,'YXZ')
  body.position.set(x0+(x1-x0)*u+run*(.073*sin(q)+.041*sin(6*t)),
   .077+.224*Math.abs(tilt)+.009*run*sin(17.1*t)**4,
   z0+(z1-z0)*u+run*(.071*cos(q)+.034*cos(9*t)))
  const strength=(.18+.81*ease(t,.18,.69))*(1-ease(t,6.78,7.29))
  const kick=.4+.6*Math.min(1,Math.abs(omega)/18)
  const heat=strength*kick*(.93+.083*sin(34*t)+.06*sin(59*t))
  if(heat<.012)return
  const speed=4.32*heat
  spray(f,t,dt,omega,outlet,[.29*heat,(1.07+.35*sin(t*11))*heat,-speed],
   .206,386*heat,.46,t<4.2?ember:0xffb638)
 }}
}

// Thin, folded paper vanes share a pitch around the spindle. The tapered
// ends are die-cut, with two stripes printed across each outer tip.
function vanes(p:Pen){
 const pitch=-PI/2+.21
 function sheet(points:number[][],color:number,lift:number){
  const profile=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  const g=new T.ExtrudeGeometry(profile,{depth:.005,bevelEnabled:false})
  for(const yaw of [0,PI])p.primitive(g,0,.011+lift,0,1,1,1,color,pitch,yaw)
  g.dispose()
 }
 sheet([[.024,-.075],[.319,-.089],[.393,-.053],[.373,.113],[.074,.091],[.024,.049]],0xffcd23,0)
 sheet([[.272,-.085],[.299,-.086],[.279,.105],[.252,.103]],ink,.002)
 sheet([[.324,-.082],[.35,-.07],[.331,.109],[.304,.107]],red,.002)
 for(const s of [-1,1]){
  p.line([.05*s,.022,-.008*s],[.376*s,.029,-.044*s],.005,0xf4ab26,6,.47)
  p.line([.067*s,.004,.065*s],[.314*s,.001,.078*s],.004,0xffed8b,6)
 }
}

function skyBee():FestivalToy{
 const model=new T.Group(),p=new Pen()
 vanes(p)
 const wrap=(z:number,width:number,r:number,color:number)=>p.cyl(0,0,z,r,r,width,color,20,PI/2)
 wrap(0,.318,.058,0xf9aa1e)
 wrap(0,.112,.06,red)
 for(const side of [-1,1]){
  wrap(.069*side,.018,.061,ink)
  wrap(.094*side,.011,.061,ink)
  wrap(.149*side,.022,.06,red)
  wrap(.162*side,.008,.051,paper)
  wrap(.167*side,.005,.036,cork)
  const end:V=[-.069*side,-.028,.122*side]
  p.line([-.035*side,-.008,.122*side],end,.018,paper,10)
  p.line(end,[-.071*side,-.029,.122*side],.012,ink,10)
 }
 p.cyl(0,.055,0,.044,.044,.017,gold,16)
 p.cyl(0,.066,0,.017,.017,.008,cork,12)
 p.cyl(0,-.067,0,.049,.025,.053,cork,14)
 p.cyl(0,-.095,0,.023,.017,.01,ink,12)
 const body=p.finish()
 body.name='黄纸双翼转子'
 body.position.y=.101
 model.add(body)
 const {cord,fuse}=paperFuse(body,[.069,-.028,-.122],[.105,.014,-.181],[.076,.049,-.253])
 const spray=spinningJet(body,2501)
 const angle=(t:number)=>13*ramp(t,.17,.89)+18*ramp(t,1.2,.91)-17*ramp(t,5.35,1)-14*ramp(t,6.36,.61)
 // Once the motor runs out, momentum carries it a little higher. The broad
 // vanes slow the descent, then the paper hub bounces once and coasts to rest.
 const rise=(t:number)=>.74*ramp(t,2.04,.68)+.42*ramp(t,4.55,.78)
 const cut=5.36,top=rise(cut),land=cut+(1.16+Math.sqrt(1.16**2+13.8*top))/6.9
 return {model,fuse,animate(t,dt,f){
  cord.visible=false
  const q=angle(t),omega=dt>0?(q-angle(t-dt))/dt:0
  const coast=t-cut,after=t-land
  const h=t<cut?rise(t):after<0?top+1.16*coast-3.45*coast**2:Math.max(0,after*(1.08-4.9*after))
  const s=clamp(t-2,0,land-2+.23),air=ease(t,2,2.57)*(1-ease(t,land-.53,land))
  const shake=ease(t,.25,1.56)*(1-ease(t,land,land+.56))
  body.position.set(.35*sin(1.18*s)+.113*sin(3.34*s)+.02*shake*cos(q),
   .101+h,.27*(cos(1.37*s)-1)+.095*sin(3.1*s)+.021*shake*sin(q))
  body.rotation.set(.038*shake*sin(q*.68)+.085*air*sin(4*s),q,
   .052*shake*cos(.7*q)+.092*air*cos(3.9*s),'YXZ')
  const heat=(.19+.39*ease(t,.16,.88)+.42*ease(t,1.22,2.21))*(1-ease(t,5.2,5.67))
  if(heat<.01)return
  const lift=ease(t,1.62,2.69)
  for(const side of [-1,1]){
   const power=heat*(.94+.047*sin(t*43+side)+.034*sin(t*27))
   const spread=(3.79-1.47*lift)*power
   spray(f,t,dt,omega,[-.069*side,-.028,.122*side],
    [-side*spread,(.51-5.11*lift)*power,.22*side*power],.184,
    (side>0?143:201)*power,.49,side>0?0xffb840:ivory)
  }
 }}
}

export function makeSpinner(id:number):FestivalToy{
 switch(id){
  case 23:return groundMouse()
  case 25:return skyBee()
  default:throw new RangeError('Invalid spinner: '+id)
 }
}
