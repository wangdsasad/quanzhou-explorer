import * as T from 'three'
import table from '../../creator/rig-v2.json'
import {check} from './format'

const core=new Map(Object.entries(table.joints).map(([name,r])=>[name,{
 parent:r.parent,point:new T.Vector3().fromArray(r.position),rotation:new T.Quaternion().fromArray(r.rotation).normalize()
}]))
const reference=(key:string)=>core.get(key)!.point
const tolerance=table.positionTolerance
const angleLimit=T.MathUtils.degToRad(table.angleToleranceDegrees)
const axis=['Hips','Spine','Chest','Neck','Head']
const unit=new T.Vector3(1,1,1)

export function topology(byName:Map<string,T.Bone>,get:(s:string)=>T.Bone){
 for(const [name,{parent}] of core){
  const node=get(name)
  if(parent)check(node.parent===get(parent),name+' 应直接挂在 '+parent+' 下')
 }
 for(const [name,bone] of byName){
  if(name==='Root'){
   for(let p=bone.parent;p;p=p.parent)check(!(p instanceof T.Bone),'Root 上方不能增加骨骼')
  }else if(!core.has(name)){
   check(bone.parent instanceof T.Bone,'附加骨骼 '+name+' 只能挂在母骨架的分支上')
  }
 }
}

// Test the scene's actual bind transforms. A filename, rig name or author
// annotation cannot give an adjusted model the locked classification.
export function inspectRest(byName:Map<string,T.Bone>,lockedOnly:boolean){
 const points=new Map<string,T.Vector3>()
 let maxOffset=0,maxAngle=0,changed=''
 const p=(s:string)=>points.get(s)!
 for(const [key,bone] of byName){
  const scale=bone.getWorldScale(new T.Vector3()),point=bone.getWorldPosition(new T.Vector3())
  check(scale.distanceTo(unit)<.0001&&point.length()<3,'请应用骨架缩放，并把骨骼放到主体内')
  points.set(key,point)
  const joint=core.get(key)
  if(!joint)continue
  const d=point.distanceTo(joint.point),a=bone.getWorldQuaternion(new T.Quaternion()).normalize().angleTo(joint.rotation)
  check(Number.isFinite(a),'骨骼朝向异常 '+key)
  if(!changed&&(d>tolerance||a>angleLimit))changed=key
  maxOffset=Math.max(maxOffset,d);maxAngle=Math.max(maxAngle,a)
  if(key==='Root')check(d<=tolerance&&a<=angleLimit,'请保持 Root 在母骨架原点，方向不变')
 }
 check(!lockedOnly||!changed,'已锁定母骨架，'+changed+' 的位置或朝向与模板不同。请恢复静置骨架或取消锁定后重试')
 for(const key of core.keys())if(key.endsWith('_L')){
  const flip=p(key).clone();flip.x*=-1
  check(flip.distanceTo(p(key.slice(0,-1)+'R'))<=table.mirrorTolerance,'左右关节需镜像对称，请检查 '+key)
 }
 function limit(key:keyof typeof table.ranges,label:string,current:number,base:number){
  const [lo,hi]=table.ranges[key],ratio=current/base
  check(current>=base*lo-tolerance&&current<=base*hi+tolerance,
   label+'为母骨架的 '+Math.round(ratio*100)+'%，应在 '+Math.round(lo*100)+'% 至 '+Math.round(hi*100)+'% 之间')
  return ratio
 }
 for(const [i,k] of axis.entries()){
  check(Math.hypot(p(k).x,p(k).z)<.005,k+' 应位于身体中轴')
  if(i)limit('spine',axis[i-1]+' 到 '+k+' 的高度',p(k).y-p(axis[i-1]).y,reference(k).y-reference(axis[i-1]).y)
 }
 const hips=p('Hips'),base=reference('Hips')
 const hipHeight=limit('hipHeight','髋高',hips.y,base.y)
 limit('headHeight','髋至头部高度',p('Head').y-hips.y,reference('Head').y-base.y)
 check(p('Seat').y<hips.y&&Math.hypot(p('Seat').x,p('Seat').z)<.015&&Math.abs(p('Mouth').x)<.015,
  '座位点应在骨盆正下方，嘴部点保持居中')
 const shoulderWidth=limit('shoulderWidth','肩宽',p('UpperArm_L').x,reference('UpperArm_L').x)
 const hipWidth=limit('hipWidth','髋宽',p('Thigh_L').x,reference('Thigh_L').x)
 limit('stance','脚踝间距',p('Foot_L').x,reference('Foot_L').x)
 limit('collar','肩髋高度差',p('UpperArm_L').y-hips.y,reference('UpperArm_L').y-base.y)
 for(const side of ['_L','_R']){
  for(const [key,label,start,end] of [
   ['upperArm','上臂','UpperArm','Forearm'],['forearm','前臂','Forearm','Hand'],
   ['thigh','大腿','Thigh','Shin'],['shin','小腿','Shin','Foot']
  ] as const){
   const a=start+side,b=end+side
   const delta=p(b).clone().sub(p(a)),rest=reference(b).clone().sub(reference(a))
   limit(key,label+'长度',delta.length(),rest.length())
   check(delta.angleTo(rest)<=Math.PI/6,'请保持母骨架的 A 字站姿，'+a+' 骨段偏转不能超过 30°')
  }
  const hand=p('Hand'+side),dir=p('Grip'+side).clone().sub(hand)
  check(dir.angleTo(hand.clone().sub(p('Forearm'+side)))<Math.PI/4,'握点需沿手腕向外延伸')
 }
 return {locked:!changed,maxOffset,maxAngle:T.MathUtils.radToDeg(maxAngle),hipHeight,shoulderWidth,hipWidth}
}

const identity=new T.Matrix4()
export function checkBind(s:T.Skeleton,byName:Map<string,T.Bone>){
 check(s.bones.length===byName.size&&new Set(s.bones).size===byName.size,'请将全部核心骨骼及装饰分支包含在同一蒙皮中')
 const m=new T.Matrix4()
 s.bones.forEach((bone,i)=>{
  m.multiplyMatrices(bone.matrixWorld,s.boneInverses[i])
  check(m.elements.every((v,j)=>Math.abs(v-identity.elements[j])<.0001),
   '骨骼与逆绑定矩阵不一致，请应用变换，清除姿势后重新绑定并导出')
 })
}
