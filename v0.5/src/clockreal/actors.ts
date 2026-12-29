import * as T from 'three'
import type {Art,Model} from './assets'
import {actorLevel} from './actorLod'
import type {Person} from '../crowd/types'
import {sin,cos,clamp,hypot,PI} from '../geometry'
import {capacity} from '../traffic/flow'
import {local} from '../clock100/detail'
const smooth=T.MathUtils.smoothstep

// Smooth the bind weights over the actual triangular surface. Weld UV
// seams for the solve only, so a bent sleeve cannot split along a seam.
function bindSmooth(geo:T.BufferGeometry,ids:Uint16Array,w:Float32Array){
 const p=geo.getAttribute('position'),index=geo.getIndex()!
 const byPoint=new Map<string,number>(),nodes=new Int32Array(p.count)
 const n=13
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*5000)).join(',')
  if(!byPoint.has(key))byPoint.set(key,byPoint.size)
  nodes[i]=byPoint.get(key)!
 }
 let heat=new Float32Array(byPoint.size*n),dst=heat.slice()
 const degree=new Float32Array(byPoint.size),edges=new Int32Array(index.count*2)
 for(let i=0;i<p.count;i++){
  const v=nodes[i]*n
  for(let j=0;j<2;j++)heat[v+ids[i*4+j]]=w[i*4+j]
 }
 for(let i=0;i<index.count;i++){
  const a=nodes[index.getX(i)],b=nodes[index.getX(i%3===2?i-2:i+1)]
  edges[2*i]=a*n;edges[2*i+1]=b*n;degree[a]++;degree[b]++
 }
 for(let iter=0;iter<12;iter++){
  dst.fill(0)
  for(let i=0;i<edges.length;i+=2){
   const a=edges[i],b=edges[i+1]
   for(let j=0;j<n;j++){dst[a+j]+=heat[b+j];dst[b+j]+=heat[a+j]}
  }
  for(let i=0;i<degree.length;i++){
   const f=.77/Math.max(1,degree[i])
   for(let j=i*n;j<(i+1)*n;j++)dst[j]=heat[j]*.23+dst[j]*f
  }
  const tmp=dst;dst=heat;heat=tmp
 }
 for(let i=0;i<p.count;i++){
  const k=i*4
  w.fill(0,k,k+4)
  for(let j=0;j<n;j++){
   const value=heat[nodes[i]*n+j]
   if(value<=w[k+3])continue
   let ix=k+3
   while(ix>k&&value>w[ix-1]){w[ix]=w[ix-1];ids[ix]=ids[ix-1];ix--}
   w[ix]=value;ids[ix]=j
  }
  const sum=w[k]+w[k+1]+w[k+2]+w[k+3]
  if(!sum)w[k]=1
  else for(let j=k;j<k+4;j++)w[j]/=sum
 }
}

function groundShade(){
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d')!,gradient=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [r,alpha] of [[0,1],[.27,.78],[.53,.338],[.74,.102],[1,0]])gradient.addColorStop(r,'rgba(12,9,8,'+alpha+')')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96)
 const tex=new T.CanvasTexture(c),geo=new T.PlaneGeometry(1,1).rotateX(-PI/2)
 return (parent:T.Object3D,w:number,d:number,opacity:number)=>{
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,opacity,depthWrite:false}))
  mesh.scale.set(w,1,d);mesh.position.y=.036;parent.add(mesh)
  return mesh
 }
}
const shade=groundShade()

