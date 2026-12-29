import * as T from 'three'
import {Pen,cos,sin,clamp} from '../geometry'
import {terrainY} from '../terrain/height'
import {spray} from '../streetscape/materials'
import {tex} from './assets'
import {entrance} from './towerDetails'
import {face,offset,Office,Commercial,Hotel,Civic,Works,type Front,type Tower} from './towerPlan'
import type {Span} from './pavement'

export type SiteQuery={
 roads:Span[],clear:(x:number,z:number,pad:number)=>boolean
}
export type Court={f:Front,side:number,w:number,d:number,parking:boolean}
// Separating axes for two rotated aprons. Keep expansion joints between
// neighbouring plans even when the adjoining cell was loaded earlier.
export function overlap(a:Court,b:Court){
 if(Math.abs(a.f.x-b.f.x)>52||Math.abs(a.f.z-b.f.z)>52)return false
 const ca=cos(a.f.a),sa=sin(a.f.a),cb=cos(b.f.a),sb=sin(b.f.a)
 const x=b.f.x-sb*b.d*.5-a.f.x+sa*a.d*.5
 const z=b.f.z+cb*b.d*.5-a.f.z-ca*a.d*.5
 const u=Math.abs(ca*cb+sa*sb),v=Math.abs(ca*sb-sa*cb)
 return Math.abs(x*ca+z*sa)<(a.w+u*b.w+v*b.d)*.5+.09&&
  Math.abs(z*ca-x*sa)<(a.d+v*b.w+u*b.d)*.5+.09&&
  Math.abs(x*cb+z*sb)<(b.w+u*a.w+v*a.d)*.5+.09&&
  Math.abs(z*cb-x*sb)<(b.d+v*a.w+u*a.d)*.5+.09
}
const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)

