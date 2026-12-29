import * as T from 'three'

// The original sun owns the outer map. The second, zero-power light
// supplies depth only. Evaluate the sun once, even in the overlap.
function cascades(){
 const chunk=T.ShaderChunk.lights_fragment_begin
 const a=chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 )')
 const b=chunk.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )',a)
 if(a<0||b<a||chunk.includes('qzCascade'))return false
 T.ShaderChunk.lights_fragment_begin=chunk.slice(0,a)+`
 #if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHTS == 2 ) && ( NUM_DIR_LIGHT_SHADOWS == 2 ) && defined( RE_Direct )
  getDirectionalLightInfo(directionalLights[0],directLight);
  if(receiveShadow && directLight.visible){
   DirectionalLightShadow outerSun=directionalLightShadows[0];
   DirectionalLightShadow innerSun=directionalLightShadows[1];
   vec3 qzCascade=vDirectionalShadowCoord[1].xyz/max(.0001,vDirectionalShadowCoord[1].w);
   vec3 border=abs(qzCascade-.5);
   float blend=innerSun.shadowIntensity<.001 ? 1. :
      smoothstep(.392,.492,max(max(border.x,border.y),border.z));
   float nearLight=1.,farLight=1.;
   if(blend<1.)nearLight=getShadow(directionalShadowMap[1],innerSun.shadowMapSize,innerSun.shadowIntensity,
       innerSun.shadowBias,innerSun.shadowRadius,vDirectionalShadowCoord[1]);
   if(blend>0.)farLight=getShadow(directionalShadowMap[0],outerSun.shadowMapSize,outerSun.shadowIntensity,
       outerSun.shadowBias,outerSun.shadowRadius,vDirectionalShadowCoord[0]);
   directLight.color*=mix(nearLight,farLight,blend);
   #ifdef QZ_LEAF
    qzTransmission=mix(nearLight,farLight,blend);
   #endif
  }
  RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
 #else
 `+chunk.slice(a,b)+'\n#endif\n'+chunk.slice(b)
 return true
}

export function daylight(scene:T.Scene,sun:T.DirectionalLight,cam:T.PerspectiveCamera,renderer:T.WebGLRenderer){
 const inner=new T.DirectionalLight(0xffffff,0),caps=renderer.capabilities
 const split=cascades()
 const compact=caps.maxTextureSize<8192||navigator.hardwareConcurrency<=4
 const limit=Math.min(caps.maxTextureSize,compact?1536:2048)
 sun.shadow.mapSize.set(limit,limit)
 sun.shadow.autoUpdate=false
 if(split){
  inner.name='街树与骑行近景阴影'
  inner.castShadow=true
  inner.shadow.autoUpdate=false
  inner.shadow.mapSize.set(limit,limit)
  scene.add(inner,inner.target)
 }
 const dir=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),forward=new T.Vector3()
 const base=new T.Vector3(),oldBase=new T.Vector3(),oldSun=new T.Vector3()
 const across=new T.Vector3(),towards=new T.Vector3()
 let last=-1,farTime=-1,nearTime=-1,wasLocal=false,wasOn=false,previousDay=-1
 let avg=17,pressure=compact?.42:0
 function align(light:T.DirectionalLight,r:number,ahead:number,normalBias:number){
  const t=light.target.position,shadow=light.shadow,ortho=shadow.camera
  t.copy(base).addScaledVector(forward,ahead)
  // Snap in the light's own plane. Moving a fraction of a texel along the
  // street must not move every shadow edge on the façades.
  const step=2*r/shadow.mapSize.x
  const x=t.dot(right),y=t.dot(up)
  t.addScaledVector(right,Math.round(x/step)*step-x).addScaledVector(up,Math.round(y/step)*step-y)
  light.position.copy(t).addScaledVector(dir,2*r+78)
  if(ortho.right!==r||ortho.near!==1||ortho.far!==4*r+156){
   Object.assign(ortho,{left:-r,right:r,top:r,bottom:-r,near:1,far:4*r+156})
   ortho.updateProjectionMatrix()
  }
  shadow.normalBias=normalBias
  shadow.bias=light===inner?-.000065:-.000115
  shadow.needsUpdate=true
 }
 function update(active:boolean,near:boolean,hour:number,day:number,rain:number,time:number,ground:number,sample=0){
  const dt=time-last
  if(last>=0&&dt>0&&dt<.18){
   avg=T.MathUtils.damp(avg,dt*1000,1.25,dt)
   const target=T.MathUtils.clamp((avg-22)/19,compact?.42:0,1)
   pressure=T.MathUtils.damp(pressure,target,target>pressure?1.8:.48,dt)
  }
  const local=active&&near&&split
  if(!active){
   // sky.ts writes the light every frame but caches its projection.
   if(wasOn){
    const r=sun.userData.skyRadius??35
    Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:3,far:r>35?660:205})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias=r>35?.085:.036;sun.shadow.bias=r>35?-.000116:-.00018
   }
   sun.shadow.needsUpdate=true
   inner.shadow.intensity=0
   if(last<0&&split)inner.shadow.needsUpdate=true
   dir.subVectors(sun.position,sun.target.position).normalize()
   wasLocal=false;wasOn=false;last=time
   return pressure
  }
  const phase=(hour-6)*Math.PI/12
  const height=Math.sin(phase),azimuth=Math.cos(phase)
  dir.set(.95*azimuth,.235+Math.max(0,height)*1.07+.29*Math.max(0,-height),.39+.14*azimuth).normalize()
  if(sample>0){
   const turn=sample*.102*day,dx=dir.x,dz=dir.z
   dir.x=dx*Math.cos(turn)+dz*Math.sin(turn)
   dir.z=dz*Math.cos(turn)-dx*Math.sin(turn)
   dir.y*=1-.14*sample*day
   dir.normalize()
  }
  right.set(dir.z,0,-dir.x).normalize();up.crossVectors(dir,right).normalize()
  cam.getWorldDirection(forward)
  forward.y=0
  if(forward.lengthSq()>.018)forward.normalize()
  else forward.set(0,0,0)
  if(near)base.set(cam.position.x,ground,cam.position.z)
  else base.copy(sun.target.position)
  const cut=last<0||dt<0||dt>.45||!wasOn||local!==wasLocal||
   Math.abs(previousDay-day)>.055||oldSun.dot(dir)<.9994||oldBase.distanceToSquared(base)>36
  const refresh=cut||time-farTime>=(local?.11+pressure*.16:.04+pressure*.055)
  // The sky controller also writes the original sun transform. Keep it
  // aligned with the cached depth until this cascade is redrawn.
  if(refresh){
   const r=near?94:Math.max(110,sun.userData.skyRadius??86)
   align(sun,r,near?17:0,near?.059:.105)
   across.copy(sun.position);towards.copy(sun.target.position)
   oldSun.copy(dir);oldBase.copy(base);farTime=time
  }else{
   sun.position.copy(across);sun.target.position.copy(towards)
  }
  inner.shadow.intensity=local?1:0
  const nearInterval=Math.max(pressure*.038,sample*.029)
  if(split&&(local&&(cut||time-nearTime>=nearInterval)||last<0)){
   align(inner,22,5.5,.018)
   nearTime=time
  }
  previousDay=day;last=time;wasOn=true;wasLocal=local
  return pressure
 }
 return {dir,update}
}
