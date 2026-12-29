import {trialAssistance} from '../car/assistance'
import type {makeFootsteps} from '../footsteps'
import type {Avatar} from '../avatar'
import type * as T from 'three'
import type {Bounds,Region} from '../geometry'
import {trialSites} from '../car/trial'
import {ChaseCamera} from '../car/camera'
import {SedanMotion,type Pose} from '../car/motion'
import {createContact} from './vehicles/contact'
import {carSpec,type CarSpec} from './garage'
import {cockpit} from './vehicles/cockpit'
import {bikeRack,roadCar} from './vehicles/models'

const {sin,cos,abs,atan2}=Math
type Landing=Pose&{y:number}
type Host={
 scene:T.Scene,cam:T.PerspectiveCamera,bike:T.Group,walls:Bounds
 steps:ReturnType<typeof makeFootsteps>,bump:(car:SedanMotion)=>boolean,isWet:()=>boolean
 groundAt:(x:number,z:number)=>number|null,data:Region
 region:{bounds:number[],cameraWall:(x:number,z:number,y:number)=>boolean}
 notify:(message:string)=>void,onExit:()=>void,onSites:()=>void,getHour?:()=>number
 owns:(id:string)=>boolean,character:()=>{avatar:Avatar,head:T.Object3D}
}

export function createVehicles({scene,cam,bike,walls,steps,bump,isWet,groundAt,data,region,notify,onExit,onSites,getHour,owns,character}:Host){
 const rack=bikeRack(bike)
 let spec:CarSpec=carSpec('s1')!,car=new SedanMotion(spec)
 const contact=createContact(walls,groundAt,region.bounds,data,()=>spec)
 const assist=trialAssistance(steps,contact,bump)
 const garage=new Map<string,ReturnType<typeof roadCar>>()
 let trialIndex=-1,roofClosed=false
 const chase=new ChaseCamera(cam,walls,region.cameraWall)
 let model:ReturnType<typeof roadCar>|undefined,hud:ReturnType<typeof cockpit>|undefined
 let active=false,fov=cam.fov,y=0,spin=0,pendingExit=false

 function blocks(x:number,z:number,r=.31){
  if(!model||active)return false
  const dx=x-car.x,dz=z-car.z,c=cos(car.a),s=sin(car.a)
  return abs(dx*c-dz*s)<spec.halfWidth+r&&abs(dx*s+dz*c)<spec.halfLength+r
 }
 function canWalk(x:number,z:number,h:number){
  const [minX,minZ,maxX,maxZ]=region.bounds
  if(x<minX||x>maxX||z<minZ||z>maxZ||walls.obstructed(x,z,0,.34)||region.cameraWall(x,z,.4))return false
  const level=groundAt(x,z)
  return level!==null&&abs(level-h)<.34
 }
 function near(x:number,z:number){
  if(!model||active)return false
  const dx=x-car.x,dz=z-car.z,c=cos(car.a),s=sin(car.a)
  const side=dx*c-dz*s,along=dx*s+dz*c
  if(abs(side)>2.4||abs(along)>spec.halfLength-.16)return false
  // Check the short path to the door so a wall cannot be bypassed by boarding.
  for(let d=abs(side);d>spec.halfWidth;d-=.2){
   const t=Math.sign(side)*d
   if(!canWalk(car.x+t*c+along*s,car.z-t*s+along*c,y))return false
  }
  return true
 }
 function dismount(p:Landing):Landing|null{
  const c=cos(p.a),s=sin(p.a)
  for(const side of [1,-1])for(const along of [.18,-.68,1.1,-1.35]){
   const x=p.x+along*s,z=p.z+along*c,dx=side*c,dz=-side*s
   if(!canWalk(x+1.12*dx,z+1.12*dz,p.y)||!canWalk(x+1.48*dx,z+1.48*dz,p.y))continue
   const px=x+1.48*dx,pz=z+1.48*dz
   return {x:px,z:pz,a:p.a,y:contact.ground(px,pz)}
  }
  return null
 }
 function sync(){
  if(!model)return
  const {x,z,a}=car,c=cos(a),s=sin(a)
  const {track,front,rear}=spec
  function height(side:number,along:number){
   return contact.ground(x+side*c+along*s,z-side*s+along*c)
  }
  const fl=height(track,front),fr=height(-track,front),rl=height(track,rear),rr=height(-track,rear)
  const pitch=-atan2(fl+fr-rl-rr,2*(front-rear))
  const roll=atan2(fl+rl-fr-rr,4*track)
  model.root.position.set(x,(fl+fr+rl+rr)/4+.025,z)
  model.root.rotation.set(pitch,a,roll,'YXZ')
  model.driver.visible=active
  for(const wheel of model.wheels){
   wheel.rotation.y=wheel.position.z>0?car.steer:0
   wheel.children[0].rotation.x=spin
  }
  const hour=getHour?.()??12
  model.beam.visible=active&&(hour>=18||hour<6)
  model.lamps(model.beam.visible||car.brake)
 }
 // A loan uses its own vehicle instance and never touches the purchase ledger.
 // Validate the body, wheels and exit before replacing a parked or active car.
 function place(next:CarSpec,site:Pose,index=-1):Landing|null{
  const {x,z,a}=site
  if(contact.test(x,z,a,.08,next))return null
  const p={x,z,a,y:contact.ground(x,z)}
  if(!dismount(p))return null
  const key=index>=0?'trial':next.id
  if(!garage.has(key))garage.set(key,roadCar(next))
  leave()
  model?.root.removeFromParent()
  model=garage.get(key)!
  assist.reset();trialIndex=index
  spec=next;car=new SedanMotion(spec)
  scene.add(model.root)
  roofClosed=false;model.setRoof?.(false)
  car.place(p)
  y=p.y;spin=0
  sync()
  return p
 }
 function summon(id:string):Landing|null{
  const next=carSpec(id)
  if(active||!next||!owns(id))return null
  for(const offset of [0,6,12,-6,18]){
   const bay=place(next,{x:45+offset,z:11.62+offset*9.21/42.28,a:atan2(-42.28,-9.21)})
   if(bay)return bay
  }
  notify('东街车位暂不可用，车辆已保存在背包，可稍后免费提车')
  return null
 }
 function trial(index:number){
  const site=trialSites[index]
  if(!site||active&&trialIndex<0)return null
  return place(carSpec('s1')!,site,index)
 }
 function resumeTrial(){
  if(active||trialIndex<0||contact.test(car.x,car.z,car.a))return null
  return {x:car.x,z:car.z,a:car.a,y}
 }
 function recover(){
  if(!active||trialIndex<0)return false
  const p=assist.recover(car)
  if(!p)return false
  car.place(p);chase.reset();y=contact.ground(p.x,p.z);sync()
  return true
 }
 function returnTrial(){
  if(active||trialIndex<0)return
  model?.root.removeFromParent()
  model=undefined;trialIndex=-1;assist.reset()
  notify('试驾车已归还')
 }
 function toggleRoof(){
  if(!active||!model?.setRoof)return
  if(Math.abs(car.speed)>.02){notify('停稳后再开合车篷');return}
  roofClosed=!roofClosed;model.setRoof(roofClosed)
  hud?.roof(roofClosed)
  notify(roofClosed?'已合上软顶':'已打开软顶')
 }
 function enter(){
  if(active||!model||(trialIndex<0&&!owns(spec.id))||contact.test(car.x,car.z,car.a))return false
  const {avatar,head}=character()
  model.sit(avatar,head)
  fov=cam.fov
  active=true
  car.halt()
  chase.reset()
  hud??=cockpit(onExit,toggleRoof,onSites)
  hud.show(true,trialIndex>=0?'免费试驾':spec.name,!!model.setRoof,trialIndex>=0)
  hud.roof(roofClosed)
  hud.update(car)
  sync()
  return true
 }
 function leave(){
  if(!active)return
  active=pendingExit=false;assist.pause()
  car.halt()
  hud!.show(false)
  cam.fov=fov;cam.updateProjectionMatrix()
  sync()
 }
 function exit():Landing|null{
  if(!active)return null
  if(car.speed!==0){
   car.parking=!car.parking
   return null
  }
  car.parking=false
  const p=dismount({x:car.x,z:car.z,a:car.a,y})
  if(!p){notify('两侧空间不足，请挪车后再下车');return null}
  leave()
  return p
 }
 function pause(){
  if(!active)return
  car.halt()
  pendingExit=false;assist.pause()
  hud!.clear()
 }
 window.addEventListener('blur',pause)
 function step(dt:number,keys:ReadonlySet<string>){
  if(!active||pendingExit||dt<=0)return
  const pressed=(code:string)=>keys.has(code)||hud!.pressed(code)
  const left=pressed('KeyA')||pressed('ArrowLeft'),right=pressed('KeyD')||pressed('ArrowRight')
  const controls={
   w:pressed('KeyW')||pressed('ArrowUp'),s:pressed('KeyS')||pressed('ArrowDown'),
   turn:Number(left)-Number(right),
   stop:pressed('Space'),slow:pressed('KeyZ'),fast:pressed('ShiftLeft')||pressed('ShiftRight')
  }
  const ticks=Math.ceil(dt*120)
  for(let n=0;n<ticks;n++){
   const prev=car.travel
   if(trialIndex>=0)assist.step(car,dt/ticks,controls,left&&right)
   else car.step(dt/ticks,controls,contact)
   if(car.travel!==prev){
    spin+=(car.reverse?-1:1)*(car.travel-prev)/spec.radius
    y=contact.ground(car.x,car.z)
   }
   if(car.parking&&car.speed===0){
    pendingExit=true
    // Finish writing this frame's host position before the dismount spawn.
    queueMicrotask(()=>{
     if(!pendingExit)return
     pendingExit=false
     onExit()
    })
    break
   }
  }
 }
 function camera(dt:number,yaw:number,manual=false){
  if(!active)return yaw
  sync()
  if(trialIndex>=0)assist.render(car,spec,isWet(),dt)
  hud!.update(car,assist.gap)
  return chase.follow(car,y,yaw,dt,manual)
 }
 return {
  clearDrivers(){for(const entry of garage.values())entry.clearDriver()},
  equip:(id:string)=>!active&&rack.equip(id),
  press:(code:string,slow:boolean)=>assist.press(car,code,slow),recover,
  get obstacle(){return model?car:undefined},
  summon,trial,resumeTrial,returnTrial,enter,leave,exit,step,camera,blocks,near,pause,toggleRoof,
  zoom:(delta:number)=>chase.wheel(delta),tilt:(delta:number)=>chase.tilt(delta),
  recenter:()=>chase.reset(),cycle:()=>chase.cycle(),
  get trialIndex(){return trialIndex},
  get name(){return trialIndex>=0?'试驾车':model?spec.name:''},
  get active(){return active},
  get state(){
   const {x,z,a,speed,blocked,gear,travel,parking,jam}=car
   return {id:model?spec.id:'',name:model?spec.name:'',roofClosed,trial:trialIndex>=0,index:trialIndex,
    gap:assist.gap,steer:car.steer,brake:car.brake,slow:car.slow,
    x,z,a,y,speed,kmh:abs(speed)*3.6,active,placed:!!model,blocked,travel,gear,bike:rack.id,parking,jam}
  }
 }
}
