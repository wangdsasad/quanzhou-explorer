// Metres, seconds and radians. The simulation deliberately has no renderer dependencies.
// Heading zero faces +Z. Foot contacts live in world space, including through a turn.
const {sin,cos,atan2,hypot,abs,PI,min,max}=Math
const clamp=(v:number,lo=0,hi=1)=>max(lo,min(hi,v))
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
const angle=(v:number)=>atan2(sin(v),cos(v))
const approach=(v:number,target:number,delta:number)=>v+clamp(target-v,-delta,delta)
const damp=(v:number,target:number,k:number,dt:number)=>mix(v,target,1-Math.exp(-k*dt))
// Cubic segment with slopes expressed per unit swing phase. Matching slopes
// across the keys keeps both ankle position and velocity continuous.
function arcAt(u:number,from:number,to:number,a:number,b:number,va:number,vb:number){
 const d=to-from,t=(u-from)/d
 return a+(b-a)*t*t*(3-2*t)+d*t*(1-t)*(va*(1-t)-vb*t)
}
export type Floor=(x:number,z:number)=>number|null
type Mode='idle'|'start'|'walk'|'jog'|'run'|'brake'|'pivot'|'turn'|'load'|'jump'|'land'|'blocked'|'recover'|'vault'|'fall'
export type Vault={entry:number,exit:number,end:number,heading:number}
// Query the same swept body clearance as walking. Refuse tall, wide, double
// or blind obstacles, and require a level, clear landing on the far side.
export function lowObstacle(heading:number,sample:(d:number)=>'free'|'low'|'blocked'):Vault|undefined{
 let first=-1,clear=-1
 for(let i=1;i<=66;i++){
  const d=i*.05,kind=sample(d)
  if(kind==='blocked')return
  if(kind==='low'){
   if(first<0)first=d
   if(first>.97||d-first>1.43||clear>=0)return
  }else if(first>0){
   if(clear<0)clear=d
   if(d-clear>=.39)return {entry:max(0,first-.1),exit:clear+.075,end:d,heading}
  }else if(d>1)return
 }
}
type Contact=(x:number,y:number,z:number,strength:number,side:number)=>void
export const gaitSpeeds={careful:.8,walk:1.56,jog:2.95,run:4.65}
// Visual differences never alter the travel speed or collision radius.
const styles=[
 {length:1,arm:1,bob:1,width:.104,lean:1},
 {length:.955,arm:.81,bob:.82,width:.094,lean:.89},
 {length:1.032,arm:1.1,bob:.95,width:.11,lean:.92},
 {length:1.014,arm:1.04,bob:.95,width:.098,lean:1.12},
 {length:.945,arm:.76,bob:.85,width:.118,lean:.83}
]
class Foot {
 x=0;y=0;z=0;yaw=0;pitch=0;roll=0
 sx=0;sy=0;sz=0;sa=0;sp=0;sr=0
 startSide=0;startAlong=0;startLift=0;gait=0
 fixed=true;lift=0;moveAt=0;duration=1;rock=0
 // Local ankle coordinates consumed by the two-bone solver.
 lateral=0;up=0;forward=0;twist=0
 side:number
 constructor(side:number){this.side=side}
 get heelLift(){return (this.rock>0?.16:-.086)*sin(this.rock)}
 release(now:number,duration:number){
  this.fixed=false;this.moveAt=now;this.duration=duration
  // Transfer the rolled sole into the first swing pose, so toe-off cannot
  // snap the ankle flat between two frames.
  this.startSide=this.lateral;this.startAlong=this.forward;this.startLift=this.heelLift
  this.sx=this.x;this.sy=this.y+this.heelLift;this.sz=this.z;this.sa=this.yaw;this.sp=this.pitch+this.rock;this.sr=this.roll
  this.y=this.sy;this.pitch=this.sp;this.rock=0
 }
 // Recover the heel behind the hip, drive the knee through, then sweep the
 // shoe back at ground speed before contact. Values are in the runner's frame.
 runningSwing(u:number,blend:number,sprint:number,x:number,y:number,z:number,s:number,c:number,
              width:number,lead:number,travel:number,heel:number){
  // A cut or a short step may lift the foot much nearer the pelvis.
  const rear=max(-.452-.062*sprint,this.startAlong-.12),front=lead+.047+.026*sprint
  const push=min(travel*.7,max(0,this.startAlong-rear)*16)
  const along=u<.16?arcAt(u,0,.16,this.startAlong,rear,-push,0):
   u<.54?arcAt(u,.16,.54,rear,-.149,0,1.3):
   u<.89?arcAt(u,.54,.89,-.149,front,1.3,0):
   arcAt(u,.89,1,front,lead,0,-travel)
  const high=.278+.105*sprint,pass=.166+.031*sprint
  const lift=u<.31?arcAt(u,0,.31,this.startLift,high,.62+.35*sprint,0):
   u<.69?arcAt(u,.31,.69,high,pass,0,-.53):
   arcAt(u,.69,1,pass,-.086*sin(heel),-.53,-.43)
  const toe=.965+.25*sprint
  const pitch=u<.26?arcAt(u,0,.26,this.sp,toe,2,0):
   u<.88?arcAt(u,.26,.88,toe,heel-.07,0,0):
   arcAt(u,.88,1,heel-.07,heel,0,.54)
  const arc=sin(PI*u),t=ease(u),side=mix(this.startSide,this.side*width,t)+this.side*.018*arc
  const ground=this.sy-this.startLift
  const clearance=lift+.88*arc*min(.19,abs(y-ground))
  this.x=mix(this.x,x+c*side+s*along,blend)
  this.z=mix(this.z,z-s*side+c*along,blend)
  this.y=mix(this.y,mix(ground,y,t)+clearance,blend)
  this.lift=mix(this.lift,clearance,blend)
  this.pitch=mix(this.pitch,pitch,blend)
 }
 land(x:number,z:number,y:number,a:number,floor:Floor,gait=0){
  this.x=x;this.z=z;this.yaw=a;this.fixed=true;this.lift=this.rock=0
  this.gait=gait
  const surface=floor(x,z)
  this.y=surface===null||abs(surface-y)>.34?y:surface
  const s=sin(a),c=cos(a),sample=(u:number,v:number)=>{
   const h=floor(x+c*u+s*v,z-s*u+c*v)
   return h===null||abs(h-this.y)>.095?this.y:h
  }
  this.pitch=clamp(-atan2(sample(0,.105)-sample(0,-.105),.21),-.36,.36)
  this.roll=clamp(atan2(sample(.065,0)-sample(-.065,0),.13),-.28,.28)
 }
 local(x:number,z:number,y:number,a:number){
  const u=this.x-x,v=this.z-z
  this.lateral=u*cos(a)-v*sin(a);this.forward=u*sin(a)+v*cos(a)
  this.up=this.y-y+.079+this.heelLift;this.twist=angle(this.yaw-a)
 }
}

