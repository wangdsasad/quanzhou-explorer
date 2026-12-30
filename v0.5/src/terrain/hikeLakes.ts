import * as T from 'three'
import {terrainY as y,relief} from './height'
import {HikeBatch,clamp,seeded,TAU,type XZ,type XYZ,type Gap} from './hikeBatch'
import type {MountainRoad} from './hikeTrail'

// Never change the downloaded elevation or the drainage/water polygons. The
// lateral fall below the arch is a reconstruction limited to its dry apron.
const arc=new WeakSet<object>()
function downstream(line:XZ[],protectedRoad:(x:number,z:number,pad:number)=>boolean){
 if(!relief||arc.has(relief)||line.length<10)return
 const old=relief
 const curve=(x:number)=>{
  const i=line.findIndex((p,i)=>i>0&&p[0]>=x)
  if(i===-1)return -4240
  const [a,b]=line[i-1],[c,d]=line[i]
  return b+(d-b)*clamp((x-a)/(c-a))
 }
 const patches:{x:number,z:number,data:Float32Array}[]=[]
 for(let x=1475;x<1600;x+=25)for(let z=-4300;z< -4200;z+=25){
  const data=new Float32Array(676)
  let changed=false
  for(let k=0;k<676;k++){
   const X=x+k%26,Z=z+Math.floor(k/26),h=y(X,Z)
   data[k]=h
   const d=Z-curve(X),u=clamp((X-1502)/26)*clamp((1570-X)/32)
   if(u===0||d<=2.45||d>=53||protectedRoad(X,Z,1.2))continue
   const rise=clamp((d-2.45)/4.25),run=clamp((53-d)/34)
   const lip=clamp((1570-X)/21)
   if(Z> -4202)continue
   const cut=u*rise*run*run*(3-2*run)*lip*clamp((-4202-Z)/9)
   data[k]=h-13.7*cut
   changed=true
  }
  if(changed)patches.push({x,z,data})
 }
 for(const p of patches)old.setPatch(p.x,p.z,p.data)
 arc.add(old)
}

