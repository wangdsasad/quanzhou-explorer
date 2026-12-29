import * as T from 'three'
import {local} from '../clock100/detail'
import {clamp} from '../geometry'
import type {Corridor} from './alignment'

export type Lamp={x:number,z:number,h:number,power:number,color:number,aim?:[number,number],ground?:number}
export const junctionLights=[
 [-28.9,-3.66,7.45,65,0xffe5b8],[30.9,11.5,7.45,81,0xffe1b3],
 [-36.4,7.98,3.12,26,0xffac6a],[-22.5,7.85,3,24,0xffc486],[-38.9,-10.38,3.21,29,0xffcc85],
 [-42.5,3.65,6.54,127,0xffe6bd],[29.4,.6,6.65,159,0xffe1b5],
 [-6.45,-1.76,6.81,59,0xffcf98],[26,-8.44,3.34,35,0xffdea1],[43,-6.92,3.34,51,0xffda99],
 [36.8,13.7,3.18,42,0xffbe77],[9.7,-18.8,7.35,88,0xffe2c2]]
export const eastPoles=[[58,-1],[78,1],[98,-1],[118,1],[138,-1]]
export function fixturePlan(axis:Corridor){
 const points:Lamp[]=junctionLights.map(([u,v,h,power,color],i)=>{
  const [x,z]=local(u,v)
  return {x,z,h,power,color,aim:i===0?[1.73,3.51]:i===1?[-1.76,-3.72]:undefined}
 })
 for(const [u,v] of [[-57.7,-5.12],[-84.9,6.24],[-116,-3.09]]){
  const side=Math.sign(v),[x,z]=local(u,v-1.59*side)
  points.push({x,z,h:7.45,power:76,color:0xffdfb4,aim:[1.1,-side*3]})
 }
 for(const [s,side] of eastPoles){
  const {x,z,a}=axis.at(s,(axis.half(s)-.93)*side)
  points.push({x,z,h:7.45,power:85,color:0xffe2b5,aim:[Math.sin(a)*side*3.5,-Math.cos(a)*side*3.5]})
 }
 for(const s of [-144,-128,-106,-93,-74,-55,63,77,92,107,127,143]){
  const side=Math.floor(Math.abs(s)/12)%2?-1:1
  const {x,z}=axis.at(s,(axis.half(s)+1.7)*side)
  if(axis.clear(s,side,2))points.push({x,z,h:3.4,power:36,color:0xffbf84})
 }
 return points
}

