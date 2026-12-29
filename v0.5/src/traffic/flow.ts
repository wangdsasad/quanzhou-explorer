import {CAR_SHAPES,CAR_PAINTS} from './cars'
import type {Bounds} from '../geometry'
import type {Lane} from './lanes'
import {locate,pose,roadIndex,type Path,type Pose,type Span} from './routes'
import {departures,destination,canLeave} from './departures'
import {period} from './destinations'
import type {Movement} from './junctions'
import type {Person} from '../crowd/types'
import {junctionControl} from './priority'

type Point={x:number,z:number}
export type Obstacle=Point&{a:number,speed?:number}
export type Context={
 player:Point,ride:boolean,car?:Obstacle,parked?:Point,people:readonly {position:Point}[],
 hour:number,low:boolean,town?:boolean,floor?:(x:number,z:number)=>number|null
 walkers?:Person[]
 forward?:Point
}
export type Vehicle=Pose&{
 id:number,path:Path,car:boolean,shape:number,paint:number,base:number,speed:number,goal:number,
 s:number,think:number,offset:number,target:number,wait:number,stop:number,dwell:number,
 lod:number,dist2:number,half:number,width:number,passing:number,yaw:number
 gateIndex:number,permit?:Movement,hold?:Movement,headway:number
 destination:string
}
export const capacity=28
const {sin,cos,abs,hypot,min,max,sqrt}=Math
const towards=(a:number,b:number,by:number)=>a+max(-by,min(by,b-a))
const roll=(rng:()=>number,n:number)=>Math.floor(rng()*n)
export const largeColors=['蓝','紫','绿','红','黄']
// A shuffled deck avoids a long run of identical courier uniforms.
export function fleet(random:()=>number){
 const bag:number[]=[],mix:number[]=[]
 function color(){
  if(!bag.length)for(let i=0;i<largeColors.length;i++)bag.push(i)
  const n=roll(random,bag.length),v=bag[n]
  bag[n]=bag[bag.length-1];bag.pop()
  return v
 }
 let period=-1
 function model(hour:number){
  const meal=(hour>=11&&hour<13.5)||(hour>=17&&hour<20)
  const group=meal?2:hour>=5&&hour<9?1:0
  if(group!==period||!mix.length){
   // Preserve the agreed 15/5/25/20/25/10 mix in ordinary hours, even
   // with a small active pool. Give the first group a courier in view.
   const counts=meal?[5,2,3,3,5,2]:group===1?[3,1,8,3,3,2]:[3,1,5,4,5,2]
   mix.length=0
   counts.forEach((n,i)=>{for(let j=0;j<n;j++)mix.push(i)})
   for(let i=mix.length-1;i>0;i--){
    const j=roll(random,i+1),v=mix[i];mix[i]=mix[j];mix[j]=v
   }
   if(period<0){
    const i=mix.indexOf(1),j=mix.length-1-roll(random,3)
    mix[i]=mix[j];mix[j]=1
   }
   period=group
  }
  return mix.pop()!
 }
 return {model,color}
}

