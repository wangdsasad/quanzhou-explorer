import * as T from 'three'
import {clamp,type Bounds} from '../geometry'
import {foliage} from '../foliage'
import {terrainY} from '../terrain/height'
import {leaf} from '../streetscape/materials'
import {tex} from './assets'
import {sway} from './canopy'
import {sapling,type Habit,type Detail} from './treeShape'
import type {TreeBatch,TreeSite} from '../treeSites'
import type {StreetContext,worldStreets} from './world'

type Instance=T.InstancedMesh<T.BufferGeometry,T.Material>
type Pair={wood:Instance,leaves:Instance}
type Block={key:number,items:Set<Tree>,mesh?:Instance}
type Tree=TreeSite&{seed:number,y:number,block:Block,index:number,show:boolean,near:boolean,rank:number,
 fit?:{form:Habit,matrix:T.Matrix4,grain:T.Color,tint:T.Color},lod?:Detail}
type Owner={group:T.Object3D,rows:Tree[],on:boolean}
const {sin,cos,abs,max,min,floor,sqrt}=Math
const cell=(i:number,j:number)=>i*65536+j
const grid=(x:number,z:number,n:number)=>cell(floor(x/n),floor(z/n))
function hash(x:number,z:number){
 let s=Math.imul(Math.round(x*20),2654435761)^Math.imul(Math.round(z*20),1597334677)
 s=Math.imul(s^s>>>16,0x7feb352d);s=Math.imul(s^s>>>15,0x846ca68b)
 return (s^s>>>16)>>>0
}
const shades=[0x64814d,0x567a45,0x728547,0x53794b,0x779251,0x517845,0x577542]
function species(t:Tree,dense:boolean,street:boolean,wet:boolean):Habit{
 const roll=t.seed%100
 if(t.source==='grove')return roll<78?'ridge':roll<94?'camphor':'flame'
 if(t.coast&&roll<31)return 'palm'
 if(t.source==='verge')return 'avenue'
 if(street||t.source==='infill')return roll<76?'avenue':roll<93?'camphor':'flame'
 if(t.source==='court'||t.source==='garden')return roll<61?'camphor':roll<85?'flame':'avenue'
 if(dense)return roll<36?'ridge':roll<81?'camphor':roll<92?'flame':'banyan'
 if(t.source==='old'||wet)return roll<54?'banyan':roll<83?'camphor':'flame'
 return roll<27&&t.h>5.7?'banyan':roll<69?'camphor':roll<89?'flame':'ridge'
}
function coarse(){
 const g=new T.BufferGeometry(),p:number[]=[],uv:number[]=[],idx:number[]=[],rgb:number[]=[]
 for(let j=0;j<4;j++){
  const a=j*2.4,c=cos(a),s=sin(a),k=4*j,m=[.24,-.49,1.17,-.21][j]
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const x=(u-.5)*1.06,z=(v-.5)*.83*sin(m)
   p.push(c*x-s*z,.678+(v-.5)*.83*cos(m),s*x+c*z);uv.push(u,v)
   const f=.75+.61*v
   rgb.push(f,f,f)
  }
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 // Solid trunk vertices have a reserved negative UV. Both parts share a
 // single instanced draw, with an opaque, bark-coloured texture sample.
 const cylinder=new T.CylinderGeometry(.011,.029,.606,5,1,true).translate(0,.267,0)
 const start=p.length/3,points=cylinder.attributes.position
 for(let k=0;k<points.count;k++){
  p.push(points.getX(k),points.getY(k),points.getZ(k));uv.push(-1,0);rgb.push(1,1,1)
 }
 for(const k of cylinder.index!.array)idx.push(k+start)
 cylinder.dispose()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

export function arbor(scene:T.Scene,quarter:T.Scene,walls:Bounds,context:StreetContext,
 roads:ReturnType<typeof worldStreets>['groundRoads']){
 const root=new T.Group();root.name='百镇 · 树干与林冠';scene.add(root)
 const stats=scene.userData.arbor={registered:0,owners:0,created:0,released:0,active:0,full:0,medium:0,simple:0,
  batches:0,prototypes:0,triangles:0,pending:0,limited:false,bySource:{} as Record<string,number>,forms:{} as Record<string,number>}
 const timber=new T.MeshStandardMaterial({map:tex('elm0_diff'),normalMap:tex('elm0_nor_gl'),vertexColors:true,
  normalScale:new T.Vector2(.73,.73),roughness:.93,envMapIntensity:.32})
 // Pack the local ground gradient and bark brightness into instanceColor.
 // Only the flare, the litter and roots follow the slope. Leaders stay upright.
 const tilt=`
  #include <begin_vertex>
  transformed.y+=dot(position.xz,instanceColor.rg)*(1.-smoothstep(.075,.68,position.y));
 `
 timber.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <color_vertex>','vColor=color*instanceColor.b;')
   .replace('#include <begin_vertex>',tilt)
 }
 const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 shadow.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',tilt)}
 const leaves=leaf.clone()
 leaves.userData.leaves=true;leaves.userData.twigSprays=true
 leaves.alphaTest=.39;leaves.emissive.setScalar(.045)
 const base=coarse(),distant=foliage().near.clone()
 distant.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(vMapUv.x<-.5) diffuseColor=vec4(.155,.103,.064,1.);
  `)
 }
 const owners=new Set<Owner>(),bins=new Map<number,Set<Tree>>()
 const blocks=new Map<number,Block>(),dirty=new Set<Block>()
 const spare=new T.Matrix4(),tint=new T.Color(),hidden=new T.Matrix4().makeScale(.00001,.00001,.00001)
 const library=new Map<string,Pair>()
 function pair(shape:ReturnType<typeof sapling>,capacity:number,detail:number,name:string){
  const wood:Instance=new T.InstancedMesh(shape.wood,timber,capacity)
  const crown:Instance=new T.InstancedMesh(shape.leaves,leaves,capacity)
  wood.name='树干 · '+name;crown.name='树冠 · '+name
  wood.customDepthMaterial=shadow
  sway(crown)
  for(const m of [wood,crown]){
   m.receiveShadow=true;m.castShadow=detail<2
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.count=0;m.visible=false
   root.add(m)
  }
  return {wood,leaves:crown}
 }
 function writeFar(t:Tree){
  const mesh=t.block.mesh!
  const s=t.seed,f=t.h,span=f*(.79+.23*((s>>>6)%19)/18)
  const a=(s%257)*.041
  const m=t.near?hidden.setPosition(t.x,t.y,t.z):spare.set(cos(a)*span,0,sin(a)*span,t.x,0,f,0,t.y,-sin(a)*span,0,cos(a)*span,t.z,0,0,0,1)
  mesh.setMatrixAt(t.index,m)
  mesh.setColorAt(t.index,tint.setHex(shades[s%shades.length]).multiplyScalar(1.24))
  mesh.instanceMatrix.needsUpdate=true
 }
 // Merge small garden and road batches into the same 192 m sectors. No
 // per-tree Object3D, material, ticker or retained copy of a source mesh.
 function flush(){
  for(const b of dirty){
   const n=b.items.size
   if(b.mesh&&(!n||b.mesh.instanceMatrix.count<n)){
    root.remove(b.mesh);b.mesh.dispose();b.mesh=undefined
   }
   if(!n){blocks.delete(b.key);continue}
   if(!b.mesh){
    const mesh=b.mesh=new T.InstancedMesh(base,distant,Math.max(12,Math.ceil(n*1.24)))
    mesh.name='远林 · 简化轮廓';mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh)
   }
   let k=0
   for(const t of b.items){
    if(!t.show)continue
    t.index=k++
    writeFar(t)
   }
   const m=b.mesh
   m.count=k;m.visible=k>0
   if(m.instanceColor)m.instanceColor.needsUpdate=true
   if(k){m.computeBoundingSphere();m.boundingSphere!.radius+=14}
  }
  dirty.clear()
 }
 let revision=0
 const add:TreeBatch=(group,sites)=>{
  if(!sites.length)return
  group.userData.treeOwner=true
  const rows:Tree[]=[]
  for(const s of sites){
   const {x,z}=s,key=grid(x,z,192),u=grid(x,z,10)
   let b=blocks.get(key)
   if(!b){b={key,items:new Set()};blocks.set(key,b)}
   const t:Tree={...s,block:b,index:-1,seed:hash(x,z),y:terrainY(x,z)+(s.base??0),rank:0,show:true,near:false}
   b.items.add(t);dirty.add(b);rows.push(t)
   if(!bins.has(u))bins.set(u,new Set())
   bins.get(u)!.add(t)
  }
  const owner={group,rows,on:true};owners.add(owner);revision++
  stats.registered+=rows.length;stats.created+=rows.length
  function release(){
   group.removeEventListener('removed',release)
   owners.delete(owner);revision++
   for(const t of rows){
    const key=grid(t.x,t.z,10),bin=bins.get(key)!
    bin.delete(t);if(!bin.size)bins.delete(key)
    t.show=false;t.block.items.delete(t);dirty.add(t.block)
   }
   stats.registered-=rows.length;stats.released+=rows.length
  }
  group.addEventListener('removed',release)
 }
 scene.userData.treeBatch=quarter.userData.treeBatch=add

 function plan(t:Tree){
  const {x,z,seed,h}=t
  let pushX=0,pushZ=0,weight=0,wet=false,street=t.source==='verge'
  let axis=t.axis
  for(let i=floor((x-7)/10);i<=floor((x+7)/10);i++)for(let j=floor((z-7)/10);j<=floor((z+7)/10);j++){
   const bin=bins.get(cell(i,j))
   if(!bin)continue
   for(const neighbor of bin){
    const dx=x-neighbor.x,dz=z-neighbor.z,d2=dx*dx+dz*dz
    if(!neighbor.show||d2<.001||d2>49)continue
    const d=sqrt(d2),w=(1-d/7)**2
    pushX+=dx*w/d;pushZ+=dz*w/d;weight+=w
   }
  }
  // The verge already knows the kerb tangent. For mapped trees use the
  // actual road decks and obstacle extents, including approach ramps.
  let gap=3.3,open=1
  if(t.source!=='grove'){
   roads(x,z,4,line=>{
    if(t.axis!==undefined)return
    const dx=x-line.x,dz=z-line.z
    if(abs(dx*line.c+dz*line.s)>line.length/2+1)return
    const d=abs(dz*line.c-dx*line.s)-line.half
    if(d<gap){gap=d;axis=Math.atan2(line.s,line.c);street=d<1.86}
   },()=>{},lamp=>{
    const dx=x-lamp.x,dz=z-lamp.z,d=Math.hypot(dx,dz)
    if(d<.01||d>4.4)return
    const w=1.3*(1-d/4.4)/d
    pushX+=dx*w;pushZ+=dz*w;open=min(open,clamp(d*.28,.67,1))
   })
   for(let i=0;i<8;i++){
    const a=i*Math.PI*.25,u=cos(a),v=sin(a),rad=min(3.82,h*.48),px=x+rad*u,pz=z+rad*v
    if(walls.obstructed(px,pz,min(h*.48,3.1),.41)){
     pushX-=u*.69;pushZ-=v*.69;open=max(.65,open-.083)
    }else if(i%2===0&&context.floor(px,pz)===null){
     wet=true;pushX+=u*.51;pushZ+=v*.51
    }
   }
  }
  const form=species(t,weight>.86,street,wet)
  const turn=axis===undefined?(seed%1021)*.00616:axis+(seed%23-11)*.021+(seed&1?Math.PI:0)
  const c=cos(turn),s=sin(turn)
  const crowd=clamp(1.12-.18*weight,.58,1)
  const wide=(form==='banyan'||form==='flame')?.66:form==='avenue'?.51:.577
  const norm=min(crowd,open,t.room?t.room/(h*wide):1)
  const sy=h/7,sx=sy*norm*(.94+((seed>>>9)%13)*.01),sz=sy*norm*(street?.72:axis!==undefined?.86:.91+((seed>>>13)%17)*.009)
  const bias=sy*min(.159,.195/max(.01,Math.hypot(pushX,pushZ)))*(street?.37:1)
  const matrix=new T.Matrix4().set(c*sx,pushX*bias,-s*sz,x,0,sy,0,t.y,s*sx,pushZ*bias,c*sz,z,0,0,0,1)
  const slope=(u:number,v:number)=>(terrainY(x+u*.53,z+v*.53)-terrainY(x-u*.53,z-v*.53))/(1.06*sy)
  const grain=new T.Color(slope(c,s)*sx,slope(-s,c)*sz,.89+((seed>>>3)%23)*.011)
  const tint=new T.Color([0xd8e7ba,0xcde1b5,0xe6ecb4,0xd7e6c9,0xdbdfaf,0xc7dfc3][seed%6]).multiplyScalar(.93+((seed>>>12)%32)*.011)
  return {form,matrix,grain,tint}
 }

 // Retain the selection across small camera moves. A little hysteresis
 // keeps the same branches when walking along a level boundary.
 const mobile=matchMedia('(pointer: coarse) and (max-width: 900px)').matches
 let prevX=Infinity,prevZ=Infinity,prevRev=-1,enabled=false,limited=mobile
 const previous=new Set<Tree>(),ranked:Tree[]=[]
 const ids=new Set<string>()
 function update(on:boolean,eye:T.Vector3,pressure:number,rain:number){
  timber.roughness=.93-rain*.23
  const high=mobile||pressure>(limited?.38:.68)
  for(const owner of owners){
   let visible=true
   for(let p:T.Object3D|null=owner.group;p;p=p.parent)if(!p.visible){visible=false;break}
   if(visible===owner.on)continue
   owner.on=visible;revision++
   for(const t of owner.rows){t.show=visible;dirty.add(t.block)}
  }
  const {x,z}=eye
  if(prevRev===revision&&high===limited&&enabled===on&&!stats.pending&&
    (!on||(prevX-x)**2+(prevZ-z)**2<2.25))return
  prevRev=revision;prevX=x;prevZ=z;limited=high;enabled=on
  stats.limited=limited;stats.owners=owners.size
  stats.active=stats.full=stats.medium=stats.simple=stats.batches=stats.triangles=stats.pending=0
  stats.forms={};stats.bySource={}
  for(const {wood,leaves} of library.values()){wood.count=leaves.count=0;wood.visible=leaves.visible=false}
  const reach=limited?59:86
  ranked.length=0
  if(on)for(let i=floor((x-reach)/10);i<=floor((x+reach)/10);i++)for(let j=floor((z-reach)/10);j<=floor((z+reach)/10);j++){
   const bin=bins.get(cell(i,j))
   if(!bin)continue
   for(const t of bin){
    if(!t.show)continue
    const d=(t.x-x)**2+(t.z-z)**2
    if(d>(reach-(t.near?0:5))**2)continue
    t.rank=sqrt(d)-(t.near?.59:0)
    ranked.push(t)
   }
  }
  ranked.sort((a,b)=>a.rank-b.rank||a.seed-b.seed)
  ids.clear()
  const budget=limited?106:192,begin=performance.now()
  let made=0
  for(let i=0;i<min(ranked.length,budget);i++){
   const t=ranked[i]
   const lod:Detail=i<(limited?6:12)&&t.rank<(t.lod===0?14:12)?0:
    i<(limited?27:50)&&t.rank<(t.lod===1?38:35)?1:2
   const {form,matrix,grain,tint}=t.fit??=plan(t)
   const variant=lod===2?0:t.seed>>>30,id=form+'-'+variant+'-'+lod
   let pairAt=library.get(id)
   if(!pairAt){
    // Spread creation over frames after a teleport. The original tree
    // stays visible until both parts of its replacement can be drawn.
    if(made>0&&(made>=3||performance.now()-begin>1.64)){stats.pending++;continue}
    const capacity=[12,50,192][lod]
    pairAt=pair(sapling(form,variant,lod),capacity,lod,id)
    library.set(id,pairAt);made++
   }
   const {wood,leaves}=pairAt,k=wood.count
   wood.setMatrixAt(k,matrix);wood.setColorAt(k,grain)
   leaves.setMatrixAt(k,matrix);leaves.setColorAt(k,tint)
   wood.count=leaves.count=k+1;ids.add(id)
   stats.active++
   if(lod===0)stats.full++
   else if(lod===1)stats.medium++
   else stats.simple++
   stats.forms[form]=(stats.forms[form]??0)+1
   stats.bySource[t.source]=(stats.bySource[t.source]??0)+1
   if(!t.near){t.near=true;if(!dirty.has(t.block))writeFar(t)}
   previous.delete(t);t.lod=lod
  }
  for(const t of previous){
   t.near=false;t.lod=undefined
   if(t.show&&!dirty.has(t.block))writeFar(t)
  }
  previous.clear()
  for(let i=0;i<min(ranked.length,budget);i++)if(ranked[i].near)previous.add(ranked[i])
  flush()
  for(const id of ids){
   const b=library.get(id)!
   for(const m of [b.wood,b.leaves]){
    m.visible=true;m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
    m.computeBoundingSphere()
    stats.batches++
    stats.triangles+=m.geometry.index!.count/3*m.count
   }
  }
  stats.prototypes=library.size
 }
 return update
}
