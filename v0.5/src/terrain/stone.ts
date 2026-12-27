import * as T from 'three'
import {crestWalk} from './crest'
import {relief,terrainY} from './height'

// Flights are illustrative. The OSM geometry identifies a footway, but
// contains neither a count nor a survey of individual stone treads.
type Flight={x:number,z:number,dx:number,dz:number,pitch:number,levels:number[],s:number}
const half=1.48

// Short apron around the monument. A narrow bed of segmented granite
// pavers meets the original mapped strip at the edge of the protected site.
function paving(){
 const {path,breaks}=relief!.branch
 const pos:number[]=[],rgb:number[]=[],index:number[]=[],colour=new T.Color()
 const start=7,end=breaks[1]
 function edge(s:number,side:number){
  const j=Math.max(1,path.findIndex(p=>p[2]>=s))
  const [x,z,a]=path[j-1],[u,v,b]=path[j]
  const t=(s-a)/(b-a),X=x+t*(u-x)-side*(v-z)/(b-a),Z=z+t*(v-z)+side*(u-x)/(b-a)
  pos.push(X,terrainY(X,Z)+.026,Z);rgb.push(colour.r,colour.g,colour.b)
 }
 for(let j=1;j<path.length&&path[j-1][2]<end;j++){
  const a=Math.max(start,path[j-1][2]),b=Math.min(end,path[j][2])
  const n=Math.ceil((b-a)/.79)
  for(let k=0;k<n;k++){
   const s=a+(b-a)*k/n+.001,e=a+(b-a)*(k+1)/n-.001
   for(let u=-1;u<=1;u++){
    const i=pos.length/3
    colour.setHex([0xa9a494,0xa49e91,0xb5af9e,0xaaa697][(k*7+u+1+j)%4])
    const l=u*.73-.365,r=l+.73
    edge(s,l);edge(e,l);edge(e,r);edge(s,r)
    index.push(i,i+1,i+2,i+2,i+3,i)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(index);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 mesh.receiveShadow=true;mesh.name='老君岩 · 像前石径示意'
 return mesh
}
export function mountainStone(scene:T.Scene,offRoad:(x:number,z:number)=>boolean){
 const flights:Flight[]=[]
 let count=0
 // Include the common climb once. Reserve the statue apron for the existing
 // site model. Streets above the first steps carry traffic, so leave them bare.
 if(relief)for(const route of [relief,relief.branch]){
 const {path,breaks}=route
 for(let i=1;i<path.length;i++){
  let [x,z,s]=path[i-1],[u,v,e]=path[i]
  if(route===relief){
   if(e<breaks[3]+320||s>=breaks[8]&&e<=breaks[9]||s>=breaks[10]&&e>breaks[11]-152)continue
  }else if(s<breaks[1]||e>breaks[4])continue
  if(terrainY(x,z)>terrainY(u,v)){[x,z,u,v]=[u,v,x,z]}
  const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
  const h=(r:number,w=0)=>terrainY(x+dx*r-dz*w,z+dz*r+dx*w)
  // End the flights before each turn. Both landings and the side path
  // remain on the underlying continuous roadbed.
  const pad=3.2,run=length-2*pad
  if(run<3)continue
  const rise=h(length-pad)-h(pad)
  if(rise/run<.21)continue
  const n=Math.max(1,Math.ceil(rise/.165),Math.ceil(run/.52))
  const pitch=run/n,levels:number[]=[]
  for(let k=0;k<n;k++){
   const r=pad+(k+1)*pitch
   const top=Math.max(h(r),h(r,-half),h(r,half))+.043
   // No tall first riser, exposed cliff at a side, or step across a fork.
   const low=Math.min(h(r-pitch),h(r-pitch,half),h(r-pitch,-half))
   if(top-low>.29||top-h(r-pitch)>.247||top<h(r-pitch)+.06)levels.push(NaN)
   else{levels.push(top);count++}
  }
  if(levels.some(Number.isFinite))flights.push({x:x+pad*dx,z:z+pad*dz,dx,dz,pitch,levels,s:s+pad})
 }
 }
 const minX=Math.min(relief?.branch.path[0][0]??Infinity,...flights.map(f=>f.x))-110,maxX=Math.max(relief?.branch.peak[0]??-Infinity,...flights.map(f=>f.x))+110
 const minZ=Math.min(...flights.map(f=>f.z))-110,maxZ=Math.max(relief?.branch.path[0][1]??-Infinity,...flights.map(f=>f.z))+110
 function surface(x:number,z:number,floor:number|null){
  if(floor==null||x<minX||z<minZ||x>maxX||z>maxZ)return floor
  for(const f of flights){
   const u=x-f.x,v=z-f.z
   if(Math.abs(u*f.dz-v*f.dx)>half)continue
   const index=Math.floor((u*f.dx+v*f.dz)/f.pitch)
   const y=f.levels[index]
   if(Number.isFinite(y))return Math.max(floor,y)
  }
  return floor
 }
 let group:T.Group|undefined
 function build(){
  const g=new T.Group()
  g.name='清源山 · 花岗岩步道'
  const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),rot=new T.Quaternion(),up=new T.Vector3(0,1,0)
  const stone=new T.MeshLambertMaterial({color:0xffffff})
  const slab=new T.BoxGeometry(1,1,1),shade=new T.Color()
  const steps=new T.InstancedMesh(slab,stone,count)
  steps.name='清源山 · 踏面'
  const edges=new T.InstancedMesh(slab,stone,count*2)
  edges.name='清源山 · 路缘'
  const colour=[0x9f9b8e,0xaaa699,0xaca99d,0xa29f95,0xb6b0a4,0xb2ac9d,0xa6a49d]
  let index=0
  for(const f of flights){
   rot.setFromAxisAngle(up,Math.atan2(f.dx,f.dz))
   for(let k=0;k<f.levels.length;k++){
    const y=f.levels[k]
    if(!Number.isFinite(y))continue
    const along=(k+.5)*f.pitch,x=f.x+along*f.dx,z=f.z+along*f.dz
    steps.setMatrixAt(index,matrix.compose(pos.set(x,y-.168,z),rot,scale.set(2*half,.336,f.pitch+.0001)))
    steps.setColorAt(index,shade.setHex(colour[(index*5+k)%7]))
    for(let side=0;side<2;side++){
     const w=(side-.5)*(2*half+.19)
     edges.setMatrixAt(2*index+side,matrix.compose(pos.set(x-w*f.dz,y-.17,z+w*f.dx),rot,scale.set(.19,.34,f.pitch-.004)))
     edges.setColorAt(2*index+side,shade.setHex(index%3===1?0x777367:0x828072))
    }
    index++
   }
  }
  steps.receiveShadow=edges.receiveShadow=true
  g.add(steps,edges,paving(),crestWalk())
  // Cluster weathered boulders on the uphill shoulder. Low shrubs and
  // granite share geometry. Always leave the forks and approach pads clear.
  let seed=915173
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const brush=new T.InstancedMesh(new T.DodecahedronGeometry(1),stone,count*3)
  brush.name='清源山 · 坡岸山石与灌丛（示意）'
  const angles=new T.Euler()
  let used=0
  for(const f of flights){
   const len=f.levels.length*f.pitch
   for(let u=2;u<len-2;u+=.88+rand()*1.35){
    const baseX=f.x+f.dx*u,baseZ=f.z+f.dz*u
    const side=terrainY(baseX-f.dz*4,baseZ+f.dx*4)>terrainY(baseX+f.dz*4,baseZ-f.dx*4)?1:-1
    const cluster=Math.sin(.33*(f.s+u))+.66*Math.cos(.93*(f.s+u))
    for(let j=0;j<3&&used<brush.instanceMatrix.count;j++){
     const rock=j===0
     if(rock&&cluster<-.53||!rock&&rand()<.23)continue
     const w=rock?side*(3.1+rand()*.86):(j===1?-1:1)*(2.6+rand()*3.9)
     const x=baseX-f.dz*w,z=baseZ+f.dx*w
     if(!offRoad(x,z))continue
     const r=rock?.49+.22*cluster+.38*rand():.28+rand()*.48
     const y=terrainY(x,z)
     pos.set(x,y+(rock?-.11:.06)*r,z)
     rot.setFromEuler(angles.set(rand()*.48,Math.atan2(f.dx,f.dz)+rand()*.53,rand()*.42,'YXZ'))
     scale.set(r*(rock?.82:1),r*(rock?.83:.76)*(.81+rand()*.6),r*1.38)
     brush.setMatrixAt(used,matrix.compose(pos,rot,scale))
     shade.setHex(rock?(rand()<.56?0x877f71:0x797667):(rand()<.52?0x71833c:0x415d32))
     brush.setColorAt(used++,shade.multiplyScalar(.7+.55*rand()))
    }
   }
  }
  brush.count=used
  brush.receiveShadow=brush.castShadow=true
  g.add(brush)
  scene.add(g)
  return g
 }
 function update(x:number,z:number){
  if(!count)return
  const visible=x>minX-360&&x<maxX+360&&z>minZ-360&&z<maxZ+360
  if(visible)group??=build()
  if(group)group.visible=visible
 }
 return {surface,update,count,flights}
}