// Three includes light counts, shadow counts and environment in its program
// keys. Keep those counts constant. Nightfall only changes uniforms.
export function lightPool(scene:T.Scene,lamps:Lamp[]){
 const direction=new T.Vector3(),lastEye=new T.Vector3(),priorView=new T.Vector3()
 compactLighting()
 const fixed=lamps.map((l,id)=>({...l,id,score:0}))
 type Source=typeof fixed[number]
 const nearby=new WeakMap<Lamp,Source>()
 function slot(spot:boolean){
  const l=spot?new T.SpotLight(0xffe4b8,0,18,.906,.56,2):new T.PointLight(0xffe4b8,0,17,2)
  if(l instanceof T.SpotLight){
   l.castShadow=true;l.shadow.mapSize.set(1280,1280)
   l.shadow.bias=-.00019;l.shadow.normalBias=.022;l.shadow.camera.near=.45
   l.shadow.autoUpdate=false;l.shadow.needsUpdate=true
   scene.add(l.target)
  }
  scene.add(l)
  return {l,source:undefined as Source|undefined,last:-1,fade:0}
 }
 const points=Array.from({length:9},()=>slot(false)),beams=[slot(true),slot(true)]
 let last=-1,previous=0,interval=.105
 function fill(slots:typeof points,nearest:Source[],brightness:number,time:number,dt:number){
  const vacant=nearest.filter(src=>!slots.some(k=>k.source===src))
  for(const k of slots){
   const {l}=k
   if(!k.source||!nearest.includes(k.source)){
    k.fade=Math.max(0,k.fade-dt*6)
    if((k.fade===0||brightness===0||previous===0)&&vacant.length){
     const source=k.source=vacant.shift()!
     l.position.set(source.x,source.h,source.z);l.color.set(source.color)
     if(l instanceof T.SpotLight){
      l.target.position.set(source.x+source.aim![0],(source.ground??0)+.01,source.z+source.aim![1]);k.last=-1
     }else l.distance=source.h-(source.ground??0)>4?15:8.4
     k.fade=previous===0?1:0
    }else if(!vacant.length&&(k.fade===0||previous===0||brightness===0)){
     k.source=undefined;l.intensity=0;k.fade=0
    }
   }else k.fade=Math.min(1,k.fade+dt*6)
   if(!k.source)continue
   // Stable location-based switch-on offsets leave darker stretches between
   // fixtures and keep neighbouring shop lights from turning on in unison.
   const src=k.source,spot=l instanceof T.SpotLight
   const seed=Math.abs(Math.sin(src.x*.436+src.z*.723))
   const delay=(src.aim ? .14 : .28)*seed
   const power=clamp((brightness-delay)/(1-delay),0,1)
   l.intensity=k.fade*power*(spot?157+36*seed:src.power*(src.aim ? .68 : .96))
   if(l instanceof T.SpotLight&&l.intensity>0&&(previous===0||k.last<0||time-k.last>interval)){
    l.shadow.needsUpdate=true;k.last=time
   }
  }
 }
 return (cam:T.Camera,brightness:number,time:number,extra:readonly Lamp[]=[],pressure=0)=>{
  interval=.099+.097*pressure
  const dt=last<0?1:clamp(time-last,0,.3)
  last=time
  if(brightness===0&&previous===0)return
  cam.getWorldDirection(direction)
  // On a cut (photo mode or a jump to the other end) skip the fade-out.
  if(priorView.dot(direction)<.72||cam.position.distanceToSquared(lastEye)>100)previous=0
  lastEye.copy(cam.position);priorView.copy(direction)
  const list=fixed.filter(p=>Math.hypot(p.x-cam.position.x,p.z-cam.position.z)<118)
  for(const lamp of extra){
   let src=nearby.get(lamp)
   if(!src){src={...lamp,id:-1,score:0};nearby.set(lamp,src)}
   if(Math.hypot(src.x-cam.position.x,src.z-cam.position.z)<82)list.push(src)
  }
  for(const p of list){
   const x=p.x-cam.position.x,z=p.z-cam.position.z
   const distance=Math.hypot(x,z)
   const landmark=p.id===7?60:p.id>=0&&p.id<2?19:p.id===5||p.id===6?11:0
   p.score=distance-.56*(x*direction.x+z*direction.z)-(p.h-(p.ground??0))*.61-landmark*clamp((95-distance)/24,0,1)
  }
  list.sort((a,b)=>a.score-b.score)
  fill(points,list.slice(0,points.length),brightness,time,dt)
  fill(beams,list.filter(p=>p.aim).slice(0,beams.length),brightness,time,dt)
  previous=brightness
 }
}
// Street lighting uses unshadowed point lights. A compact loop avoids
// duplicating the whole physical BRDF per point, and skips unlit fixtures.
// Leave the engine's sampler-indexed shadow path untouched. Only installed
// before the initial world material compilation.
function compactLighting(){
 const chunk=T.ShaderChunk.lights_fragment_begin
 const start=chunk.indexOf('#if ( NUM_POINT_LIGHTS > 0 )')
 const end=chunk.indexOf('#if ( NUM_SPOT_LIGHTS > 0 )',start)
 if(start<0||end<=start)return
 const block=chunk.slice(start,end)
 T.ShaderChunk.lights_fragment_begin=chunk.slice(0,start)+`
 #if NUM_POINT_LIGHT_SHADOWS == 0
  #if NUM_POINT_LIGHTS > 0 && defined( RE_Direct )
   for(int lampIndex=0;lampIndex<NUM_POINT_LIGHTS;++lampIndex){
    PointLight pl=pointLights[lampIndex];
    if(pl.color!=vec3(0.)){
     getPointLightInfo(pl,geometryPosition,directLight);
     if(directLight.visible) RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    }
   }
  #endif
 #else
 `+block+'\n#endif\n'+chunk.slice(end)
}
