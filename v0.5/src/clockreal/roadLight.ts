import * as T from 'three'
import {kaiyuan,kaiyuanGL} from './kaiyuanArea'
import {kaiyuanStreets} from './kaiyuanPaving'
import type {Region} from '../geometry'

// The old town pavement is a triangulated union. Bake lateral distance and
// width from the street centrelines once, without retriangulating the lots.
// This lookup is never used by streamed county geometry.
export function laneField(data:Region){
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1536
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#800000';ctx.fillRect(0,0,2048,1536)
 ctx.setTransform(2,0,0,2,1674,1104)
 const gradients=new Map<number,CanvasGradient>()
 const sorted=data.roads.filter(r=>r.w>=3.6).sort((a,b)=>a.w-b.w)
 for(const {p,w} of sorted){
  const width=Math.min(31.875,Math.round(w*8)/8)
  let cross=gradients.get(width)
  if(!cross){
   cross=ctx.createLinearGradient(0,-width*.5,0,width*.5)
   cross.addColorStop(0,'rgb(0,'+width*8+',255)')
   cross.addColorStop(1,'rgb(255,'+width*8+',255)')
   gradients.set(width,cross)
  }
  ctx.fillStyle=cross
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[u,v]=p[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
   if(len<.15)continue
   ctx.save();ctx.translate(x,z);ctx.rotate(Math.atan2(dz,dx))
   ctx.fillRect(-.17,-width*.5,len+.34,width)
   ctx.restore()
  }
 }
 const field=new T.CanvasTexture(canvas)
 field.flipY=false;field.generateMipmaps=false;field.minFilter=T.LinearFilter
 return field
}

// R contains fine cracks. Keep separate masks in G and B for resurfacing
// and tar joints. No additional per-cell images or draw calls.
export function resurface(c:CanvasRenderingContext2D){
 c.save()
 c.globalCompositeOperation='lighten';c.fillStyle='#00ffff';c.fillRect(0,0,3072,1536)
 c.globalCompositeOperation='multiply'
 for(const [x,y,length,width,a,tone] of [
  [44,165,1321,126,.037,148],[1584,258,1073,192,-.09,193],
  [624,642,1796,155,.018,169],[2604,477,145,873,-.041,141],
  [272,1267,1311,117,-.035,199],[1341,917,856,269,.052,180],
  [115,427,355,525,-.022,208],[1537,412,32,948,.037,119],
  [860,309,68,561,-.071,201],[1885,1324,805,41,.028,157],
  [2842,187,44,809,.011,146],[435,913,510,89,.081,149]
 ]){
  c.save();c.translate(x,y);c.rotate(a)
  c.fillStyle='rgb(255,'+tone+',255)';c.fillRect(0,0,length,width)
  c.strokeStyle='#ffff48';c.lineWidth=2.2;c.strokeRect(0,0,length,width)
  c.strokeStyle='#ffffce';c.lineWidth=5.8;c.strokeRect(0,0,length,width)
  c.restore()
 }
 c.restore()
}

export const countyMaps=(kaiyuan?kaiyuanGL:'')+`
 uniform sampler2D bitumen;
 uniform sampler2D bitumenNormal;
 uniform sampler2D bitumenRough;
 uniform sampler2D setts;
 uniform sampler2D settsNormal;
 uniform sampler2D settsRough;
`

