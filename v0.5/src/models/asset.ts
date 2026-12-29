import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {check,inspectFile,maxBytes} from './format'
import {standard} from '../rig'
import {topology,inspectRest,checkBind} from './master'

export const jointName=(b:T.Bone):string=>b.userData.name??b.name
export function joints(group:T.Object3D){
 const byName=new Map<string,T.Bone>()
 group.traverse(m=>{
  if(!(m instanceof T.Bone))return
  const name=jointName(m)
  check(!byName.has(name),'重复的骨名 '+name)
  byName.set(name,m)
 })
 const get=(name:string)=>{
  const bone=byName.get(name)
  check(bone,'缺少骨骼或定位点 '+name+'，请保留模板的 22 个节点')
  return bone
 }
 topology(byName,get)
 return {byName,get}
}
function measure(group:T.Group,lockedOnly:boolean){
 group.updateMatrixWorld(true)
 const {byName,get}=joints(group)
 const rest=inspectRest(byName,lockedOnly)
 const pos=(n:string)=>get(n).getWorldPosition(new T.Vector3())
 const hips=pos('Hips'),head=pos('Head'),foot=pos('Foot_L'),shoulder=pos('UpperArm_L'),leg=pos('Thigh_L')
 const length=(a:string,b:string)=>pos(a+'_L').distanceTo(pos(b+'_L'))
 const thigh=length('Thigh','Shin'),shin=length('Shin','Foot'),arm=length('UpperArm','Forearm'),forearm=length('Forearm','Hand')
 const collar=shoulder.y-hips.y,step=thigh+shin,reach=arm+forearm
 const grip=length('Hand','Grip')
 const seat=pos('Seat'),mouth=pos('Mouth')
 check(pos('Root').length()<.015&&Math.hypot(hips.x,hips.z)<.02&&hips.y>.32&&hips.y<1.35,'Root 要在脚下原点，Hips 要在身体中轴')
 check(leg.x>.04&&shoulder.x>.08&&foot.x>.04&&leg.x<.42&&foot.x<.58&&shoulder.x<.55&&
  Math.abs(leg.y-hips.y)<.015&&Math.abs(leg.z)<.015&&Math.abs(shoulder.z)<.015,'请按模板摆放髋关节与肩关节，角色面朝 Blender 的 −Y')
 check(head.y>shoulder.y&&collar>.22&&collar<.88&&foot.y>.015&&foot.y<.21&&pos('Shin_L').y>foot.y&&
  pos('Shin_L').y<leg.y&&mouth.z>head.z&&mouth.distanceTo(head)<.61&&seat.distanceTo(hips)<.32&&
  grip>.01&&grip<.17&&[thigh,shin,arm,forearm].every(n=>n>.09&&n<.7),'关节顺序、骨长或嘴、座位、握点的位置异常，请对照模板')
 const verified=new Set<T.Skeleton>()
 const box=new T.Box3(),trunk=new T.Box3(),skull=new T.Box3(),point=new T.Vector3()
 const counts=new Map<string,number>(),soles=[Infinity,Infinity]
 let radius=0,meshes=0
 group.traverse(m=>{
  if(!(m instanceof T.Mesh))return
  check(m instanceof T.SkinnedMesh&&m.material instanceof T.MeshStandardMaterial,'请用标准 PBR 材质，并为全部网格绑定骨架')
  if(!verified.has(m.skeleton)){checkBind(m.skeleton,byName);verified.add(m.skeleton)}
  check(!m.material.transparent&&m.material.opacity>=.99,'请用不透明材质或 Alpha 裁剪，避免主体透明')
  const {position,skinWeight,skinIndex}=m.geometry.attributes
  check(position.itemSize===3&&skinWeight.itemSize===4&&skinIndex.itemSize===4,'蒙皮或顶点格式不正确')
  const index=m.geometry.index
  if(index)for(let k=0;k<index.count;k++)check(index.getX(k)<position.count,'三角面引用了不存在的顶点')
  const names=m.skeleton.bones.map(jointName)
  let j=0
  for(;j<position.count;j++){
   let sum=0,strongest=0,joint=''
   for(let i=0;i<4;i++){
    const w=skinWeight.getComponent(j,i),bone=names[skinIndex.getComponent(j,i)]
    check(bone&&w>=0&&w<=1,'顶点的骨骼编号或权重异常')
    if(w>strongest){joint=bone;strongest=w}
    sum+=w
   }
   check(Math.abs(sum-1)<.015,'请归一化全部顶点的权重')
   m.getVertexPosition(j,point).applyMatrix4(m.matrixWorld)
   check(point.length()<3&&Math.abs(point.x)<=.901&&Math.abs(point.z)<=.751,'站姿需居中，宽度最多 1.8 米，前后各不超过 0.75 米')
   box.expandByPoint(point)
   counts.set(joint,(counts.get(joint)??0)+1)
   if(joint==='Spine'||joint==='Chest'||joint==='Hips'||joint==='Neck'){
    radius=Math.max(radius,Math.hypot(point.x,point.z))
    trunk.expandByPoint(point)
   }else if(joint==='Head')skull.expandByPoint(point)
   else if(joint==='Foot_L'||joint==='Foot_R'){
    const i=joint==='Foot_L'?1:0
    soles[i]=Math.min(soles[i],point.y)
   }
  }
  meshes++
 })
 check(meshes,'未找到蒙皮网格')
 const size=box.getSize(new T.Vector3()),headSize=skull.getSize(new T.Vector3())
 check(size.y>=1.2&&size.y<=2.2,'身高应在 1.20 至 2.20 米之间，当前 '+size.y.toFixed(2)+' 米')
 check(box.min.y>=-.0501&&soles.every(y=>Math.abs(y)<=.0501),'双脚底面应在地面上下 5 厘米内，检查 Foot 权重')
 check(radius<=.5501,'躯干离中轴最远 '+radius.toFixed(3)+' 米，超过 0.55 米')
 check(trunk.max.y-trunk.min.y>.20&&trunk.min.x<-.03&&trunk.max.x>.03&&headSize.y>.06,'需要有明确的躯干与头部，请检查各自的蒙皮权重')
 check(headSize.x<=.8001,'头宽超过 0.80 米')
 for(const key of ['Thigh','Shin','UpperArm','Forearm','Hand'])for(const s of ['_R','_L']){
  check((counts.get(key+s)??0)>=3,'没有找到由 '+key+s+' 驱动的表面')
 }
 const rig={hip:leg.x,thigh,shin,arm,forearm,reach,step,collar,shoulder:shoulder.x,
  legs:step/(standard.thigh+standard.shin),arms:reach/(standard.arm+standard.forearm),
  width:shoulder.x/.211,torso:collar/standard.collar}
 const warnings:string[]=[]
 if(radius>.31)warnings.push('躯干超出碰撞范围 '+Math.ceil((radius-.31)*100)+' 厘米，靠墙时可能穿模。')
 const saddle=.755+hips.y-seat.y
 const handle=new T.Vector3(.312,1.016,.337)
 const mounted=new T.Vector3(shoulder.x,saddle+collar*Math.cos(.154),-.214+collar*Math.sin(.154))
 if(handle.distanceTo(mounted)>reach+grip+.02)warnings.push('手臂较短，骑行时可能够不到车把。')
 if(Math.hypot(leg.x-.128,saddle-.4166,.293)>step+.02)warnings.push('腿较短，骑行时脚可能悬空。')
 return {rig,rest,radius,height:size.y,width:size.x,depth:size.z,back:trunk.min.z,front:trunk.max.z,
  head,headWidth:headSize.x,ankle:foot.y,stance:foot.x,hips:hips.y,seat:saddle,grip,bones:byName.size,warnings}
}
function release(group:T.Group){
 const maps=new Set<T.Texture>()
 group.traverse(m=>{
  if(!(m instanceof T.Mesh))return
  m.geometry.dispose()
  if(m instanceof T.SkinnedMesh)m.skeleton.dispose()
  for(const mat of Array.isArray(m.material)?m.material:[m.material]){
   for(const v of Object.values(mat))if(v instanceof T.Texture)maps.add(v)
   mat.dispose()
  }
 })
 for(const map of maps){map.dispose();map.image?.close?.()}
}
export type Model={id:string,name:string,data:ArrayBuffer,group:T.Group,stats:ReturnType<typeof measure>&ReturnType<typeof inspectFile>}
const assets=new Map<string,Model>()
export const localModel=(id?:string)=>id?assets.get(id):undefined
export async function decodeModel(name:string,data:ArrayBuffer,id=crypto.randomUUID() as string,lockedOnly=false){
 const report=inspectFile(data)
 const manager=new T.LoadingManager()
 manager.setURLModifier(url=>{check(url.startsWith('blob:'),'模型引用了外部数据');return url})
 const {scene}=await new GLTFLoader(manager).parseAsync(data,'')
 try{
  const stats={...measure(scene,lockedOnly),...report}
  if(stats.tris>30000)stats.warnings.push('超过建议的 3 万面，低配置设备可能卡顿。')
  const item={id,name,group:scene,stats,data}
  assets.set(id,item)
  return item
 }catch(e){release(scene);throw e}
}
export async function readModel(file:File,lockedOnly=false){
 check(/\.glb$/i.test(file.name),'请选择 .glb 文件，请勿直接导入 .blend')
 check(file.size<=maxBytes,'文件超过 15 MB，请精简模型和贴图')
 return decodeModel(file.name,await file.arrayBuffer(),undefined,lockedOnly)
}
export function pruneModels(keep:string[]){
 for(const [id,model] of assets)if(!keep.includes(id)){release(model.group);assets.delete(id)}
}
