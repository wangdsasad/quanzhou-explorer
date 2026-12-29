import * as T from 'three'
import {random} from '../geometry'
import {terrainY} from '../terrain/height'
import {kaiyuanGL} from './kaiyuanArea'
import type {groundShade} from './kaiyuanShade'

// World-space inverse of kyRoad on each side of the junction.
const near=new T.Vector2(-97.4,32.9).normalize(),far=new T.Vector2(-448.1,156.8).normalize()
function kaiyuanPoint(station:number,lateral:number){
 const {x:c,y:s}=station<32?near:far
 return {x:-217.7+(station-32)*c-lateral*s,z:-1266.6+(station-32)*s+lateral*c}
}

// One reusable patch of tapered blades. Sample the land-use texture at
// the foot of each plant, so entire tufts recede at the pavement edge.
export function kaiyuanTufts(root:T.Group,shade:ReturnType<typeof groundShade>){
 const r=random(3531),{cover}=shade
 function patch(fine:boolean){
  const positions:number[]=[],rgb:number[]=[],normals:number[]=[],feet:number[]=[]
  for(let i=0;i<(fine?89:42);i++){
   const x=r()-.5,z=r()-.5
   const h=(fine?.034:.053)+.064*r(),angle=r()*Math.PI*2
   const tint=new T.Color([0x879143,0xbaa658,0x819444,0x78873c,0xa6a956,0x788c49,0x9c963c][Math.floor(r()*7)])
   for(let j=0;j<4;j++){
    const a=angle+j*2.4+r(),c=Math.cos(a),s=Math.sin(a),w=(fine?.005:.008)+.009*r()
    const reach=h*(.36+.74*r()),high=h*(.54+.67*r())
    positions.push(x-s*w,-.014,z+c*w,x+s*w,-.014,z-c*w,x+c*reach,high,z+s*reach)
    for(const f of [.28,.42,1.22]){
     rgb.push(tint.r*f,tint.g*f,tint.b*f)
     normals.push(c*.55,.835,s*.55)
     feet.push(x,z,fine?.58:1)
    }
   }
  }
  const patch=new T.BufferGeometry()
  for(const [key,values,n] of [['position',positions,3],['color',rgb,3],['normal',normals,3],['kyFoot',feet,3]] as const)
   patch.setAttribute(key,new T.Float32BufferAttribute(values,n))
  return patch
 }
 const range={value:24}
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.customProgramCacheKey=()=> 'kaiyuan-grass-verge'
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{kyLots:cover.map,kyOrigin:cover.origin,kyScale:cover.zoom,kyRadius:range,kyBough: {value:shade.texture}})
  s.vertexShader=kaiyuanGL+`
   uniform sampler2D kyLots,kyBough;
   uniform vec2 kyOrigin;
   uniform float kyScale,kyRadius;
   attribute vec3 kyFoot;
  `+s.vertexShader
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 foot=(modelMatrix*instanceMatrix*vec4(kyFoot.x,0.,kyFoot.y,1.)).xyz;
    vec2 addr=kyRoad(foot.xz);
    vec3 lot=texture2D(kyLots,(foot.xz-kyOrigin)/(384.*kyScale)).rgb;
    float allowed=smoothstep(.018,.039,lot.g-lot.r)*smoothstep(0.,1.7,min(addr.x,100.-addr.x));
    allowed*=smoothstep(3.29,3.52,abs(addr.y))*(1.-smoothstep(8.26,9.36,abs(addr.y)));
    float limit=kyRadius*kyFoot.z;
    float fade=allowed*(1.-smoothstep(limit*.59,limit,distance(foot,cameraPosition)));
    float field=sin(dot(foot.xz,vec2(2.18,-1.62)))+.7*cos(dot(foot.xz,vec2(6.9,5.14)));
    fade*=.97+.15*field;
    transformed.xz=mix(kyFoot.xy,position.xz,fade);
    transformed.y=mix(-.026,position.y,fade);
    float occlusion=texture2D(kyBough,(foot.xz+vec2(300.,1312.))/128.).r;
    vColor.rgb*=(1.-.96*occlusion)*(.98+field*vec3(.027,.092,.04));
  `)
  // Back faces of the same blade receive the same soft sky light.
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\n normal*=faceDirection;')
 }
 const sites:T.Matrix4[]=[]
 for(let i=0;i<100;i++){
   if(i>=27&&i<37)continue
   for(const side of [-1,1])for(let k=0;k<6;k++){
    const {x,z}=kaiyuanPoint(i+.5,side*(3.34+k+.5))
    const y=terrainY(x,z)
    const dx=terrainY(x+.5,z)-terrainY(x-.5,z),dz=terrainY(x,z+.5)-terrainY(x,z-.5)
    const a=Math.floor(r()*4)*Math.PI/2+(i<32?-.326:-.337),c=Math.cos(a),s=Math.sin(a)
    const m=new T.Matrix4()
    m.set(c,0,-s,x,dx*c+dz*s,.61+.51*r(),dz*c-dx*s,y,s,0,c,z,0,0,0,1)
    sites.push(m)
   }
  }
 // Cull on the CPU by square metre. The outside 3 m are already below
 // the surface in the vertex shader, so refreshing every metre is enough.
 const cursor=new T.Vector3()
 function layer(fine:boolean){
  const batch=new T.InstancedMesh(patch(fine),mat,sites.length)
  batch.receiveShadow=true;batch.visible=false;batch.count=0
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(batch)
  const last=new T.Vector3(Infinity,0,0)
  let previous=-1
  return (active:boolean,eye:T.Vector3)=>{
   if(!active){batch.visible=false;return}
   const radius=range.value*(fine?.58:1)
   if(Math.abs(previous-radius)>1||last.distanceToSquared(eye)>1){
    let n=0
    const reach=(radius+3)**2
    for(const pose of sites)if(cursor.setFromMatrixPosition(pose).distanceToSquared(eye)<reach)
     batch.setMatrixAt(n++,pose)
    batch.count=n
    if(n){
     batch.instanceMatrix.clearUpdateRanges()
     batch.instanceMatrix.addUpdateRange(0,n*16)
     batch.instanceMatrix.needsUpdate=true
     batch.computeBoundingSphere()
    }
    last.copy(eye);previous=radius
   }
   batch.visible=batch.count>0
  }
 }
 const low=layer(false),high=layer(true)
 return (active:boolean,eye:T.Vector3,pressure:number)=>{
  cover.zoom.value=cover.enabled?.value??0
  range.value=24-8*Math.min(1,Math.max(0,pressure))
  const on=active&&cover.zoom.value===1
  low(on,eye);high(on,eye)
 }
}
