import * as T from 'three'
import {sin,cos,type Pair} from '../geometry'
import {face,offset,type Front,type Tower} from './towerPlan'

// One indexed envelope per streamed material batch, including the terraces.
// Dimensions are measured before terrain alignment, so moving a building up
// a hill never changes the floor number or slides a band across a window.
export class Envelopes{
 private xyz:number[]=[]
 private n:number[]=[]
 private tint:number[]=[]
 private plane:number[]=[]
 private info:number[]=[]
 private ix:number[]=[]
 private rgb=new T.Color()
 private quad(){
  const i=this.xyz.length/3
  this.ix.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 private vertex(x:number,y:number,z:number,nx:number,ny:number,nz:number,t:Tower,u:number,width:number,role:number){
  const f=t.frontage
  this.xyz.push(x,f?y<0?f.foot:y+f.datum:y,z);this.n.push(Math.round(nx*127),ny*127,Math.round(nz*127))
  this.tint.push(this.rgb.r,this.rgb.g,this.rgb.b)
  this.plane.push(u,f&&y<0?f.foot-f.datum:y,width,role*t.h)
  this.info.push(t.style+8*(f?.family??t.finish??0),(t.seed>>>8)%16381,t.base,t.step)
 }
 wall(t:Tower,f:Front,lo:number,hi:number,role=1,bias=0){
  if(f.w<.002||hi-lo<.2)return
  const l=offset(f,-f.w*.5,bias),r=offset(f,f.w*.5,bias)
  const nx=-sin(f.a),nz=cos(f.a)
  this.rgb.setHex(t.color);this.quad()
  for(const y of [lo,hi]){
   this.vertex(l.x,y,l.z,nx,0,nz,t,0,f.w,role)
   this.vertex(r.x,y,r.z,nx,0,nz,t,f.w,f.w,role)
  }
 }
 private roof(t:Tower,h:number,cut:number){
  const w=t.w/2-cut,d=t.d/2-cut
  this.rgb.setHex(t.roof);this.quad()
  for(const v of [d,-d])for(const u of [-w,w]){
   const q=offset(t,u,v)
   this.vertex(q.x,h,q.z,0,1,0,t,u,0,0)
  }
 }
 volume(t:Tower){
  const zone=(lo:number,hi:number,cut:number)=>{
   for(let s=0;s<4;s++)this.wall(t,face(t,s,cut),lo,hi,s%2?-1:1)
   this.roof(t,hi,cut)
  }
  if(t.plain)zone(-.125,t.h,0)
  else{
   zone(-.125,t.shoulder,0)
   zone(t.shoulder,t.top,t.inset)
   if(t.top<t.h)zone(t.top,t.h,t.inset*1.93)
  }
 }
 // The ground entrance remains on the playable box. Above it follow the
 // clipped survey polygon, including concave corners, at every streaming LOD.
 mapped(t:Tower,ring:Pair[]){
  const points=ring.map(([x,z])=>new T.Vector2(x,z))
  const triangles=T.ShapeUtils.triangulateShape(points,[])
  if(!triangles.length){this.volume(t);return}
  const lower=Math.min(t.base,t.h-.4)
  for(let i=0;i<4;i++)this.wall(t,face(t,i),-.125,lower,i%2?-1:1)
  this.roof(t,lower,0)
  const reverse=T.ShapeUtils.area(points)>0
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
   const a=Math.atan2(v-z,u-x)+(reverse?Math.PI:0)
   this.wall(t,{x:(x+u)*.5,z:(z+v)*.5,a,w:Math.hypot(u-x,v-z)},lower,t.h,-1)
  }
  const start=this.xyz.length/3
  this.rgb.setHex(t.roof)
  for(const [x,z] of ring)this.vertex(x,t.h,z,0,1,0,t,0,0,0)
  for(const [i,j,k] of triangles){
   const a=points[i],b=points[j],c=points[k]
   const up=(b.x-a.x)*(c.y-a.y)<(b.y-a.y)*(c.x-a.x)
   this.ix.push(start+i,start+(up?j:k),start+(up?k:j))
  }
 }
 footprint(t:Tower,ring:Pair[]){
  let area=0
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
   area+=x*v-z*u
  }
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
   const w=Math.hypot(u-x,v-z)
   if(w<2.14)continue
   const a=Math.atan2(v-z,u-x)+(area>0?Math.PI:0)
   this.wall(t,{x:(x+u)*.5,z:(z+v)*.5,a,w},.09,t.h-.08,-1,.042)
  }
 }
 finish(mat:T.Material){
  if(!this.ix.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true))
  g.setAttribute('color',new T.Float32BufferAttribute(this.tint,3))
  g.setAttribute('qzFace',new T.Float32BufferAttribute(this.plane,4))
  g.setAttribute('qzPlan',new T.Float32BufferAttribute(this.info,4))
  g.setIndex(this.ix)
  const mesh=new T.Mesh(g,mat)
  mesh.castShadow=mesh.receiveShadow=true;mesh.name='百镇 · 分层建筑立面'
  return mesh
 }
}