export function pavingKit(){
 const pavement=new T.MeshStandardMaterial({vertexColors:true,map:tex('concrete_pavers_02_Diffuse'),
  normalMap:tex('concrete_pavers_02_nor_gl'),roughnessMap:tex('concrete_pavers_02_Rough'),
  roughness:.94,envMapIntensity:.28})
 pavement.normalScale.setScalar(.6)
 pavement.customProgramCacheKey=()=>'qz-plaza'
 pavement.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vMapUv=position.xz/4.12;vNormalMapUv=vMapUv;vRoughnessMapUv=vMapUv;
  `)
 }
 pavement.name='楼前石材铺地'
 return pavement
}

// Select the long side that actually addresses a nearby street. Never span
// a road, a bus stop, a protected door path, a tree or a change in ground.
export function surveyCourt(b:Tower,site:SiteQuery):Court|undefined{
 const {roads,clear}=site
 if(!roads.length||b.w<5.4||b.h<6.4)return
 let preferred=-1,best=Infinity
 for(const side of b.existing?[0]:[0,2]){
  const f=face(b,side)
  for(const r of roads){
   const dx=f.x-r.x,dz=f.z-r.z
   const a=clamp(dx*r.c+dz*r.s,-r.length*.5,r.length*.5)
   const u=a*r.c-dx,v=a*r.s-dz
   const forward=-sin(f.a)*u+cos(f.a)*v
   const lateral=Math.abs(cos(f.a)*u+sin(f.a)*v)
   const dist=forward-r.half
   if(dist<1.09||dist>29||lateral>f.w*.62+3.3)continue
   const score=dist+.81*lateral+(r.walk?6:0)
   if(score<best){best=score;preferred=side}
  }
 }
 if(preferred<0)return
 const f=face(b,preferred),h=terrainY(f.x,f.z)
 const business=b.style===Commercial||b.style===Hotel||b.style===Office||b.style===Civic
 const maxDepth=business?9.45:b.style===Works?8.05:b.h>=18?7.58:3.28
 const limit=Math.min(b.w-.42,business?32:24)
 for(const w of [limit,Math.min(9.6,limit*.66),4.2]){
  if(w<4)continue
  const columns=Math.max(3,Math.ceil(w/1.64))
  let d=0
  rows:for(let v=.76;v<maxDepth;v+=1.19){
   for(let j=0;j<=columns;j++){
    const pt=offset(f,(w-1.01)*(j/columns-.5),v)
    if(!clear(pt.x,pt.z,.56)||Math.abs(terrainY(pt.x,pt.z)-h)>.155)break rows
   }
   d=v+.44
  }
  if(d>=1.9)return {f,side:preferred,w,d,parking:d>=6.9&&w>15.6&&b.style!==Civic&&b.style!==Hotel}
 }
}

function planter(p:Pen,x:number,z:number,width:number,seed:number,close:boolean){
 p.box(x,.217,z,width,.414,.97,0x938a7c)
 p.box(x,.42,z,width+.043,.095,1.02,0xc1b9a7)
 p.box(x,.483,z,width-.16,.049,.836,0x5c5138)
 const count=clamp(Math.round(width/.69),2,9)
 for(let j=0;j<count;j++){
  const u=x+width*((j+.5)/count-.5),h=.43+((seed+j*7)%13)*.014
  const tint=[0x819f58,0x638846,0x72954c,0x95a965][(seed+j)%4]
  p.ball(u,.568+h*.21,z,width/count*.593,h*.504,.383,tint,0)
  if(close)for(let k=0;k<3;k++)spray(p,k===2?3:1,u,.58+h*.42,z+(k-1)*.134,
   width/count*1.26,h*1.14,j*1.51+k,-.4-k*.38,.2+j*.451,0xc7d595)
 }
}
export function forecourt(p:Pen,b:Tower,yard:Court,mat:T.Material,close:boolean){
 const {f,w,d,side,parking}=yard
 const formal=b.style===Civic||b.style===Hotel||b.style===Office||b.style===Commercial
 const color=formal?0xe8e3d6:b.style===Works?0x998f80:0xc1b9aa
 p.at(f.x,f.z,f.a)
 p.primitive(flat,0,.006,d*.5+.049,w,1,d-.098,color,0,0,0,mat)
 for(const s of [-1,1]){
  p.box(s*(w*.5-.077),.011,d*.5,.142,.021,d-.097,0x918b80)
  if(formal)p.box(s*1.712,.015,d*.5,.095,.018,d-.14,0x867f75)
 }
 if(parking){
  // The centre is always clear for the entrance and foot traffic.
  const bays=Math.floor((w*.5-2.62)/2.5),sign=b.seed%2?1:-1
  p.box(sign*(2.48+bays*1.25),.012,d-2.71,bays*2.5+.21,.019,5.22,0x686966)
  for(let j=0;j<=bays;j++){
   p.box(sign*(2.48+j*2.5),.027,d-2.69,.084,.012,5.075,0xd5cdb2)
   if(j<bays)p.box(sign*(3.73+j*2.5),.086,d-4.74,1.32,.124,.154,0x898679)
  }
  p.box(sign*(2.48+bays*1.25),.027,d-5.2,bays*2.5,.013,.086,0xd8d4be)
  planter(p,-sign*w*.296,d-.86,Math.min(5.2,w*.329),b.seed,close)
 }else if(w>=8.45&&d>=2.18){
  for(const s of [-1,1]){
   const width=Math.min(w*.26,5.4)
   const x=s*(w*.5-width*.5-.32)
   planter(p,x,d-.81,width,b.seed+(s>0?4:0),close)
   if(formal&&d>5.5&&close){
    p.box(x,.26,d-1.574,width*.71,.143,.412,0x675541)
    for(const sign of [-1,1])p.box(x+sign*width*.237,.129,d-1.574,.16,.261,.361,0x59564e)
   }
  }
 }
 if(formal&&w>10&&d>3.4){
  p.box(0,.055,.776,Math.min(w*.64,6.6),.096,1.5,0xaaa59b)
  p.box(0,.118,.498,Math.min(w*.59,6.09),.092,.947,0xcac4b7)
  if(close)for(const sign of [-1,1])p.cyl(sign*2.282,.407,d-1.13,.067,.087,.792,0x595c57,7)
 }
 if(b.style===Works&&d>3&&w>9){
  for(const x of [-3.1,3.1])p.box(x,.021,d*.51,.129,.019,d*.87,0xc7a85c)
 }
 entrance(p,b,side,d,close)
}
