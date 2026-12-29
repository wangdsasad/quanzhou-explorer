import * as T from 'three'
import type {TrafficGround} from './render'
import type {Lane} from './lanes'

// All current crossings and stop bars share one recycled, terrain-conforming
// mesh. The markings use exactly the same spans as the pedestrian requests.
export function crosswalks(scene:T.Scene,ground:TrafficGround){
 const geo=new T.BufferGeometry()
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,
  polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const mesh=new T.Mesh(geo,mat)
 mesh.name='镇街 · 过街与停车线'
 mesh.visible=false
 mesh.receiveShadow=true
 scene.add(mesh)
 let count=0
 const paint=new T.Color(0xf3f0df),paving=new T.Color(0xb8b2a4),tactile=new T.Color(0xc4a568)
 function replace(lines:Lane[]){
  const seen=new Set<string>(),coords:number[]=[],colors:number[]=[]
  function push(x:number,z:number,colour:T.Color){
   const lift=colour===paint?.032:colour===paving?.058:.063
   coords.push(x,(ground==='flat'?0:ground.height(x,z))+lift,z)
   colors.push(colour.r,colour.g,colour.b)
  }
  for(const lane of lines){
   if(!lane.foot)continue
   for(const g of lane.gates??[]){
    if(g.kind!=='crossing'||g.exit===undefined)continue
    const [x,z]=g.points[0],[u,v]=g.points.at(-1)!
    const key=g.zone+':'+Math.round((x+u)*2)+':'+Math.round((z+v)*2)
    if(seen.has(key))continue
    seen.add(key)
    const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
    // The pavement follows its own direction, so the crossed side road is
    // always on the right. Its inbound lane occupies the far half.
    function rect(a:number,b:number,l:number,r:number,colour=paint){
     // Mirroring a landing must not invert its front face in daylight.
     if(a>b)[a,b]=[b,a]
     const vertex=(s:number,t:number)=>{
      const at=s+(g.shear??0)*t
      push(x+dx*at-dz*t,z+dz*at+dx*t,colour)
     }
     vertex(a,l);vertex(a,r);vertex(b,l)
     vertex(b,l);vertex(a,r);vertex(b,r)
    }
    const stripes=Math.max(3,Math.floor(length/.84)),pitch=(length-.44)/stripes
    for(let j=0;j<stripes;j++){
     const mid=.22+(j+.5)*pitch
     rect(mid-.207,mid+.207,-.72,.18)
     rect(mid-.207,mid+.207,.18,1.08)
    }
    const end=length-.28
    if(g.phase===undefined)for(let s=length*.5+.14;s<end;s+=.85)rect(s,Math.min(s+.85,end),2.38,2.64)
    // Fill only tested corners. Keep the bend between the two pavements
    // walkable across the furniture setback, including at a skewed T.
    for(const side of [-1,1]){
     if(!((g.landings??0)&(side<0?1:2)))continue
     const at=(s:number)=>(side<0?0:length)+side*s
     for(let i=0;i<4;i++)rect(at(.03+i*.86),at(.88+i*.86),-.77,.77,paving)
     for(let j=0;j<3;j++)rect(at(.03),at(1.53),.76+j*.96,1.71+j*.96,paving)
     rect(at(.22),at(.68),-.61,.63,tactile)
    }
   }
  }
  count=seen.size
  mesh.visible=count>0
  if(!count)return
  let p=geo.getAttribute('position') as T.BufferAttribute
  if(!p||p.array.length<coords.length){
   if(p)geo.dispose()
   const n=2**Math.ceil(Math.log2(coords.length/3))
   p=new T.BufferAttribute(new Float32Array(n*3),3)
   geo.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3))
   const normal=new Float32Array(n*3)
   for(let i=1;i<normal.length;i+=3)normal[i]=1
   geo.setAttribute('position',p)
   geo.setAttribute('normal',new T.BufferAttribute(normal,3))
  }
  p.array.set(coords);p.needsUpdate=true
  const rgb=geo.getAttribute('color') as T.BufferAttribute
  rgb.array.set(colors);rgb.needsUpdate=true
  geo.setDrawRange(0,coords.length/3)
  mesh.frustumCulled=false
 }
 return {replace,show:(active:boolean)=>{mesh.visible=active&&count>0},get count(){return count}}
}
