import * as T from 'three'
import type {Pen} from '../geometry'
import {sheets,mixSeed,type Panel} from '../shopPlan'
import {shopGlass} from '../storefront'

export type Finish='open'|'wood'|'shutter'|'wall'|'display'
const kinds:Partial<Record<Panel,Finish>>={
 garage:'shutter',steel:'shutter',shutters:'shutter',closed:'shutter',
 brick:'wall',court:'wall',arch:'wall',mansion:'wall',red:'wall',green:'wall',blue:'wall',
 antique:'wood',teashop:'wood',teahouse:'wood',tea:'wood',incense:'wood',herb:'wood',
 inn:'wood',music:'wood',lantern:'wood',book:'wood',silk:'wood',tailor:'wood',
 optics:'display',bakery:'display',espresso:'display',cafe:'display'
}
export const finishOf=(tile:Panel):Finish=>kinds[tile]??'open'
const tiles=sheets.flat(),rows=Math.ceil(tiles.length/8)
export function atShopUV(u:number,v:number){return tiles[Math.floor((1-v)*rows)*8+Math.floor(u*8)]}

// The legacy name refers to a complete street-level photograph. No part of
// this atlas is a reflection plane. Only lit interiors get a little fill.
export function matteFronts(state=new T.Vector3(1,0,0)){
 const m=shopGlass.clone()
 m.name='铺面 · 无镜面反射'
 const dark=tiles.flatMap((tile,i)=>['wall','shutter'].includes(finishOf(tile))?[i]:[])
 m.customProgramCacheKey=()=>'qz-matte-fronts-2'
 m.onBeforeCompile=s=>{
  s.uniforms.streetState={value:state}
  s.vertexShader='varying float qzBay;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   qzBay=mod(floor(float(gl_VertexID)*.25),127.);
  `)
  s.fragmentShader='varying float qzBay;uniform vec3 streetState;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float shopId=floor(vMapUv.x*8.)+8.*floor((1.-vMapUv.y)*`+rows+`.);
   bool closedFront=`+dark.map(i=>'shopId=='+i+'.').join('||')+`;
   float litGoods=smoothstep(.02,.46,dot(diffuseColor.rgb,vec3(.21,.72,.07)));
   float shopPhase=fract(shopId*.754878+qzBay*.56984);
   float power=mix(.06,.94,smoothstep(.22,.39,shopPhase));
   vec3 tint=mix(vec3(1.15,.89,.68),vec3(.81,.97,1.15),step(.73,shopPhase));
   totalEmissiveRadiance*=closedFront?vec3(0.):(.094+.62*litGoods)*mix(power*tint,vec3(.83),streetState.x);
  `)
 }
 return m
}

// Only the generated county façade uses the repeating 4 x 4, 256px canvas.
// Keep its native projection, leave sills and mullions dark, skip roofs.
export function isApartment(m:T.MeshLambertMaterial){
 return m.isMeshLambertMaterial&&m.userData.leaves&&m.vertexColors&&m.alphaTest===0&&
  m.map instanceof T.CanvasTexture&&m.map.image.width===256&&m.map.image.height===256&&m.map.wrapS===T.RepeatWrapping
}
export function apartmentLights(original:T.MeshLambertMaterial,state:T.Vector3){
 const m=original.clone()
 m.name='百镇住宅 · 分户灯光'
 m.customProgramCacheKey=()=>'qz-apartment'
 m.onBeforeCompile=(s,r)=>{
  original.onBeforeCompile(s,r)
  s.uniforms.streetState={value:state}
  s.vertexShader='varying float qzWall;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   qzWall=dot(position.xz,normal.xz);
  `)
  s.fragmentShader='uniform vec3 streetState;varying float qzWall;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec2 tile=vMapUv*4.;
   vec2 uv64=fract(tile)*64.;
   vec2 qzPixel=vec2(uv64.x,64.-uv64.y);
   float edge=min(min(qzPixel.x-11.,51.-qzPixel.x),min(qzPixel.y-17.,49.-qzPixel.y));
   float pane=smoothstep(0.,2.,edge)*smoothstep(.9,2.,abs(qzPixel.x-31.))*smoothstep(.47,1.46,abs(qzPixel.y-25.5));
   float phase=fract(dot(floor(tile),vec2(.56984,.75488))+qzWall*.1943);
   float on=smoothstep(.61,.67,phase)*smoothstep(.05,.72,1.-streetState.x);
   float shade=mix(.51,1.,smoothstep(16.,44.,qzPixel.y));
   vec3 bulb=mix(vec3(.75,.425,.185),vec3(.5,.63,.73),step(.91,phase));
   totalEmissiveRadiance+=bulb*pane*on*shade*(.41+.39*fract(phase*41.));
  `)
 }
 return m
}

