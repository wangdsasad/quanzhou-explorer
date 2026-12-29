import * as T from 'three'
import {Bounds,type Pen,type Block} from '../geometry'
import {terrainY} from '../terrain/height'
import {face,offset,type Tower,type Front} from './towerPlan'
import {entrance} from './towerDetails'
import type {District} from '../districtPlan'
import type {SiteQuery} from './forecourt'
import type {StreetContext} from './world'
import {plantings} from './planting'
import {bins,scooter,plant} from './neighborhoodArt'

export function dressTower(t:Tower,d:District){
 t.district=d;t.color=d.wall;t.frame=d.stone;t.trim=d.trim;t.roof=d.roof
 t.finish=[0,3,d.variant%3===0?2:1,4,d.variant%3?7:3,5,6,7,0][d.kind]
}
type Patch=Front&{depth:number,slot:number,seed:number}
const plane=new T.PlaneGeometry().rotateX(-Math.PI/2)
const paving=[0,0xd19e83,0xd7d4c8,0xe3d5b6,0xcac0aa,0xc7c5ba,0xabaeaa,0xb8ab93]
const border=[0,0x854c39,0x9b978d,0x997d5b,0x9f8878,0x858b89,0xccaa53,0x887661]

// Match the seven channels of tools/build-districts.py. Door, extended walk,
// shoulders, rear and flanks are checked separately to keep passageways open.
const depths=[0,2.32,4.38,7.2]
export function surveyPatches(b:Tower,context:StreetContext,walls:Bounds,site:SiteQuery){
 const d=b.district!,out:Patch[]=[]
 for(let slot=0;slot<7;slot++){
  const depth=depths[(d.yards>>>(slot*2))&3]
  if(!depth)continue
  const flank=slot===2||slot===5
  if(slot===6&&!out.some(q=>q.slot===3))continue
  const w=flank?Math.min(11,b.d-1.2):slot===3?Math.min(b.w-.86,4.02):slot===4?Math.min(14,b.w-1.26):
   slot===6?Math.min(b.w-.91,2.38):Math.min(9,b.w*.5-2.54)
  const side=flank?(d.key&1?1:-1)*(slot===2?1:-1):slot===4?2:0
  const a=face(b,d.face+side)
  const along=slot<2?(slot===0?-1:1)*(2.08+w/2):0
  const start=slot===6?.41+depths[(d.yards>>>6)&3]:.33
  const {x,z}=offset(a,along,start+depth/2)
  if(w<1.2||!context.districtClear(x,z,w,depth,a.a))continue
  const patch={x,z,a:a.a,w,depth,slot,seed:(d.variant+slot*131)>>>0}
  const base=terrainY(x,z)
  let ok=true
  for(const [u,v] of [[0,0],[-1,-1],[-1,1],[1,-1],[1,1]]){
   const pt=offset(patch,u*(w/2-.24),v*(depth/2-.22))
   if(Math.abs(terrainY(pt.x,pt.z)-base)>.32||context.floor(pt.x,pt.z)!==0||
     walls.obstructed(pt.x,pt.z,.41,.14)||!site.clear(pt.x,pt.z,.12)){ok=false;break}
  }
  if(ok)out.push(patch)
 }
 return out
}
export function attachSolids(walls:Bounds,added:Bounds,on:boolean){
 for(const [key,blocks] of added.cells){
  const current=walls.cells.get(key)??[]
  const next=on?current.concat(blocks):current.filter((q:Block)=>!blocks.includes(q))
  if(next.length)walls.cells.set(key,next)
  else walls.cells.delete(key)
 }
}