// Original trim belongs to a shared solid batch with the roads. Separate
// only complete, dimension-matched Pen boxes. Do this before drape(), which
// may split the road triangles and interpolate their cross sections.
export const centerKey=(x:number,z:number)=>Math.round(x*10)*4194304+Math.round(z*10)
type Legacy={x:number,z:number,w:number,d:number,h:number}
export function legacyTrim(mesh:T.Mesh,plots:Legacy[]){
 const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,index=g.index
 if(!index||!p||!n||!plots.length)return
 const bySite=new Map<number,Legacy>()
 for(const b of plots)bySite.set(centerKey(b.x,b.z),b)
 if(!bySite.size)return
 // Reconstructing a centre from different float32 boxes may put them on
 // opposite sides of a decimetre boundary, especially in the southern towns.
 function locate(x:number,z:number){
  const k=centerKey(x,z),hit=bySite.get(k)
  if(hit)return hit
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   const alt=bySite.get(k+dx*4194304+dz)
   if(alt&&Math.abs(alt.x-x)<.035&&Math.abs(alt.z-z)<.035)return alt
  }
 }
 const ids=index.array,retired:number[]=[]
 const equal=(a:number,b:number)=>Math.abs(a-b)<.028
 for(let k=0;k+35<ids.length;k+=3){
  const i=ids[k]
  if(i+23>=p.count||ids[k+1]!==i+2||ids[k+2]!==i+1||ids[k+35]!==i+21)continue
  // A corrected low-rise plan also supersedes the old two pitched roof
  // panels and ridge. Only split exact county.ts Pen boxes at their datum.
  if(Math.abs(n.getY(i+8)-cos(.27))<.006){
   const w=Math.hypot(p.getX(i+17)-p.getX(i+16),p.getZ(i+17)-p.getZ(i+16))
   const d=(Math.hypot(p.getX(i+20)-p.getX(i+17),p.getZ(i+20)-p.getZ(i+17),p.getY(i+20)-p.getY(i+17))-.48)/.528
   if(w>3&&d>2&&equal(p.getY(i)-p.getY(i+2),.28*cos(.27))){
    const sign=Math.sign(p.getY(i+20)-p.getY(i+17))
    const x=(p.getX(i+16)+p.getX(i+22))*.5+sign*(p.getZ(i+17)-p.getZ(i+16))*.25*d/w
    const z=(p.getZ(i+16)+p.getZ(i+22))*.5-sign*(p.getX(i+17)-p.getX(i+16))*.25*d/w
    const b=locate(x,z)
    if(b&&b.h<16&&equal(w,b.w+.92)&&equal(d,b.d)&&equal((p.getY(i+16)+p.getY(i+22))*.5,b.h+b.d*.064)){
     retired.push(k);k+=33
    }
   }
   continue
  }
  if(n.getY(i+8)<.995||n.getY(i+12)>-.995)continue
  const val=p.getY(i)-p.getY(i+2)
  if(!equal(val,.14)&&!equal(val,2.67)&&!equal(val,.47)&&!equal(val,.32)&&!equal(val,2.18)&&!equal(val,.26))continue
  const x=(p.getX(i+16)+p.getX(i+20))*.5,z=(p.getZ(i+16)+p.getZ(i+20))*.5
  const w=Math.hypot(p.getX(i+17)-p.getX(i+16),p.getZ(i+17)-p.getZ(i+16))
  const d=Math.hypot(p.getX(i+20)-p.getX(i+17),p.getZ(i+20)-p.getZ(i+17))
  const mid=p.getY(i)-val*.5
  let match=false
  if(equal(val,2.18)){
   const u=p.getX(i+17)-p.getX(i+16),v=p.getZ(i+17)-p.getZ(i+16)
   const b=locate(x-u*.16/.29,z-v*.16/.29)
   match=!!b&&equal(w,b.w*.29)&&equal(d,b.d*.45)&&equal(mid,b.h+1.24)
  }else{
   const b=locate(x,z)
   if(!b)continue
   const skirt=equal(val,2.67)&&equal(mid,1.3)
   const band=equal(val,.14)&&mid>4.1&&mid<b.h&&equal((mid-4.2)/3.2,Math.round((mid-4.2)/3.2))
   const cap=equal(val,.47)&&equal(mid,b.h+.18)
   const flat=equal(val,.32)&&equal(mid,b.h+.16)
   const excess=skirt?.24:band?.32:cap?.42:flat?.25:0
   const ridge=b.h<16&&equal(val,.26)&&equal(mid,b.h+b.d*.135)&&equal(w,b.w+1.04)&&equal(d,.4)
   match=ridge||excess>0&&equal(w,b.w+excess)&&equal(d,b.d+excess)
  }
  if(match){retired.push(k);k+=33}
 }
 if(!retired.length)return
 const left=new (ids.constructor as T.TypedArrayConstructor)(ids.length-retired.length*36)
 let prev=0,at=0
 for(const k of retired){
  left.set(ids.subarray(prev,k),at);at+=k-prev;prev=k+36
 }
 left.set(ids.subarray(prev),at)
 const old=copyBoxes(mesh,retired)
 g.setIndex(new T.BufferAttribute(left,1))
 return old
}

// Compact copies keep the quality toggle reversible without sharing GPU
// attributes across independently draped/disposed meshes.
export function copyBoxes(mesh:T.Mesh,indices:number[]){
 const src=mesh.geometry,geo=new T.BufferGeometry(),idx=src.index!.array
 for(const [name,a] of Object.entries(src.attributes)){
  const size=a.itemSize*24
  const data=new (a.array.constructor as T.TypedArrayConstructor)(indices.length*size)
  for(let j=0;j<indices.length;j++){
   const first=idx[indices[j]]*a.itemSize
   data.set(a.array.subarray(first,first+size),j*size)
  }
  geo.setAttribute(name,new T.BufferAttribute(data,a.itemSize,a.normalized))
 }
 const list:number[]=[]
 for(const [j,k] of indices.entries())for(let q=0;q<36;q++)list.push(j*24+idx[k+q]-idx[k])
 geo.setIndex(list)
 const part=new T.Mesh(geo,mesh.material)
 part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow
 return part
}
