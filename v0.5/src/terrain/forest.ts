import * as T from 'three'
import {relief,terrainY} from './height'
import type {TreeBatch,TreeSite} from '../treeSites'
import {foliage} from '../foliage'

// Decorative woodland only. Tile seeds do not depend on traversal order.
// Distant trees share a point cloud, only the nearest have trunks and crowns.
type Clearing={x:number,z:number,radius:number}
export function woodland(scene:T.Scene,clearings:Clearing[]=[]){
 const field=relief
 if(!field)return ()=>{}
 const memory=typeof navigator==='undefined'?undefined:(navigator as Navigator&{deviceMemory?:number}).deviceMemory
 const compact=!!memory&&memory<=4||typeof matchMedia==='function'&&matchMedia('(pointer: coarse) and (max-width: 900px)').matches
 const live=new Map<number,T.Group>(),groves=new Map<number,number[]>()
 const side=200,id=(x:number,z:number)=>x+z*4096
 const reserved=new Map<number,Clearing[]>()
 // Reserve a continuous overhang margin at the upper switchbacks.
 const trail:Clearing[]=[]
 const [px,pz]=field.branch.peak
 // Reserve the crest and one sightline south over the city at both LODs.
 trail.push({x:px,z:pz,radius:12})
 for(let j=1;j<=10;j++)trail.push({x:px+j*2.45,z:pz+j*6.5,radius:8+j*1.24})
 const [cx,cz]=field.branch.path[0]
 trail.push({x:cx,z:cz-8,radius:23},{x:cx+20,z:cz-19,radius:16})
 for(const route of [field,field.branch])for(let i=1;i<route.path.length;i++){
  const [x,z,s]=route.path[i-1],[u,v,e]=route.path[i]
  if(route===field?e<field.breaks[3]:s>=route.breaks[4])continue
  const n=Math.ceil((e-s)/4)
  for(let j=0;j<n;j++)trail.push({x:x+(u-x)*j/n,z:z+(v-z)*j/n,radius:5.1})
 }
 for(const area of [...clearings,...trail]){
  const {x,z,radius:r}=area
  for(let i=Math.floor((x-r)/side);i<=Math.floor((x+r)/side);i++)
   for(let j=Math.floor((z-r)/side);j<=Math.floor((z+r)/side);j++){
    const key=id(i,j)
    if(!reserved.has(key))reserved.set(key,[])
    reserved.get(key)!.push(area)
   }
 }
 for(let i=0;i<field.grove.length;i+=3){
  const x=field.grove[i],z=field.grove[i+1],key=id(Math.floor(x/side),Math.floor(z/side))
  if(!groves.has(key))groves.set(key,[])
  groves.get(key)!.push(x,z,field.grove[i+2])
 }
 const group=new T.Group();group.name='山地林带 · 示意';scene.add(group)
 const trunk=new T.CylinderGeometry(.065,.14,1,5,1,true),crown=new T.PlaneGeometry(1,1)
 const bark=new T.MeshLambertMaterial({color:0x625440}),leaves=foliage().near.clone()
 leaves.vertexColors=false
 const rot=new T.Quaternion(),scale3=new T.Vector3(),angles=new T.Euler()
 const scale={value:640}
 const far=new T.ShaderMaterial({
  uniforms:{scale,haze:{value:scene.fog!.color}},
  vertexShader:`
   attribute float span;attribute vec3 tint;
   uniform float scale;
   varying vec3 rgb;varying float dist;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    dist=length(eye.xyz);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(scale*span/max(.1,-eye.z),1.,90.);
    rgb=tint;
    if(eye.z>-.1||dist>1550.)gl_Position=vec4(3.,3.,3.,1.);
   }`,
  fragmentShader:`
   uniform vec3 haze;
   varying vec3 rgb;varying float dist;
   void main(){
    vec2 p=2.*gl_PointCoord-1.;
    float border=dot(p,p);
    if(border>.91+.08*sin(11.*p.x)*cos(13.*p.y))discard;
    vec3 c=rgb*(.95-.33*p.y-.15*p.x-.35*border)*(.06+1.25*haze);
    float fade=smoothstep(690.,1490.,dist);
    c=mix(c,vec3(.073,.19,.112)*(.24+1.1*haze),fade);
    gl_FragColor=vec4(mix(c,haze,1.-exp(-dist*.00022)),1.);
    #include <colorspace_fragment>
   }`
 })
 const matrix=new T.Matrix4(),tint=new T.Color(),anchor=new T.Vector3()
 const tones=[0x375f40,0x4e7041,0x466e47,0x35593d,0x516f32,0x647e40,0x2e5740]
 function create(i:number,j:number,near:boolean){
  const coords=groves.get(id(i,j))?.slice()??[],tile=new T.Group()
  let seed=(Math.imul(i,8210641)^Math.imul(j,114931)^1537)>>>0
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let a=0;a<25;a++)for(let b=0;b<25;b++){
   const x=i*side+(a+rand())*8,z=j*side+(b+rand())*8
   if(!field!.wooded(x,z))continue
   const y=terrainY(x,z)
   if(rand()<Math.min(.91,(y-21)*.013))coords.push(x,z,4+rand()*7)
  }
  // Apply the same exclusion to sampled and procedural woodland at both
  // detail levels, after seeding so nearby trees keep their coordinates.
  const areas=reserved.get(id(i,j))
  if(areas)for(let k=coords.length-3;k>=0;k-=3){
   if(areas.some(({x,z,radius})=>(coords[k]-x)**2+(coords[k+1]-z)**2<radius**2))coords.splice(k,3)
  }
  const n=coords.length/3
  if(!n)return tile
  const nursery:TreeBatch|undefined=near?scene.userData.treeBatch:undefined
  if(nursery){
   const sites:TreeSite[]=[]
   for(let k=0;k<coords.length;k+=3)sites.push({x:coords[k],z:coords[k+1],h:coords[k+2],source:'grove'})
   nursery(tile,sites)
   return tile
  }
  const pos:number[]=[],rgb:number[]=[],span:number[]=[]
  const trunks=near?new T.InstancedMesh(trunk,bark,n):null
  const crowns=near?new T.InstancedMesh(crown,leaves,n*4):null
  for(let k=0;k<n;k++){
   const x=coords[k*3],z=coords[k*3+1],h=coords[k*3+2],y=terrainY(x,z),r=h*(.33+rand()*.21)
   const tone=tones[Math.floor(rand()*tones.length)],angle=rand()*6.28
   tint.setHex(tone)
   if(trunks&&crowns){
    trunks.setMatrixAt(k,matrix.makeScale(1,h*.66,1).setPosition(x,y+h*.29,z))
    anchor.set(x,y+h*.66,z)
    for(let t=0;t<4;t++){
     rot.setFromEuler(angles.set([.24,-.36,1.22,-.56][t],angle+t*Math.PI/4,0,'YXZ'))
     matrix.compose(anchor,rot,scale3.set(r*2.48,h*.93,1))
     crowns.setMatrixAt(4*k+t,matrix);crowns.setColorAt(4*k+t,tint.setHex(tone).multiplyScalar(1.28-t*.056))
    }
   }else{
    pos.push(x,y+.66*h,z);rgb.push(tint.r,tint.g,tint.b);span.push(2.14*r)
   }
  }
  if(trunks&&crowns){
   trunks.receiveShadow=crowns.receiveShadow=crowns.castShadow=true
   scene.userData.streetFoliage?.(crowns)
   tile.add(trunks,crowns)
  }else{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('tint',new T.Float32BufferAttribute(rgb,3))
   g.setAttribute('span',new T.Float32BufferAttribute(span,1))
   tile.add(new T.Points(g,far))
  }
  return tile
 }
 let lastX=Infinity,lastZ=Infinity
 return (eye:T.Vector3,pixels:number)=>{
  scale.value=pixels
  const u=Math.round(eye.x/100),v=Math.round(eye.z/100)
  if(lastX===u&&lastZ===v)return
  lastX=u;lastZ=v
  const next=new Set<number>()
  for(let i=Math.floor(u/2)-8;i<=Math.floor(u/2)+8;i++)
   for(let j=Math.floor(v/2)-8;j<=Math.floor(v/2)+8;j++){
    const d=Math.hypot(i*2+1-u,j*2+1-v)*100
    if(d>(compact?1200:1700))continue
    const near=d<(compact?235:330),key=2*id(i,j)+Number(near)
    next.add(key)
    if(live.has(key))continue
    const tile=create(i,j,near)
    live.set(key,tile)
    if(tile.children.length||tile.userData.treeOwner)group.add(tile)
   }
  for(const [key,tile] of live)if(!next.has(key)){
   for(const obj of tile.children){
    if(obj instanceof T.InstancedMesh)obj.dispose()
    if(obj instanceof T.Points)obj.geometry.dispose()
   }
   group.remove(tile);live.delete(key)
  }
 }
}