// Light granite aggregate. Reuse the existing local paver normals and
// roughness, so daylight doesn't make all seven finishes look like asphalt.
export function courtMaterial(source:T.MeshStandardMaterial){
 const mat=source.clone()
 mat.name='百镇 · 院地'
 mat.customProgramCacheKey=()=>'district-court'
 mat.onBeforeCompile=(s,r)=>{
  source.onBeforeCompile(s,r)
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float luma=dot(diffuseColor.rgb,vec3(.29,.58,.13));
    diffuseColor.rgb=clamp(mix(diffuseColor.rgb,vec3(luma),.74)*1.45+.098,0.,1.);
   `)
 }
 return mat
}

// Only on a verified side or rear parcel. The trunk stays put at both
// levels, while the extra leaves and fine branches are close-range only.
function shadeTree(p:Pen,f:Patch,solids:Bounds,kind:number){
 const {seed,w,depth}=f,side=seed%2?1:-1
 const x=side*(w*.5-2.03),z=depth*.5-2.06
 const h=(kind===7?4.94:kind===5?3.51:4.21)+.155*(seed%9)
 const tx=offset(f,x,z)
 p.cyl(x,.077,z,1.06,1.09,.118,0xb2aa97,9)
 p.cyl(x,.144,z,.942,.942,.04,0x6b6044,9)
 plantings.get(solids)!.push({...tx,h,source:'court',coast:kind===5,axis:f.a,base:.163,room:1.91})
 p.shade(x,z,3.84,3.53,.052)
 solids.add(tx.x,tx.z,.338,.338,f.a,h*.72)
}

function planting(p:Pen,w:number,x:number,z:number,seed:number,close:boolean,coast:boolean){
 p.box(x,.07,z,w,.08,.8,0x695646)
 const count=Math.min(8,Math.ceil(w/.83))
 for(let j=0;j<count;j++){
  const pos=x+w*((j+.5)/count-.5),h=.27+((seed+j*7)%9)*.054
  const tint=(coast?[0x718760,0x65846c,0x728064]:[0x789851,0x617e41,0x8e9c4e])[(seed+j)%3]
  plant(p,pos,z,h,tint,close,.11,w/count*.92,.554)
 }
}
function seat(p:Pen,x:number,z:number,w:number,coast:boolean,close:boolean){
 const stone=coast?0xc2bdb1:0x59615e
 for(const s of [-1,1])p.box(x+s*w*.365,.251,z,coast?.21:.104,.446,.49,stone)
 if(close&&!coast)for(let j=0;j<4;j++)p.box(x,.514,z+(j-1.5)*.135,w,.073,.116,0x925f3f)
 else p.box(x,.494,z,w,.109,.564,coast?0xdad7c5:0x986545)
 if(!coast){
  for(const s of [-1,1])p.box(x+s*w*.365,.684,z-.219,.083,.649,.09,stone,-.121)
  p.box(x,.866,z-.248,w,.237,.075,0x8b593c,-.121)
 }
}
function drying(p:Pen,x:number,z:number,w:number,seed:number,close:boolean){
 const pole=0x746451
 for(const sign of [-1,1]){
  p.box(x+sign*w*.47,.978,z,.061,1.9,.061,pole)
  p.box(x+sign*w*.47,.095,z,.128,.118,.63,0x655f54)
 }
 p.box(x,1.875,z,w,.051,.048,pole)
 for(let j=0;j<3;j++){
  const xx=x+(j-1)*w*.286,h=.63+.089*((seed+j*3)%5)
  const tint=[0x597487,0xe0d6b4,0xaf6a51,0x96afac,0xd5c5be][(seed+j*3)%5]
  p.box(xx,1.86-h/2,z,w*.224,h,.058,tint,.036*(j-1))
  if(close)p.box(xx,1.767,z+.04,w*.224,.241,.041,tint)
 }
}
function goods(p:Pen,x:number,z:number,wide:boolean,seed:number,close:boolean){
 for(const s of [-1,1])p.box(x,.091,z+s*.275,2.11,.116,.14,0x826246)
 p.box(x,.19,z,2.15,.102,.86,0xa48260)
 for(let j=0;j<3;j++)for(let k=0;k<(wide&&j!==2?2:1);k++){
  const tint=wide?((seed+j)%2?0xa78259:0xbda178):[0x466857,0xa8763e,0x556979][(seed+j)%3]
  const u=x+(j-1)*.688,v=.493+.529*k
  p.box(u,v,z,.658,.51,.771,tint)
  if(!close)continue
  p.box(u,v+.144,z+.389,.254,.074,.019,wide?0xdecfae:0x3c4140)
  p.box(u,v+.261,z,.081,.014,.783,wide?0xdac38f:0x756249)
 }
}

export function drawPatch(p:Pen,b:Tower,f:Patch,mat:T.Material,close:boolean,solids:Bounds,fixtures=false){
 const {w,depth,slot,seed}=f,d=b.district!,zone=d.kind
 const half=depth/2,side=slot===0?-1:slot===1?1:seed%2?1:-1
 const edge=-half+.651
 p.at(f.x,f.z,f.a)
 const court=slot===4||slot===2||slot===5
 const tree=court&&w>5.1&&depth>=4.3&&zone!==6&&(slot===4||seed%4!==0)
 const planted=tree||court&&zone!==6&&zone!==3&&seed%3!==0
 const width=planted?Math.min(w*.508,3.65):w-.018
 const dx=planted?-side*(w-width)*.488:0
 p.primitive(plane,dx,.024,0,width,1,depth-.015,paving[zone],0,0,0,mat)
 function stripe(x:number,z:number,width:number,length:number,tint=border[zone]){
  p.primitive(plane,x,.041,z,width,1,length,tint)
 }
 if(slot===3||slot===6){
  for(const s of [-1,1])stripe(s*(w/2-.133),0,.165,depth-.08)
  if(slot===3&&b.base>2.92)entrance(p,b,d.face,Math.min(1.78,depth),close)
  return 0
 }
 if(planted){
  stripe(dx+side*(width*.5-.127),0,.193,depth-.083)
  if(tree)shadeTree(p,f,solids,zone)
  const span=Math.min(w-width-.174,5.43)
  planting(p,span,side*(w-span-.14)*.5,edge,seed,close,zone===5)
  if(!tree&&depth>4.3)planting(p,span*.61,side*(w-span*.61-.14)*.5,half-.62,seed+91,close,zone===5)
  return +tree
 }
 if(zone===6&&w>3.1){
  for(const s of [-1,1])stripe(s*(w*.5-.2),0,.115,depth-.22)
  if(depth>3)for(let j=0;j<4;j++)stripe(-w*.29+j*.193*w,half-.37,w*.099,.16,0xdfd7b4)
 }else if(zone===3){
  stripe(0,half-.25,w-.09,.24)
  if(close)for(let j=1;j<Math.ceil(w/1.3);j++)stripe(w*(j/Math.ceil(w/1.3)-.5),0,.042,depth-.07)
 }else{
  stripe(side*(w*.5-.136),0,.153,depth-.13)
  if(zone===5||zone===1||zone===7){
   stripe(0,half-.124,w-.082,.161)
   if(close)for(let j=1;j<(depth-1)/1.18;j++)stripe(0,half-.122-j*1.18,w-.17,.038)
  }
 }
 if(w<1.76||depth<2.23)return 0
 // Keep the door and the street edge open. The only fixed objects are at
 // the outer end of a vetted shoulder. The solid and its mesh share a tile.
 const garden=zone!==6&&zone!==3&&(court||seed%5===0||zone===7||zone===2&&seed%3===0)
 if(garden){
  const span=Math.min(w-.24,zone===7?5.4:4.7)
  const x=side*(w-span-.18)*.5
  planting(p,span,x,edge,seed,close,zone===5)
  if(depth>4.3&&zone!==5&&seed%3===0)planting(p,span*.653,side*(w-span*.653-.18)*.5,half-.584,seed+1,close,false)
  if(w<span+2.65||zone===7)return 0
 }
 if(w<2.85||seed%7===3||zone===3&&seed%3!==0)return 0
 const u=(garden?-side:side)*(w/2-1.29)
 const pos=offset(f,u,edge)
 if(Math.abs(terrainY(pos.x,pos.z)-terrainY(f.x,f.z))>.17)return 0
 let height=.998,span=2.1,extent=.59
 if(fixtures&&zone!==6&&zone!==7&&seed%5<2){
  // Use the already-vetted shoulder and leave the centre of the door open.
  p.at(pos.x,pos.z,f.a)
  if(seed%5===1&&court){bins(p,seed,close);height=1.02;span=1.8;extent=.6}
  else{scooter(p,seed,close);height=1.25;span=1.78;extent=.73}
  p.at(f.x,f.z,f.a)
 }else if(zone===6||zone===3){
  goods(p,u,edge,zone===6,seed,close);height=zone===6?1.29:.786;span=2.17;extent=.876
 }else if((zone===4||zone===7||zone===5)&&seed%3===1){
  drying(p,u,edge,2.19,seed,close);height=1.942;span=2.16;extent=.62
 }else{
  const stone=zone===5||zone===1&&seed%2===0
  seat(p,u,edge,span,stone,close)
  if(stone)height=.55
 }
 if(close)p.shade(u,edge,span*1.074,extent*1.3,.049)
 solids.add(pos.x,pos.z,span,extent,f.a,height)
 return 1
}

// Generic shop categories only. They have no map IDs, addresses, prices or
// interactions. Use the same material for all the signs in a streamed tile.
function shopAtlas(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=1024
 const ctx=canvas.getContext('2d')!
 const signs=['茶叶','面线糊','五金水电','家常小炒','鲜果','便利店','窗帘布艺','药房','沙茶面','干洗','文具','糕点','米店','理发','日用百货','早餐']
 const colors=['#2b5548','#913326','#354f6a','#7b4430','#527348','#936329','#475972','#346158']
 ctx.textAlign='center';ctx.textBaseline='middle'
 const tiles=signs.map((text,i)=>{
  const x=i%2,y=Math.floor(i/2)
  ctx.save();ctx.translate(512*x,128*y)
  ctx.fillStyle=colors[i%8];ctx.fillRect(0,0,512,128)
  ctx.strokeStyle='#d6c195';ctx.lineWidth=2;ctx.strokeRect(8,8,496,112)
  ctx.fillStyle='#fff2ce';ctx.font='bold 78px "Microsoft YaHei",sans-serif'
  ctx.fillText(text,256,66,456);ctx.restore()
  const tile=new T.PlaneGeometry(),uv=tile.attributes.uv
  for(let k=0;k<4;k++)uv.setXY(k,(x+.006+.988*uv.getX(k))/2,1-(y+.01+.98*(1-uv.getY(k)))/8)
  return tile
 })
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return {tiles,mat:new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x5c5146})}
}
let shops:ReturnType<typeof shopAtlas>|undefined
export function localDetails(p:Pen,b:Tower,close:boolean){
 const d=b.district!
 if(!b.existing||!b.frontLevel||b.w<5||b.h<4)return
 const v=d.variant
 const f=face(b,0)
 p.at(f.x,f.z,f.a)
 if(d.kind===3&&v%6!==2&&b.frontLevel>3.1){
  const span=Math.min(b.w*.81,4.21+(v%4)*.51),u=v%3===0?(b.w-span)*.259:0
  const y=Math.min(3.55,b.frontLevel-.16)
  const atlas=shops??=shopAtlas()
  p.box(u,y,.17,span+.142,.849,.25,d.trim)
  p.primitive(atlas.tiles[(v>>>3)%16],u,y,.304,span,.786,1,0xffffff,0,0,0,atlas.mat)
  if(close)for(const i of [-1,1])p.box(u+i*span*.378,y+.445,.276,.247,.081,.238,0x3a4141)
 }else if(d.kind===6){
  const ht=b.h-.44
  for(const j of [-1,1]){
   const x=j*(b.w*.5-.5)
   p.box(x,ht*.5,.129,.12,ht,.143,0x4c6370)
   if(close)for(let i=0;i<4;i++)p.box(x,.26+i*.33,.213,.225,.327,.066,i%2?0xd8ab43:0x333c3e)
  }
  if(b.w>13)p.box(0,Math.min(b.frontLevel-.08,4.98),.448,5.48,.177,1.183,d.trim)
 }else if(d.kind===5&&close){
  for(const s of [-1,1])for(let j=0;j<Math.min(11,Math.floor(b.h/.533));j++){
   p.box(s*(b.w/2-.234),j*.533+.274,.15,j%2?.439:.29,.516,.086,j%2?0xdcd6be:0xb9baae)
  }
 }else if(d.kind===7&&b.h>6.5&&b.w>8&&close){
  for(let j=-1;j<=1;j++)p.box(j*1.11,b.h-.58,.156,.101,.469,.703,0x664331,.42)
 }
 if(b.pitched||b.h>15.98||b.h<6.3||b.d<6.3||d.kind===6||d.kind===8||v%4===0)return
 p.at(b.x,b.z,b.a)
 const h=b.h+.213
 for(const i of [-1,1]){
  p.box(i*(b.w/2-.084),h+.209,0,.166,.442,b.d,d.stone)
  p.box(0,h+.209,i*(b.d/2-.084),b.w,.442,.166,d.stone)
 }
 const x=(v%2?1:-1)*b.w*.243,z=-b.d*.192
 if(v%3===1){
  p.box(x,h+.934,z,2.257,1.88,1.953,d.wall)
  p.box(x,h+1.93,z,2.511,.154,2.18,d.trim)
  p.box(x,h+.854,z+.994,.815,1.736,.06,0x4e5554)
 }else{
  p.cyl(x,h+.825,z,.699,.699,1.66,0x9ca7aa,9)
  p.cyl(x,h+1.704,z,.364,.742,.153,0xb5c0c0,9)
  if(close)for(const y of [.252,.877,1.47])p.cyl(x,h+y,z,.731,.731,.062,0x788c94,9)
 }
}
