import * as T from 'three'
import {random,solid} from '../geometry'
import {wall} from '../streetscape/materials'
import {windows} from '../junction/materials'
import {shopGlass} from '../storefront'

// One seeded, linear greyscale wear mask. No downloaded textures, documents
// or per-segment meshes. Fine grit still comes from the existing material.
function wearMap(){
 const canvas=document.createElement('canvas'),n=768,r=random(632738)
 canvas.width=canvas.height=n
 const c=canvas.getContext('2d')!
 c.fillStyle='#888';c.fillRect(0,0,n,n)
 for(let i=0;i<1100;i++){
  const radius=3+r()**3*94,x=r()*n,y=r()*n,col=r()<.52?'53,53,53':'223,223,223'
  for(const u of [x,x+(x<n/2?n:-n)])for(const v of [y,y+(y<n/2?n:-n)]){
   if(u+radius<0||v+radius<0||u-radius>n||v-radius>n)continue
   const grad=c.createRadialGradient(u,v,0,u,v,radius)
   grad.addColorStop(0,'rgba('+col+',.46)');grad.addColorStop(1,'rgba('+col+',0)')
   c.fillStyle=grad;c.fillRect(u-radius,v-radius,radius*2,radius*2)
  }
 }
 for(let i=0;i<15;i++){
  let x=112+r()*520,y=122+r()*516,a=r()*6.28
  c.beginPath();c.moveTo(x,y)
  for(let j=0;j<24;j++){
   a+=r()*1.55-.775
   x+=Math.cos(a)*(1+r()*5);y+=Math.sin(a)*(1+r()*5)
   c.lineTo(x,y)
  }
  c.lineWidth=3.4;c.strokeStyle='#332c291d';c.stroke()
  c.lineWidth=.68+r()*.63;c.strokeStyle='#1e1f21a4';c.stroke()
 }
 for(let i=0;i<42000;i++){
  c.fillStyle=i%2?'#e5e2dc72':'#211e2278'
  c.fillRect(r()*n,r()*n,.64+r()*1.7,.66+r()*1.1)
 }
 const tex=new T.CanvasTexture(canvas)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
const common=`
 varying vec3 cqWorld;
 uniform sampler2D cqMask;
 uniform vec3 cqState;
 uniform samplerCube cqSky;
`
const local=`
 vec2 cqRoad=mat2(.98877,-.14944,.14944,.98877)*cqWorld.xz;
 float cqDist=abs(cqRoad.y-max(0.,cqRoad.x)*.075);
 float amp=cqState.x*(1.-smoothstep(46.,50.,abs(cqRoad.x)))*(1.-smoothstep(17.,21.,cqDist));
 if(amp>.001){
  float day=cqState.y;
  float rainAmount=cqState.z;
  vec3 eyeDir=normalize(cameraPosition-cqWorld);
  vec3 tuned=outgoingLight;
`
const road=`
  vec2 uv=cqRoad;
  float dust=texture2D(cqMask,uv/8.76).r-.52;
  float grain=texture2D(cqMask,uv*.39).r-.52;
  float stain=texture2D(cqMask,uv/18.32+vec2(.6,.3)).r-.52;
  float center=mix(1.43+.005*uv.x,3.35+.068*uv.x,smoothstep(-12.,19.,uv.x));
  float offset=abs(uv.y-center+stain*.23);
  float gutter=smoothstep(2.66,3.39,offset)*(1.-smoothstep(-24.,-18.,uv.x));
  float tracks=1.-smoothstep(.07,.55,abs(offset-.94)+grain*.26);
  float variation=clamp(.94+dust*.91+grain*.63+stain*.58,.37,1.47);
  tuned*=vec3(.78,.83,.88)*variation*(1.-tracks*.14-gutter*.38);
  float grazing=pow(1.-abs(eyeDir.y),4.);
  float sheen=grazing*(.73+.9*stain+.45*dust)*(.018+.046*rainAmount);
  tuned+=vec3(.72,.84,1.)*max(0.,sheen)*(.09+.91*day);
`
const masonry=`
  vec2 uv=vec2(cqRoad.x+cqRoad.y*.78,cqWorld.y+cqRoad.y*.16);
  float water=texture2D(cqMask,uv*vec2(.27,.045)).r-.5;
  float fleck=texture2D(cqMask,uv*.68).r-.52;
  float base=1.-smoothstep(.05,1.08,cqWorld.y);
  float streak=water*(.39+.84*base)+fleck*.31;
  tuned*=vec3(1.03,.992,.968)*clamp(1.+streak-.22*base,.58,1.22);
`
const glass=`
  vec3 facing=normalize(inverseTransformDirection(normal,viewMatrix));
  vec3 ray=reflect(-eyeDir,facing);
  float edge=pow(1.-abs(dot(eyeDir,facing)),3.);
  vec3 reflected=textureCube(cqSky,ray,1.15).rgb;
  float room=fract(sin(dot(floor(vec2((cqRoad.x+cqRoad.y*.42)/3.9,(cqWorld.y-.4)/3.65)),vec2(56.71,71.42)))*185.28);
  vec3 inside=tuned*mix(vec3(1.4,1.09,.86),vec3(.39,.47,.53),smoothstep(.56,.61,room));
  tuned=mix(inside,tuned,day);
  tuned=mix(tuned,reflected*vec3(.78,.91,1.)*(.075+.94*day)*(1.-rainAmount*.38),.094+edge*.41);
`
const walk=`
  float stain=texture2D(cqMask,cqRoad*.14).r-.52;
  float grit=texture2D(cqMask,cqRoad*.78).r-.52;
  tuned*=vec3(.88,.88,.87)*(.98+stain*.84+grit*.39);
`

// Keep the original material intact for instant A/B. Reapply only when a
// streamed cell is replaced, never traverse the county or clone per shop.
export function finishes(quarter:T.Scene){
 const changes=new Map<T.Material,T.MeshLambertMaterial>(),originals=new Map<T.Material,T.Material>()
 const mask=wearMap(),state=new T.Vector3()
 const probe=new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 let active=false,captured=false
 function variant(source:T.MeshLambertMaterial,kind:string,body:string){
  const mat=source.clone()
  mat.customProgramCacheKey=()=> 'clock100-'+kind
  mat.onBeforeCompile=(shader,renderer)=>{
   source.onBeforeCompile(shader,renderer)
   shader.uniforms.cqMask={value:mask}
   shader.uniforms.cqState={value:state}
   shader.uniforms.cqSky={value:probe.texture}
   shader.vertexShader='varying vec3 cqWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
    'cqWorld=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
   shader.fragmentShader=common+shader.fragmentShader.replace('#include <opaque_fragment>',
    local+body+' outgoingLight=mix(outgoingLight,tuned,amp); }\n#include <opaque_fragment>')
  }
  changes.set(source,mat);originals.set(mat,source)
 }
 variant(solid,'solid',masonry)
 variant(wall,'wall',masonry)
 variant(windows,'windows',glass)
 variant(shopGlass,'shop',glass)
 for(const mesh of quarter.children){
  const k=mesh.userData.paving
  if(k&&mesh instanceof T.Mesh)variant(mesh.material,k,k==='asphalt'?road:walk)
 }
 function apply(obj:T.Object3D){
  if(obj instanceof T.Mesh){
   const mat=(active?changes:originals).get(obj.material)
   if(mat)obj.material=mat
  }
 }
 quarter.addEventListener('childadded',e=>{if(active)e.child.traverse(apply)})
 return (renderer:T.WebGLRenderer,scene:T.Scene,amount:number,day:number,wet:number)=>{
  state.set(amount,day,wet)
  if(amount>0&&!captured){
   // One approximation for both sides. Capture before swapping the glass so
   // the render target can never sample itself. No per-frame reflection pass.
   const eye=new T.CubeCamera(.4,190,probe)
   eye.position.set(-14.3,4.6,-.85)
   const auto=renderer.shadowMap.autoUpdate
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
   try{eye.update(renderer,scene);captured=true}
   finally{renderer.shadowMap.autoUpdate=auto}
  }
  if(active!==(amount>0)){
   active=amount>0
   quarter.traverse(apply)
  }
  if(active)for(const [source,copy] of changes){
   const mat=source as T.MeshLambertMaterial
   copy.emissiveIntensity=mat.emissiveIntensity
   copy.emissive.copy(mat.emissive)
  }
 }
}