// The imported CC0 people stand at rest. Weight the original vertices to a
// hip, chest, head, paired thigh/shin/feet and upper/lower arm chain.
function rig(geo:T.BufferGeometry){
 geo.computeBoundingBox()
 const h=geo.boundingBox!.max.y,p=geo.getAttribute('position')
 const ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)/h,y=p.getY(i)/h,a=Math.abs(x),k=x<0?3:8
  let j=0,m=0,t=0
  if(y<.36||(y<.533&&a<.104)){
   const side=smooth(a,.001,.028)
   if(y<.126){j=k+2;m=k+1;t=smooth(y,.037,.092)}
   else if(y<.404){j=k+1;m=k;t=smooth(y,.236,.315)}
   else{j=0;m=k;t=(1-smooth(y,.455,.535))*side}
  }else if(y>.88){j=2;m=1;t=1-smooth(y,.88,.913)}
  else if(a>.111&&y>.365&&y<.84){
   if(y<.715){j=k+4;m=k+3;t=smooth(y,.577,.68)}
   else{j=1;m=k+3;t=(1-smooth(y,.766,.835))*smooth(a,.111,.142)}
  }else if(y<=.495){
   j=k;m=0;t=smooth(y,.43,.515)
  }else{
   j=0;m=1;t=smooth(y,.50,.70)
  }
  ids[i*4]=j;ids[i*4+1]=m;weights[i*4]=1-t;weights[i*4+1]=t
 }
 bindSmooth(geo,ids,weights)
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 return h
}
function human(src:Model,h:number){
 const mesh=new T.SkinnedMesh(src.geometry,src.material)
 const b:T.Bone[]=[]
 function bone(parent:number,x:number,y:number,z=0){
  const joint=new T.Bone()
  joint.position.set(x*h,y*h,z*h)
  if(parent<0)mesh.add(joint)
  else b[parent].add(joint)
  b.push(joint)
 }
 bone(-1,0,.51);bone(0,0,.108);bone(1,0,.262)
 for(const side of [-1,1]){
  const j=b.length
  bone(0,.057*side,0);bone(j,0,-.237);bone(j+1,0,-.222)
  bone(1,.111*side,.18);bone(j+3,.024*side,-.172)
 }
 mesh.bind(new T.Skeleton(b));mesh.castShadow=mesh.receiveShadow=true
 // Use a conservative local walking envelope rather than the bind pose or
 // the initial frame's skinned vertices. Includes swinging forearms and feet.
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,h*.5,0),h*.73)
 mesh.frustumCulled=true
 shade(mesh,1.13,1.23,.5)
 const feet=[shade(mesh,.368,.587,.75),shade(mesh,.368,.587,.75)]
 function pose(a:number,amount:number,clock:number,off:number){
  const stride=sin(a)*.148*amount
  const down=(.003+.027*amount*amount*Math.abs(sin(a)))
  b[0].position.y=(.51-down)*h
  b[0].rotation.y=-stride*.45
  b[1].rotation.set(.032*amount+.009*cos(clock*1.8+off),stride*.97,.017*amount*cos(a))
  b[2].rotation.y=.12*sin(clock*.74+off)-stride*.39
  for(const s of [-1,1]){
   const j=s<0?3:8
   const step=stride*s,up=Math.max(0,s*cos(a))**2*.042*amount
   const drop=.459-down-up,dist=clamp(hypot(step,drop),.1,.45899)
   const front=-Math.atan2(step,drop)-Math.acos(clamp((dist*dist+.237**2-.222**2)/(.474*dist),-1,1))
   const knee=PI-Math.acos(clamp((.237**2+.222**2-dist*dist)/(2*.237*.222),-1,1))
   b[j].rotation.x=front;b[j+1].rotation.x=knee
   b[j+2].rotation.x=-front-knee+up*1.22
   const foot=feet[s<0?0:1]
   foot.position.set(.057*s*h,.032,step*h+.041)
   foot.material.opacity=.73-7.5*up
   b[j+3].rotation.x=s*stride*.94+.053
   b[j+3].rotation.z=s*(.013+amount*.031)
   b[j+4].rotation.x=-.098-amount*.051
  }
 }
 return {mesh,pose}
}
function auto(src:Model,shape:number){
 const vehicle=new T.Group()
 const body=src.clone()
 const mat=src.material.clone()
 body.material=mat
 mat.envMapIntensity=.91;mat.roughness=.58;mat.metalness=.43
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying float carHeight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarHeight=position.y;')
  s.fragmentShader='varying float carHeight;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float varnish=1.-smoothstep(.026,.155,dot(sampledDiffuseColor.rgb,vec3(.3,.5,.2)));
   roughnessFactor=mix(roughnessFactor,.21,smoothstep(.79,1.03,carHeight)*varnish);
  `)
 }
 vehicle.add(body)
 shade(vehicle,2.71,5.56,.84)
 const lens=new T.MeshBasicMaterial({color:0xfff5df}),stop=new T.MeshBasicMaterial({color:0xf53620})
 const lamps=new T.Group()
 const d=src.geometry.boundingBox!.max.z
 for(const s of [-1,1])for(const end of [-1,1]){
  const light=new T.Mesh(new T.SphereGeometry(1,12,6),end>0?lens:stop)
  light.scale.set(.178,.037,.048)
  light.position.set(s*.63,end>0?.65:.84,end*(d-(shape===1?.158:.129)))
  light.rotation.y=s*end*.44
  lamps.add(light)
 }
 vehicle.add(lamps)
 return {vehicle,lamps,mat,body}
}
export function cast(scene:T.Scene,art:Art,eye?:T.Vector3){
 const range=(x:number,z:number)=>eye?hypot(x-eye.x,z-eye.z):hypot(x,z)
 const reach=eye?61:89
 const people=new T.Group(),vehicles=new T.Group()
 people.name='行人 · 写实替身';vehicles.name='小客车 · 写实替身'
 scene.add(people,vehicles)
 const heights=art.people.map(p=>rig(p.geometry))
 // Small groups at the edge of the plazas, clear of the traffic lanes.
 const outside=new T.Group()
 scene.add(outside)
 const visitors=[
  [31.67,-6.48,1,2.17,0xe7d0b1],[32.84,-6.86,4,-1.32,0xe7d6d0],
  [27.82,-4.54,6,-1.12,0x908e80],[36.11,-7.42,5,2.92,0xe4dfb0],
  [33.58,15.13,2,1.11,0xa7bacb],[34.57,15.62,3,-2.08,0xceb398],
  [23.71,16.89,0,-1.04,0xa4b8c6],[-31.26,-7.64,5,-2.21,0x9eb5e5],
  [-32.48,-8.23,4,.83,0xc1b192]
 ].map(([u,v,i,a,color])=>{
  const visitor=human(art.people[i],heights[i]),[x,z]=local(u,v)
  visitor.mesh.position.set(x,.006,z);visitor.mesh.rotation.y=a
  visitor.mesh.material=art.people[i].material.clone()
  visitor.mesh.material.color.set(color)
  outside.add(visitor.mesh)
  return visitor
 })
 const pop=art.people.map(()=>[] as ReturnType<typeof human>[])
 const mot=art.cars.map(()=>[] as ReturnType<typeof auto>[])
 const bikes=art.riders.map(()=>[] as T.Group[]),r=new Int32Array(4)
 function addRider(i:number,k:number){
  const g=new T.Group(),rider=art.riders[i].clone()
  g.add(rider);shade(g,.96,i===1?1.37:2.39,.73)
  if(i===0){
   const mat=rider.material=rider.material.clone()
   const hue=new T.Color([0xffad10,0x1383de,0xe73826][k%3])
   mat.onBeforeCompile=s=>{
    s.uniforms.coat={value:hue}
    s.fragmentShader='uniform vec3 coat;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 cloth=diffuseColor.rgb;
     float weight=smoothstep(.01,.073,cloth.r-max(cloth.g,cloth.b)*2.5);
     diffuseColor.rgb=mix(cloth,coat*cloth.r,weight);`)
   }
  }
  g.matrixAutoUpdate=false;vehicles.add(g);bikes[i].push(g)
 }
 // Register both rider shaders and the car clear coat before the first
 // traffic tick so their first appearance mid-ride cannot trigger linking.
 if(eye){
  for(let i=0;i<bikes.length;i++)addRider(i,0)
  for(let i=0;i<mot.length;i++){
   const vehicle=auto(art.cars[i],i)
   mot[i].push(vehicle);vehicles.add(vehicle.vehicle)
  }
  vehicles.visible=false
 }
 type Stride={phase:number,x:number,z:number,v:number,t:number,id:number}
 const history=new WeakMap<T.Group,Stride>()
 let serial=0
 const restorePeople:T.Object3D[]=[],restoreCars:number[]=[]
 let walkers:T.Object3D|undefined,batch:T.BatchedMesh|undefined
 const m=new T.Matrix4(),paint=new T.Color()
 const n=new Int32Array(7),c=new Int32Array(4)
 function dress(root:T.Group,clock:number,person?:Person){
  const {x,y,z}=root.position
  if(range(x,z)>reach)return
  let h=history.get(root)
  if(!h){h={phase:serial*1.26,x,z,v:0,t:clock,id:serial++};history.set(root,h)}
  const delta=hypot(x-h.x,z-h.z),dt=clock-h.t
  if(dt>.000001&&delta<1.6){
   h.v+=(Math.min(1.75,delta/dt)-h.v)*(1-Math.exp(-dt*16));h.phase+=delta*5.22
  }
  h.x=x;h.z=z;h.t=clock
  const i=h.id%7,index=n[i]++
  if(!pop[i][index]){
   const a=human(art.people[i],heights[i])
   pop[i].push(a);people.add(a.mesh)
  }
  const a=pop[i][index]
  actorLevel(a.mesh,art.people[i].geometry,range(x,z),12)
  a.mesh.visible=true
  a.mesh.scale.setScalar(.975+.048*Math.abs(sin(h.id*3.84)))
  a.mesh.position.set(x,y+.006,z);a.mesh.rotation.y=person?.yaw??root.rotation.y
  a.pose(person?.phase??h.phase,clamp((person?.speed??h.v)/1.19,0,1),clock,h.id)
 }
 function update(enabled:boolean,time:number,old:T.Group[],moving:readonly Person[],night:boolean){
  outside.visible=people.visible=vehicles.visible=enabled
  if(!enabled)return
  visitors.forEach(({mesh,pose},i)=>{
   mesh.visible=!eye||range(mesh.position.x,mesh.position.z)<reach
   if(mesh.visible)pose(i*4,0,time,i*1.42)
  })
  n.fill(0);c.fill(0);r.fill(0)
  for(const a of people.children)a.visible=false
  for(const a of vehicles.children)a.visible=false
  walkers??=scene.getObjectByName('街头行人')
  batch??=scene.getObjectByName('街头车流') as T.BatchedMesh
  if(walkers?.visible){
   // The flow's roots hold poses only. All visible pedestrian bodies
   // share one dynamic mesh, separate from the ground contact shadows.
   walkers.visible=false;restorePeople.push(walkers)
   for(const a of moving)if(a.root.visible&&range(a.root.position.x,a.root.position.z)<=reach){
    // Keep the simulation roots intact for avoidance and traffic.
    dress(a.root,time,a)
   }
  }
  for(const root of old){
   if(!root.visible||range(root.position.x,root.position.z)>reach)continue
   root.visible=false;restorePeople.push(root);dress(root,time)
  }
  if(!batch?.visible)return
  for(let j=0;j<capacity;j++){
   if(!batch.getVisibleAt(j))continue
   const gi=batch.getGeometryIdAt(j)
   batch.getMatrixAt(j,m);batch.getColorAt(j,paint)
   if(range(m.elements[12],m.elements[14])>(eye?72:108))continue
   if(gi>=12){
    const type=Math.floor(gi/3)-4
    const i=type>=6||type===1?0:[2,0,1,2,3,0][type],k=r[i]++
    if(!bikes[i][k]){
     addRider(i,k)
    }
    const g=bikes[i][k];g.visible=true;g.matrix.copy(m);g.matrixWorldNeedsUpdate=true
    actorLevel(g.children[0] as T.Mesh,art.riders[i].geometry,range(m.elements[12],m.elements[14]),14)
    batch.setVisibleAt(j,false);restoreCars.push(j)
    continue
   }
   const i=gi>=3&&gi<6?1:paint.r>.62?0:paint.r<.1&&paint.b<.25?2:3
   const k=c[i]++
   if(!mot[i][k]){
    const a=auto(art.cars[i],i);mot[i].push(a);vehicles.add(a.vehicle)
   }
   const a=mot[i][k]
   actorLevel(a.body,art.cars[i].geometry,range(m.elements[12],m.elements[14]),17)
   a.vehicle.visible=true;a.vehicle.matrixAutoUpdate=false
   a.vehicle.matrix.copy(m);a.vehicle.matrixWorldNeedsUpdate=true
   a.mat.color.setScalar(1)
   if(i===3)a.mat.color.copy(paint).lerp(new T.Color(0xffffff),.22)
   a.lamps.visible=night
   batch.setVisibleAt(j,false);restoreCars.push(j)
  }
 }
 function restore(){
  for(const root of restorePeople)root.visible=true
  for(const i of restoreCars)batch!.setVisibleAt(i,true)
  restorePeople.length=restoreCars.length=0
 }
 return {update,restore}
}
