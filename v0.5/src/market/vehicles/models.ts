import * as T from 'three'
import {scooter} from '../../actors'
import {glow,Pen,soft,solid} from '../../geometry'
import {bike as sample} from './bikes.js'
import {sedan} from './sedan.js'
import {roadster} from './roadster.js'
import {taohai} from './taohai.js'
import type {CarSpec} from '../garage'
import type {Avatar} from '../../avatar'
import {skeleton} from '../../rig'
import {protagonist} from '../../performer'
import {localModel} from '../../models/asset'

type CarBody=ReturnType<typeof sedan>&{setRoof?:(closed:boolean)=>void}
export function buildCar(spec:CarSpec):CarBody{
 switch(spec.id){
  case 'nanfeng':return roadster(spec.color)
  case 'taohai':return taohai(spec.color)
  default:return sedan(spec.color,spec.id)
 }
}

// Keep showroom geometry independent from the live vehicle. The shop may
// dispose its preview as soon as the player changes to a different item.
const variants=new Map([
 ['swift',0],['cargo',1],['green',2],['retro',3],['blue',4],['tea',5]
])
function variant(index:number){
 const body=sample(index)
 body.castShadow=body.receiveShadow=true
 const root=new T.Group()
 root.name=body.name
 root.add(body)
 return root
}

export function displayBike(id:string):T.Group{
 const index=variants.get(id)
 if(index!==undefined)return variant(index)
 const stock=scooter(0x68a89e)
 // The headlight projection and shadow would throw off preview framing.
 const drop:T.Object3D[]=[]
 stock.traverse(obj=>{
  if(!(obj instanceof T.Mesh))return
  if(obj.material===glow||obj.material===soft)drop.push(obj)
  // The main scene marks the default bike's silhouette with alpha zero.
  // The transparent showroom renders that ink directly as a solid colour.
  else if(obj.material instanceof T.MeshLambertMaterial)obj.material=solid
 })
 for(const obj of drop)obj.removeFromParent()
 return stock
}

// Keep the host scooter, transform and mount animation. Its rider's feet,
// hands and hip line up with the adjusted footboard, grips and saddle.
export function bikeRack(bike:T.Group){
 const parts=bike.children.slice(),scale=bike.scale.clone(),mounted=bike.userData.mounted
 const cache=new Map<string,T.Group>()
 const p=new Pen()
 for(const s of [-1,1])p.line([s*.13,.25,-.42],[s*.2,.003,-.24],.013,0x292e34,8)
 const stand=p.finish()
 p.shade(0,0,1.38,2.8)
 const shadow=p.finish()
 p.lightPool(0,3,2.5,6.3)
 const beam=p.finish()
 let current='bike'
 function equip(id:string){
  if(current===id)return true
  if(id==='bike'){
   bike.clear().add(...parts)
   bike.scale.copy(scale)
   bike.userData.mounted=mounted
  }else{
   const index=variants.get(id)
   if(index===undefined)return false
   if(!cache.has(id))cache.set(id,variant(index))
   bike.clear().add(cache.get(id)!,stand,shadow,beam)
   bike.scale.setScalar(1)
   bike.userData.mounted=(ride:boolean)=>{stand.visible=!ride;beam.visible=ride}
  }
  bike.userData.mounted(false)
  current=id
  return true
 }
 return {get id(){return current},equip}
}

// Use the current character's own head and clothes. The torso, steering grip
// and seated legs have to follow the specific dashboard and seat positions.
function occupant(spec:CarSpec,avatar:Avatar,head:T.Object3D){
 const p=new Pen(),{shirt,skin,denim}=avatar,{shoulder}=skeleton(avatar)
 const open=spec.id==='nanfeng',tall=spec.id==='taohai'
 const chest=open?.89:.977,back=open?-.56:.107
 const handsY=open?.827:.924,handsZ=open?-.069:.485
 const hip=open?.43:.50,seat=open?-.47:.095
 const fit=localModel(avatar.model)?.stats
 if(fit){
  const actor=protagonist(avatar.template,avatar)
  actor.pose(0,0,0,true)
  const body=actor.root
  const scale=Math.min(1,.34/fit.radius,.95/(fit.height-fit.hips))
  body.scale.setScalar(scale)
  body.position.set(.36+(tall?.035:0),hip+(tall?.23:0)-fit.seat*scale,seat+.214*scale-(tall?.05:0))
  return {body,release:actor.dispose}
 }
 p.ball(.36,(hip+chest)/2,(seat+back)/2,shoulder,.296,.125,shirt,2)
 p.line([.36,chest,back],[.36,chest+.14,back+.02],.06,skin,12)
 p.line([.54,chest+.02,back],[.235,hip+.05,seat+.13],.02,0x282932,8)
 for(const s of [-1,1]){
  const x=.36+s*(shoulder-.016),elbowZ=(back+handsZ)/2
  p.ball(x,chest-.03,back,.065,.065,.065,shirt,2)
  p.line([x,chest-.03,back],[x,chest-.17,elbowZ],.056,shirt,10)
  p.line([x,chest-.17,elbowZ],[.36+s*.147,handsY,handsZ],.042,skin,10)
  p.ball(.36+s*.147,handsY,handsZ,.046,.046,.046,skin,1)
  p.line([.36+s*.08,hip,seat],[.36+s*.114,hip+.035,handsZ],.076,denim,10)
 }
 const driver=p.finish()
 const face=head.clone()
 face.rotation.set(0,0,0)
 face.position.set(.36,open?.982:1.036,open?-.54:.103)
 // Only the face mesh is needed. Keep bike helmets and tall accessories
 // out of both the open and closed roof.
 for(const child of face.children)child.visible=child===face.children[0]
 // The driver is a still pose. Never freeze a blink from the boarding frame.
 const eyes=face.getObjectByName('eyes-open'),lids=face.getObjectByName('eyes-shut')
 if(eyes&&lids){eyes.visible=true;lids.visible=false}
 driver.add(face)
 if(tall)driver.position.set(.035,.23,-.05)
 // The cloned head shares geometry with the live character. Only the
 // seat pose belongs to this car and can be disposed when changing clothes.
 return {body:driver,release(){
  driver.remove(face)
  driver.traverse(obj=>{if(obj instanceof T.Mesh)obj.geometry.dispose()})
 }}
}

export function roadCar(spec:CarSpec){
 const model=buildCar(spec)
 const driver=new T.Group()
 let seated:ReturnType<typeof occupant>|undefined
 function clearDriver(){
  seated?.release();seated=undefined;driver.clear()
 }
 function sit(avatar:Avatar,head:T.Object3D){
  if(seated)return
  seated=occupant(spec,avatar,head)
  driver.add(seated.body)
 }
 const p=new Pen()
 p.shade(0,0,3.4,spec.halfLength*2.85,.012)
 const shadow=p.finish()
 p.lightPool(0,5,4.6,8,.03)
 const beam=p.finish()
 model.root.add(driver,shadow,beam)
 if(spec.id==='s1')model.glass.opacity=.69
 return {...model,beam,driver,sit,clearDriver}
}
