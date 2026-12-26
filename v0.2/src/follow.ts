import * as T from 'three'
import {Bounds,PI,sin,cos,hypot,clamp,min,max} from './geometry'

const rad=PI/180, blend=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(a:number,b:number,v:number)=>T.MathUtils.smoothstep(v,a,b)

// Orbit around the framing point, keeping zoom independent of the landmark transition.
export class FollowCamera {
 private offset=0
 private zoom=1
 private scale=1
 private mounted=0
 private aerial=0
 private landmark=0
 private temple=0
 private clear=1
 private resetView=true
 private up=0
 private dir=new T.Vector3()
 pitch=0
 back=0
 constructor(private camera:T.PerspectiveCamera,private walls:Bounds,private cameraWall?:(x:number,z:number,y:number)=>boolean){}
 reset(){
  this.resetView=true
  this.offset=0
  this.zoom=1
 }
 tilt(delta:number){
  this.offset=clamp(this.offset+delta,-.97,.92)
 }
 wheel(delta:number){
  this.zoom=clamp(this.zoom*Math.exp(delta*.00088),.31,1.65)
 }
 follow(x:number,z:number,yaw:number,jump:number,ride:boolean,dt:number,overhead=false){
  const cam=this.camera,a=sin(yaw),b=cos(yaw),range=hypot(x,z)
  const ahead=-a*x-b*z,across=Math.abs(x*b-z*a)
  const view=(1-smooth(22,46,range))*smooth(-9,-.9,ahead)*(1-smooth(7,16,across))
  const damp=(k:number)=>this.resetView?1:1-Math.exp(-dt*k)
  this.scale=blend(this.scale,this.zoom,damp(13))
  this.landmark=blend(this.landmark,view,damp(5.4))
  this.mounted=blend(this.mounted,+ride,damp(8.8))
  this.aerial=blend(this.aerial,+overhead,1-Math.exp(-dt*5.8))
  // Lift the gaze only while looking at the temple gate or a pagoda.
  let interest=0
  for(const [u,v,d,h] of [[-562,-109,25,.242],[-471,-125,70,.33],[-679,-157,70,.304],[-229,-99,9,.098]]){
   const dx=u-x,dz=v-z,r=hypot(dx,dz),f=dx*a+dz*b
   interest=max(interest,h*(1-smooth(d,d+15,r))*smooth(.68,.97,f/max(1,r)))
  }
  // Stay level on the bridge and gently look up when approaching an entrance.
  if(z< -1460)for(const [u,v,d,h] of [[-110.81,-2555.57,132,.165],[-518.75,-2639.9,190,.14],[-449.4,-1731.99,95,.247]]){
   const dx=u-x,dz=v-z,r=hypot(dx,dz),f=dx*a+dz*b
   interest=max(interest,h*(1-smooth(d,d+45,r))*smooth(.61,.97,f/max(1,r)))
  }
  this.temple=blend(this.temple,interest,damp(5.4))
  const t=this.landmark,m=this.mounted
  const approach=1-smooth(-.75,17,ahead)
  const distance=blend(7.5+1.7*m,8.1+1.42*m+approach*(6.45-1.28*m),t)
  const height=blend(2.83+.65*m,2.45+.17*m-.69*approach,t)-this.temple*(2.95+1.1*m)
  const elevation=blend(-12,1.3-.4*m+approach*13.4,t)*rad
  this.up=blend(this.up,jump*.52,damp(14))
  // Vertical drag orbits the player. At the lower limit, pan the gaze further up.
  const slope=Math.atan2(height-1.24,distance)
  const orbit=clamp(slope-this.offset,-.95,1.24)
  const arm=hypot(distance,height-1.24)*this.scale
  const back=arm*cos(orbit)
  const end=max(.34,1.24+arm*sin(orbit))+this.up
  const focus=1.36+jump
  let stop=1
  // Sweep from shoulder to lens, contract at contact, then ease back on release.
  const steps=Math.ceil(back/.125)
  for(let i=1;i<=steps;i++){
   const f=i/steps
   const ex=x-a*back*f,ez=z-b*back*f,ey=blend(focus,end,f)
   if(this.walls.obstructed(ex,ez,ey,.23)||this.cameraWall?.(ex,ez,ey)){
    stop=max(0,(i-1)/steps-.08/back)
    break
   }
  }
  this.clear=min(stop,blend(this.clear,stop,damp(4.6)))
  this.back=back*this.clear
  const near=1-smooth(1.7,4.3,this.back)
  const y=blend(blend(focus,end,this.clear),1.58+jump,1-smooth(.35,1.6,this.back))
  cam.position.set(x-a*this.back,y,z-b*this.back)
  const ideal=elevation+this.offset+this.temple
  const center=Math.atan2(1.02+jump-y,this.back)
  const shift=1-smooth(.62,1.4,this.back)
  this.pitch=blend(blend(ideal,center,near),clamp(ideal,-.85,.7),shift)
  // Lift the camera above the moving rider. Keep the vehicle, its momentum
  // and navigation in the same world, even when looking back at the road.
  if(this.aerial>.0001){
   const range=clamp(this.scale,.55,1.65)*37
   const tilt=clamp(1.07-this.offset,.6,1.52)
   const along=range*cos(tilt)
   this.back=blend(this.back,along,this.aerial)
   cam.position.set(x-a*this.back,blend(y,1.3+range*sin(tilt),this.aerial),z-b*this.back)
   this.pitch=blend(this.pitch,-tilt+.18,this.aerial)
  }
  this.dir.set(a*cos(this.pitch),sin(this.pitch),b*cos(this.pitch))
  cam.lookAt(this.dir.add(cam.position))
  cam.updateMatrixWorld()
  this.resetView=false
  return this.back>(ride?1.15:.86)
 }
}
