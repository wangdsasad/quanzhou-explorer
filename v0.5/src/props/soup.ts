import * as T from 'three'
import {Bounds,PI,sin,cos,random,clamp} from '../geometry'
import {paletteFor,melon,scoop,type SkinID} from './models'

export type Surface={
 walls:Pick<Bounds,'obstructed'>
 floor:(x:number,z:number)=>number|null
 structure:(x:number,z:number,y:number)=>boolean
 bike:T.Group
 people:T.Group[]
 splash:(person:T.Group,t:number)=>void
}
type Contact='街面'|'墙面'|'水面'|'行人'|'电动车'
const gravity=14.5
const flight=()=>({start:new T.Vector3(),v:new T.Vector3(),radius:0,t:0,p:new T.Vector3(),active:false})
type Flight=ReturnType<typeof flight>

function batch(scene:T.Scene,geo:T.BufferGeometry,mat:T.Material,n:number){
 const mesh=new T.InstancedMesh(geo,mat,n)
 mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh)
 return mesh
}
function commit(mesh:T.InstancedMesh){
 mesh.visible=mesh.count>0
 if(mesh.visible){
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
}
// A scalloped puddle and a short-lived crown of water share one unit radius.
// The crown opens outwards while its lobes fall back into the pool.
function splashGeometry(){
 const pool=new T.CircleGeometry(1,64),rim=new T.BufferGeometry()
 const pos=pool.getAttribute('position'),points:number[]=[],colors:number[]=[],index:number[]=[]
 for(let j=0;j<=64;j++){
  const a=j*PI/32,x=cos(a),y=sin(a),r=1+.11*sin(5*a)+.058*cos(9*a)+.07*sin(3*a)
  pos.setXYZ(j+1,x*r,y*r,0)
  const high=.13+.58*Math.pow(.5+.5*sin(9*a+.8*cos(3*a)),4)+.23*cos(5*a)**2
  points.push(.65*x,0,.65*y,x*r,high,y*r)
  colors.push(.11,.74,.89,.88,1,1)
  const k=j*2
  if(j)index.push(k-2,k-1,k,k,k-1,k+1)
 }
 rim.setAttribute('position',new T.Float32BufferAttribute(points,3))
 rim.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 rim.setIndex(index)
 return {pool,rim}
}
export function makeSoup(scene:T.Scene,world:Surface,sound:(type:'splash'|'pop')=>void){
 const {walls,floor,structure,bike,people}=world
 const rng=random(4115),drawing=new T.Object3D(),mark=new T.Color()
 const food=new T.MeshLambertMaterial({emissive:0x361a12,emissiveIntensity:.54})
 const painted=new T.MeshLambertMaterial({vertexColors:true,emissive:0x35150c,emissiveIntensity:.54})
 const cores=batch(scene,scoop(),painted,12)
 const pieces=[
  batch(scene,new T.IcosahedronGeometry(1,1),food,150),
  batch(scene,new T.BoxGeometry(1.58,1.54,1.59),food,150),
  batch(scene,melon(),painted,150)
 ]
 const ringGeo=new T.RingGeometry(.89,1,36)
 const ring=batch(scene,ringGeo,new T.MeshBasicMaterial({transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide}),16)
 const {pool,rim}=splashGeometry()
 let palette=paletteFor('plain')
 const glaze=new T.MeshBasicMaterial({color:palette.pool,transparent:true,opacity:.43,depthWrite:false})
 const syrup=batch(scene,pool,glaze,8)
 const crown=batch(scene,rim,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.74,
  side:T.DoubleSide,depthWrite:false,forceSinglePass:true}),8)
 const bead=batch(scene,new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),25)
 const reticle=batch(scene,new T.RingGeometry(.8,1,40),new T.MeshBasicMaterial({side:T.DoubleSide}),1)
 const flights=Array.from({length:12},flight),probe=flight()
 const bits=Array.from({length:150},()=>({p:new T.Vector3(),v:new T.Vector3(),size:0,age:0,spin:0,kind:0,c:0,h:0,duration:0,bounces:0}))
 const pools=Array.from({length:8},()=>({p:new T.Vector3(),size:0,t:0,water:false}))
 let next=0,chunk=0,spot=0,hits=0,shots=0,lastHit:Contact|''='',hitTime=-10
 let person:T.Group|undefined,ground=0,hit:Contact|undefined
 let target:Contact|''='',distance=0
 function setSkin(id:SkinID){
  const next=paletteFor(id)
  if(next===palette)return
  palette=next
  cores.geometry.dispose();cores.geometry=scoop(id)
  glaze.color.setHex(palette.pool)
  const colors=rim.getAttribute('color')
  if(id==='plain')mark.setRGB(.11,.74,.89)
  else mark.setHex(palette.drop)
  for(let j=0;j<colors.count;j+=2)colors.setXYZ(j,mark.r,mark.g,mark.b)
  colors.needsUpdate=true
 }
 function contact(p:T.Vector3,r:number):Contact|undefined{
  const {x,y,z}=p
  if(walls.obstructed(x,z,y-r,r)||structure(x,z,y))return '墙面'
  for(const n of people){
   if(y<n.position.y||y>n.position.y+1.74*n.scale.y+r)continue
   const u=n.position.x-x,v=n.position.z-z
   if(u*u+v*v<(.238+r)**2){person=n;return '行人'}
  }
  if(bike.visible&&y<bike.position.y+1.15+r&&y>bike.position.y){
   const dx=x-bike.position.x,dz=z-bike.position.z,a=bike.rotation.y
   if(Math.abs(dx*cos(a)-dz*sin(a))<.235+r&&Math.abs(dx*sin(a)+dz*cos(a))<.79+r)return '电动车'
  }
  const h=floor(x,z)
  ground=h??0
  if(y<=ground+r+.038)return h===null?'水面':'街面'
 }
 function evaluate(f:Flight,t:number,dest:T.Vector3){
  dest.copy(f.start).addScaledVector(f.v,t)
  dest.y-=gravity*t*t/2
 }
 // Sweep the same analytic parabola for sight and shot, including the segment
 // between shoulder and muzzle. Subdivide by distance even on a slow frame.
 function trace(f:Flight,end:number){
  const from=f.t,n=Math.max(1,Math.ceil((end-from)*Math.max(f.v.length(),gravity*end)/.145))
  for(let j=1;j<=n;j++){
   f.t=from+(end-from)*j/n
   evaluate(f,f.t,f.p)
   hit=contact(f.p,f.radius)
   if(hit)return
  }
 }
 const shoulder=new T.Vector3()
 function setup(f:Flight,tip:T.Vector3,root:T.Group,yaw:number,elev:number,charge:number){
  const speed=10.8+charge*6.8
  f.radius=.118+charge*.086
  f.v.set(sin(yaw)*cos(elev),sin(elev),cos(yaw)*cos(elev)).multiplyScalar(speed)
  f.t=0;f.active=true
  shoulder.set(root.position.x,tip.y-.16,root.position.z)
  for(let j=1;j<=8;j++){
   f.start.lerpVectors(shoulder,tip,j/8)
   f.p.copy(f.start)
   hit=contact(f.start,f.radius)
   if(hit)return
  }
 }
 function burst(f:Flight,t:number,kind:Contact){
  lastHit=kind;hits++;hitTime=t;f.active=false
  if(kind==='行人'&&person)world.splash(person,t)
  sound('splash')
  const p=f.p,s=f.radius/.118,h=floor(p.x,p.z)??0
  const wall=kind==='墙面',water=kind==='水面'
  if(wall)p.addScaledVector(f.v,-.012)
  if(kind==='街面'||water){
   const patch=pools[spot++%pools.length]
   patch.p.set(p.x,h+.064,p.z);patch.size=.72*s;patch.t=0;patch.water=water
  }
  const count=Math.round((water?11:16)*Math.min(s,1.4))
  for(let i=0;i<count;i++){
   const b=bits[chunk++%bits.length],a=rng()*PI*2,v=(1.18+rng()*3.06)*Math.sqrt(s)
   b.p.copy(p)
   b.v.set(cos(a)*v,.76+rng()*3.94,sin(a)*v)
   if(wall)b.v.addScaledVector(f.v,-.22)
   b.age=b.bounces=0;b.h=h+.06;b.spin=(rng()-.5)*20
   const drop=i%3===1||water
   b.kind=drop?0:i%5===0?2:i%2
   b.c=drop?(i%2?palette.drop:0xe9ffff):palette.fruit[i%palette.fruit.length]
   b.size=(drop?.037+rng()*.035:b.kind===2?.165:.067+rng()*.042)*Math.sqrt(s)
   b.duration=drop?.33+rng()*.32:1.07+rng()*.94
  }
 }
 function launch(tip:T.Vector3,root:T.Group,yaw:number,elev:number,charge:number,t:number){
  const f=flights[next++%flights.length]
  setup(f,tip,root,yaw,elev,charge)
  shots++;sound('pop')
  if(hit)burst(f,t,hit)
 }
 function sight(tip:T.Vector3,root:T.Group,yaw:number,elev:number,charge:number,cam:T.Camera){
  setup(probe,tip,root,yaw,elev,charge)
  if(!hit)trace(probe,3.6)
  target=hit??'';distance=probe.p.distanceTo(tip)
  const tint=hit==='行人'||hit==='电动车'?0xff8761:hit==='墙面'?0xffb364:palette.aim
  const steps=clamp(Math.ceil(distance/.52),3,24)
  drawing.rotation.set(0,0,0)
  for(let i=1;i<steps;i++){
   evaluate(probe,i/steps*probe.t,drawing.position)
   drawing.scale.setScalar((i%3===0?.038:.023)*(1+charge*.46)*(1+i/steps*.5))
   drawing.updateMatrix();bead.setMatrixAt(i-1,drawing.matrix)
   bead.setColorAt(i-1,mark.setHex(i%3===0?tint:0xfffceb))
  }
  bead.count=steps-1;commit(bead)
  drawing.position.copy(probe.p)
  if(hit==='街面'||hit==='水面'){
   drawing.position.y=ground+.076;drawing.rotation.set(-PI/2,0,0)
  }else drawing.quaternion.copy(cam.quaternion)
  drawing.scale.setScalar(.26+charge*.18)
  drawing.updateMatrix()
  reticle.setMatrixAt(0,drawing.matrix);reticle.setColorAt(0,mark.setHex(tint))
  reticle.count=1;commit(reticle)
 }
 function hideSight(){bead.visible=reticle.visible=false;target='';distance=0}
 function tick(dt:number,time:number){
  cores.count=0
  for(const f of flights){
   if(!f.active)continue
   trace(f,f.t+dt)
   if(hit){burst(f,time,hit);continue}
   if(f.t>3.6){f.active=false;continue}
   drawing.position.copy(f.p);drawing.rotation.set(f.t*6,f.t*8,0)
   drawing.scale.setScalar(f.radius/.102);drawing.updateMatrix()
   cores.setMatrixAt(cores.count++,drawing.matrix)
  }
  commit(cores)
  for(const m of pieces)m.count=0
  for(const b of bits){
   if(!b.size)continue
   b.age+=dt
   if(b.age>=b.duration){b.size=0;continue}
   if(b.bounces<2){
    b.p.addScaledVector(b.v,dt);b.v.y-=12*dt
    if(b.p.y<b.h+b.size&&b.v.y<0){
     b.p.y=b.h+b.size;b.v.y*=-.34;b.v.x*=.58;b.v.z*=.58;b.bounces++
    }
   }
   const m=pieces[b.kind]
   drawing.position.copy(b.p)
   const spin=Math.min(b.age,.86)*b.spin
   drawing.rotation.set(spin,spin*.77,b.spin)
   drawing.scale.setScalar(b.size*clamp((b.duration-b.age)*4.4,0,1))
   drawing.updateMatrix();m.setMatrixAt(m.count,drawing.matrix)
   if(b.kind!==2)m.setColorAt(m.count,mark.setHex(b.c))
   m.count++
  }
  for(const m of pieces)commit(m)
  ring.count=syrup.count=crown.count=0
  for(const q of pools){
   if(!q.size)continue
   q.t+=dt
   const u=q.t/(q.water?.83:1.98)
   if(u>=1){q.size=0;continue}
   drawing.position.copy(q.p)
   if(q.t<.39){
    const progress=q.t/.39,s=q.size*(.24+.88*progress)
    drawing.rotation.set(0,q.size,0)
    drawing.scale.set(s,q.size*sin(progress*PI)**.72,s);drawing.updateMatrix()
    crown.setMatrixAt(crown.count++,drawing.matrix)
   }
   drawing.rotation.set(-PI/2,0,0)
   if(!q.water){
    const s=q.size*Math.min(1,.16+q.t*4.2,3.1*(1-u))
    drawing.scale.set(s,.81*s,1);drawing.updateMatrix()
    syrup.setMatrixAt(syrup.count++,drawing.matrix)
   }
   for(let j=0;j<2;j++){
    const v=(q.t-.12*j)/.61
    if(v<=0||v>=1)continue
    drawing.scale.setScalar(q.size*(.18+1.33*v));drawing.updateMatrix()
    ring.setMatrixAt(ring.count,drawing.matrix)
    ring.setColorAt(ring.count++,mark.setHex(j?0xfffadc:palette.ripple))
   }
  }
  commit(ring);commit(syrup);commit(crown)
 }
 function clear(){
  hideSight()
  for(const f of flights)f.active=false
  for(const b of bits)b.size=0
  for(const q of pools)q.size=0
  for(const m of [cores,ring,syrup,crown,...pieces]){m.visible=false;m.count=0}
  hitTime=-10;lastHit=''
 }
 return {launch,tick,sight,hideSight,clear,setSkin,
  get target(){return target},get distance(){return distance},get hitTime(){return hitTime},get lastHit(){return lastHit},
  get active(){return flights.some(f=>f.active)||bits.some(b=>b.size>0)||cores.visible||ring.visible||syrup.visible||pieces.some(m=>m.visible)},
  get state(){return {shots,hits,lastHit,target,range:distance,airborne:cores.count,debris:pieces.reduce((n,m)=>n+m.count,0),pools:syrup.count}}}
}
