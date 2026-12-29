import * as T from 'three'
import {loadLandmark} from './landmarkModel'
import {clamp,PI,sin,cos} from './geometry'

const turn=.186

// Warm wall washes in tower coordinates, without additional scene lights.
function wash(mat:T.MeshStandardMaterial,strength:T.IUniform<number>){
 const c=cos(turn),s=sin(turn)
 mat.onBeforeCompile=shader=>{
  shader.uniforms.clockWash=strength
  const varying='varying vec3 clockPoint;\n'
  shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`
    clockPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`)
  shader.fragmentShader=varying+`
   uniform float clockWash;
   float beamAt(vec2 p,float foot,float reach,float centre,float width){
    float h=p.y-foot,u=(p.x-centre)/(width+.16*max(0.,h));
    return smoothstep(0.,.25,h)*(1.-smoothstep(0.,reach,h))*exp(-1.4*u*u);
   }
   `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    vec2 faceUV=abs(mat2(${c},${-s},${s},${c})*clockPoint.xz);
    vec2 wallXY=vec2(min(faceUV.x,faceUV.y),clockPoint.y);
    float uplight=.73*beamAt(wallXY,5.12,3.95,1.154,.167)
     +.61*beamAt(wallXY,9.30,2.69,.62,.145)+.5*beamAt(wallXY,12.68,1.03,.398,.156)
     +.64*beamAt(vec2(wallXY.x,4.6-wallXY.y),.07,2.87,.674,.31);
    totalEmissiveRadiance+=vec3(1.,.53,.22)*clockWash*uplight;`)
 }
 mat.customProgramCacheKey=()=> 'belfry-wash'
}

export async function loadBelfry(){
 const root=await loadLandmark('belfry')
 root.name='钟楼 · 精模'
 root.rotation.y=-turn
 const pivots:{node:T.Object3D,rest:T.Quaternion,period:number,pose:number}[]=[]
 const materials=new Set<T.MeshStandardMaterial>()
 const strength={value:0}
 let dial:T.MeshStandardMaterial|undefined,lamps:T.MeshStandardMaterial|undefined
 root.traverse(node=>{
  if(/^(Hour|Minute)_[SENW]$/.test(node.name)){
   const pose=Number(node.userData.poseMinutes)/60
   if(!Number.isFinite(pose))throw Error('钟针基准时刻缺失')
   pivots.push({node,rest:node.quaternion.clone(),period:node.name.startsWith('Hour')?12:1,pose})
  }
  if(!(node instanceof T.Mesh))return
  const mat=node.material as T.MeshStandardMaterial
  const glass=mat.name.includes('Crystal')
  node.castShadow=!glass
  node.receiveShadow=!glass
  if(materials.has(mat))return
  materials.add(mat)
  if(glass){mat.depthWrite=false;mat.opacity=.05;mat.transparent=true}
  if(mat.name.includes('Opal')){dial=mat;mat.emissive.copy(mat.color)}
  if(mat.name.includes('Wash')){lamps=mat;mat.emissive.copy(mat.color)}
  if(/Limewash|Reveal|Rendered trim|Weathered coping/.test(mat.name))wash(mat,strength)
 })
 if(pivots.length!==8||!dial||!lamps)throw Error('钟楼模型构件不完整')
 const axis=new T.Vector3(0,0,-1),q=new T.Quaternion()
 function tick(hour:number){
  for(const p of pivots){
   q.setFromAxisAngle(axis,2*PI*(hour-p.pose)/p.period)
   p.node.quaternion.copy(p.rest).multiply(q)
  }
  const height=sin((hour-6)*PI/12),night=1-clamp((height+.16)*3.6,0,1)
  strength.value=.64*night+.13*clamp(1-Math.abs(height)*3.6,0,1)
  dial!.emissiveIntensity=.075+.78*night
  lamps!.emissiveIntensity=.12+night
 }
 return {root,tick}
}