// Select one material per primitive. The mixed county batch retains its
// original wall UVs outside classified road tops.
export const districtAlbedo=`
 vec4 sampledDiffuseColor;
 if(roadSection.y>.05)sampledDiffuseColor=texture2D(bitumen,vMapUv);
 else if(roadSection.y<-.05)sampledDiffuseColor=texture2D(setts,vMapUv);
 else sampledDiffuseColor=texture2D(map,vMapUv);
 diffuseColor*=sampledDiffuseColor;
`
const town=`
 vec2 fieldUV=(streetPos.xz+vec2(837.,552.))/vec2(1024.,768.);
 vec3 field=texture2D(laneMap,fieldUV).rgb;
 float span=field.g*15.9375;
 vec2 lane=vec2((field.r*2.-1.)*span,span);
 float validLane=smoothstep(.66,.96,field.b);
`
const pavement=`
 vec2 streetUV=streetPos.xz;
 float rangeToEye=length(cameraPosition-streetPos);
 float foreground=1.-smoothstep(43.,97.,rangeToEye);
 float gutter=max(.0,abs(lane.y)-abs(lane.x));
 float shoulder=(1.-smoothstep(.025,.62,gutter))*validLane;
 float grain=texture2D(macroRoad,streetUV*.0831).r;
 float slowly=texture2D(macroRoad,mat2(.86,.51,-.51,.86)*streetUV*.027).g;
 float tone=clamp((grain-.15)*1.52+(slowly-.15)*1.36,-.23,.23);
 float pool=clamp((grain-.12)*5.4+(slowly-.142)*4.1+.29*shoulder,.0,1.);
 float nick=0.,rut=0.,join=0.,repair=0.;
 vec3 stone=sampledDiffuseColor.rgb;
 if(qzType>0.){
  float lanes=max(1.,floor(abs(lane.y)*.611+.5));
  float width=max(1.5,2.*abs(lane.y)/lanes);
  float crossPos=abs(mod(lane.x+abs(lane.y),width)-width*.5);
  float fade=validLane*smoothstep(1.66,2.37,abs(lane.y));
  rut=(1.-smoothstep(.058,.44,abs(crossPos-.786+.155*(grain-.15))))*fade;
  join=(1.-smoothstep(.009,.057,abs(crossPos-.5*width)))*fade*foreground;
  if(foreground>.001){
   vec2 worn=streetUV+(grain-.15)*vec2(.074,.115);
   vec2 largeUV=mat2(.98877,-.14944,.14944,.98877)*worn;
   vec3 scarsAt=texture2D(scars,largeUV/vec2(66.7,33.35)+vec2(.141,.38)).rgb;
   repair=(1.-scarsAt.g)*foreground;
   join=max(join,(1.-scarsAt.b)*foreground);
   nick=max(0.,.667-texture2D(scars,worn/vec2(32.,16.)+.075*slowly).r)*foreground;
   vec2 angleUV=mat2(.77,.638,-.638,.77)*streetUV/5.63;
   vec3 grains=texture2D(QZ_STONE,angleUV).rgb;
   stone=mix(stone,grains,.38*foreground);
  }
  stone=mix(vec3(dot(stone,vec3(.21,.72,.07))),stone,.58);
  float aged=clamp(.994+tone-1.19*nick-.73*repair-.21*rut-.23*join-.26*shoulder,.23,1.27);
  pool=clamp(pool+.24*rut+.31*repair+.26*nick,.0,1.);
  diffuseColor.rgb=stone*QZ_ASPHALT_TINT*aged*mix(vec3(.964,.985,1.),vec3(.84,.88,.96),repair);
  diffuseColor.rgb+=vec3(.024,.015,.006)*shoulder*(1.-wetness);
 }else{
  float warmth=clamp(1.08+tone-.135*shoulder,.66,1.36);
  diffuseColor.rgb=stone*QZ_PAVER_TINT*warmth;
  pool*=.79;
 }
 qzWater=smoothstep(.33,.82,pool);
 float damp=wetness*(.39+.61*qzWater);
 diffuseColor.rgb*=mix(1.,.657,damp);
 qzPolish=.12*rut+.134*repair+.086*join+.046*nick+.47*damp;
 qzRelief=(qzType>0.?.62:.79)*(1.-.69*damp)*(1.-.29*repair);
`

export function pavingLight(kind:string,stucco:string){
 const county=kind==='county',walk=kind==='walk'
 const section=county?'float qzType=roadSection.y;':walk?'float qzType=-1.;':'float qzType=1.;'
 const coords=county?'vec2 lane=roadSection;float validLane=1.;':walk?'vec2 lane=vec2(0.,-2.);float validLane=0.;':town
 return section+`
  float qzWater=0.,qzRelief=.29,qzPolish=0.;
  if(abs(qzType)>.05){
 `+coords+pavement.replace('QZ_STONE',county?'bitumen':'map')
    .replace('QZ_ASPHALT_TINT',county?'clamp(vColor.rgb*2.84+.32,vec3(.62),vec3(1.42))':'vec3(1.)')
    .replace('QZ_PAVER_TINT',county?'mix(vec3(1.16),vColor.rgb*2.55,.33)':'vec3(1.16,1.19,1.22)')+
   (county&&kaiyuan?kaiyuanStreets:'')+(county?'}else{'+stucco+'}':'}')
}
export function pavementMaps(source:string,county:boolean){
 const rough=county?`
   if(qzType>.05)roughnessFactor*=texture2D(bitumenRough,vRoughnessMapUv).g;
   else if(qzType<-.05)roughnessFactor*=texture2D(settsRough,vRoughnessMapUv).g;
   else roughnessFactor*=texture2D(roughnessMap,vRoughnessMapUv).g;
 `:'roughnessFactor*=texture2D(roughnessMap,vRoughnessMapUv).g;'
 const normal=county?`
   if(qzType>.05)mapN=texture2D(bitumenNormal,vNormalMapUv).xyz;
   else if(qzType<-.05)mapN=texture2D(settsNormal,vNormalMapUv).xyz;
   else mapN=texture2D(normalMap,vNormalMapUv).xyz;
 `:'mapN=texture2D(normalMap,vNormalMapUv).xyz;'
 return source
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness;\n'+rough+`
   if(abs(qzType)>.05)roughnessFactor=clamp(roughnessFactor+.071-qzPolish,.175,.982);
  `)
  .replace('#include <normal_fragment_maps>',`
   #ifdef USE_NORMALMAP_TANGENTSPACE
    vec3 mapN;
   `+normal+`
    mapN=2.*mapN-1.;
    mapN.xy*=qzRelief;
    normal=normalize(tbn*mapN);
   #else
    #include <normal_fragment_maps>
   #endif
  `)
  .replace('#include <opaque_fragment>',`
   #include <opaque_fragment>
   if(wetness>.003&&abs(qzType)>.05)gl_FragColor.a=.51+.25*qzWater;
  `)
}
