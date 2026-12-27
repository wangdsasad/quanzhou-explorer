import * as T from 'three'
import {terrainY as y,relief} from './height'
import {HikeBatch,clamp,seeded,TAU,type XZ,type XYZ,type Gap} from './hikeBatch'

export type MountainRoad={id:string,points:XZ[],width:number}
type Run={x:number,z:number,dx:number,dz:number,n:number,w:number,id:number,index:number,key:number,guide:boolean}
type Cell={runs:Run[],node?:T.Mesh,at:number}
type Flight={run:Run,begin:number,step:number,levels:number[]}
const tile=96
const key=(x:number,z:number,s=tile)=>Math.floor(x/s)+Math.floor(z/s)*4096
const point=(p:Run,t:number,r:number):XZ=>[p.x+p.dx*t-p.dz*r,p.z+p.dz*t+p.dx*r]
function distance(p:Run,x:number,z:number){
 const dx=x-p.x,dz=z-p.z,t=clamp((p.dx*dx+p.dz*dz)/p.n)*p.n
 return Math.hypot(dx-p.dx*t,dz-p.dz*t)
}
import {leafyMaterial,Understory} from './hikeForest'
function granite(){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 qRock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nqRock=position;')
  s.fragmentShader='varying vec3 qRock;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=floor(qRock*62.);
   vec3 r=fract(q*vec3(.1337,.1053,.1171));r+=dot(r,r.yzx+33.33);
   float speck=fract((r.x+r.y)*r.z);
   float stain=sin(qRock.z*2.3+sin(qRock.x*5.1)+sin(qRock.y*3.2));
   diffuseColor.rgb*=1.+(.11*stain+.31*(speck-.5))*(1.-smoothstep(6.,33.,length(cameraPosition-qRock)));`)
 }
 return mat
}
export function hikeTrail(roads:MountainRoad[],gaps:Gap[]){
 const cells=new Map<number,Cell>(),nearby=new Map<number,Run[]>(),flights=new Map<number,Flight[]>()
 const clearings:Gap[]=[],material=granite(),leaves=leafyMaterial(),group=new T.Group()
 group.name='清源山 · 林下石阶与岩径'
 function index<T>(map:Map<number,T[]>,item:T,p:Run,pad:number){
  const a=p.x+p.n*p.dx,b=p.z+p.n*p.dz
  for(let i=Math.floor((Math.min(a,p.x)-pad)/24);i<=Math.floor((Math.max(a,p.x)+pad)/24);i++)
   for(let j=Math.floor((Math.min(b,p.z)-pad)/24);j<=Math.floor((Math.max(b,p.z)+pad)/24);j++){
    const k=i+j*4096
    if(!map.has(k))map.set(k,[])
    map.get(k)!.push(item)
   }
 }
 const add=(a:number[],b:number[],w:number,id:number,i:number,guide:boolean)=>{
  const [x,z]=a,n=Math.hypot(b[0]-x,b[1]-z)
  if(n<.03||x<100||x>2290||z< -5070||z> -2440)return
  const p:Run={x,z,n,dx:(b[0]-x)/n,dz:(b[1]-z)/n,id,index:i,w,guide,key:key((x+b[0])/2,(z+b[1])/2)}
  index(nearby,p,p,Math.max(14,w+4))
  if(guide||id<1339||id>1379||w>2.1)return
  if(!cells.has(p.key))cells.set(p.key,{runs:[],at:0})
  cells.get(p.key)!.runs.push(p)
  for(let t=0;t<n;t+=4.2){
   const [u,v]=point(p,t,0);clearings.push({x:u,z:v,radius:3.45})
  }
 }
 for(const r of roads){
  const id=r.id.startsWith('region:')?Number(r.id.slice(7)):0
  for(let i=1;i<r.points.length;i++)add(r.points[i-1],r.points[i],r.width*.5,id,i-1,false)
 }
 if(relief)for(let i=1;i<relief.path.length;i++)add(relief.path[i-1],relief.path[i],1.62,0,i-1,true)
 function occupied(x:number,z:number,pad:number,exclude?:Run,guideOnly=false){
  for(const r of nearby.get(key(x,z,24))??[]){
   if(r!==exclude&&(!guideOnly||r.guide)&&distance(r,x,z)<r.w+pad)return true
  }
  return false
 }
 const protectedArea=(x:number,z:number,pad=0)=>gaps.some(g=>Math.hypot(x-g.x,z-g.z)<g.radius+pad)
 // Keep all route junctions at their existing elevations. The foot solver and
 // the mesh use the same treads, including breaks where a slope is too steep.
 const runsToSteps=new Map<Run,Flight>()
 for(const {runs} of cells.values())for(const p of runs){
  const begin=2.55,len=p.n-begin*2
  if(len<1.7||p.id===1342||p.id===1374)continue
  const h=(t:number,w=0)=>y(...point(p,t,w))
  const slope=(h(begin+len)-h(begin))/len
  if(Math.abs(slope)<.13)continue
  const count=Math.ceil(Math.max(len/.48,Math.abs(slope)*len/.157)),step=len/count
  if(step<.18)continue
  const levels:number[]=[]
  for(let i=0;i<count;i++){
   const s=begin+step*i,[x,z]=point(p,s+step*.5,0)
   const hi=Math.max(h(s),h(s+step))+.045
   const all=[h(s,-1.39),h(s,1.39),h(s+step,-1.39),h(s+step,1.39),h(s),h(s+step)]
   if(occupied(x,z,.85,p,true)||occupied(x,z,.19,p)||protectedArea(x,z,1.5)||
      hi-Math.min(...all)>.34||hi<Math.max(...all)-.11||hi-Math.min(h(s),h(s+step))>.234)levels.push(NaN)
   else levels.push(hi)
  }
  if(levels.some(Number.isFinite)){
   const f={run:p,begin,step,levels}
   runsToSteps.set(p,f);index(flights,f,p,2)
  }
 }
 function floor(x:number,z:number,h:number){
  for(const {run:p,begin,step,levels} of flights.get(key(x,z,24))??[]){
   const u=x-p.x,v=z-p.z
   if(Math.abs(v*p.dx-u*p.dz)>1.42)continue
   const top=levels[Math.floor((u*p.dx+v*p.dz-begin)/step)]
   if(Number.isFinite(top))return Math.max(h,top)
  }
  return h
 }
 const rockTones=[0x877f72,0x928d82,0x857d71,0x736f64,0x6b675a]
 const woods=[0x344b29,0x3e6533,0x55763c,0x668849,0x304e2d,0x576929]
 function draw(cell:Cell){
  const out=new HikeBatch(),plants=new Understory()
  for(const p of cell.runs){
   const {dx,dz,n}=p,rng=seeded(p.id*87323+p.index*433)
   const xyz=(t:number,w:number,lift:number):XYZ=>{
    const [x,z]=point(p,t,w)
    return [x,y(x,z)+lift,z]
   }
   const apron=p.id===1368&&p.index>=4&&p.index<=6
   if(apron)continue
   const lake=p.id===1342||p.id===1374
   const f=runsToSteps.get(p)
   const wood=p.id===1366||p.id===1364&&p.index>=28&&p.index<=37||p.id===1359&&p.index<9
   // Mortar joints follow each actual bend. Lay boards only on the connecting
   // paths, leaving existing main-route stairs and plaza thresholds unobstructed.
   const stride=wood?.24:.77,count=Math.ceil(n/stride)
   for(let i=0;!lake&&i<count;i++){
    const a=i*n/count+.008,b=(i+1)*n/count-.008,t=(a+b)/2
    const [cx,cz]=point(p,t,0)
    if(occupied(cx,cz,.8,p,true)||protectedArea(cx,cz,1)||occupied(cx,cz,.03,p))continue
    if(f&&b>f.begin&&a<f.begin+f.levels.length*f.step)continue
    const split=(rng()-.5)*1.05
    for(const [l,r] of wood?[[-1.44,1.44]]:[[-1.44,split-.009],[split+.009,1.44]]){
     out.quad(xyz(a,l,.047),xyz(a,r,.047),xyz(b,r,.047),xyz(b,l,.047),wood?0x866146:0xafa995,.78+.28*rng())
    }
   }
   if(f)for(let i=0;i<f.levels.length;i++){
    const h=f.levels[i]
    if(!Number.isFinite(h))continue
    const t=f.begin+(i+.5)*f.step,[x,z]=point(p,t,0)
    const top=wood?0x8f6a49:[0xbcb6a7,0xafac9e,0xb4ae9e,0xaaa496][i%4]
    out.box(x,h-.185,z,2.84,.37,f.step-.004,top,Math.atan2(dx,dz))
    if(i%3===1){
     const w=(rng()-.5)*1.73,[sx,sz]=point(p,t,w)
     out.box(sx,h-.009,sz,.018,.02,f.step-.012,0x746f60,Math.atan2(dx,dz))
    }
   }
   const side=y(...point(p,n*.5,3.3))>y(...point(p,n*.5,-3.3))?1:-1
   // Handrails stop at branches on both sides, including forks in the
   // middle of an OSM way. Side-path clearances are never filled with plants.
   for(const sign of [-1,1]){
    const postGap=wood?2:2.7,N=Math.max(1,Math.ceil((n-3.8)/postGap))
    const both=wood||p.id===1371&&p.index<=16||p.id===1365
    if(lake||n<6||!both&&(sign===side||p.id===1378&&p.index<3||p.index%5===0))continue
    let prev:number|undefined
    for(let j=0;j<=N;j++){
     const t=2+(n-4)*j/N,w=1.64*sign,[x,z]=point(p,t,w)
     if(occupied(x,z,.62,p)||protectedArea(x,z,.75)){prev=undefined;continue}
     const col=wood?0x5c412c:0x714331
     const pos=(s:number,h:number)=>xyz(s,w,h)
     out.pole(pos(t,-.22),pos(t,1.1),wood?.132:.086,col)
     out.box(x,y(x,z)+.069,z,.196,.213,.196,0x80796a)
     if(prev!==undefined&&!occupied(...point(p,(prev+t)/2,w),.29,p)){
      out.pole(pos(prev,1.039),pos(t,1.039),wood?.108:.071,col)
      out.pole(pos(prev,.5),pos(t,.5),.045,0x624431)
      if(wood)out.pole(pos(prev,.23),pos(t,.23),.05,0x503b29)
     }
     prev=t
    }
   }
   if(!lake)for(const sign of [-1,1]){
    for(let t=0;t<n;t+=.56+1.33*rng()){
     const w=sign*(2.42+rng()*2.86),[x,z]=point(p,t,w)
     if(occupied(x,z,.75)||protectedArea(x,z,.62))continue
     const size=.44+rng()*.61
     plants.tuft(x,y(x,z)-.19,z,size*2.58,size*1.69,woods[Math.floor(rng()*6)],t)
     if(rng()<.71){
      const [u,v]=point(p,t+.51,sign*(2.23+rng()*.48))
      if(!occupied(u,v,.43)&&!protectedArea(u,v,.36))plants.tuft(u,y(u,v)-.11,v,1.13,.48+rng()*.49,0x839448,z)
     }
     if(rng()<.43){
      const [u,v]=point(p,t,sign*(5.5+rng()*3.3))
      if(!occupied(u,v,1.63)&&!protectedArea(u,v))plants.tuft(u,y(u,v)-.54,v,4.2,2.75,0x446336,x)
     }
    }
   }
   for(let t=1;t<n-1;t+=1.6+2*rng()){
    const sign=rng()>.32?side:-side,w=sign*(2.65+rng()*2.6),[x,z]=point(p,t,w)
    if(occupied(x,z,1.04)||protectedArea(x,z,1.6)||lake)continue
    const h=y(x,z),a=Math.atan2(dx,dz)
    if(sign===side&&rng()<.54){
     const size=.54+Math.min(1.55,Math.abs(w)-2.1)*rng()
     out.rock(x,h-.08,z,size*.76,size*.97,size*1.42,rockTones[Math.floor(5*rng())],a,.19)
     if(rng()<.43)out.rock(x+.16,h+size*.73,z-.05,.61*size,.21*size,.77*size,0x647144,a,.19,true)
    }else{
     const r=.32+rng()*.48
     plants.tuft(x,h-.21,z,r*2.46,r*2.36,woods[Math.floor(rng()*6)],a)
    }
    if(rng()<.22&&Math.abs(w)>3.7&&sign===side){
     const lean=1.04*(rng()-.5),h1=h+4.6+rng()*2.3
     out.pole([x,h-.44,z],[x+lean,h1,z+.65],.31,0x604b36)
     for(let k=0;k<3;k++){
      const a=k*2.09+z,bx=x+lean+1.97*Math.cos(a),bz=z+.65+1.97*Math.sin(a)
      out.pole([x+lean*.74,h1-1.15,z+.44],[bx,h1+.54,bz],.144,0x655440)
      plants.tuft(bx,h1-.93,bz,5.37,3.89,woods[Math.floor(6*rng())],a,true)
     }
    }
   }
  }
  const node=out.mesh('清源山 · 林下步道',material)
  node.add(plants.mesh(leaves));return node
 }
 function discard(node:T.Mesh){
  node.geometry.dispose()
  for(const c of node.children)if(c instanceof T.Mesh)c.geometry.dispose()
 }
 const live=new Set<Cell>()
 let last=-Infinity,time=0
 function update(x:number,z:number,small:boolean){
  const now=key(x,z,30)
  if(last===now)return
  last=now;time++
  const range=small?135:206
  for(const [key,cell] of cells){
   const j=Math.round(key/4096),i=key-j*4096
   const visible=Math.hypot((i+.5)*tile-x,(j+.5)*tile-z)<range+tile*.75
   if(visible){
    if(!cell.node){cell.node=draw(cell);group.add(cell.node)}
    cell.at=time;cell.node.visible=true;live.add(cell)
   }else if(cell.node)cell.node.visible=false
  }
  for(const c of live)if(c.at+3<time||!c.node?.visible&&live.size>(small?21:36)){
   group.remove(c.node!);discard(c.node!);c.node=undefined;live.delete(c)
  }
 }
 function dispose(){for(const c of live)if(c.node)discard(c.node);live.clear();material.dispose();leaves.map?.dispose();leaves.dispose();group.clear()}
 return {group,clearings,update,dispose,floor,occupied,steps:[...runsToSteps.values()].reduce((n,f)=>n+f.levels.filter(Number.isFinite).length,0)}
}