const basins=new Map<boolean,{ring:XZ[],level:number,left:number,right:number,bottom:number,top:number}>()
function contains(ring:XZ[],x:number,z:number){
 let wet=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[j],[c,d]=ring[i]
  if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))wet=!wet
 }
 return wet
}
// The ordinary ground mesh interpolates some banks over 25 m. Subdivide
// only these two reservoir beds, using the height field for the dry side.
// This is render geometry. It never modifies the height sampler or its cache.
export function reservoirBed(x:number,z:number,fine:Float32Array|undefined|null){
 if(x<1400||x>1640||z< -4420||z> -3590)return fine
 for(const {ring,level,left,right,top,bottom} of basins.values()){
  if(x>right||x+25<left||z>top||z+25<bottom)continue
  const out=new Float32Array(676)
  for(let i=0;i<676;i++){
   const u=x+i%26,v=z+Math.floor(i/26)
   const ground=fine?fine[i]:y(u,v)
   out[i]=contains(ring,u,v)?Math.min(ground,level-.13):ground
  }
  return out
 }
 return fine
}
// One level surface per reservoir. The map continues using the original
// polygons for all bank, ray, walk and hydrology tests.
export function mountainLake(body:XZ[][]){
 if(!relief||body.length!==1)return
 const ring=body[0]
 if(!ring.length)return
 const green=ring.length===8&&ring[0][0]===1542.1&&ring[0][1]===-3632.3
 if(!green&&!(ring.length===30&&ring[0][0]===1492.1&&ring[0][1]===-4281.4))return
 const level=green?238.44:369.445
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 basins.set(green,{ring,level,left:Math.min(...xs),right:Math.max(...xs),top:Math.max(...zs),bottom:Math.min(...zs)})
 const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))
 const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);g.translate(0,level,0)
 const m=new T.MeshLambertMaterial({color:green?0x377666:0x2c6569})
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 qWater;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nqWater=position;')
  s.fragmentShader='varying vec3 qWater;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 eye=normalize(cameraPosition-qWater); vec2 w=qWater.xz;
   float band=sin(w.y*12.+sin(w.x*1.2)+sin(w.x*.6+w.y*3.));
   float r=cos(w.y*28.+sin(w.x*5.+w.y*4.));
   float sky=pow(clamp(1.-abs(eye.y)+.047*band+.038*r,0.,1.),3.);
   float shoal=sin(w.x*.23+sin(w.y*.39)+cos(w.y*.36));
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.+shoal*.125),vec3(.29,.41,.42),sky*.72);
   diffuseColor.rgb+=.065*smoothstep(1.46,1.99,band+r)*sky;`)
 }
 const mesh=new T.Mesh(g,m)
 mesh.userData.levelLake=true
 mesh.name=green?'紫翠湖 · 林间水面':'清源天湖 · 湖面';mesh.receiveShadow=true
 return mesh
}

function parapet(b:HikeBatch,line:XZ[],start:number,end:number,dam:boolean){
 let lastA:XYZ|undefined,lastB:XYZ|undefined
 const top=dam?369.51:0
 function rail(a:XYZ,c:XYZ,h:number,thick:number,tint:number){
  b.pole([a[0],a[1]+h,a[2]],[c[0],c[1]+h,c[2]],thick,tint)
 }
 for(let i=start;i<end;i++){
  const [x,z]=line[i],[u,v]=line[i+1],len=Math.hypot(u-x,v-z)
  const n=Math.max(1,Math.ceil(len/2.37)),dx=(u-x)/len,dz=(v-z)/len
  for(let j=0;j<=n;j++){
   const X=x+(u-x)*j/n,Z=z+(v-z)*j/n
   const level=dam?Math.max(top,y(X,Z)+.042):y(X,Z)+.048
   const pos=(s:number):XYZ=>[X-dz*s,level,Z+dx*s]
   const a=pos(-1.49),c=pos(1.49)
   if(lastA&&lastB){
    b.quad(lastA,lastB,c,a,dam?0xb2afa2:0x84644b,.91+.045*((i+j)%3))
    for(const [l,t] of [[lastA,a],[lastB,c]]){
     if(!dam&&t===c)continue
     rail(l,t,.99,dam?.11:.084,dam?0xa6a699:0x613f2e)
     rail(l,t,.28,.09,dam?0x958e80:0x674936)
     if(dam){
      rail(l,t,.56,.068,0xada99a)
      for(let s=1;s<4;s++){
       const x=l[0]+(t[0]-l[0])*s/4,z=l[2]+(t[2]-l[2])*s/4
       b.box(x,(l[1]+t[1])*.5+.62,z,.07,.67,.07,0xa7a59a)
      }
     }
    }
    if(dam){
     const foot=(p:XYZ,h:number):XYZ=>[p[0],p[1]-h,p[2]+h*.33]
     const wall=(p:XYZ,q:XYZ,h:number,color:number)=>{
      const a=foot(p,h),c=foot(q,h)
      b.quad(a,c,foot(q,h+.63),foot(p,h+.63),color)
     }
     for(let k=0;k<24;k++){
      wall(lastB,c,k*.63,[0x887f70,0x928677,0x968875,0x766e60][(j*3+k*7+i)%4])
     }
     const edge=(p:XYZ):XYZ=>[p[0],p[1]-.32,p[2]-.17]
     b.quad(lastA,edge(lastA),edge(a),a,0x776e60)
    }
   }
   if(j||i===start)for(const p of (dam?[a,c]:[a])){
    b.box(p[0],level+.52,p[2],.16,1.15,.16,dam?0xbab8a6:0x674739)
    b.box(p[0],level+1.12,p[2],.2,.09,.2,dam?0xcdc6b5:0x885839)
   }
   lastA=a;lastB=c
  }
 }
}
function lodge(b:HikeBatch){
 // A01-07 / G03-62. Terraced waterfront building, separate gables, stilted arcade.
 const X=1529,Z=-4357,h=372.7
 const post=(x:number,z:number,t:number)=>{
  b.box(x,(t+367.2)/2,z,.27,t-367.2,.27,0x564037)
 }
 b.box(X,h-.24,Z+2,23,.46,8.1,0x938774)
 for(let i=-5;i<=5;i++){
  const x=X+i*2.14
  post(x,Z+5,h+3.1)
  b.box(x,h+.54,Z+5.93,.11,1.1,.11,0x6a4c38)
  if(i<5)for(const y of [.29,.94])b.box(x+1.07,h+y,Z+5.93,2.15,.088,.075,0x805e43)
 }
 for(let k=-1;k<=1;k++){
  const x=X+k*6.78,roof=h+5.82+(k===0?.86:0)
  b.box(x,(roof+h)/2,Z,6.7,roof-h,6.78,k===0?0xad9376:0x938474)
  for(let i=-1;i<=1;i++){
   for(const dy of [1.43,4.1]){
    b.box(x+i*1.9,h+dy,Z+3.432,1.52,1.7,.12,0x394343)
    for(let f=-1;f<=1;f++)b.box(x+i*1.9+f*.735,h+dy,Z+3.54,.073,1.72,.09,0x674735)
   }
  }
  b.box(x,h+2.87,Z+4.02,6.8,.24,2.97,0x59483a)
  for(const side of [-1,1]){
   const rx=x+side*3.67
   b.quad([x,roof+1.99,Z-4.28],[x,roof+1.99,Z+4.61],[rx,roof-.22,Z+4.61],[rx,roof-.22,Z-4.28],0x5a5148)
   for(let t=-4.16;t<4.61;t+=.32)b.pole([x,roof+1.99,Z+t],[rx,roof-.19,Z+t],.08,0x756858)
   b.quad([x,roof+1.96,Z+3.38],[rx,roof-.32,Z+3.38],[rx,roof-.36,Z+3.38],[x,roof-.36,Z+3.38],0x826c53)
  }
  b.box(x,roof+2,Z,.25,.25,9.13,0x797065)
 }
}

export function lakes(roads:MountainRoad[],bodies:XZ[][][],protectedRoad:(x:number,z:number,pad:number)=>boolean){
 const find=(id:number)=>roads.find(q=>q.id==='region:'+id)?.points??[]
 const dam=find(1342),shoal=find(1374)
 const rings=[bodies[22]?.[0],bodies[23]?.[0]]
 const onMap=!!(dam.length===22&&Math.abs(dam[9][0]-1495.5)<.2&&rings[0]?.length===30&&Math.abs(rings[0][0][0]-1492.1)<.2)
 const clearings:Gap[]=[]
 if(onMap){
  downstream(dam.slice(9,21),protectedRoad)
  for(const [x,z] of dam)clearings.push({x,z,radius:4.8})
  // Woodland uses a pre-sampled point cloud. Exclude complete lake surfaces,
  // including the lobes behind the lodge that are not visible from the dam.
  for(const ring of rings){
   if(!ring)continue
   const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
   for(let x=Math.min(...xs);x<=Math.max(...xs);x+=8)for(let z=Math.min(...zs);z<=Math.max(...zs);z+=8){
    if(contains(ring,x,z))clearings.push({x,z,radius:8.8})
   }
  }
  clearings.push({x:1529,z:-4357,radius:14})
  for(const [x,z] of dam.slice(10,20))clearings.push({x,z:z+6,radius:6.4})
 }
 function build(){
  const g=new T.Group();g.name='清源山 · 双湖'
  if(!onMap)return g
  const rnd=seeded(8520)
  for(let i=0;i<2;i++){
   const ring=rings[i]
   if(!ring?.length||i===1&&Math.abs(ring[0][0]-1542.1)>.2)continue
   const b=new HikeBatch(),green=i===1
   if(!green){
    parapet(b,dam,9,20,true);parapet(b,dam,0,8,false)
    const stock=new HikeBatch(),base=new T.Group()
    lodge(stock)
    base.name='清源天湖 · 水榭';base.position.y=372.7
    base.userData.placeId='qingyuan:nantai-lodge'
    const timber=stock.mesh('水榭 · 原景')
    timber.position.y=-372.7
    timber.userData.heritagePart='nantai-lodge'
    base.add(timber);g.add(base)
   }else if(shoal.length>=6)parapet(b,shoal,2,5,false)
   // Retain the existing shore polygon, with scree and humid vegetation
   // hugging the irregular edge away from engineered parts of the shore.
   for(let k=1;k<ring.length;k++){
    if(!green&&k>=5&&k<=12)continue
    const [x,z]=ring[k-1],[u,v]=ring[k],n=Math.ceil(Math.hypot(u-x,v-z)/1.4)
    for(let j=0;j<n;j++){
     const X=x+(u-x)*j/n,Z=z+(v-z)*j/n
     if(protectedRoad(X,Z,.82))continue
     const h=y(X,Z),r=.5+rnd()*.9
     b.rock(X,h-.32,Z,r,r*.58,r*1.33,green?0x656a4a:0x857f6b,rnd()*TAU)
     if(rnd()<.45)b.rock(X,h+.24,Z,r*.86,r*.56,r,green?0x537039:0x606d42,0,0,true)
    }
   }
   const mesh=b.mesh(green?'紫翠湖 · 石岸与木栏':'清源天湖 · 弧坝')
   g.add(mesh)
  }
  return g
 }
 function floor(x:number,z:number,h:number){
  if(!onMap||x<1461||x>1582||z< -4330||z> -4236)return h
  for(let j=9;j<20;j++){
   const [a,b]=dam[j],[c,d]=dam[j+1],u=c-a,v=d-b
   const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v))
   if(Math.hypot(x-a-t*u,z-b-t*v)<1.5)return Math.max(h,369.51)
  }
  return h
 }
 return {build,clearings,floor}
}
