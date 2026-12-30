import * as T from 'three'
import {reservoirBed} from './hikeLakes'
import {waterY,relief,waterCell as fineCell} from './height'

// One draw per kilometre, with shared boundary samples. A coarse tile fans
// the outermost row into the same 25 m edges as its near neighbours.
function tile(X:number,Z:number,near:boolean){
 const p:number[]=[],idx:number[]=[],stride=near?25:100,n=1000/stride
 function point(x:number,z:number){
  p.push(x,waterY(x,z)-.073,z)
  return p.length/3-1
 }
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)point(X+i*stride,Z+j*stride)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=i+j*(n+1),b=a+1,c=a+n+1,d=c+1
  const x=X+i*stride,z=Z+j*stride
  const fine=near&&reservoirBed(x,z,fineCell(x,z))
  if(fine){
   let k=p.length/3
   for(let v=0;v<26;v++)for(let u=0;u<26;u++)p.push(x+u,fine[u+26*v]-.073,z+v)
   for(let v=0;v<25;v++,k++)for(let u=0;u<25;u++,k++)idx.push(k,k+26,k+1,k+1,k+26,k+27)
  }else if(!near&&(i===0||j===0||i===n-1||j===n-1)){
   const centre=point(x+50,z+50),ring=[a]
   // A metre-scale patch can straddle a kilometre boundary. Share
   // those samples too when the neighbouring tile changes detail.
   const edge=(sx:number,sz:number,dx:number,dz:number)=>{
    for(let k=0;k<100;k+=25){
     const u=sx+k*dx,v=sz+k*dz
     if(k)ring.push(point(u,v))
     const X=Math.min(u,u+dx*25),Z=Math.min(v,v+dz*25)
     if(fineCell(X,Z)||fineCell(X-25*Math.abs(dz),Z-25*Math.abs(dx)))
      for(let l=1;l<25;l++)ring.push(point(u+l*dx,v+l*dz))
    }
   }
   if(!i)edge(x,z,0,1)
   ring.push(c)
   if(j===n-1)edge(x,z+100,1,0)
   ring.push(d)
   if(i===n-1)edge(x+100,z+100,0,-1)
   ring.push(b)
   if(!j)edge(x+100,z,-1,0)
   for(let t=0;t<ring.length;t++)idx.push(centre,ring[t],ring[(t+1)%ring.length])
  }else idx.push(a,c,b,b,c,d)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

export function mountains(scene:T.Scene){
 const field=relief
 if(!field)return ()=>{}
 const group=new T.Group(),material=new T.MeshLambertMaterial({color:0xffffff,fog:false})
 // Optional neighbourhood paint shares the DEM surface and its existing depth.
 if(import.meta.env.VITE_REAL_WORLD==='on')scene.userData.landSurface=material
 group.name='泉州山地 · GLO-30';scene.add(group)
 const haze={value:scene.fog!.color},rain={value:0}
 // Distant land has its own aerial perspective. Buildings still use the
 // original short-range fog and city streaming thresholds.
 material.onBeforeCompile=s=>{
  s.uniforms.landHaze=haze;s.uniforms.landWet=rain
  s.vertexShader='varying vec3 land;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n land=position;')
  s.fragmentShader='varying vec3 land; uniform vec3 landHaze; uniform float landWet;\n'+s.fragmentShader
   .replace('#include <color_fragment>', '#include <color_fragment>\n'+landColour)
   .replace('#include <opaque_fragment>',landFog+'\n#include <opaque_fragment>')
 }
 const live=new Map<number,T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>>()
 const [x0,z0,x1,z1]=field.bounds
 let lastX=Infinity,lastZ=Infinity
 return (eye:T.Vector3,wet:number)=>{
  rain.value=wet
  const u=Math.round(eye.x/500),v=Math.round(eye.z/500)
  if(u===lastX&&v===lastZ)return
  lastX=u;lastZ=v
  const keep=new Set<number>()
  for(let i=Math.floor(u/2)-11;i<=Math.floor(u/2)+11;i++)
   for(let j=Math.floor(v/2)-11;j<=Math.floor(v/2)+11;j++){
    const x=i*1000,z=j*1000
    if(x<x0||z<z0||x>=x1||z>=z1)continue
    const distance=Math.hypot(2*i+1-u,2*j+1-v)*500
    if(distance>10900)continue
    // A 500 m rounded camera cell leaves at least 500 m of near ground.
    const near=distance<1550,id=(i+j*1000)*2+Number(near)
    keep.add(id)
    if(live.has(id))continue
    const mesh=new T.Mesh(tile(x,z,near),material)
    mesh.name='地表 '+i+' / '+j;mesh.receiveShadow=near
    live.set(id,mesh);group.add(mesh)
   }
  for(const [id,mesh] of live)if(!keep.has(id)){
   group.remove(mesh);mesh.geometry.dispose();live.delete(id)
  }
 }
}

const landColour=/* glsl */' '+[
 'float ld=distance(cameraPosition,land);',
 'float canopy=smoothstep(24.,135.,land.y)+.16*sin(land.x*.023+sin(land.z*.021)*3.)*sin(land.z*.018);',
 'vec3 turf=mix(vec3(.295,.38,.19),vec3(.073,.19,.112),clamp(canopy,0.,1.));',
 'float grass=fract(sin(dot(floor(land.xz*6.),vec2(1.378,7.841)))*4375.1);',
 'float granite=1.-abs(normalize(cross(dFdx(land),dFdy(land))).y);',
 'float vein=sin(land.y*1.54+land.x*.21+sin(land.z*.54+land.x*.41));',
 'float outcrop=smoothstep(.135,.36,granite+.037*vein)*smoothstep(19.,46.,land.y);',
 'turf=mix(turf,vec3(.29,.269,.222)*(1.+.12*vein),outcrop);',
 'turf*=1.+(grass-.5)*(.15+.22*outcrop)*(1.-smoothstep(4.,32.,ld));',
 'float sea=(1.-smoothstep(.0,.55,land.y))*smoothstep(4500.,7000.,length(land.xz))*smoothstep(50.,430.,ld);',
 'diffuseColor.rgb*=mix(turf,vec3(.097,.27,.265),sea);'
].join('\n')
const landFog=[
 'float mist=1.-exp(-ld*(.000215+.00046*landWet));',
 'mist=mix(mist,1.,smoothstep(6950.,9500.,ld));',
 'outgoingLight=mix(outgoingLight,landHaze,mist);'
].join('\n')
