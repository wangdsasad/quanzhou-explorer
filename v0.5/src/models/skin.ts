import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {Pen} from '../geometry'
import {joints,type Model} from './asset'
import type {residentRig} from './resident'

const down=new T.Vector3(0,-1,0)
const group=()=>new T.Group()
// The same IK solver drives procedural clothes and uploaded skins. Its
// targets are in player space, while glTF bone transforms are parent-local.
export function modelParts(asset:Model|ReturnType<typeof residentRig>){
 const {stats,group:source}=asset
 const {rig}=stats
 const root=group(),body=group(),head=group(),helmet=group(),p=new Pen()
 const mesh='id' in asset?clone(source):source
 mesh.updateMatrixWorld(true)
 const {get}=joints(mesh)
 const origin=get('Hips').getWorldPosition(new T.Vector3())
 const headOffset=stats.head.clone().sub(origin)
 head.position.copy(headOffset)
 body.add(head)
 mesh.traverse(node=>{
  if(node instanceof T.SkinnedMesh){
   node.frustumCulled=false
   node.castShadow=node.receiveShadow=true
   node.material=node.material.clone()
   // Material belongs to this instance. Geometry & textures belong to asset.
  }
 })
 root.add(body,mesh)
 const delta=new T.Quaternion(),tmp=new T.Vector3()
 // Remove the parent's current motion, then apply the imported bind
 // rotations. This also works with rolled bones and A-pose arms.
 const mounts=new Map<string,T.Quaternion>()
 function driver(name:string,tip?:string){
  const b=get(name),rest=b.getWorldQuaternion(new T.Quaternion())
  if(tip){
   const axis=get(tip).getWorldPosition(new T.Vector3()).sub(b.getWorldPosition(tmp)).normalize()
   rest.premultiply(new T.Quaternion().setFromUnitVectors(axis,down))
  }
  if(!('id' in asset))mounts.set(name,rest.clone().invert())
  const inverse=new T.Quaternion()
  return (q:T.Quaternion)=>{
   inverse.setFromRotationMatrix(b.parent!.matrixWorld).invert()
   b.quaternion.copy(inverse).multiply(q).multiply(rest)
   b.updateMatrixWorld(true)
  }
 }
 const hips=get('Hips'),spine=get('Spine'),mouth=get('Mouth')
 const offset=spine.getWorldPosition(new T.Vector3()).sub(origin)
 const parentInverse=hips.parent!.matrixWorld.clone().invert()
 const driveHips=driver('Hips'),driveSpine=driver('Spine'),driveHead=driver('Head')
 const limbs=[-1,1].map(i=>{
  const thigh=group(),shin=group(),shoe=group(),arm=group(),elbow=group(),palm=group(),hand=group(),fist=group()
  root.add(thigh,shin,shoe,arm,elbow,fist)
  elbow.add(palm);palm.add(hand);palm.position.y=-rig.forearm
  const s=i===1?'_L':'_R'
  const upper=driver('UpperArm'+s,'Forearm'+s),lower=driver('Forearm'+s,'Hand'+s)
  const wrist=driver('Hand'+s,'Grip'+s),leg=driver('Thigh'+s,'Shin'+s),knee=driver('Shin'+s,'Foot'+s),ankle=driver('Foot'+s)
  function apply(){
   upper(arm.quaternion);lower(elbow.quaternion)
   if(fist.visible){
    tmp.copy(palm.position).applyQuaternion(elbow.quaternion).add(elbow.position)
    tmp.sub(fist.position).negate().normalize()
    wrist(delta.setFromUnitVectors(down,tmp))
   }else wrist(delta.copy(elbow.quaternion).multiply(palm.quaternion))
   leg(thigh.quaternion);knee(shin.quaternion);ankle(shoe.quaternion)
  }
  return {i,thigh,shin,shoe,arm,elbow,palm,hand,fist,pole:new T.Vector3(i*.41,-1,-.4),apply}
 })
 // Compute matrices in actor space, independent of the world/studio parent.
 // The normal scene traversal propagates world placement before rendering.
 function sync(pelvis:T.Group){
  mesh.matrixWorld.copy(mesh.matrix)
  for(const child of mesh.children)child.updateMatrixWorld(true)
  hips.position.copy(pelvis.position).applyMatrix4(parentInverse)
  driveHips(pelvis.quaternion)
  spine.position.copy(offset).applyQuaternion(body.quaternion).add(pelvis.position)
    .applyMatrix4(newInverse.copy(hips.matrixWorld).invert())
  driveSpine(body.quaternion)
  driveHead(delta.copy(body.quaternion).multiply(head.quaternion))
  for(const limb of limbs)limb.apply()
  mesh.matrixWorldNeedsUpdate=true
 }
 const newInverse=new T.Matrix4()
 p.box(0,rig.collar*.39,stats.back-.008,.155,.094,.01,0xffecce)
 for(const s of [-1,1])p.line([s*.074,rig.collar*.39+.042,stats.back-.016],[0,rig.collar*.39-.009,stats.back-.016],.003,0xb77248,6)
 const letter=p.finish()
 p.cyl(0,rig.collar*.34,stats.back-.014,.038,.038,.014,0xd6a241,16,Math.PI/2)
 const badge=p.finish()
 letter.visible=badge.visible=false
 body.add(letter,badge)
 p.shade(0,0,Math.max(.82,stats.radius*2.65),Math.max(.61,stats.depth*1.15))
 const shadow=p.finish()
 root.add(shadow)
 function release(){
  if(!('id' in asset))return // unique native parts are disposed by the actor
  mesh.removeFromParent()
  const skeletons=new Set<T.Skeleton>()
  mesh.traverse(o=>{
   if(o instanceof T.SkinnedMesh){skeletons.add(o.skeleton);o.material.dispose()}
  })
  for(const sk of skeletons)sk.dispose()
 }
 // Native modular meshes are authored along -Y. Cancel the imported local
 // rest axis once, before the same world-space driver animates the joint.
 function attach(name:string,part:T.Object3D){
  const mount=group()
  mount.quaternion.copy(mounts.get(name)!)
  get(name).add(mount);mount.add(part)
 }
 return {root,body,head,helmet,headwear:undefined,limbs,letter,badge,shadow,stats,sync,release,mouth,attach,offset}
}
