import {terrainY} from './terrain/height'
import * as T from 'three'
import {Bounds,PI,sin,cos,hypot,clamp,min,max} from './geometry'
import {towerArmFraction,spireHeight} from './clockJunction'
import type {Locomotion} from './locomotion'

const rad=PI/180, blend=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(a:number,b:number,v:number)=>T.MathUtils.smoothstep(v,a,b)

// Orbit around the framing point, keeping zoom independent of the landmark transition.
export class FollowCamera {
 private offset=0
 private zoom=1
 private scale=1
 private mounted=0
 private gradeAngle=0
 private landmark=0
 private facingTower=0
 private temple=0
 private clear=1
 private resetView=true
 private up=0
 private leadX=0
 private leadZ=0
 private anchorX=0
 private anchorZ=0
 private height=0
 private sprint=0
 private rangeIndex=1
 private stationFrame=0
 private hasShelter=false
 private dir=new T.Vector3()
 pitch=0
 streetLift=0
 back=0
 constructor(private camera:T.PerspectiveCamera,private walls:Bounds,private cameraWall?:(x:number,z:number,y:number)=>boolean){}
 reset(){
  this.resetView=true
  this.stationFrame=0
  this.offset=0
  this.streetLift=0
  this.zoom=1
  this.rangeIndex=1
  this.leadX=this.leadZ=this.sprint=0
 }
 // Place the arriving passenger in the gap between the route map and bench.
 // Let walking or orbiting return to the normal player-centred camera.
 frameStation(shelter:boolean){
  this.hasShelter=shelter
  this.stationFrame=1
 }
 tilt(delta:number){
  this.offset=clamp(this.offset+delta,-.97,.92)
 }
 wheel(delta:number){
  this.zoom=clamp(this.zoom*Math.exp(delta*.00088),.34,2.08)
 }
 cycle(){
  this.rangeIndex=(this.rangeIndex+1)%3
  this.zoom=[.68,1,1.53][this.rangeIndex]
  return ['近景','标准','远景'][this.rangeIndex]
 }
 follow(x:number,z:number,yaw:number,jump:number,ride:boolean,dt:number,motion:Locomotion,ground:number,manual:boolean,indoor=0,shopLift=0,indoorArm=2.84){
  const cam=this.camera,a=sin(yaw),b=cos(yaw),range=hypot(x,z)
  const ahead=-a*x-b*z,across=Math.abs(x*b-z*a)
  const view=(1-smooth(22,46,range))*smooth(-9,-.9,ahead)*(1-smooth(7,16,across))
  const damp=(k:number)=>this.resetView?1:1-Math.exp(-dt*k)
  if(this.stationFrame&&(this.stationFrame<1||manual||ride||motion.speed>.05||jump||this.zoom!==1)){
   this.stationFrame*=1-damp(6)
   if(this.stationFrame<.001)this.stationFrame=0
  }
  const frame=this.stationFrame
  const narrow=clamp((1.58-cam.aspect)/1.12,0,1)
  const lateral=frame*(this.hasShelter?3.5-narrow*.82:.82+narrow*.46)
  this.scale=blend(this.scale,this.zoom,damp(13))
  this.landmark=blend(this.landmark,view,damp(5.4))
  this.facingTower=blend(this.facingTower,view*smooth(-3,1.5,ahead),damp(8))
  this.mounted=blend(this.mounted,motion.seat,damp(8.8))
  this.sprint=blend(this.sprint,ride?0:smooth(2.3,4.65,motion.speed),damp(6))
  const fov=60+this.sprint*6
  if(Math.abs(cam.fov-fov)>.005){cam.fov=fov;cam.updateProjectionMatrix()}
  // A small, bounded look-ahead for running. Pointer input always wins and
  // camera motion never feeds back into the direction of the player's input.
  const lead=manual||ride?0:.039*this.sprint
  const lag=damp(manual||ride?36:16)
  this.anchorX=clamp(blend(this.anchorX,x,lag),x-.26,x+.26)
  this.anchorZ=clamp(blend(this.anchorZ,z,lag),z-.26,z+.26)
  this.leadX=this.anchorX-x+lead*motion.vx
  this.leadZ=this.anchorZ-z+lead*motion.vz
  this.height=clamp(blend(this.height,ground,damp(12)),ground-.24,ground+.24)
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
  // A short walking arm used to crop the clock as the tower approached.
  // Set the neutral distance first. Drag and zoom remain relative to it.
  const base=blend(5.05+3.55*m+.38*this.sprint,5.8+3.72*m+approach*(2.2+2.97*m),t)
  const distance=base+this.facingTower*max(0,15.7-max(0,ahead)-base)
   +frame*(this.hasShelter?2+6.65*narrow*narrow:1.55*narrow*narrow)
  const height=blend(2.31+1.17*m,2.23+.39*m-(.29+.4*m)*approach,t)-this.temple*(2.27+1.78*m)
  const elevation=blend(-10-2*m,blend(-3.1+approach*6,.9+approach*13.4,m),t)*rad+frame*(.074+.056*narrow)
  this.up=blend(this.up,jump*.46-.074*motion.landing-.032*motion.impact,damp(16))
  // Vertical drag orbits the player. At the lower limit, pan the gaze further up.
  const slope=Math.atan2(height-1.24,distance)
  // Sample several metres across the player's position, not individual
  // risers. Downhill the camera must clear the hillside behind the player.
  const rise=(terrainY(x+3*a,z+3*b)-terrainY(x-3*a,z-3*b))/6
  const grade=clamp(Math.atan(rise),-.66,.52)
  this.gradeAngle=blend(this.gradeAngle,grade*smooth(.055,.27,Math.abs(rise))*(1-frame),damp(5.2))
  const incline=this.gradeAngle*(this.gradeAngle>0?.66:.86)
  const orbit=clamp(slope-this.offset-incline,-.95,1.24)
  const fullArm=hypot(distance,height-1.24)*this.scale
  const arm=blend(fullArm,min(fullArm,indoorArm),indoor)
  const back=arm*cos(orbit)
  const end=max(.34,1.24+arm*sin(orbit))+this.up
  const focus=1.36+jump
  const dx=-a*back+this.leadX-b*lateral,dz=-b*back+this.leadZ+a*lateral
  let stop=towerArmFraction(x,z,dx,dz)
  // Sweep from shoulder to lens, contract at contact, then ease back on release.
  const steps=Math.ceil(hypot(back,lateral)/.125)
  for(let i=1;i<=Math.ceil(steps*stop);i++){
   const f=min(i/steps,stop)
   const ex=x+dx*f,ez=z+dz*f,ey=blend(focus,end,f)+terrainY(x,z)-terrainY(ex,ez)
   if(ey<.24||this.walls.obstructed(ex,ez,ey,.23)||this.cameraWall?.(ex,ez,ey)){
    stop=max(0,(i-1)/steps-.08/back)
    break
   }
  }
  this.clear=min(stop,blend(this.clear,stop,damp(4.6)))
  this.back=back*this.clear
  const near=1-smooth(1.7,4.3,this.back)
  const y=blend(blend(focus,end,this.clear),1.58+jump,1-smooth(.35,1.6,this.back))
  cam.position.set(x+dx*this.clear,y+this.height,z+dz*this.clear)
  cam.position.y=max(cam.position.y,terrainY(cam.position.x,cam.position.z)+.28)
  // Fit the weathervane and the player's feet into the vertical FOV.
  // If the user zooms in, keep the player in frame first.
  const extent=(fov/2-3.5)*rad
  const armZ=distance*this.scale*this.clear,eye=blend(focus,1.24+(height-1.24)*this.scale,this.clear)
  const top=Math.atan2(spireHeight-eye,max(.01,ahead+armZ))-extent
  const bottom=extent-Math.atan2(eye,armZ)
  const framed=blend(elevation,min(max(top,elevation),bottom),this.facingTower*(1-near))
  const ideal=framed+incline+this.offset+this.temple*(.54+.46*m)+(this.streetLift+shopLift)*(1-t)*(1-m)
  const center=Math.atan2(1.02+jump-y,this.back)
  const shift=1-smooth(.62,1.4,this.back)
  this.pitch=blend(blend(ideal,center,near),clamp(ideal,-.85,.7),shift)
  this.dir.set(a*cos(this.pitch),sin(this.pitch),b*cos(this.pitch))
  cam.lookAt(this.dir.add(cam.position))
  cam.updateMatrixWorld()
  this.resetView=false
  return this.back>(ride?1.15:.86)
 }
}
