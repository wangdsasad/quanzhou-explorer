import * as T from 'three'
import {random,type Bounds} from '../geometry'
import {relief,waterY} from '../terrain/height'
import {meadowMask,Lawn,Shade,Wet,Meadow,Field} from './meadowMask'
import {grassSurface,meadowArt} from './meadowArt'
import type {StreetContext,worldStreets} from './world'
import type {neighborhoodMap} from './neighborhoodMap'

type Kit=ReturnType<typeof meadowArt>
type Kind=keyof Kit
type Patch={key:number,i:number,j:number,d:number,near:boolean,fine:boolean}
type Cell={rows:T.InstancedMesh[],near:boolean,fine:boolean,soil:boolean}
const size=8
const kinds:Kind[]=['blades','sward','seed','flower','fern']
const zero=()=>({blades:0,sward:0,seed:0,flower:0,fern:0})
const greens=[
 [],[0x789441,0x6f913d,0x91a450,0x63843b],[0x74913e,0x7b9641,0x9da84d,0x8e9f49],
 [0x516f33,0x4b7138,0x728b40,0x5a7633],[0x87983f,0x718638,0xb1a954,0x6e803a],
 [0x689044,0x537c3b,0x899c4a,0x65853e]
].map(a=>a.map(c=>new T.Color(c)))
const roughness=[0,.133,.282,.227,.217,.413]
function density(x:number,z:number){
 return .5+.24*Math.sin(x*.56+1.85*Math.sin(z*.32))+.23*Math.sin(.371*z+.19*x)
}
export function meadow(scene:T.Scene,context:StreetContext,walls:Bounds,map:ReturnType<typeof neighborhoodMap>,
 roads:ReturnType<typeof worldStreets>['groundRoads']){
 if(!relief)return ()=>{}
 const field=relief
 const root=new T.Group()
 root.name='百镇 · 草坪、荒草与林下层';scene.add(root)
 const mask=meadowMask(scene,context,walls,map,roads)
 const control=new T.Vector4(0,0,0,1),prime=grassSurface(scene,mask,control)
 const compact=matchMedia('(pointer:coarse) and (max-width:900px)').matches
 const grids={blades:compact?32:44,sward:compact?17:24,seed:5,flower:4,fern:5}
 const stats=scene.userData.meadow={active:0,pending:0,created:0,released:0,counts:zero(),meshes:0,compact}
 const live=new Map<number,Cell>(),pool:Record<Kind,T.InstancedMesh[]>={blades:[],sward:[],seed:[],flower:[],fern:[]}
 const matrix=new T.Matrix4(),colour=new T.Color(),neutral=new T.Color(0xffffff)
 const art=meadowArt(control)
 // draw.prepare() traverses even hidden objects against the real colour
 // target and shadow lights during boot. Reuse the two empty batches as
 // the first pool entries. They never draw, touch the mask or own a tile.
 const warm=new T.Group()
 warm.visible=false
 for(const k of ['blades','sward'] as const)warm.add(acquire(k))
 root.add(warm)
 let primed=false
 function acquire(k:Kind){
  const item=pool[k].pop()
  if(item)return item
  const {g,m}=art[k]
  const mesh=new T.InstancedMesh(g,m,grids[k]**2)
  mesh.name='草地 · '+k;mesh.userData.groundPlant=k
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,neutral);mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  mesh.receiveShadow=true;mesh.castShadow=false;mesh.count=0
  return mesh
 }
 function trim(cell:Cell,keepBase:boolean){
  for(let i=cell.rows.length-1;i>=0;i--){
   const mesh=cell.rows[i],k=mesh.userData.groundPlant as Kind
   if(keepBase&&k==='sward')continue
   cell.rows.splice(i,1)
   stats.counts[k]-=mesh.count;stats.meshes--
   mesh.count=0;root.remove(mesh)
   // Bounded pool. Geometry and material are shared by every tile.
   if(pool[k].length<16)pool[k].push(mesh)
   else mesh.dispose()
  }
  cell.near=cell.fine=false
 }
 function release(key:number,cell:Cell){
  trim(cell,false)
  live.delete(key);stats.released++
 }
 function fill(p:Patch,cell:Cell,k:Kind){
  const n=grids[k],scat=k==='sward'||k==='blades'
  const seed=(Math.imul(p.i,551981)^Math.imul(p.j,73856093)^Math.imul(kinds.indexOf(k)+1,19349663))>>>0
  const rng=random(seed)
  // Keep the jitter sequence independent of wet/dry patches and clipping.
  let mesh:T.InstancedMesh|undefined,lo=Infinity,hi=-Infinity
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=(p.i+(i+.04+rng()*.92)/n)*size,z=(p.j+(j+.04+rng()*.92)/n)*size
   const roll=rng(),rot=rng()*6.28319,tone=rng(),v=rng()
   let code=mask.at(x,z)
   if(!code)continue
   const g=waterY(x,z)
   if(g<-.24)continue
   if(code===Field&&field.wooded(x,z))code=Shade
   const patches=density(x,z)
   if(!scat){
    if(k==='fern'&&(code!==Shade||roll>.63*patches))continue
    if(k==='flower'&&(!(code===Field||code===Meadow)||patches<.62||roll>.39))continue
    if(k==='seed'&&(!(code===Field||code===Wet||code===Meadow)||patches<.51||roll>(code===Wet?.85:.47)))continue
   }else if(code===Shade&&roll>.72||code!==Lawn&&roll>.72+.48*patches)continue
   // Sample the exact park / DEM surface including metre-scale shore
   // edits. Don't plant on cliffs. Bury the bottom edge just into the soil.
   const dx=waterY(x+.19,z)-g,dz=waterY(x,z+.19)-g
   if(dx*dx+dz*dz>.014)continue
   const s=(.72+v*.51)*(code===Lawn?.9+.22*patches:.69+.76*patches)
   let height=scat?roughness[code]*s:(k==='seed'?.51:k==='flower'?.375:.52)*s
   const width=(scat?(code===Lawn?.95:1):.92)*(.84+tone*.35)
   if(k==='sward')height*=.97
   if(k==='seed'&&code===Wet)height*=1.4
   const y=g-.077
   lo=Math.min(lo,y);hi=Math.max(hi,y+height*1.5)
   const c=Math.cos(rot)*width,sn=Math.sin(rot)*width
   matrix.set(c,0,sn,x, (dx*c-dz*sn)/.19,height,(dx*sn+dz*c)/.19,y, -sn,0,c,z, 0,0,0,1)
   mesh??=acquire(k)
   const id=mesh.count++
   mesh.setMatrixAt(id,matrix)
   if(scat){
    const index=Math.floor(tone*4)
    colour.copy(greens[code][index]).multiplyScalar((.86+roll*.28)*(.77+patches*.43))
    if(k==='sward')colour.multiplyScalar(1.08)
   }else colour.copy(neutral).multiplyScalar(.8+.32*tone)
   mesh.setColorAt(id,colour)
  }
  if(!mesh)return
  mesh.instanceColor!.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true
  mesh.boundingSphere=new T.Sphere(new T.Vector3((p.i+.5)*size,(hi+lo)/2,(p.j+.5)*size),Math.hypot(size*.708+.95,(hi-lo)*.5))
  cell.rows.push(mesh)
  stats.meshes++;stats.counts[k]+=mesh.count
  root.add(mesh)
 }
 function place(p:Patch){
  let cell=live.get(p.key)
  if(!cell){
   cell={rows:[],near:false,fine:false,soil:mask.hasSoil(p.i*size,p.j*size,size)}
   if(cell.soil)fill(p,cell,'sward')
   live.set(p.key,cell);stats.created++
  }
  if(!cell.soil)return
  if(p.fine&&!cell.fine){
   fill(p,cell,'blades')
   cell.fine=true
  }
  if(p.near&&!cell.near){
   for(const k of ['seed','flower','fern'] as const)fill(p,cell,k)
   cell.near=true
  }
 }
 let lastX=Infinity,lastZ=Infinity,busy=false
 let pending:Patch[]=[]
 function clear(){
  for(const [key,c] of live)release(key,c)
  lastX=Infinity;pending=[];mask.reset()
  stats.pending=stats.active=0
 }
 return (on:boolean,eye:T.Vector3,pressure:number,time:number,rain:number)=>{
  if(warm.parent){
   for(const mesh of [...warm.children] as T.InstancedMesh[]){
    mesh.removeFromParent();pool[mesh.userData.groundPlant as Kind].push(mesh)
   }
   warm.removeFromParent()
  }
  const {x,z}=eye
  // Hand-built old-city platform has its own ground and plant models.
  const old=x> -1140&&x<475&&Math.abs(z)<555
  const active=on&&!old&&eye.y-waterY(x,z)<42
  root.visible=active
  control.set(time,+active,rain,compact?.78:1)
  if(!active){if(live.size||pending.length)clear();return}
  if(!primed){prime();primed=true}
  const limited=pressure>.7||busy&&pressure>.42
  const u=Math.round(x/3)*3,v=Math.round(z/3)*3
  if(lastX!==u||lastZ!==v||busy!==limited){
   lastX=u;lastZ=v;busy=limited
   mask.update(x,z)
   const r=(compact?29:37)+7
   const items:Patch[]=[],keep=new Set<number>()
   for(let i=Math.floor((u-r)/size);i<=Math.floor((u+r)/size);i++)
    for(let j=Math.floor((v-r)/size);j<=Math.floor((v+r)/size);j++){
     // Distance to the nearest edge, not the centre. Load ahead by
     // the maximum rounding error so close blades never pop at tile edges.
     const dx=Math.abs((i+.5)*size-u),dz=Math.abs((j+.5)*size-v)
     const d=Math.hypot(Math.max(0,dx-size/2),Math.max(0,dz-size/2))
     if(d>r-4)continue
     const key=i*65536+j,cell=live.get(key),near=d<19,fine=d<10
     keep.add(key)
     if(cell&&!cell.soil)continue
     if(cell?.near&&d>21)trim(cell,true)
     if(cell)for(const mesh of cell.rows){
      const k=mesh.userData.groundPlant as Kind
      mesh.visible=d<art[k].reach*control.w+2.25
     }
     if(!cell||near&&!cell.near||fine&&!cell.fine)items.push({i,j,key,d,near,fine})
    }
   for(const [key,c] of live)if(!keep.has(key))release(key,c)
   pending=items.sort((a,b)=>b.d-a.d)
  }
  const start=performance.now()
  let built=0
  while(pending.length){
   const p=pending[pending.length-1]
   if(built&&(built>=(busy?3:7)||performance.now()-start>(busy?.85:1.57))&&p.d>2)break
   pending.pop();place(p);built++
  }
  stats.active=live.size;stats.pending=pending.length
 }
}