export class Locomotion {
 mode:Mode='idle'
 feet=[new Foot(-1),new Foot(1)]
 style=styles[0]
 speed=0;vx=0;vz=0;heading=0;travel=0
 height=0;vertical=0;load=0;landing=0;air=0
 turn=0;lean=0;drive=0;impact=0;brace=0;slope=0;glance=0
 time=0;beat=0;weight=0;run=0;sprint=0;stride=0;cadence=0;contacts=0;stance=1
 seat=0;mountSide=1;park=0;avoid=0;vault=0;stumble=0;groundOffset=0
 handleX=0;handleZ=0;lowBrace=0
 private vaultPath?:Vault
 private vaultTime=0;private stumbleTime=0
 private floorAt:Floor
 private hit:Contact
 private previousSpeed=0;private planned=0;private oldHeading=0;private oldFloor=0
 private jumpQueue=0;private takeoff=0;private landTime=0;private airborne=false
 private input=0;private pivoting=false;private turning=0;private blocked=0
 private active=false;private settling=false;private stall=0
 private pivotFoot=-1;private pivotArc=0;private catchFoot=-1
 private wasMoving=false;private acceleration=0
 constructor(floor:Floor,contact:Contact=()=>{}){
  this.floorAt=floor;this.hit=contact
 }
 setStyle(id:number){this.style=styles[id]??styles[0]}
 reset(x:number,z:number,y:number,heading:number){
  this.speed=this.vx=this.vz=this.travel=this.weight=this.run=this.sprint=this.cadence=this.stride=0
  this.load=this.height=this.air=this.vertical=this.jumpQueue=this.takeoff=this.landTime=this.landing=0
  this.turn=this.lean=this.drive=this.impact=this.brace=this.avoid=this.blocked=this.acceleration=this.glance=this.slope=this.vault=0
  this.seat=this.park=this.stall=this.turning=this.beat=this.groundOffset=0
  this.handleX=this.handleZ=this.lowBrace=0
  this.vaultPath=undefined;this.vaultTime=this.stumbleTime=this.stumble=0
  this.input=0;this.mode='idle';this.heading=heading;this.oldFloor=y
  this.pivotFoot=this.catchFoot=-1;this.pivotArc=0
  this.airborne=this.active=this.settling=this.pivoting=this.wasMoving=false
  this.plant(x,z,y,heading,0)
 }
 private plant(x:number,z:number,y:number,a:number,spread:number){
  this.catchFoot=this.pivotFoot=-1
  for(const f of this.feet){
   const u=f.side*this.style.width,v=-f.side*spread
   f.land(x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a),y,a+f.side*.065,this.floorAt)
   f.local(x,z,y,a)
  }
 }
 halt(){
  this.speed=this.input=this.vx=this.vz=this.jumpQueue=this.turning=0
  this.pivoting=false
  if(!this.airborne){this.takeoff=this.load=0;this.vaultPath=undefined}
 }
 requestJump(path?:Vault){
  if(!this.takeoff&&(!this.airborne||this.vertical<0&&this.height<.38)){
   this.jumpQueue=.115
   if(!this.airborne&&this.landTime<.11){this.vaultPath=path;this.vaultTime=0}
  }
 }
 get jumping(){return this.airborne||this.takeoff>0}
 get cycle(){return this.beat*PI}
 get impactHand(){return Math.max(this.brace,this.impact)}
 // Plan the next displacement. Only commit() can turn that request into footsteps.
 plan(dt:number,a:number,ix:number,iz:number,top:number,ground:number){
  this.time+=dt
  this.oldFloor=ground;this.oldHeading=a;this.previousSpeed=this.speed
  this.input=hypot(ix,iz)
  const aiming=this.input>.001
  const desired=aiming?atan2(ix,iz):a
  let delta=angle(desired-a)
  if(abs(delta)>PI-.002)delta=(this.turning<0?-1:1)*PI
  this.turn=aiming?clamp(delta,-1,1):0
  this.glance=damp(this.glance,clamp(delta*.65,-.72,.72),17,dt)
  if(this.jumpQueue>0&&!this.airborne&&this.landTime<.11){
   this.jumpQueue=0;this.takeoff=.065
  }
  this.jumpQueue=max(0,this.jumpQueue-dt)
  if(this.takeoff>0){
   this.takeoff=max(0,this.takeoff-dt);this.load=sin((1-this.takeoff/.065)*1.9)
   if(!this.takeoff){
    this.airborne=true;this.vertical=6.25;this.active=this.settling=false
    for(const f of this.feet)f.fixed=false
   }
  }else this.load=damp(this.load,0,30,dt)
  this.landTime=max(0,this.landTime-dt)
  this.landing=sin(PI*Math.pow(1-this.landTime/.225,.58))
  const path=this.vaultPath
  if(path){
   // Keep the entire low barrier inside the high portion of the arc, without
   // disabling the normal collision/terrain checks for a single substep.
   this.heading=path.heading
   const u=this.vaultTime,v=this.airborne?min(1,u+dt/.74):0
   const along=(t:number)=>t<.25?path.entry*t*4:t<.75?mix(path.entry,path.exit,(t-.25)*2):mix(path.exit,path.end,(t-.75)*4)
   this.vaultTime=v;this.vault=sin(PI*v)
   this.height=5.2*v*(1-v);this.vertical=(1-2*v)*5.2/.74
   this.planned=(along(v)-along(u))/dt
   this.vx=sin(path.heading)*this.planned;this.vz=cos(path.heading)*this.planned
   if(v===1){this.vaultPath=undefined;this.speed=min(1.6,this.planned);this.vault=0}
   return
  }
  if(this.airborne){
   this.vertical-=18.5*dt
   this.height=max(0,this.height+this.vertical*dt)
   // Jumping preserves momentum. A limited correction is available in flight.
   if(aiming){
    const speed=max(1.35,this.speed)
    this.vx=approach(this.vx,ix*speed/this.input,dt*3.2)
    this.vz=approach(this.vz,iz*speed/this.input,dt*3.2)
   }
   this.heading=a+clamp(delta,-dt*3,dt*3)
   this.planned=hypot(this.vx,this.vz)
  }else{
   const sharp=abs(delta)
   if(!aiming||sharp<.56)this.pivoting=false
   else if(sharp>2.02)this.pivoting=true
   // Brake on the current support leg before the hips sweep through a U-turn.
   const pivot=this.pivoting
   const corner=ease((sharp-.38)/1.68)
   const target=aiming?(pivot?0:top*(1-.68*corner)):0
   const accel=target<this.speed?(pivot?26:this.speed>1.65?21:11.5):11.8
   const next=approach(this.speed,target,dt*accel)
   const maxYaw=pivot?(next>1.05?3.4:16.7):mix(13.5,6.6,ease(next/4.65))
   const rotation=clamp(delta,-maxYaw*dt,maxYaw*dt)
   this.heading=a+rotation
   this.turning=rotation/dt
   this.planned=(this.speed+next)*.5
   this.speed=next
   this.vx=sin(this.heading)*this.planned;this.vz=cos(this.heading)*this.planned
  }
 }
 commit(dt:number,x:number,z:number,y:number,dx:number,dz:number){
  const distance=hypot(dx,dz),actual=distance/dt
  const rotation=angle(this.heading-this.oldHeading),blocked=this.planned>.001&&actual<this.planned*.68
  const ahead=distance>.0001?this.floorAt(x+.3*dx/distance,z+.3*dz/distance):null
  const slope=ahead!==null&&abs(ahead-y)<.26?clamp((ahead-y)/.3,-.6,.6):0
  this.slope=damp(this.slope,slope,13,dt)
  this.groundOffset=this.airborne?0:damp(clamp(this.groundOffset+this.oldFloor-y,-.19,.19),0,14,dt)
  this.travel=distance
  if(blocked){
   if(this.previousSpeed>1.75&&this.blocked===0){
    this.impact=clamp(this.previousSpeed/4)
   }
   // First contact can truncate only part of a step. The next substep tells
   // a glancing slide apart from a full stop at the wall.
   if(this.previousSpeed>4.05&&actual<this.planned*.18&&this.blocked<.04&&!this.airborne)this.stumbleTime=.56
   this.blocked+=dt
   if(actual<this.planned*.18)this.speed=min(this.speed,actual)
  }else this.blocked=0
  if(actual<this.planned*.99){this.vx=dx/dt;this.vz=dz/dt}
  this.stumbleTime=max(0,this.stumbleTime-dt*(this.input&&!blocked?3:1))
  this.stumble=this.stumbleTime>0?sin(PI*(1-this.stumbleTime/.56))**2:0
  this.impact=max(0,this.impact-dt*2.8)
  this.brace=damp(this.brace,blocked&&this.input?clamp(1-actual*.7):0,blocked?17:9,dt)
  this.acceleration=damp(this.acceleration,clamp((this.speed-this.previousSpeed)/(dt*15),-1,1),22,dt)
  this.drive=damp(this.drive,this.acceleration,17,dt)
  this.lean=damp(this.lean,clamp(rotation/dt*min(this.speed,actual)*.010,-.23,.23),10,dt)
  if(!this.airborne&&this.oldFloor-y>.255){
   this.airborne=true;this.vertical=-.3;this.groundOffset=0
   this.active=this.settling=false
   for(const f of this.feet)f.fixed=false
  }
  if(this.airborne){
   this.height=max(0,this.height+this.oldFloor-y)
   this.air=damp(this.air,1,24,dt)*ease(this.vertical>=0?1:this.height/.18)
   this.mode=this.vaultPath?'vault':this.vertical<0&&this.height<.43?'fall':'jump'
   if(this.height<=.0001&&this.vertical<0){
    this.landTime=.225;this.airborne=false;this.vertical=0;this.height=this.air=0
    this.plant(x,z,y,this.heading,.045+min(.12,this.speed*.03))
    this.sound(this.feet[0],1.32)
   }else return
  }else this.air=damp(this.air,0,25,dt)
  const moving=actual>.045||abs(rotation)>dt*.38
  const pivot=moving&&abs(rotation)>dt*4&&(this.pivoting||this.pivotFoot!==-1)&&actual<2.35
  const running=ease((actual-1.7)/1.14)
  this.run=damp(this.run,running,16,dt)
  this.sprint=damp(this.sprint,ease((actual-gaitSpeeds.jog)/(gaitSpeeds.run-gaitSpeeds.jog)),16,dt)
  // A pivot owns the legs. Fade out the previous stride before the next
  // lead foot resets the arm and pelvis phase on exit.
  this.weight=damp(this.weight,moving&&!pivot?clamp(max(actual/1.56,abs(rotation)/dt*.04),.12,1):0,pivot?26:moving?17:12,dt)
  this.mode=this.takeoff?'load':this.landTime>.11?'land':this.stumbleTime>.28?'fall':this.impact>.44||this.stumbleTime>0?'recover':
   this.brace>.45?'blocked':this.pivoting?'pivot':!this.input&&moving?'brake':
   !moving?'idle':abs(rotation)>dt*2.3?'turn':actual<.72?'start':actual<2.03?'walk':actual<3.82?'jog':'run'
  if(!pivot)this.pivotFoot=-1
  if(moving&&!pivot){
   this.catchFoot=-1
   this.walk(dt,x,z,y,dx,dz,actual,rotation)
  }else if(this.pivotFoot!==-1||this.supportReady(dt,x,z,y,pivot)){
   if(pivot)this.pivot(x,z,y,rotation)
   else this.rest(dt,x,z,y)
  }else{
   this.mode=pivot?'pivot':'brake'
  }
  this.wasMoving=moving
  for(const f of this.feet){
   if(f.fixed&&(!moving||this.pivotFoot!==-1))f.rock=damp(f.rock,0,24,dt)
   // While braking the previous running contact may still trail far behind.
   // Keep its heel up until the other leg has taken the weight.
   if(f.fixed&&f.forward<-.2){
    const rear=(x-f.x)*sin(this.heading)+(z-f.z)*cos(this.heading)
    f.rock=max(f.rock,clamp(max(f.gait*(rear-.24)*3.8,(rear-.343)*5.2),0,.82))
   }
   f.local(x,z,y,this.heading)
  }
 }
 private sound(f:Foot,strength:number){
  this.contacts++
  this.hit(f.x,f.y,f.z,strength,f.side)
 }
 // A stop or reversal can begin in flight. Catch the weight under the hips
 // before pivoting, rather than pinning a high or far trailing shoe in place.
 private supportReady(dt:number,x:number,z:number,y:number,pivot:boolean){
  const [left,right]=this.feet
  if(this.catchFoot<0){
   if(!pivot&&(left.fixed||right.fixed))return true
   const l=hypot(left.x-x,left.z-z),r=hypot(right.x-x,right.z-z)
   // Leave enough reach for the hip to pass the contact in a quarter turn.
   if(left.fixed&&l<.145||right.fixed&&r<.145)return true
   this.catchFoot=left.up+l<right.up+r?0:1
   this.active=this.settling=false;this.stall=0
   for(const foot of this.feet)foot.release(this.time-dt,.058)
  }
  const a=this.heading,s=sin(a),c=cos(a),f=this.feet[this.catchFoot]
  const u=clamp((this.time-f.moveAt)/f.duration),t=ease(u),side=f.side*this.style.width
  f.x=mix(f.sx,x+c*side,t);f.z=mix(f.sz,z-s*side,t)
  f.y=mix(f.sy,y,t);f.yaw=f.sa+angle(a-f.sa)*t;f.pitch=f.sp*(1-t);f.roll=f.sr*(1-t)
  if(u<1)return false
  f.land(f.x,f.z,y,a,this.floorAt)
  this.catchFoot=-1
  return true
 }
 private pivot(x:number,z:number,y:number,rotation:number){
  // Alternate around one world-space support every quarter turn. The free
  // leg may be interrupted by another input or continue into the first stride.
  const a=this.heading
  if(this.pivotFoot<0){
   this.active=this.settling=false
   this.pivotFoot=this.feet.findIndex(f=>f.fixed&&hypot(f.x-x,f.z-z)<.145)
   this.pivotArc=0
   this.feet[1-this.pivotFoot].release(0,1)
  }
  this.pivotArc+=abs(rotation)
  const f=this.feet[1-this.pivotFoot],u=clamp(this.pivotArc/1.42),t=ease(u)
  const targetYaw=a+Math.sign(rotation)*.24
  const side=f.side*(this.style.width+.035*sin(PI*u))
  const tx=x+cos(targetYaw)*side,tz=z-sin(targetYaw)*side
  f.x=mix(f.sx,tx,t);f.z=mix(f.sz,tz,t);f.y=mix(f.sy,y,t)+sin(PI*u)*max(0,.097-.7*(f.sy-y))
  f.yaw=f.sa+angle(targetYaw-f.sa)*t;f.pitch=f.sp*(1-t);f.roll=f.sr*(1-t)
  if(u===1){
   f.land(tx,tz,y,targetYaw,this.floorAt);this.sound(f,.4)
   this.feet[this.pivotFoot].release(0,1)
   this.pivotFoot=1-this.pivotFoot;this.pivotArc=0
  }
 }
 private walk(dt:number,x:number,z:number,y:number,dx:number,dz:number,v:number,rotation:number){
  const a=this.heading,s=sin(a),c=cos(a),speed=min(4.9,v)
  const distance=hypot(dx,dz),ux=distance>1e-5?dx/distance:s,uz=distance>1e-5?dz/distance:c
  // One beat per footfall. Shorter stance when running leaves a true flight interval.
  const stride=(.34+.34*ease(speed/1.56)+.76*clamp((speed-1.56)/3.09))*this.style.length
  let rate=max(speed/stride,min(5.8,abs(rotation)/dt/1.1))
  // On the first walk step after a run the planted shoe is already farther
  // back than a walking foot. Finish the swing before it runs out of reach.
  if(this.active&&this.input&&speed<gaitSpeeds.jog){
   const support=this.feet[Math.floor(this.beat)%2]
   if(support.fixed&&support.gait>.35){
    const remaining=max(.012,.342+support.forward)
    const catchUp=min(4.4,(1-this.beat%1)*speed/remaining)
    rate=mix(rate,max(rate,catchUp),ease((gaitSpeeds.jog-speed)/.85))
   }
  }
  this.cadence=rate;this.stride=stride
  // Limit ground travel by leg reach. Costume stride changes cadence but
  // never forces a longer supporting leg. Run contacts narrow under the hips.
  const run=this.run,sprint=this.sprint
  const contact=this.stance=mix(1.055,(.603+.04*sprint)/stride,run)
  const half=mix(min(.319,stride*contact*.46),.207+.026*sprint,run)*min(1,speed/1.15)
  const width=this.style.width*(1-.43*run),heel=(-.105+.058*run)*this.weight
  if(!this.active){
   this.active=true;this.settling=false
   // The rear foot lifts first. Continue from its real position, even if interrupted.
   const rear=this.feet[0].fixed!==this.feet[1].fixed?(this.feet[0].fixed?1:0):this.feet[0].forward<this.feet[1].forward?0:1
   const free=this.feet[rear],support=this.feet[1-rear]
   if(!support.fixed)support.land(support.x,support.z,y,support.yaw,this.floorAt)
   this.beat=(rear===0?1:0)+.48
   free.release(this.beat,1-this.beat%1)
  }
  const previous=this.beat
  this.beat+=rate*dt
  for(const f of this.feet){
   const off=f.side===1?1:0
   const t=(this.beat+off)%2
   const reach=hypot(f.x-x,f.z-z)
   const otherDown=this.feet[1-off].fixed
   const handover=f.gait>.35&&t>=1&&otherDown
   if(f.fixed&&(handover||t>=contact||reach>.433+.035*run||abs(angle(a-f.yaw))>1.18)&&(speed>1.83||otherDown||reach>.444)){
    f.local(x,z,y,a)
    f.gait=run
    f.release(this.beat,max(.001,2-t))
   }
   if(f.fixed){
    const p=clamp(t/contact)
    const push=(.75+.205*sprint)*ease((p-.32)/.80)
    f.rock=this.weight*mix(.24*p**6,push,run)+heel*(1-p)**5
    continue
   }
   const touchdown=Math.floor((previous+off)/2)!==Math.floor((this.beat+off)/2)
   const u=touchdown?1:clamp((this.beat-f.moveAt)/f.duration)
   const amount=ease(u),anticipate=clamp(rotation/dt*.052,-.38,.38)*(1-amount)
   const side=f.side*(width+.024*sin(PI*u))
   const lead=half+min(.5,(2-t)*stride)*min(1,speed/1.3)
   // A substep can straddle the strike. Anchor at the crossing, not a frame ahead.
   const ahead=touchdown?half-t*stride*run:lead
   const tx=x+cos(a+anticipate)*side+ux*ahead
   const tz=z-sin(a+anticipate)*side+uz*ahead
   const yaw=a+f.side*.052+anticipate
   if(touchdown){
    f.land(tx,tz,y,yaw,this.floorAt,run)
    f.rock=heel
    if(speed>.31||abs(rotation)/dt>1)this.sound(f,.34+.63*speed/4.65)
    continue
   }
   const h=this.floorAt(tx,tz)
   const target=h!==null&&abs(h-y)<.35?h:y
   // Finish an airborne recovery even if Shift is released mid-step. Only
   // evaluate both paths during a gait change or an interrupted first step.
   const blend=max(run,f.gait)*ease((f.duration-.53)/.62)
   if(blend<.999){
    const arc=sin(PI*u)
    const clearance=(.046+.031*min(1,speed/1.55)+(.201+.066*cos(PI*u))*run)*this.style.bob
    f.lift=arc*(clearance+min(.19,abs(target-f.sy))*.88)
    f.x=mix(f.sx,tx,amount);f.z=mix(f.sz,tz,amount);f.y=mix(f.sy,target-.086*sin(heel),amount)+f.lift
    const hipX=x+c*side,hipZ=z-s*side,dx0=f.x-hipX,dz0=f.z-hipZ
    const radius=max(.352+arc*(.019+.073*run),-f.startAlong*(1-amount)),d=hypot(dx0,dz0)
    if(d>radius){f.x=hipX+dx0*radius/d;f.z=hipZ+dz0*radius/d}
    f.pitch=mix(f.sp,heel,amount)+arc*(.28+.49*run)*cos(PI*u*.85)
   }
   if(blend>.001)f.runningSwing(u,blend>=.999?1:blend,sprint,x,target,z,s,c,width,half,f.duration*stride,heel)
   f.yaw=f.sa+angle(yaw-f.sa)*amount
   f.roll=f.sr*(1-amount)
  }
 }
 private rest(dt:number,x:number,z:number,y:number){
  const a=this.heading,s=sin(a),c=cos(a)
  this.cadence=0;this.stride=0;this.active=false
  if(this.wasMoving)this.stall=0
  this.stall+=dt
  if(this.settling===false&&this.stall>.42)return
  // Never pull both feet together. Keep the planted foot and take a recovery step.
  let free=this.feet.find(f=>!f.fixed)
  if(!this.settling){
   if(!free)free=this.feet.find(f=>abs(f.forward)>.135||abs(f.twist)>.46||abs(f.lateral-f.side*this.style.width)>.095)
   if(!free)return
   free.release(this.time,.16);this.settling=true
  }
  if(!free){this.settling=false;return}
  const u=clamp((this.time-free.moveAt)/free.duration),t=ease(u)
  const side=free.side*this.style.width,z0=free.side*.039
  const tx=x+c*side+s*z0,tz=z-s*side+c*z0,ta=a+free.side*.065
  if(u===1){
   free.land(tx,tz,y,ta,this.floorAt)
   if(hypot(tx-free.sx,tz-free.sz)>.19)this.sound(free,.22)
   this.settling=false
  }else{
   free.x=mix(free.sx,tx,t);free.z=mix(free.sz,tz,t)
   free.y=mix(free.sy,y,t)+.048*sin(PI*u)
   free.yaw=free.sa+angle(ta-free.sa)*t;free.pitch=free.sp*(1-t);free.roll=free.sr*(1-t)
   this.mode='brake'
  }
 }
}