// The district generator uses one 256px DataTexture for *paired* door
// leaves. Preserve their brass hardware, frames and UVs. Never change the
// measured facades or the wall, sign, interior and upper window atlases.
export function isDoorPair(o:T.Mesh){
 const m=o.material as T.MeshLambertMaterial
 const map=m.map
 if(!m.isMeshLambertMaterial||!m.vertexColors||!(map instanceof T.DataTexture)
  ||map.image.width!==256||map.image.height!==256)return false
 const {uv,color}=o.geometry.attributes
 return !!uv&&!!color&&uv.count>=8&&uv.count%8===0&&uv.getX(0)===0&&uv.getX(1)===.5&&uv.getX(4)===.5&&uv.getX(5)===1
}
export function doorFinish(original:T.MeshLambertMaterial){
 const m=original.clone()
 m.name='街区入口 · 实木、漆板与局部玻璃'
 m.customProgramCacheKey=()=>'qz-door-inserts-1'
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute float doorFinish; varying float doorType;\n'+s.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n doorType=doorFinish;')
  s.fragmentShader='varying float doorType;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(doorType>.5){
    vec2 leafUv=vec2(fract(vMapUv.x*2.),vMapUv.y);
    float grain=sin(leafUv.x*104.+2.*sin(leafUv.y*8.+leafUv.x*17.));
    float panel=step(.067,leafUv.x)*step(leafUv.x,.933)*step(.05,leafUv.y)*step(leafUv.y,.95);
    float board=1.-smoothstep(.005,.047,abs(fract(leafUv.x*4.)-.5));
    vec3 wood=mix(vec3(.192,.074,.032),vec3(.085,.038,.019),step(1.5,doorType));
    vec3 paint=doorType>3.5?vec3(.087,.123,.113):vec3(.12,.098,.067);
    diffuseColor.rgb=doorType<2.5?wood*(.82+.18*panel+.066*grain-.26*board):paint*(.74+.26*panel);
   }
  `)
 }
 return m
}
export function assignLeaves(geo:T.BufferGeometry){
 if(geo.hasAttribute('doorFinish'))return
 const vert=geo.getAttribute('position'),values=new Uint8Array(vert.count)
 for(let i=0;i<vert.count;i+=8){
  const id=mixSeed(Math.round(vert.getX(i)*32)*977+Math.round(vert.getZ(i)*32))
  // One decision per entrance, not per leaf. Only one of five keeps
  // the existing glass inset. No new reflective overlay is introduced.
  values.fill(id%5,i,i+8)
 }
 geo.setAttribute('doorFinish',new T.BufferAttribute(values,1))
}

// All measurements relative to the actual opening. Leave the walking
// line and existing shop signs, entrances and merchandise visible.
export function trimOpening(p:Pen,tile:Panel,w:number,h:number,z:number,tone:number){
 const finish=finishOf(tile)
 if(w<1.25||h<1.5||finish==='wall')return
 if(finish==='shutter'){
  for(let j=1;j<12;j++)p.box(0,j*h/12,z+.014,w-.05,.014,.025,0x68665b)
  p.box(0,.086,z+.023,w-.046,.073,.055,0x514e47)
  p.box(0,.22,z+.071,.29,.046,.069,0x807a70)
  return
 }
 if(finish==='wood'){
  for(const side of [-1,1]){
   const x=side*(w*.5-.115)
   p.box(x,h*.49,z+.064,.208,h*.98,.104,0x673e2c)
   for(let j=-1;j<=1;j++)p.box(x+j*.059,h*.49,z+.127,.016,h*.965,.024,0x3e281e)
   for(const y of [.17,.65,.94])p.box(x,y*h,z+.134,.222,.062,.036,0x8a583b)
  }
  p.box(0,h-.09,z+.079,w,.172,.176,0x513426)
 }else if(finish==='display'){
  // Divisions are restricted to the actual display cabinets.
  for(const side of [-1,1])p.box(side*w*.251,h*.49,z+.019,.035,h*.98,.051,0x504e45)
  p.box(0,.205,z+.048,w-.06,.41,.101,tone)
  p.box(0,.421,z+.083,w-.03,.044,.184,0xac9a79)
 }else{
  // A lifted shutter and a short serving counter at the side of the opening.
  p.box(0,h-.088,z+.092,w,.16,.176,0x797364)
  for(let j=0;j<3;j++)p.box(0,h-.041-j*.046,z+.187,w,.014,.019,0x524e45)
  if(w>2.6&&['ice','drink','diner','wok','noodle','zongzi','wrap','roast','kitchen'].includes(tile)){
   const x=w*.295
   p.box(x,.391,z+.113,w*.324,.772,.225,tone)
   p.box(x,.796,z+.152,w*.347,.058,.321,0xb4a691)
   p.box(x,.14,z+.229,w*.302,.066,.042,0x40342c)
  }
 }
}