export function trafficFlow(lanes:Lane[],walls:Pick<Bounds,'obstructed'>,random=Math.random){
 const city=roadIndex(lanes),pick=fleet(random)
 let nearby=city,revision=0,joinPending=false,seconds=0
 const arrival=departures(random)
 const trips={continued:0,nearEnds:0,finished:0}
 function cityNear(x:number,z:number){
  const r=city(x,z,92)
  return !!(r.walk.length||r.edge.length||r.car.length)
 }
 function setRoutes(local?:Lane[]){
  nearby=local?roadIndex(local):city
  revision++;joinPending=!!local;scan=0
 }
 const active:Vehicle[]=[],pool:Vehicle[]=[]
 const junctions=junctionControl()
 const p=pose(),ahead=pose()
 let lastX=Infinity,lastZ=Infinity,scan=0,serial=0,previousCap=0
 let cx=0,cz=0,radius=0
 let frame:Context
 function dist2(x:number,z:number){return (x-cx)**2+(z-cz)**2}
 function remove(i:number){
  const a=active[i],other=active.pop()!
  if(a!==other)active[i]=other
  pool.push(a)
 }
 function clear(){
  while(active.length)remove(active.length-1)
  junctions.clear()
  arrival.reset()
  trips.continued=trips.nearEnds=trips.finished=0
  lastX=lastZ=Infinity
 }
 function occupied(x:number,z:number,margin:number){
  if(dist2(x,z)<(margin+3.5)**2)return true
  const {car,parked,people}=frame
  if(car&&(x-car.x)**2+(z-car.z)**2<(margin+3.5)**2)return true
  if(parked&&(x-parked.x)**2+(z-parked.z)**2<(margin+1.6)**2)return true
  for(const n of people)if((x-n.position.x)**2+(z-n.position.z)**2<(margin+1.2)**2)return true
  return false
 }
 function budget(){
  const deep=frame.hour<5||frame.hour>=23
  if(frame.town)return frame.low?(deep?3:4):(deep?4:7)
  return frame.low?(deep?5:8):(deep?8:capacity/2)
 }
 function resume(spans:Span[],a:Vehicle){
  if(!a.path.trip||a.permit||a.hold||a.path.length-a.s>138)return
  const current=a.path.trip.sections.find(q=>a.s>=q.from&&a.s<=q.to)
  if(!current||current.to-a.s<8)return
  const exit=a.path.gates?.[a.gateIndex]?.exit
  let best=.56**2,path:Path|undefined,station=0
  for(const s of spans){
   const q=s.path
   if(q.road!==current.road||q.slot!==current.slot||q.sourceSide!==current.side||
    exit!==undefined&&q.gates?.[0]?.exit!==exit||(s.x-a.x)**2+(s.z-a.z)**2>105)continue
   for(let j=1;j<q.points.length&&q.at[j-1]<s.end;j++){
    if(q.at[j]<s.start)continue
    const [x,z]=q.points[j-1],u=q.points[j][0]-x,v=q.points[j][1]-z
    if(u*a.dx+v*a.dz<.985*(q.at[j]-q.at[j-1]))continue
    const t=max(0,min(1,((a.x-x)*u+(a.z-z)*v)/(u*u+v*v||1)))
    const d=(x+u*t-a.x)**2+(z+v*t-a.z)**2,at=q.at[j-1]+t*(q.at[j]-q.at[j-1])
    if(d>=best||q.length-at<=a.path.length-a.s+1||at>(q.spawnUntil??q.length)-8)continue
    best=d;path=q;station=at
   }
  }
  if(!path)return
  a.path=path;a.s=station;a.gateIndex=0;a.think=0;a.headway=Infinity
  trips.continued++
 }
 function fill(cold:boolean){
  const routes=nearby(cx,cz,radius)
  const pairs=budget()
  if(joinPending){
   for(const a of active)resume(a.car?routes.car:routes.edge,a)
   joinPending=false
  }
  const demand=frame.town?arrival.sample(cx,cz,frame.hour,frame.low,revision,routes.car,routes.edge):undefined
  // No motor traffic on the pedestrian stretch of West Street. Keep its
  // local riders sparse where the entire car network is out of range.
  const time=period(frame.hour),shift=time==='morning'?2:time==='lunch'||time==='dinner'?-2:0
  const quota=demand?.cars??min(pairs+shift,routes.car.length*2)
  const bikes=demand?.riders??(quota?min(2*pairs-quota,pairs-shift):min(5,pairs))
  const onWalk=frame.town||!routes.walk.length?0:routes.edge.length?Math.round(bikes*(cz< -570?.79:.70)):bikes
  const want={car:quota,walk:onWalk,edge:bikes-onWalk}
  for(const a of active)want[a.path.kind]--
  let remaining=want.walk+want.edge
  function spawn(kind:Lane['kind'],first:boolean,choices=routes[kind],weight=0){
   const car=kind==='car',half=car?2.28:1,width=car?.96:.4
   if(!choices.length||active.length>=capacity||active.length>=pairs*2)return false
   // Give incoming paths preference when recycling, but retain a continuous
   // stream at endpoints close to the player. Never repopulate in their face.
   for(let attempt=0;attempt<(frame.town?18:92);attempt++){
    let i=0
    if(weight){
     let value=random()*weight
     while(i<choices.length-1&&(value-=choices[i].weight!)>0)i++
    }else i=roll(random,choices.length)
    const {path,start,end}=choices[i]
    const s=start+random()*(end-start)
    if(s<half||path.length-s<half+4)continue
    // The long urban routes also have valid spans beyond a junction.
    // Never count a newly spawned vehicle as having crossed it.
    let gateIndex=0
    const gates=path.gates
    if(gates?.length){
     while(gateIndex<gates.length&&s-half>gates[gateIndex].leave+2)gateIndex++
     if(gateIndex<gates.length&&gates[gateIndex].enter-s<half+3.6)continue
    }
    locate(path,s,p)
    const d2=dist2(p.x,p.z)
    if(d2>radius*radius)continue
    if(first&&attempt<(frame.town?6:24)&&d2>48*48)continue
    if(path.trip){
     if(!canLeave(path,cx,cz,radius))continue
     if(!cold&&attempt<11&&frame.forward&&
      (p.x-cx)*frame.forward.x+(p.z-cz)*frame.forward.z>Math.sqrt(d2)*.58)continue
    }
    if(!cold){
     const inbound=(cx-p.x)*p.dx+(cz-p.z)*p.dz
     if(d2<(radius*(attempt<(frame.town?9:58)?.76:.62))**2&&(s>12||d2<34*34))continue
     if(inbound<0&&attempt<(frame.town?13:65))continue
    }
    if(occupied(p.x,p.z,half)||walls.obstructed(p.x,p.z,p.y,width))continue
    let blocked=false
    for(const other of active){
     const following=other.path===path||frame.town&&other.path.kind===kind&&p.dx*other.dx+p.dz*other.dz>.95
     const gap=following?(car?11:6):other.half+half+.65
     if((other.x-p.x)**2+(other.z-p.z)**2<gap*gap){blocked=true;break}
    }
    if(blocked)continue
    const shape=car?roll(random,CAR_SHAPES):pick.model(frame.hour)
    const paint=car?roll(random,CAR_PAINTS):shape===1?pick.color():0
    const base=path.speed*(.88+.21*random())
    const a=pool.pop()??{} as Vehicle
    let stop=Infinity
    if(path.park&&!car&&shape<2&&random()<.4){
     const at=s+10+random()*35
     locate(path,at,ahead)
     if(at<path.length-8&&hypot(ahead.x,ahead.z)>35&&hypot(ahead.x+720,ahead.z+125)>24)stop=at
    }
    Object.assign(a,p,{id:++serial,path,car,shape,paint,base,speed:base,goal:base,yaw:Math.atan2(p.dx,p.dz),
     s,think:0,offset:0,target:0,wait:0,stop,dwell:0,lod:-1,dist2:d2,half,width,passing:0,
     gateIndex,permit:undefined,hold:undefined,headway:Infinity,
     destination:path.trip?destination(path.trip,frame.hour,car):'local'})
    active.push(a)
    return true
   }
   return false
  }
  if(demand){
   for(const k of ['car','edge'] as const)
    arrival.emit(k,cold,want[k],(options,weight,first)=>spawn(k,first,options,weight))
   return
  }
  for(const kind of ['car','walk','edge'] as const){
   // Short sidewalk fragments may not have room for all the riders.
   const count=frame.town&&kind==='edge'?remaining:want[kind]
   for(let i=0;i<count;i++){
    if(kind!=='car'&&remaining<=0)break
    if(!spawn(kind,cold&&i<min(want[kind],kind==='edge'?1:3)))break
    if(kind!=='car')remaining--
   }
  }
 }
 // Nearby decisions use forward distance and an oriented lateral clearance.
 // No per-vehicle raycasting, physics bodies or full-world pathfinding.
 function plan(a:Vehicle){
  const {x,z,dx,dz,half,width,car,path}=a
  const walk=path.kind==='walk'
  const braking=car?4.6:3.1
  let goal=a.base,lateral=a.s<a.passing?a.target:0,limit=Infinity
  const close=a.dist2<45*45
  a.headway=Infinity
  const look=car?20:10
  if(x*x+z*z<26*26)goal=min(goal,car?5.6:walk?2.3:3.6)
  locate(path,a.s+(car?7:3.5),ahead)
  if(ahead.dx*dx+ahead.dz*dz<.86)goal=min(goal,car?4.6:2.4)
  function slow(gap:number,speed=0){
   limit=min(limit,max(0,gap))
   goal=min(goal,sqrt(max(0,2*braking*(gap-.24))+speed*speed),max(0,gap*1.6+speed))
  }
  // An overtaking rider may ease around a standing pedestrian only if the
  // swept strip is clear. Otherwise wait, particularly at shops and stops.
  function yieldTo(point:Point,r:number,length=r,angle?:number){
   const u=point.x-x,v=point.z-z
   if(abs(u)>look+3||abs(v)>look+3)return
   const side=v*dx-u*dz,front=u*dx+v*dz
   let extra=r,reach=length
   if(angle!==undefined){
    const c=abs(sin(angle)*dx+cos(angle)*dz),s=abs(sin(angle)*dz-cos(angle)*dx)
    extra=r*c+length*s;reach=length*c+r*s
   }
   const space=width+extra+.23
   if(front< -half-reach||front>look+reach||abs(side)>space+.32)return
   if(abs(side)>space){if(front>0)goal=min(goal,car?4:2);return}
   if(front<=0)return
   const gap=front-half-reach
   if(a.s>=a.passing&&gap<5&&a.wait>(car?1.35:.55)){
    const extent=car?2.36:1.27
    const base=side+a.offset,delta=(base>=0?-1:1)*(space+.14)
    for(const shift of [base+delta,base-delta]){
     if(abs(shift)>extent||!freeOffset(a,shift,front+reach+half+1))continue
     lateral=shift;a.passing=a.s+front+reach+half+.65
     break
    }
   }
   slow(gap-.32)
  }
  if(close){
   const driver=frame.car
   if(driver){
    yieldTo(driver,.95,2.32,driver.a)
    // Make room for a faster player approaching from behind. Never steer
    // the player's car or add moving obstacles to the static world grid.
    if(!walk&&a.s>=a.passing&&(driver.speed??0)>a.speed+1){
     const u=driver.x-x,v=driver.z-z,front=u*dx+v*dz,side=v*dx-u*dz
     const alignment=dx*sin(driver.a)+dz*cos(driver.a)
     const closing=(driver.speed??0)*alignment-a.speed
     if(alignment>.93&&closing>1&&front<0&&-front<5+closing*2.3&&abs(side)<width+1.03){
      const shift=side+a.offset+(side>0?-1:1)*(width+1.17)
      if(abs(shift)<2.28&&freeOffset(a,shift,9)){
       lateral=shift
       a.passing=a.s+min(29,max(8,a.speed*(-front+5)/closing))
      }
     }
    }
   }
   yieldTo(frame.player,frame.ride?.61:.45,frame.ride?1:.45)
   if(frame.parked)yieldTo(frame.parked,.65,1)
  }
  if(a.dist2<90*90)for(const walker of frame.people)yieldTo(walker.position,.4)
  for(const other of active){
   if(other===a)continue
   const u=other.x-x,v=other.z-z
   if(abs(u)>look||abs(v)>look)continue
   const f=u*dx+v*dz,b=v*dx-u*dz
   if(f<0)continue
   // Different turn choices can share the same approach. Remember the
   // leader's rear bumper between throttled planning ticks, even at 8 Hz.
   if(path.road!==undefined&&abs(b)<width+other.width+.08&&dx*other.dx+dz*other.dz>.97)
    a.headway=min(a.headway,a.s+max(0,f-half-other.half-.18))
   if(other.path===path){
    if(other.s<=a.s)continue
    if(abs(b)<width+other.width+.25||f>5)slow(other.s-a.s-half-other.half-(car?1.55:.72),other.speed)
    continue
   }
   const dot=dx*other.dx+dz*other.dz,cross=dx*other.dz-dz*other.dx
   if(a.permit&&other.hold?.zone===a.permit.zone&&dot<.84)continue
   const gap=f-half-abs(dot)*other.half-abs(cross)*other.width
   const crossWidth=width+abs(dot)*other.width+abs(cross)*other.half+.14
   if(abs(b)<crossWidth&&dot>-.65)slow(gap-.45,max(0,dot)*other.speed)
   else if(abs(cross)>.3&&b*cross<0&&!a.permit){
    const toThere=-b/cross,toHere=f+toThere*dot
    if(toHere>0&&toThere<look&&toHere<look&&other.speed>.3){
     const t1=toHere/max(.5,a.speed),t2=toThere/other.speed
     if(abs(t1-t2)<1.55&&(t1>t2+.08||abs(t1-t2)<=.08&&a.id>other.id))slow(toHere-half-other.width-.8)
    }
   }
  }
  if(a.stop-a.s<6){
   if(a.dwell<=0&&a.stop-a.s<.25)a.dwell=2+random()*3
   if(freeOffset(a,.78))lateral=.78
   slow(a.stop-a.s)
  }
  if(a.s<a.passing)goal=min(goal,car?3.5:1.65)
  if(!car&&a.offset!==0&&!lateral&&a.wait===0&&a.speed>0){
   for(const n of frame.people){
    const u=n.position.x-x,v=n.position.z-z
    if(u*u+v*v<3.5)lateral=a.offset
   }
  }
  a.target=lateral
  a.goal=goal
  a.think=close?.1:a.dist2<80*80?.2:.35
  if(limit<.25)a.speed=0
 }
 function freeOffset(a:Vehicle,value:number,range=3){
  // Procedural tracks already exhaust the safe lateral envelope. In a
  // queue, wait instead of mounting the kerb or crossing a divider.
  if(a.path.road!==undefined)return false
  const {dx,dz}=a
  for(let i=0;i<=range;i+=.85){
   const x=a.x+dx*i-dz*(value-a.offset),z=a.z+dz*i+dx*(value-a.offset)
   if(walls.obstructed(x,z,a.y,a.width+.05)||frame.town&&frame.floor&&frame.floor(x,z)!==0)return false
   for(const n of frame.people)if((n.position.x-x)**2+(n.position.z-z)**2<(a.width+.42)**2)return false
   for(const b of active)if(a!==b&&(b.x-x)**2+(b.z-z)**2<(b.half+.55)**2)return false
  }
  return true
 }
 function tick(dt:number,context:Context){
  frame=context
  cx=frame.player.x;cz=frame.player.z
  radius=frame.town?(frame.low?72:96):(frame.low?94:132)
  const cold=dist2(lastX,lastZ)>48*48
  if(cold)clear()
  lastX=cx;lastZ=cz
  arrival.tick(dt)
  scan-=dt
  const cap=budget()
  if(cold||scan<=0||cap!==previousCap){
   previousCap=cap
   // Trim distant vehicles first on a town density change. Ordinary scans
   // keep the pool unsorted and preserve nearby vehicles.
   if(active.length>cap*2)active.sort((a,b)=>dist2(a.x,a.z)-dist2(b.x,b.z))
   for(let i=active.length-1;i>=0;i--){
    const a=active[i],d=dist2(a.x,a.z)
    const surplus=active.length>cap*2
    if(d>(radius+8)**2||surplus&&!a.permit||d>52*52&&a.wait>10&&!a.hold&&!a.permit)remove(i)
   }
   fill(cold)
   scan=.32
  }
  let ended=false
  seconds+=dt
  junctions.step(active,frame.walkers??[],frame,seconds)
  for(let i=active.length-1;i>=0;i--){
   const a=active[i]
   a.dist2=dist2(a.x,a.z)
   if((a.think-=dt)<=0||a.s+a.speed*dt>=a.headway)plan(a)
   if(a.hold){
    const gap=max(0,a.hold.enter-a.half-a.s-.14)
    a.goal=min(a.goal,sqrt((a.car?8.4:5.8)*gap),gap*2.55)
   }
   if(a.permit&&a.permit.kind!=='straight')a.goal=min(a.goal,a.car?4.1:2.75)
   if(a.dwell>0&&(a.dwell-=dt)<=0){a.stop=Infinity;a.think=0}
   a.wait=a.speed<.22?a.wait+dt:0
   const rate=a.goal<a.speed?(a.car?7:4.8):(a.car?2.25:1.55)
   a.speed=towards(a.speed,a.goal,dt*rate)
   if(dt>0&&a.s+a.speed*dt>a.headway)a.speed=max(0,(a.headway-a.s)/dt)
   if(a.hold&&dt>0)a.speed=min(a.speed,max(0,(a.hold.enter-a.half-a.s-.06)/dt))
   a.s+=a.speed*dt
   if(a.s>a.path.length-a.half){
    if(a.path.trip){trips.finished++;if(a.dist2<13**2)trips.nearEnds++}
    remove(i);ended=true;continue
   }
   const previous=a.offset
   a.offset=towards(a.offset,a.target,dt*(a.car?1.55:1.1))
   locate(a.path,a.s,a)
   a.x-=a.dz*a.offset;a.z+=a.dx*a.offset
   const steer=dt>0?max(-.21,min(.21,(a.offset-previous)/(dt*max(a.speed,3)))):0
   const turn=Math.atan2(a.dx,a.dz)-steer-a.yaw
   a.yaw+=Math.atan2(sin(turn),cos(turn))*min(1,dt*10)
  }
  if(ended&&!frame.town)fill(false)
  return active
 }
 // The crowd reads only the current neighbourhood. It must not retain the
 // mutable span lists, which the next vehicle query will reuse.
 function streets(x:number,z:number){return nearby(x,z,92)}
 return {tick,clear,active,cityNear,setRoutes,streets,totals:junctions.totals,trips,demand:arrival.metrics,
  get seconds(){return seconds}}
}
