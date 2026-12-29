import * as T from 'three'
import {terrainY} from '../terrain/height'
import {tex} from './assets'
import {sway} from './canopy'
import {sapling,type Detail} from './treeShape'
import {camphorAtlas,camphorCrown} from './kaiyuanLeaves'
import {groundShade} from './kaiyuanShade'
import {kaiyuanTufts} from './kaiyuanTufts'

type StreetTree={x:number,z:number,h:number,ground:number,previous:T.Object3D,level?:Detail,variant:number,pose:T.Matrix4}
type Batch={trunk:T.InstancedMesh,leaves:T.InstancedMesh}

// The county owns the fallback, while the six detail prototypes stay in
// the sample scene. Changing distance only rewrites small instance buffers.
export function kaiyuanTrees(scene:T.Scene){
 const specimens=new Set<StreetTree>(),library:Batch[]=[]
 const timber=new T.MeshStandardMaterial({map:tex('elm0_diff'),normalMap:tex('elm0_nor_gl'),
  normalScale:new T.Vector2(.88,.88),roughness:.91,vertexColors:true,envMapIntensity:.35})
 timber.color.multiplyScalar(1.82)
 const atlas=camphorAtlas()
 const green=new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,alphaTest:.43,
  emissiveMap:atlas,emissive:new T.Color(.058,.061,.033)})
 green.userData.leaves=true;green.userData.twigSprays=true
 const root=new T.Group()
 root.name='开元街道 · 香樟行道树'
 scene.add(root)
 const stats=scene.userData.kaiyuan={trees:0,fine:0,created:0,released:0,batches:0}
 // Reserve headroom over the 13 mapped trees. At capacity the native
 // county tree remains visible until another instance leaves the strip.
 const max=32
 for(const lod of [0,1,2] as const)for(let v=0;v<2;v++){
  const {wood,leaves:unused}=sapling('avenue',v,lod)
  unused.dispose()
  wood.scale(1.148,.884,1.148)
  // Lower the first fork without moving the roots or the terminal buds.
  const xyz=wood.getAttribute('position')
  for(let i=0;i<xyz.count;i++){
   const y=xyz.getY(i)
   const bend=T.MathUtils.smoothstep(y,1.22,3.05)*(1-T.MathUtils.smoothstep(y,3.74,5.22))
   const width=1+.19*bend
   xyz.setXYZ(i,xyz.getX(i)*width,y-.67*bend,xyz.getZ(i)*width)
  }
  wood.computeVertexNormals();wood.computeBoundingSphere()
  const trunk=new T.InstancedMesh(wood,timber,max)
  const leaves=new T.InstancedMesh(camphorCrown(v,lod),green,max)
  sway(leaves)
  if(!library.length&&leaves.customDepthMaterial){
   const mat=leaves.customDepthMaterial
   const bend=mat.onBeforeCompile
   mat.customProgramCacheKey=()=> 'kaiyuan-camphor-shadow'
   mat.onBeforeCompile=(s,renderer)=>{
    bend.call(mat,s,renderer)
    s.vertexShader='attribute float kyCover;\n'+s.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n if(kyCover<.5)gl_Position=vec4(2.,2.,2.,1.);')
   }
  }
  for(const m of [trunk,leaves]){
   m.count=0;m.visible=false;m.receiveShadow=true;m.castShadow=lod!==2
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   root.add(m)
  }
  library.push({trunk,leaves})
 }
 // The glossy cuticle catches small, view-dependent highlights towards
 // the top of the tree. Keep the existing wind and translucency shader.
 const foliage=green.onBeforeCompile
 green.customProgramCacheKey=()=> 'kaiyuan-camphor-transmission'
 green.onBeforeCompile=(s,renderer)=>{
  foliage.call(green,s,renderer)
  // Measure the path to the sun through an ellipsoid in the tree's own
  // frame. Gaps between the sprays form light shafts fixed to the crown.
  // Both the source direction and the shadow maps follow the time of day.
  s.vertexShader='uniform vec3 qzSun; varying vec2 kyLeafLight;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec3 localSun=normalize(vec3(dot(treeFrame[0].xyz,qzSun),dot(treeFrame[1].xyz,qzSun),dot(treeFrame[2].xyz,qzSun)));
   vec3 radius=vec3(2.56,1.87,2.56);
   vec3 radial=(position-vec3(0.,5.18,0.))/radius;
   vec3 axis=normalize(localSun/radius);
   float along=dot(radial,axis);
   vec3 lateral=radial-axis*along;
   float reach=max(0.,sqrt(max(0.,1.-dot(lateral,lateral)))-along);
   float pocket=sin(dot(lateral,vec3(10.,7.,-6.)))+.66*sin(dot(lateral,vec3(-17.,12.,9.)));
   float scatter=smoothstep(.04,1.34,pocket+.39*sin(dot(position,vec3(7.6,-6.,2.9))));
   kyLeafLight=vec2(exp2(-reach*mix(2.41,.49,scatter)),scatter);
   #include <project_vertex>`)
  s.fragmentShader='varying vec2 kyLeafLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eyeRay=normalize(vViewPosition);
   vec3 halfLight=normalize(rayToSun+eyeRay);
   float wax=pow(min(1.,abs(dot(halfLight,normal))),27.);
   float sunlit=smoothstep(.021,.156,diffuseColor.g);
   float sheen=(.26+.74*smoothstep(.04,.41,abs(normal.z)))*wax;
   float visibility=clamp(qzTransmission,0.,1.);
   float bladeThin=max(0.,-dot(normal,rayToSun));
   float backlit=pow(max(0.,dot(rayToSun,-eyeRay)),2.);
   float shaft=kyLeafLight.x*(.29+.71*visibility)*(.19+.87*kyLeafLight.y);
   float passLight=(.31+.49*bladeThin+.87*backlit)*shaft;
   float daylight=qzBreeze.z/qzBreeze.w;
   outgoingLight*=1.-daylight*.22*(1.-kyLeafLight.x);
   outgoingLight+=daylight*(diffuseColor.rgb*vec3(.91,.99,.69)*passLight+
    vec3(.221,.246,.151)*sheen*sunlit*visibility);
   #include <opaque_fragment>`)
 }
 const shade=groundShade(scene)
 const verge=kaiyuanTufts(root,shade)
 let dirty=true,shadeDirty=true
 function release(row:StreetTree){
  row.previous.visible=true
  if(row.level===undefined)return
  row.level=undefined;stats.released++;dirty=true
 }
 function register(previous:T.Object3D){
  const [x,z,h]=previous.userData.kaiyuanTree
  const seed=Math.abs(Math.round(49*x+167*z)),ground=terrainY(x,z)
  const width=h*(.121+seed%8*.002)
  const pose=new T.Matrix4().makeRotationY((seed%13)*.83)
   .scale(new T.Vector3(width,h*.122,width)).setPosition(x,ground-.012,z)
  const row:StreetTree={x,z,h,previous,ground,pose,variant:seed%2}
  specimens.add(row);shadeDirty=true
  return ()=>{release(row);specimens.delete(row);shadeDirty=true}
 }
 function update(active:boolean,eye:T.Vector3,pressure:number){
  verge(active,eye,pressure)
  if(shadeDirty){shade.paint(specimens);shadeDirty=false}
  for(const b of specimens){
   const {x,z,h,ground}=b
   const d=Math.hypot(x-eye.x,z-eye.z,Math.max(0,eye.y-ground-h))
   if(!active||d>(b.level===undefined?91:105)){release(b);continue}
   const lod:Detail=d<(pressure>.6?12:16)+(b.level===0?2:0)?0:d<(b.level===1?38:34)?1:2
   if(lod===b.level)continue
   if(b.level===undefined)stats.created++
   b.level=lod;dirty=true
  }
  if(!dirty)return
  dirty=false;stats.trees=stats.fine=stats.batches=0
  for(const {trunk,leaves} of library)trunk.count=leaves.count=0
  for(const b of specimens){
   if(b.level===undefined)continue
   const {trunk,leaves}=library[2*b.level+b.variant]
   if(trunk.count>=max){b.previous.visible=true;continue}
   trunk.setMatrixAt(trunk.count++,b.pose);leaves.setMatrixAt(leaves.count++,b.pose)
   b.previous.visible=false
   if(b.level===0)stats.fine++
   stats.trees++
  }
  for(const {trunk,leaves} of library)for(const m of [trunk,leaves]){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere()
   stats.batches++
  }
 }
 return {register,update}
}
