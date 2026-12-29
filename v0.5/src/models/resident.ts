import * as T from 'three'
import table from '../../creator/rig-v2.json'
import type {Avatar} from '../avatar'
import {standard} from '../rig'
import {inspectRest,topology} from './master'

// Exact joint origins and absolute rest axes of the downloadable Blender armature.
// Only the lengths and spacing exposed by the editor change. In particular the
// seat, hand and mouth offsets stay in metres, like the world interaction targets.
const master=new Map(Object.entries(table.joints).map(([key,{position}])=>[key,new T.Vector3().fromArray(position)]))
const ref=(key:string)=>master.get(key)!
export function residentRig(a:Avatar){
 const group=new T.Group(),bones=new Map<string,T.Bone>(),points=new Map<string,T.Vector3>()
 const pos=(key:string)=>points.get(key)!
 const leg=a.legs/100,arm=a.arms/100,torso=a.torso/100,hips=a.hips/100,width=a.width/100
 const hip=ref('Hips'),ankle=ref('Foot_L').y
 const base=ankle+(hip.y-ankle)*leg
 for(const [name,spec] of Object.entries(table.joints)){
  const {parent,rotation}=spec
  const point=ref(name).clone(),bone=new T.Bone()
  if(name==='Root')group.add(bone)
  else{
   const previous=parent!,anchor=bones.get(previous)!
   anchor.add(bone)
   if(/^(Thigh|Shin|Foot)_/.test(name)){
    point.set(point.x*hips,ankle+(point.y-ankle)*leg,point.z*leg)
   }else if(/^(Forearm|Hand)_/.test(name)){
    point.sub(ref(previous)).multiplyScalar(arm).add(pos(previous))
   }else if(/^(Grip_|Seat|Mouth)/.test(name)){
    point.sub(ref(previous)).add(pos(previous))
   }else{
    point.y=base+(point.y-hip.y)*torso
    if(name.startsWith('UpperArm_'))point.x*=width
   }
  }
  bone.name=name
  const worldQ=new T.Quaternion().fromArray(rotation).normalize()
  bone.quaternion.copy(worldQ)
  bone.position.copy(point)
  if(parent){
   const inverse=bones.get(parent)!.getWorldQuaternion(new T.Quaternion()).invert()
   bone.position.sub(pos(parent)).applyQuaternion(inverse)
   bone.quaternion.premultiply(inverse)
  }
  bones.set(name,bone);points.set(name,point)
 }
 group.updateMatrixWorld(true)
 topology(bones,n=>bones.get(n)!)
 inspectRest(bones,false)
 const length=(a:string,b:string)=>pos(a+'_L').distanceTo(pos(b+'_L'))
 const thigh=length('Thigh','Shin'),shin=length('Shin','Foot'),upper=length('UpperArm','Forearm'),forearm=length('Forearm','Hand')
 const step=thigh+shin,reach=upper+forearm,collar=pos('UpperArm_L').y-base
 const rig={thigh,shin,arm:upper,forearm,step,reach,collar,width,torso,
  shoulder:pos('UpperArm_L').x,hip:pos('Thigh_L').x,legs:step/(standard.thigh+standard.shin),arms:reach/(standard.arm+standard.forearm)}
 const stats={rig,head:pos('Head'),ankle,stance:pos('Foot_L').x,hips:base,seat:.755+base-pos('Seat').y,
  grip:length('Hand','Grip'),radius:Math.max(.195*a.waist/100,rig.shoulder),front:.13,back:-.13,depth:.32}
 return {group,stats}
}
