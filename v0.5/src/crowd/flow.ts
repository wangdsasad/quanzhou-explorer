import {Group} from 'three'
import type {Bounds} from '../geometry'
import {locate,pose} from '../../../v0.4/src/traffic/routes'
import type {CrowdContext,Person,Place,Point,Walk} from './types'
import type {Walks} from './paths'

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
 function spawn(route:Walk,s:number,sign:number,offset:number,act:Person['act'],near:number,far:number){
  if(s<route.start||s>route.end)return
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
  Object.assign(a,{id:++serial,root,position:root.position,style:look,seed:random(),phase:random()*PI*2,
   yaw:act==='shop'?yaw-sign*PI/2:act==='stop'?yaw+PI/2:yaw,speed:idle?0:base,act,dist2:d,
   route,s,sign,base,pace:idle?0:base,offset,side:offset,think:random()*.14,
   timer:idle?6+random()*13:0,wait:0,partner:0,reaction:0})
  people.push(a)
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
  if(stops.length&&count>=2&&!people.some(a=>a.act==='stop')){
   const p=stops[Math.floor(random()*stops.length)]
   spawn(p,p.end*.5,1,0,'stop',near,radius)
  }
  if(!moving.length)return
  const first=people.length,look=ctx.heading
  for(let k=0;k<count*(cold?21:9)+(cold?36:0)&&people.length<end;k++){
   const route=moving[Math.floor(random()*moving.length)]
   const s=route.start+random()*(route.end-route.start),sign=random()<.5?-1:1
   const offset=route.offset+(random()-.5)*min(.44,route.room*.45)
   const roll=random(),duo=people.length+1<end&&roll<.13
   const act=people.length===first?'walk':duo?(roll<.036?'talk':'pair'):roll<.25?'phone':
    roll<.36&&route.kind==='sidewalk'&&routes.place!=='country'?'shop':'walk'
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
   }else if(!v.car&&u*u+w*w<28&&abs(u*dz-w*dx)<1.4){
    side=r.room
    if((u*v.dx+w*v.dz)>0&&u*u+w*w<5)pace*=.55
   }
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
  if((x-anchorX)**2+(z-anchorZ)**2>26**2){
   routes=paths(x,z);anchorX=x;anchorZ=z
   moving=routes.filter(r=>r.kind!=='crossing'&&r.kind!=='stop')
   stops=routes.filter(r=>r.kind==='stop')
   cross=routes.find(r=>r.kind==='crossing')
   scan=0
  }
  target=density(routes.place,ctx.hour,ctx.low)
  const cap=max(0,target-ctx.legacy.length)
  for(let i=people.length-1;i>=0;i--){
   const a=people[i]
   a.dist2=distance(ctx.player,a.position)
   if(a.dist2>radius*radius||a.wait>10&&a.dist2>18**2)remove(i)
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
    if(a.act==='stop'){
     if(a.dist2>18**2){remove(i);continue}
     a.timer=5
    }else{a.act='walk';a.partner=0;a.think=0}
   }
   if(a.reaction>0)a.reaction=max(0,a.reaction-dt)
   locate(r.path,a.s,here)
   if((a.think-=dt)<=0)plan(a)
   a.speed=approach(a.speed,a.pace,dt*4.8)
   a.wait=a.speed<.06&&a.timer<=0?a.wait+dt:0
   const next=a.s+a.speed*a.sign*dt
   if(next<.02&&a.sign<0||next>r.path.length-.02&&a.sign>0||a.wait>2.8&&r.kind!=='crossing'){
    if(a.dist2>26**2){remove(i);continue}
    a.sign*=-1;a.wait=0;a.think=0;a.speed=0
    if(r.kind==='crossing')a.timer=3+random()*5
   }else if(a.speed>0||a.offset!==a.side){
    const offset=approach(a.offset,a.side,dt*1.14)
    const q=point(r,next,offset)
    if(walls.obstructed(q.x,q.z,q.y,.25)){
     a.speed=0;a.pace=0;a.side=a.offset;a.sign*=-1;a.think=0
    }else{
     a.phase+=a.speed*dt*5.1
     a.s=next;a.offset=offset;p.set(q.x,q.y,q.z)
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
 return {tick,clear,get target(){return target},get clearance(){return clearance},get place(){return routes?.place}}
}
