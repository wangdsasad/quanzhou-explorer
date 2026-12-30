import * as T from 'three'
import {relief} from './height'
import {hikeLaojun} from './hikeLaojun'
import {hikeTrail,type MountainRoad} from './hikeTrail'
import {hikeCourts,courtClearings,courtFloor,courtBlocked} from './hikeCourts'
import {hikeShrines,shrineClearings,shrineFloor,shrineBlocked} from './hikeShrines'
import {gorgeClearings,gorgeBlocked,hikeValley} from './hikeValley'
import {lakes,mountainLake} from './hikeLakes'
import type {Gap,XZ} from './hikeBatch'

const inMountain=(x:number,z:number)=>x>=200&&x<=2320&&z>=-5130&&z<=-2530
type Visible={node:T.Object3D,x:number,z:number,far:number}

// Describe the surroundings in the existing address field. Leave the source
// street names and POIs alone. Smaller precincts take priority over the ridge.
const placeLabels:[number,number,number,string][]=[
 [819,-3579,45,'老君岩'],[958,-3729,32,'元元洞天'],[1067,-3764,36,'见龙台'],
 [1278,-3577,20,'弘一法师舍利塔'],[1262,-3597,18,'弘一法师坐像'],
 [1313,-3536,22,'振衣亭'],[1266,-3516,19,'第一山碑'],[1233,-3543,24,'千手岩'],
 [1384,-3539,36,'弥陀岩'],[1420,-3590,23,'一啸台'],[1452,-3643,34,'将军石'],
 [1522,-2993,35,'碧霄岩'],[1637,-2899,38,'瑞像岩'],[1602,-2841,35,'望洲亭'],
 [1553,-3652,53,'紫翠湖'],[1529,-4310,95,'清源天湖'],[1819,-4206,56,'百丈坪'],
 [1270,-4291,62,'南台寺'],[1169,-4308,49,'南台岩'],[1617,-4597,45,'清源洞'],
 [1713,-4640,73,'主峰'],[1422,-3562,89,'弥陀岩上行古道']
]
function nameAt(x:number,z:number){
 if(!inMountain(x,z))return
 for(const [u,v,d,name] of placeLabels)if((x-u)**2+(z-v)**2<d*d)return '清源山 · '+name
}

export function hikeQingyuan(scene:T.Scene,roads:()=>MountainRoad[],water:XZ[][][]){
 const clearings:Gap[]=[]
 if(!relief)return {clearings,update(_x:number,_z:number){},blocked:(_x:number,_z:number)=>false,
  nameAt:(_x:number,_z:number)=>undefined,surface:(_x:number,_z:number,h:number|null)=>h,dispose(){},steps:0}
 const compact=typeof matchMedia==='function'&&matchMedia('(pointer: coarse) and (max-width: 900px)').matches
 const root=new T.Group(),sites:Visible[]=[]
 root.name='清源山 · 山林与古迹'
 const paths=roads().filter(s=>s.points.some(([x,z])=>inMountain(x,z)))
 const gaps=[...shrineClearings,...courtClearings,...gorgeClearings,
  {x:1262,z:-3571.3,radius:6},{x:1506,z:-2990,radius:9.3},
  {x:1223,z:-3528,radius:8.4},{x:1051,z:-3765,radius:6.5}]
 const trail=hikeTrail(paths,gaps),lake=lakes(paths,water,trail.occupied)
 clearings.push(...gaps,...trail.clearings,...lake.clearings)
 // Reuse the two original shoreline polygons. The reservoir levels are
 // already absolute, so keep them outside the regional terrain draper.
 const region=scene.children.find(g=>g.name==='泉州 · 百镇漫游')
 if(region)for(const i of [22,23]){
  const body=water[i]
  if(!body?.[0]?.length)continue
  const [a,b]=body[0][0]
  const original=region.children.find(m=>{
   if(!(m instanceof T.Mesh)||!m.userData.waterBody||!(m.geometry instanceof T.ShapeGeometry))return false
   const shape=m.geometry.parameters.shapes
   if(Array.isArray(shape)||!shape.curves.length)return false
   const first=shape.curves[0].getPoint(0)
   return first.x===a&&first.y===-b
  })
  if(!(original instanceof T.Mesh))continue
  const sheet=mountainLake(body)
  if(sheet){
   original.removeFromParent();original.geometry.dispose()
   sheet.userData.waterBody=true;root.add(sheet)
  }
 }
 root.add(trail.group);scene.add(root)
 function attach(g:T.Group,range:number){
  root.add(g);g.updateMatrixWorld(true)
  for(const node of g.children){
   const box=new T.Box3().setFromObject(node)
   if(box.isEmpty())continue
   const center=box.getCenter(new T.Vector3())
   const d=node.userData.courtDetail?225:range
   sites.push({node,x:center.x,z:center.z,far:compact?d*.76:d})
  }
 }
 let slope=false,shrines=false,upper=false,waterfront=false,removed=false
 let u=Infinity,v=Infinity
 function update(x:number,z:number){
  if(removed||!Number.isFinite(x+z))return
  const a=Math.floor(x/12),b=Math.floor(z/12)
  if(a===u&&b===v)return
  u=a;v=b
  const active=x> -460&&x<3000&&z< -1920&&z> -5740
  root.visible=active
  if(!active)return
  if(!slope){attach(hikeValley(trail.occupied),530);slope=true}
  if(!upper&&z< -3340&&x>150){attach(hikeCourts(),1340);upper=true}
  if(!shrines&&z> -4270&&x>430){attach(hikeShrines(),445);shrines=true}
  if(!waterfront&&z< -2830&&x>520){attach(lake.build(),1100);waterfront=true}
  for(const site of sites)site.node.visible=Math.hypot(site.x-x,site.z-z)<site.far
  trail.update(x,z,compact)
 }
 function surface(x:number,z:number,floor:number|null){
  const h=floor
  if(h==null||!inMountain(x,z))return h
  return lake.floor(x,z,shrineFloor(x,z,courtFloor(x,z,trail.floor(x,z,h))))
 }
 function blocked(x:number,z:number){
  return inMountain(x,z)&&(shrineBlocked(x,z)||courtBlocked(x,z)||gorgeBlocked(x,z))
 }
 function dispose(){
  if(removed)return
  removed=true;trail.dispose()
  const resources=new Set<T.Material|T.BufferGeometry|T.Texture>()
  root.traverse(obj=>{
   if(!(obj instanceof T.Mesh))return
   resources.add(obj.geometry)
   for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
    resources.add(m);if(m.map)resources.add(m.map)
   }
  })
  for(const r of resources)r.dispose()
  root.removeFromParent();sites.length=0
 }
 return {update,surface,blocked,nameAt,clearings,dispose,steps:trail.steps}
}

export {hikeLaojun}
