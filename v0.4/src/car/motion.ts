const {max,min,abs,atan,cos,sin,tan,sign,hypot}=Math
const clamp=(n:number,m:number,M:number)=>max(m,min(M,n))
const to=(x:number,y:number,d:number)=>x+clamp(y-x,-d,d)
export const wheelbase=2.67, rearOffset=1.285, lock=38*Math.PI/180
export const cruiseKmh=60,boostKmh=100,reverseKmh=22
const turnIn=10,centre=40
const rack=(u:number)=>u*(.78+.22*abs(u))
export type Pose={x:number,z:number,a:number}
export interface Contact {
 test(x:number,z:number,a:number,pad?:number):string
 normal:{x:number,z:number}
}
export interface Controls {w:boolean,s:boolean,turn:number,slow:boolean,fast:boolean,stop:boolean}
export const idle=():Controls=>({w:false,s:false,turn:0,slow:false,fast:false,stop:false})

// Signed motion at the rear axle. Model origin is midway between bumpers.
// Midpoint integration keeps forward and reverse manoeuvres reciprocal.
export function advance(p:Pose,d:number,k:number,out:Pose,offset=rearOffset){
 const a=p.a+k*d,mid=(a+p.a)*.5
 // The parking probes cover much longer arcs than a tick.
 const chord=abs(k*d)<.01?d:2*sin(k*d*.5)/k
 out.x=p.x+sin(mid)*chord+offset*(sin(a)-sin(p.a))
 out.z=p.z+cos(mid)*chord+offset*(cos(a)-cos(p.a))
 out.a=a
 return out
}

type Setup={front:number,rear:number,lock:number,acceleration:number}
export class SedanMotion {
 // Legacy test drives use the original dimensions and power curve.
 private readonly setup?:Setup
 constructor(setup?:Setup){this.setup=setup}
 x=0;z=0;a=0
 speed=0;steer=0;throttle=0;accel=0;lateral=0
 reverse=false;brake=false;slow=false;parking=false
 jam='';blocked=false;travel=0
 private input=0
 private pressure=0
 private gentle=false
 private last=0
 private proposal:Pose={x:0,z:0,a:0}
 place(p:Pose){
  this.halt()
  this.x=p.x;this.z=p.z;this.a=p.a;this.reverse=false;this.travel=0
 }
 halt(){
  this.speed=this.accel=this.lateral=this.input=this.steer=this.throttle=this.pressure=this.last=0
  this.gentle=this.slow=this.brake=this.parking=this.blocked=false
  this.jam=''
 }
 release(dir:number){
  if(dir===this.last)this.last=0
 }
 get gear(){return this.reverse?'R':'D'}
 step(dt:number,c:Controls,world:Contact){
  const both=c.w&&c.s,dir=both?0:c.w?1:c.s?-1:0
  const v=this.speed,q=abs(v),kmh=q*3.6
  // The opposite pedal brakes through zero. On the next simulation tick
  // the same held key already drives in the requested direction.
  const changing=v*dir<0
  const braking=both||c.stop||this.parking||changing
  // Releasing Z a little before the pedal must not launch the car.
  if(c.slow)this.gentle=true
  else if(!dir&&q===0||dir&&this.last!==dir)this.gentle=false
  this.last=dir
  this.slow=this.gentle
  if(!braking&&dir&&q===0)this.reverse=dir<0
  const limit=this.gentle?1:(this.reverse?reverseKmh:c.fast?boostKmh:cruiseKmh)/3.6
  const powered=!braking&&!!dir&&q<limit-.0001
  this.throttle=powered?(this.gentle?min(1,this.throttle+dt/.06):this.reverse?1:min(1,max(.4,this.throttle)+dt/.072)):0
  const quick=changing&&kmh<19
  this.pressure=braking?(quick?1:min(1,this.pressure+dt/(c.stop?.05:.10))):0
  let next=q
  const roll=.5+q*.025
  const extra=max(0,kmh-30)
  if(braking)next=max(0,q-dt*this.pressure*(quick?13:c.stop?9+.14*extra:6.6+.09*extra))
  else if(powered){
   const power=this.gentle?1.8:this.reverse?8:kmh<30?5.7:kmh<60?4.7:kmh<85?3.9:3.3
   const response=this.gentle||this.reverse?1:this.setup?.acceleration??1
   next=min(limit,q+dt*power*response*this.throttle)
  }else if(!dir||q>limit){
   const drag=this.gentle?(q>1?5:2):this.reverse?7.5:kmh>cruiseKmh+.001?3.3:roll
   next=max(dir?limit:0,q-drag*dt)
  }
  if((!dir||braking)&&next<.035)next=0
  this.brake=braking||(q-next)>dt*1.3
  this.speed=(this.reverse?-1:1)*next
  // Opposite input takes effect on the very first tick, including the
  // midpoint used for travel. Never spend a short tap unwinding old lock.
  const precise=this.gentle||this.reverse
  const was=c.turn&&c.turn*this.input<=0?c.turn*(precise?0:.15):this.input
  this.input=to(was,c.turn,dt*(c.turn?precise?7.5:turnIn:precise?15:centre))
  if(abs(this.input-c.turn)<1e-6)this.input=c.turn
  const yawRate=1.48/(1+.007*kmh)
  const span=this.setup?this.setup.front-this.setup.rear:wheelbase
  const fullLock=this.setup?this.setup.lock*Math.PI/180:lock
  const delta=min(precise?33*Math.PI/180:fullLock,atan(yawRate*span/max(.01,q)))
  this.steer=delta*rack(this.input)
  const curve=tan(delta*rack((this.input+was)*.5))/span
  this.lateral=v*v*curve
  this.accel=clamp((this.speed-v)/dt,-19,19)
  const d=(v+this.speed)*.5*dt
  if(!d){
   if(!dir)this.jam=''
   this.blocked=!!this.jam
   return
  }
  const p=advance(this,d,curve,this.proposal,this.setup?-this.setup.rear:rearOffset)
  const hit=world.test(p.x,p.z,p.a)
  if(hit){
   // At a shallow angle, keep only motion along the wall. Never push
   // sideways on the spot or rotate the body through a blocked corner.
   const nx=world.normal.x,nz=world.normal.z
   const dx=p.x-this.x,dz=p.z-this.z,dot=nx*dx+nz*dz
   const along=sign(d)*(sin(this.a)*nx+cos(this.a)*nz)
   const away=curve*(cos(this.a)*nx-sin(this.a)*nz)>0
   const glancing=(nx||nz)&&(abs(along)<.45||away&&along>-.95)
   // Let the overhanging corner clear the kerb while steering away.
   // Limit correction to the travel into the wall plus the corner sweep.
   const nudge=max(0,-dot)+(away?2.5*abs(p.a-this.a):0)
   p.x+=nudge*nx;p.z+=nudge*nz
   if(!glancing||world.test(p.x,p.z,p.a)){
    this.speed=this.lateral=this.throttle=0
    this.accel=clamp(-v/dt,-8,8);this.jam=hit;this.blocked=this.brake=true
    return
   }
   this.speed=sign(this.speed)*min(away?9:2.4,abs(this.speed))
  }
  this.travel+=hypot(p.x-this.x,p.z-this.z)
  this.x=p.x;this.z=p.z;this.a=p.a
  this.jam='';this.blocked=false
 }
}
