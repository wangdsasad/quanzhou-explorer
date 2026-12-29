import {Group} from 'three'
import type {Bounds} from '../geometry'
import {locate,pose} from '../traffic/routes'
import type {CrowdContext,Person,Place,Point,Walk} from './types'
import type {Walks} from './paths'
import {attraction,period} from '../traffic/destinations'
import {crossingPace} from '../traffic/lights'

const {sin,cos,atan2,abs,min,max,PI}=Math
const budgets:Record<Place,number>={scenic:32,shops:24,city:16,centre:10,town:6,country:3}
const distance=(a:Point,b:Point)=>(a.x-b.x)**2+(a.z-b.z)**2
const approach=(a:number,b:number,step:number)=>a+min(step,max(-step,b-a))
const clamp=(x:number,a:number,b:number)=>max(a,min(b,x))
export function density(place:Place,hour:number,low:boolean){
 const scale=hour<6?.15:hour<9?.8:hour<12?1:hour<14?.75:hour<17?.85:hour<21?1:
  place==='scenic'&&hour<23?.75:.5
 return Math.round(budgets[place]*scale*(low?.5:1))
}

export function crowdFlow(paths:(x:number,z:number)=>Walks,walls:Pick<Bounds,'obstructed'>,random=Math.random){
 const people:Person[]=[],pool:Person[]=[]
 const here=pose(),test=pose()
 let lastX=Infinity,lastZ=Infinity,anchorX=Infinity,anchorZ=Infinity
 let ctx:CrowdContext,routes:Walks,target=0,serial=0,scan=0,radius=75,clearance=0
 let revision:number|undefined
 const visits={home:0,shop:0,station:0,work:0}
 let profiles=0,shops=0
 let moving:Walk[]=[],cross:Walk|undefined,stops:Walk[]=[]
 function remove(i:number){
  const a=people[i],other=people.pop()!
  if(other!==a)people[i]=other
  a.root.visible=false
  pool.push(a)
 }
 function clear(){
  while(people.length)remove(people.length-1)
  lastX=lastZ=anchorX=anchorZ=Infinity
  target=clearance=scan=0
  visits.home=visits.shop=visits.station=visits.work=0
 }
 function safe(x:number,z:number,y:number){
  if(walls.obstructed(x,z,y,.29))return false
  const floor=routes.floor(x,z)
  return floor!==null&&abs(floor-y)<.24
 }
 function point(r:Walk,s:number,offset:number){
  locate(r.path,s,test)
  test.x-=test.dz*offset;test.z+=test.dx*offset
  return test
 }
 function occupied(p:Point){
  if(ctx.parked&&distance(ctx.parked,p)<1.6**2||ctx.car&&distance(ctx.car,p)<3.4**2)return true
  for(const n of ctx.legacy)if(distance(n.position,p)<1.1**2)return true
  for(const n of people)if(distance(n.position,p)<.89**2)return true
  for(const v of ctx.vehicles)if(distance(v,p)<(v.half+.75)**2)return true
  return false
 }
 function style(){
  const n=random(),scenic=routes.place==='scenic',rural=routes.place==='town'||routes.place==='country'
  return n<.30?0:n<.50?1:n<(scenic?.56:rural?.58:.65)?2:n<(scenic?.67:rural?.87:.80)?3:n<.90?4:5
 }
 // A visible destination must be on this pavement or reachable through
 // one already tested corner. Do not infer a shortcut across the road.
 function choose(a:Person,keep=false){
  a.trip=undefined
  if(!a.route.path.foot||!profiles||a.partner||a.act!=='walk')return
  let best=0,direction=a.sign
  function consider(r:Walk,s:number,dir=0,via?:Walk,extra=0,origin=0){
   for(const goal of r.path.goals??[]){
    const d=goal.s-s,walk=abs(d)+extra,sign=origin||Math.sign(d)
    if(walk<4||walk>73||d*dir<0||keep&&sign!==a.sign||goal.id===a.lastStop)continue
    if(people.some(p=>p!==a&&p.trip?.goal.id===goal.id))continue
    const score=attraction(goal.kind,ctx.hour)*(.35+random())/(1+walk*.045)
    if(score>best){a.trip={route:r,goal,via};direction=sign;best=score}
   }
  }
  const r=a.route
  consider(r,a.s)
  for(const b of r.bends??[]){
   const delta=(b.at-a.s)*b.sign
   if(delta<1||delta>48)continue
   const exit=b.route.bends?.find(next=>next.sign===b.dir)
   if(exit)consider(exit.route,exit.s,exit.dir,b.route,delta+b.route.end,b.sign)
  }
  a.sign=direction
 }
 function spawn(route:Walk,s:number,sign:number,offset:number,act:Person['act'],near:number,far:number){
  if(s<route.start||s>route.end)return
  if(route.path.gates?.some(g=>s>=g.enter-.72&&s<=g.leave+.72))return
  if(route.maxPeople!==undefined){
   let remaining=route.maxPeople
   for(const p of people)if(p.route.path===route.path)remaining--
   if(remaining<=0)return
  }
  const p=point(route,s,offset),d=distance(ctx.player,p)
  if(d<near*near||d>far*far||occupied(p)||!safe(p.x,p.z,p.y))return
  const reused=pool.pop()
  const root=reused?.root??new Group()
  root.visible=true
  const a=reused??{} as Person
  const look=style(),base=(look===3?.84:look===2?1.47:1.21)*(.88+.24*random())
  const yaw=atan2(p.dx*sign,p.dz*sign)
  const idle=act!=='walk'&&act!=='pair'
  root.position.set(p.x,p.y,p.z)
  Object.assign(a,{id:++serial,root,position:root.position,level:p.y,style:look,seed:random(),phase:random()*PI*2,
   yaw:act==='shop'?yaw-sign*PI/2:act==='stop'?yaw+PI/2:yaw,speed:idle?0:base,act,dist2:d,
   route,s,sign,base,pace:idle?0:base,offset,side:offset,think:random()*.14,
   timer:idle?6+random()*13:0,wait:0,partner:0,reaction:0,request:undefined,permit:undefined,trip:undefined,lastStop:undefined})
  people.push(a)
  choose(a,!!route.path.gates?.some(g=>abs(g.enter-s)<3||abs(g.leave-s)<3))
  if(!idle)a.yaw=atan2(p.dx*a.sign,p.dz*a.sign)
  return a
 }
 function fill(cold:boolean,count:number){
  if(count<=0)return
  const near=cold?3.4:min(34,radius*.66),end=people.length+count
  // Prefer a handful within conversation distance on a fresh landing.
  // Once moving, repopulate only around the perimeter.
  if(cross&&count>=2&&!people.some(p=>p.route.kind==='crossing')){
   const sign=random()<.5?1:-1
   spawn(cross,sign>0?0:cross.end,sign,0,'walk',near,radius)
  }
  if(stops.length&&count>=2&&period(ctx.hour)!=='night'&&!people.some(a=>a.act==='stop')){
   const n=period(ctx.hour)==='morning'||period(ctx.hour)==='evening'?2:1
   const start=Math.floor(random()*stops.length)
   for(let i=0;i<min(n,stops.length)&&people.length<end;i++){
    const p=stops[(start+i)%stops.length]
    spawn(p,p.end*.5,1,0,'stop',near,radius)
   }
  }
  if(!moving.length)return
  // Start on a pavement, never in a live crossing. On arrival prefer the
  // nearest usable junction, then use ordinary peripheral replenishment.
  if(cold&&people.length<end){
   let best=Infinity,choice:Walk|undefined,at=0,dir=1
   for(const r of moving)for(const g of r.path.gates??[]){
    if(g.kind!=='crossing')continue
    for(const sign of [1,-1]){
     const s=sign>0?g.enter-2.15:g.leave+2.15
     if(s<r.start||s>r.end)continue
     const d=distance(point(r,s,r.offset),ctx.player)
     const score=g.phase!==undefined&&d<36**2?d*.08:d
     if(score<best&&d>=near*near&&d<radius*radius){best=score;choice=r;at=s;dir=sign}
    }
   }
   if(choice)spawn(choice,at,dir,choice.offset,'walk',near,radius)
  }
  const first=people.length,look=ctx.heading
  for(let k=0;k<count*(cold?21:9)+(cold?36:0)&&people.length<end;k++){
   const route=moving[Math.floor(random()*moving.length)]
   let s=route.start+random()*(route.end-route.start)
   const sign=random()<.5?-1:1
   if(cold&&route.path.goals?.length&&k%3===1){
    const sources=route.path.goals
    const source=sources.find(g=>g.kind===(period(ctx.hour)==='morning'?'home':'shop'))??sources[k%sources.length]
    s=source.s
   }
   const offset=route.offset+(random()-.5)*min(.44,route.room*.45)
   const roll=random(),duo=people.length+1<end&&roll<.13
   const act=people.length===first?'walk':duo?(roll<.036?'talk':'pair'):roll<.25?'phone':
    roll<.36&&(!route.path.foot||!profiles&&routes.place==='shops')&&route.kind==='sidewalk'&&routes.place!=='country'?'shop':'walk'
   // At a fresh landing, prefer a few walkers along the street ahead.
   // If the player is facing a wall, fall back to every clear direction.
   if(cold&&look!==undefined&&k<36&&people.length-first<3){
    const p=point(route,s,offset),u=p.x-ctx.player.x,v=p.z-ctx.player.z
    const ahead=u*sin(look)+v*cos(look)
    if(ahead<4||ahead>30||abs(u*cos(look)-v*sin(look))>(ahead+4)*.72)continue
   }
   const far=cold&&people.length-first<min(4,count)&&k<50?30:radius
   const a=spawn(route,s,sign,offset,act,near,far)
   if(!a||a.act!=='pair'&&a.act!=='talk')continue
   const chat=a.act==='talk',wide=route.room>1.4
   const b=spawn(route,s+sign*(chat?1.08:wide?.38:1.18),chat?-sign:sign,
    wide&&!chat?max(.16,offset-.92):route.offset,a.act,near,far)
   if(b){
    a.partner=b.id;b.partner=a.id
    a.base=b.base=min(a.base,b.base);b.timer=a.timer
   }else{a.act='walk';a.timer=0}
  }
 }
 function plan(a:Person){
  const {position:p,route:r,sign}=a
  const {dx,dz}=here
  const near=a.dist2<12*12
  a.think=near?0:a.dist2<30*30?1/15:a.dist2<55*55?1/6:1/3
  let pace=a.base,side=r.offset
  const crossing=r.kind==='crossing'
  if(a.timer>0||a.reaction>0){a.pace=0;return}
  if(a.partner){
   const mate=people.find(n=>n.id===a.partner)
   if(mate&&mate.route===r&&mate.sign===sign&&abs(a.s-mate.s)<5){
    if(r.room>1.4)side=a.id<mate.id?r.offset+.34:r.offset-.55
    if((a.s-mate.s)*sign>1.55)pace*=.62
   }else{a.partner=0;a.act='walk'}
  }
  function avoid(n:Point,width:number,depth:number,priority:boolean){
   const u=n.x-p.x,v=n.z-p.z
   if(abs(u)>depth+2||abs(v)>depth+2)return
   const along=(u*dx+v*dz)*sign,across=v*dx-u*dz
   if(along<-.55||along>depth||abs(across)>width)return
   const base=a.offset+across
   const alt=base+(across<=0?width:-width)
   side=clamp(alt,0,r.room)
   if(abs(side-base)<width*.8)side=base>r.room/2?0:r.room
   if(priority&&along<depth*.74||along<.86&&abs(side-a.offset-across)<width*.68)pace=0
  }
  if(a.dist2<36){
   avoid(ctx.player,ctx.playing?1.65:ctx.ride?1.18:.91,ctx.ride?3.6:1.66,true)
  }
  if(ctx.parked)avoid(ctx.parked,1.15,1.95,true)
  if(ctx.car)avoid(ctx.car,1.64,3.9,true)
  for(const n of ctx.legacy)avoid(n.position,.67,1.18,false)
  for(const n of people){
   if(n===a||n.id===a.partner)continue
   if(n.route.path===r.path&&n.sign!==sign&&abs(n.s-a.s)<2.55&&n.speed>.18){
    // Give oncoming walkers opposite sides of the same pavement. A rider
    // approaching below has priority over this temporary passing space.
    side=clamp(r.offset+(sign>0?.37:-.53),0,r.room)
   }else if(n.id<a.id||n.speed<.18)avoid(n.position,.67,1.12,false)
  }
  const fromKerb=sign>0?a.s:r.end-a.s
  for(const v of ctx.vehicles){
   const u=p.x-v.x,w=p.z-v.z
   if(abs(u)>22||abs(w)>22)continue
   if(crossing&&fromKerb<.65){
    // Test for a gap at each lane, including a vehicle still approaching
    // the crossing. Once committed, finish crossing and let traffic yield.
    const det=dx*v.dz-dz*v.dx
    if(abs(det)>.42){
     const walk=(w*v.dx-u*v.dz)*sign/det
     const car=(w*dx-u*dz)/det
     if(walk>0&&walk<r.end&&car> -v.half&&car<max(v.half+.6,v.speed*2.6)&&
        abs(walk/a.base-car/max(.4,v.speed))<2.2)pace=0
    }
   }else if(!a.permit&&!v.car&&u*u+w*w<28&&abs(u*dz-w*dx)<1.4){
    side=r.room
    if((u*v.dx+w*v.dz)>0&&u*u+w*w<5)pace*=.55
   }
  }
  if(a.trip?.route===r&&abs(a.trip.goal.s-a.s)<2.8)side=r.room
  if(a.request){
   side=a.request.side??r.offset
   if(a.permit===a.request)pace=max(crossingPace(a.request),a.base)
  }
  const to=a.s+sign*max(.34,pace*(a.think+.13))
  const probe=point(r,to,side)
  if(!safe(probe.x,probe.z,probe.y)){
   side=clamp(r.offset-.35,0,r.room)
   const inside=point(r,to,side)
   if(!safe(inside.x,inside.z,inside.y))pace=0
  }
  a.side=side;a.pace=pace
 }
 function tick(dt:number,context:CrowdContext){
  ctx=context
  const {x,z}=ctx.player
  const cold=(x-lastX)**2+(z-lastZ)**2>42**2
  if(cold)clear()
  lastX=x;lastZ=z;clearance=0
  radius=ctx.low?51:75
  if(ctx.revision!==revision||(x-anchorX)**2+(z-anchorZ)**2>26**2){
   revision=ctx.revision
   routes=paths(x,z);anchorX=x;anchorZ=z
   moving=routes.filter(r=>r.kind!=='crossing'&&r.kind!=='stop')
   stops=routes.filter(r=>r.kind==='stop')
   profiles=shops=0
   for(const r of moving)for(const g of r.path.goals??[]){
    profiles++;if(g.kind==='shop')shops++
   }
   cross=routes.find(r=>r.kind==='crossing')
   scan=0
  }
  target=density(routes.place,ctx.hour,ctx.low)
  if(profiles&&period(ctx.hour)==='lunch'&&shops>=2)
   target=min(density(routes.place,17,ctx.low),target+min(3,shops))
  const cap=max(0,target-ctx.legacy.length)
  for(let i=people.length-1;i>=0;i--){
   const a=people[i]
   a.dist2=distance(ctx.player,a.position)
   if(a.dist2>radius*radius||!a.request&&a.wait>10&&a.dist2>18**2)remove(i)
  }
  if(people.length>cap){
   people.sort((a,b)=>a.dist2-b.dist2)
   while(people.length>cap)remove(people.length-1)
  }
  scan-=dt
  if(cold||scan<=0){
   fill(cold,cap-people.length);scan=.43
  }
  for(let i=people.length-1;i>=0;i--){
   const a=people[i],{route:r,position:p}=a
   if(a.timer>0&&(a.timer-=dt)<=0){
    if(a.act==='stop'&&r.kind==='stop'){
     if(a.dist2>18**2){remove(i);continue}
     a.timer=5
    }else{a.act='walk';a.partner=0;a.think=0;choose(a)}
   }
   if(a.reaction>0)a.reaction=max(0,a.reaction-dt)
   locate(r.path,a.s,here)
   const previous=a.request
   if(r.path.gates?.length){
    a.request=undefined
    for(const g of r.path.gates)if(a.sign>0?a.s>=g.enter-1.55&&a.s<=g.leave:a.s>=g.enter&&a.s<=g.leave+1.55){
     a.request=g;break
    }
    if(a.request!==previous){a.permit=undefined;a.think=0}
    // Standalone pedestrian audits have no traffic controller.
    if(!ctx.vehicles.length&&a.request?.phase===undefined)a.permit=a.request
   }
   if((a.think-=dt)<=0)plan(a)
   if(a.request&&a.permit!==a.request){
    const gap=a.sign>0?a.request.enter-a.s:a.s-a.request.leave
    // Keep the waiting position behind the kerb. A turning rider's
    // front wheel must clear the queue before the crossing can open.
    a.pace=min(a.pace,max(0,(gap-.76)*2.6))
    if(gap<.78)a.speed=0
   }
   a.speed=approach(a.speed,a.pace,dt*4.8)
   a.wait=a.speed<.06&&a.timer<=0?a.wait+dt:0
   const next=a.s+a.speed*a.sign*dt
   if(a.trip?.route===r&&!a.request&&abs(a.trip.goal.s-next)<.24){
    const g=a.trip.goal
    visits[g.kind]++;a.lastStop=g.id;a.trip=undefined
    a.act=g.kind==='shop'?'shop':g.kind==='station'?'stop':'phone'
    a.timer=(g.kind==='station'?7:2.1)+random()*3.8
    a.speed=a.pace=0;a.wait=0;a.think=0
    if(a.act==='shop')a.yaw=atan2(-here.dz,here.dx)
    continue
   }
   if(r.bends&&a.speed>0&&!a.permit){
    const turn=r.bends.find(b=>b.sign===a.sign&&(b.at-a.s)*a.sign>=0&&
     (next-b.at)*a.sign>=0&&(!b.optional||(a.trip?a.trip.via===b.route:a.id%4===0)))
    if(turn){
     const {route,s,dir}=turn
     const at=s+dir*abs(next-turn.at),q=point(route,at,route.offset)
     if(safe(q.x,q.z,q.y)){
      a.route=route;a.sign=dir;a.s=at;a.offset=a.side=route.offset
      a.request=undefined;a.think=0;a.wait=0;a.level=q.y
      p.set(q.x,q.y,q.z)
      continue
     }
    }
   }
   if(next<.02&&a.sign<0||next>r.path.length-.02&&a.sign>0||a.wait>2.8&&!a.request&&r.kind!=='crossing'){
    if(a.dist2>26**2){remove(i);continue}
    a.sign*=-1;a.wait=0;a.think=0;a.speed=0;choose(a,true)
    if(r.kind==='crossing')a.timer=3+random()*5
   }else if(a.speed>0||a.offset!==a.side){
    const offset=approach(a.offset,a.side,dt*1.14)
    const q=point(r,next,offset)
    if(!safe(q.x,q.z,q.y)){
     a.speed=0;a.pace=0;a.side=a.offset;a.sign*=-1;a.think=0;choose(a,true)
    }else{
     a.phase+=a.speed*dt*5.1
     a.s=next;a.offset=offset;a.level=q.y;p.set(q.x,q.y,q.z)
     const turn=atan2(q.dx*a.sign,q.dz*a.sign)-a.yaw
     a.yaw+=atan2(sin(turn),cos(turn))*min(1,dt*8)
    }
   }
   if(a.dist2<1.5**2){
    const yaw=ctx.heading??0
    const side=(p.x-x)*cos(yaw)-(p.z-z)*sin(yaw)
    const amount=min(1,(1.5-Math.sqrt(a.dist2))/.75)
    if(amount>abs(clearance))clearance=side<0?-amount:amount
   }
  }
  return people
 }
 return {tick,clear,visits,get target(){return target},get clearance(){return clearance},get place(){return routes?.place}}
}
