import * as T from 'three'
import {kaiyuan,kaiyuanGL} from './kaiyuanArea'
import {grainAtlas} from './kaiyuanGrain'
import {kaiyuanCurb} from './kaiyuanPaving'
import {solid,random,type Region} from '../geometry'
import {shopGlass} from '../storefront'
import {windows} from '../junction/materials'
import {wall} from '../streetscape/materials'
import {tex} from './assets'
import {sway} from './canopy'
import {interiors,roomProjection} from './interiors'
import {matteFronts,assignLeaves,isDoorPair,doorFinish,isApartment,apartmentLights} from './shopFinish'
import {countyMaps,districtAlbedo,laneField,pavementMaps,pavingLight,resurface} from './roadLight'
import type {Corridor} from './alignment'

// Fixed road repairs in street space, independent of lighting. Resealed
// edges and secondary hairline cracks stay put as the camera moves.
function repairs(){
 const canvas=document.createElement('canvas'),r=random(24219)
 canvas.width=3072;canvas.height=1536
 const c=canvas.getContext('2d')!
 c.fillStyle='#aaa';c.fillRect(0,0,3072,1536)
 c.lineCap='round';c.lineJoin='round'
 function split(x:number,y:number,a:number,len:number,w:number,depth=0){
  c.beginPath();c.moveTo(x,y)
  const ends:number[][]=[]
  for(let i=0;i<len;i++){
   a+=(r()-.5)*.46
   x+=Math.cos(a)*(r()*11+3);y+=Math.sin(a)*(r()*11+3)
   c.lineTo(x+r()*4-2,y+r()*4-2)
   if(depth<2&&r()<.06)ends.push([x,y,a+.88*(r()>.5?1:-1)])
  }
  c.lineWidth=w+5;c.strokeStyle='#251f1f23';c.stroke()
  c.lineWidth=w;c.strokeStyle=depth?'#17191983':'#1b1c20c8';c.stroke()
  for(const [x,y,a] of ends)split(x,y,a,Math.floor(len*(.1+.28*r())),w*.48,depth+1)
 }
 for(const [x,y,w,h] of [[427,325,374,245],[1370,779,542,160],[2312,515,486,307],[715,1056,275,231],[1932,171,695,134]]){
  c.strokeStyle='#26292c99';c.lineWidth=2.3
  c.fillStyle=r()>.5?'#737373':'#8c8c8c'
  c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h)
  for(let i=0;i<1000;i++){
   const b=i%2?r()*w:i%4===0?0:w,d=i%2?i%3?0:h:r()*h
   c.fillStyle=r()>.51?'#a8a29b77':'#3c3e3c35';c.fillRect(x+b+r()*5-3,y+d+r()*5-3,2+r()*4,r()*4)
  }
 }
 for(let j=0;j<23;j++)split(315+2260*r(),130+1264*r(),(r()-.5)*1.34,11+r()*60,1+r()*3.38)
 for(const [x,y,a] of [[287,685,.29],[1431,611,-.06],[808,928,-.21],[1909,795,.35],[2112,1227,-.1]]){
  split(x,y,a,87,3.9);split(x+169,y+37,a+1.9,36,2)
 }
 for(let j=0;j<21;j++){
  const x=125+r()*2800,y=145+r()*1190
  for(let k=0;k<31;k++){
   c.beginPath()
   c.ellipse(x+79*(r()-.5),y+43*(r()-.5),r()*40+1,r()*24+1,r(),0,Math.PI*2)
   c.fillStyle='#30333310';c.fill()
  }
 }
 resurface(c)
 const t=new T.CanvasTexture(canvas)
 t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 return t
}

const coord=`
 varying vec3 streetPos;
 uniform vec3 streetState;
 uniform sampler2D scars;
 uniform sampler2D macroRoad;
`
const basis=`
 vec2 stripe=mat2(.988771,-.149438,.149438,.988771)*streetPos.xz;
 float cx=stripe.x;
 float gap=abs(stripe.y-mix(1.49+.005*cx,3.45+.072*cx,smoothstep(-10.,17.,cx)));
 float area=(1.-smoothstep(46.,51.,abs(cx)))*(1.-smoothstep(16.,21.,abs(stripe.y-max(cx,0.)*.07)));
 float wetness=streetState.y;
 float sunlit=streetState.x;
`
const stucco=`
 float old=texture2D(macroRoad,vMapUv*.083).r;
 float stain=1.-smoothstep(.05,.83,streetPos.y);
 vec3 wallTint=sampledDiffuseColor.rgb;
 float plaster=clamp(dot(wallTint,vec3(.24,.56,.2))*1.64,.16,.56);
 diffuseColor.rgb=vColor.rgb*mix(1.,clamp(.67+plaster*.83+(old-.15)*.48-.25*stain,.52,1.22),area);
 if(streetPos.y>.015&&streetPos.y<.024){
  float chip=texture2D(scars,stripe/vec2(13.,7.)).r;
  diffuseColor.rgb*=clamp(.51+.65*chip+(old-.15)*1.22,.16,1.);
 }
`
const glass=`
 vec3 worldN=inverseTransformDirection(normal,viewMatrix);
 vec3 toEye=normalize(cameraPosition-streetPos);
 vec3 ray=reflect(-toEye,worldN);
 // Correct the reflection against the opposite side of the street.
 // A moving observer then sees different shopfronts on adjacent panes.
 vec3 origin=mix(vec3(-23.,4.25,-1.76),vec3(25.,4.25,8.),streetState.z);
 vec3 extent=vec3(30.,16.,17.);
 vec3 offset=clamp(streetPos-origin,-extent+.02,extent-.02);
 vec3 dist=(sign(ray)*extent-offset)/(ray+vec3(.000001));
 float span=max(0.,min(min(dist.x,dist.y),dist.z));
 vec3 reflected=normalize(offset+ray*span);
 vec2 panorama=vec2(atan(ray.z,ray.x)*.159154943+.5,asin(clamp(ray.y,-1.,1.))*.318309886+.5);
 vec3 r=texture2D(qzSky,panorama).rgb;
 r=r/(.83+r)*(.055+.81*sunlit);
 float localStrength=useLocalGlass*(1.-smoothstep(12.,41.,length(streetPos-origin)));
 if(localStrength>.01)r=mix(r,textureCube(streetCube,mix(ray,reflected,.76),.21).rgb,localStrength);
 float f=pow(1.-abs(dot(worldN,toEye)),3.);
 float selectRoom=fract(sin(dot(floor(vec2((stripe.x+stripe.y*.21)/3.96,streetPos.y/3.62)),vec2(42.16,16.57)))*133.1);
 float depth=.16+.41*f;
 float glazing=mix(.37,.13,1.-step(3.8,streetPos.y));
 vec3 inside=outgoingLight*mix(mix(vec3(.42,.51,.57),vec3(1.31,1.11,.96),step(.39,selectRoom)),vec3(.92,.94,.97),sunlit);
 float proximity=1.-smoothstep(21.,69.,length(streetPos-cameraPosition));
 if(proximity>.01&&paneMask>.01){
  vec3 axisX=normalize(vec3(worldN.z,.00001,-worldN.x));
  vec3 v=vec3(dot(toEye,axisX),toEye.y,abs(dot(toEye,worldN)));
  vec2 uv=vec2(fract(paneUV.x),1.-fract(paneUV.y));
  vec3 room=qzRoom(uv,v,vec2(1.54,1.65),floor(roomLight*8.),roomLight,false);
  vec3 radiance=room*(.14+.86*(1.-sunlit)*step(.48,roomLight))*vec3(1.,.857,.71);
  inside=mix(inside,radiance,paneMask*proximity*.49);
 }
 outgoingLight=mix(outgoingLight,mix(inside,r*vec3(.8,.93,1.),min(.73,(glazing+depth)*(.49+.51*sunlit))),area);
`
export function surfaces(quarter:T.Scene,scene:T.Scene,renderer:T.WebGLRenderer,data:Region,sky:T.Texture,axis?:Corridor,world=false){
 const useLocalGlass={value:0},rooms=interiors()
 const lanes=laneField(data)
 const state=new T.Vector3(),scar=repairs(),macro=tex('aerial_asphalt_01_Diffuse')
 const swaps=new Map<T.Material,T.MeshStandardMaterial|T.MeshLambertMaterial>(),sources=new Map<T.Material,T.Material>()
 const probe=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const eye=new T.CubeCamera(.41,245,probe)
 const next=axis?new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}):probe
 const reflection={value:axis?null:probe.texture} as {value:T.CubeTexture|null}
 const center={value:new T.Vector3()},pending=new T.Vector3()
 let probeTick=0,active=false,last=-1,face=0,job=-1,output=next,station=Infinity
 if(axis){
  eye.coordinateSystem=renderer.coordinateSystem;eye.updateCoordinateSystem()
 }
 // Do not sample the target being drawn. Keep the last complete six faces
 // and their origin live until the new set is ready for an atomic swap.
 function capture(zone:number,s:number,position?:T.Vector3,local=false){
  if(!axis)return
  if(zone===last&&!face)return
  if(!face||zone!==job){
   job=zone;face=0
   const {x,z}=axis.at(s)
   if(position)pending.copy(position)
   else pending.set(x,4.25,z)
   eye.position.copy(pending);eye.updateMatrixWorld()
  }
  const old=renderer.getRenderTarget(),side=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
  const {autoUpdate,needsUpdate}=renderer.shadowMap
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false
  try{
   output.texture.generateMipmaps=face===5
   renderer.setRenderTarget(output,face)
   const lens=eye.children[face] as T.PerspectiveCamera
   const reach=local?96:245
   if(lens.far!==reach){lens.far=reach;lens.updateProjectionMatrix()}
   renderer.render(scene,lens)
   if(++face===6){
    reflection.value=output.texture;center.value.copy(pending)
    output=output===probe?next:probe;face=0;last=job
   }
  }finally{
   renderer.setRenderTarget(old,side,mip)
   renderer.shadowMap.autoUpdate=autoUpdate;renderer.shadowMap.needsUpdate=needsUpdate
  }
 }
 const localBasis=axis?basis
  .replace('46.,51.','145.,153.')
  .replace('3.45+.072*cx','mix(3.45+.072*cx,3.72+.063*cx,smoothstep(48.,90.,cx))')
  .replace('abs(stripe.y-max(cx,0.)*.07)','gap'):basis
 const streetBasis=world?localBasis.replace(/float area=[^;]+;/,'float area=1.;'):localBasis
 const glazingSource=axis?glass.replace(/vec3 origin=mix[^;]+;/,'vec3 origin=probeCenter;'):glass
 // The lit arcade atlas also contains shelving, stone and wooden panels.
 // Reflect only the known window crops and keep a matte border on the frame.
 const glazing=`
  vec2 paneUV=vec2(vMapUv.x,1.-vMapUv.y)*4.;
  float paneId=floor(paneUV.y)*4.+floor(paneUV.x);
  if(paneId==4.||paneId==5.||paneId==11.){
   vec2 inset=min(fract(paneUV),1.-fract(paneUV));
   float paneMask=smoothstep(.042,.114,min(inset.x,inset.y));
   `+glazingSource.replace('min(.73,(glazing+depth)*(.49+.51*sunlit))','min(.49,(glazing+depth)*(.31+.34*sunlit))*paneMask')+`
  }
 `
 function make(original:T.MeshLambertMaterial,kind:string,set='',tiling=1){
  const district=kind==='county',plaster=kind==='solid'||district,paved=kind==='asphalt'||kind==='walk',glassPanel=kind==='window'
  const m=new T.MeshStandardMaterial({
   map:set?tex(set+'_Diffuse'):original.map,side:original.side,vertexColors:original.vertexColors,
   normalMap:set?tex(set+'_nor_gl'):null,roughnessMap:set?tex(set+'_Rough'):null,
   emissiveMap:original.emissiveMap,emissive:original.emissive,roughness:glassPanel?.48:1,
   envMapIntensity:glassPanel?.23:(paved||district) ? .33 : .14
  })
  m.normalScale.setScalar(plaster?.29:kind==='walk'?.83:.51)
  m.customProgramCacheKey=()=> 'street-real-'+kind
  m.onBeforeCompile=s=>{
   s.uniforms.streetState={value:state};s.uniforms.scars={value:scar}
   s.uniforms.macroRoad={value:macro};s.uniforms.streetCube=reflection;s.uniforms.probeCenter=center
   if(district){
    s.uniforms.bitumen={value:tex('asphalt_02_Diffuse')}
    s.uniforms.setts={value:tex('concrete_pavers_02_Diffuse')}
    s.uniforms.bitumenNormal={value:tex('asphalt_02_nor_gl')}
    s.uniforms.bitumenRough={value:tex('asphalt_02_Rough')}
    s.uniforms.settsNormal={value:tex('concrete_pavers_02_nor_gl')}
    s.uniforms.settsRough={value:tex('concrete_pavers_02_Rough')}
   }
   if(kind==='asphalt')s.uniforms.laneMap={value:lanes}
   const section=district?'varying vec2 roadSection;\n':''
   s.vertexShader=section+'varying vec3 streetPos;\n'+s.vertexShader.replace('#include <uv_vertex>',`
     #include <uv_vertex>
     streetPos=(modelMatrix*vec4(position,1.)).xyz;
   `+(district?'roadSection=uv*.01;':'')+(set?`
     vec2 avenue=mat2(.988771,-.149438,.149438,.988771)*streetPos.xz;
     vec2 posUv=avenue;
     `+(plaster?'if(abs(normal.y)<.75)posUv=vec2(abs(normal.x)>abs(normal.z)?avenue.y:avenue.x,-streetPos.y);':'')+`
     vMapUv=posUv/`+tiling.toFixed(3)+`;
     `+(district?'if(abs(roadSection.y)>.05)vMapUv=streetPos.xz/(roadSection.y>0.?3.64:4.12);':'')+`
     vNormalMapUv=vMapUv;
     vRoughnessMapUv=vMapUv;
    `:''))
   const paving=district||paved
   const extra=district?countyMaps:kind==='asphalt'?'uniform sampler2D laneMap;\n':''
   const curb=kaiyuan&&kind==='solid'
   // The mixed county batch already uses all 16 WebGL2 fragment samplers.
   // It uses its own repair mask, never a seventeenth texture.
   const wear=curb
   if(wear)s.uniforms.kyWear={value:grainAtlas()}
   const layers=paving?pavingLight(kind,stucco):plaster?stucco+(curb?kaiyuanCurb:''):''
   s.fragmentShader=(curb?kaiyuanGL:'')+(wear?'uniform sampler2D kyWear;\n':'')+
    section+extra+coord+'uniform vec3 probeCenter;uniform samplerCube streetCube;\n'+
    s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+streetBasis+layers)
   if(district)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',districtAlbedo)
   if(paving)s.fragmentShader=pavementMaps(s.fragmentShader,district)
   if(glassPanel){
    s.uniforms.qzRooms={value:rooms};s.uniforms.qzSky={value:sky};s.uniforms.useLocalGlass=useLocalGlass
    // Four shared vertices per pane keep the emission decision together.
    s.vertexShader='varying float roomLight;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     roomLight=fract((floor(float(gl_VertexID)*.25)+1.)*.61803399);
    `)
    s.fragmentShader='uniform sampler2D qzRooms,qzSky;uniform float useLocalGlass;varying float roomLight;\n'+roomProjection+s.fragmentShader
     .replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float curtain=step(.48,roomLight);
      vec3 lampShade=mix(vec3(.76,.92,1.18),vec3(1.14,.96,.72),step(.65,roomLight));
      totalEmissiveRadiance*=mix((.045+.86*curtain)*lampShade,vec3(.42),sunlit);
     `)
     .replace('#include <opaque_fragment>',glazing+'\n#include <opaque_fragment>')
   }
  }
  if(!district)swaps.set(original,m)
  sources.set(m,original)
  return m
 }
 make(solid,'solid','grey_plaster',2.87)
 make(wall,'masonry')
 make(windows,'window')
 const shop=matteFronts(state)
 swaps.set(shopGlass,shop);sources.set(shop,shopGlass)
 const spanMaterial=world?make(solid,'county','grey_plaster',2.87):undefined
 for(const obj of quarter.children){
  if(!(obj instanceof T.Mesh)||!obj.userData.paving)continue
  if(obj.userData.paving==='asphalt')make(obj.material,'asphalt','asphalt_02',3.64)
  if(['footway','stone','lane'].includes(obj.userData.paving))make(obj.material,'walk','concrete_pavers_02',4.12)
 }
 const roots=new Set<T.Object3D>()
 function apply(o:T.Object3D){
  if(!(o instanceof T.Mesh)||Array.isArray(o.material))return
  if(axis&&o.material.userData.leaves)sway(o)
  if(active&&world&&!sources.has(o.material)&&!swaps.has(o.material)&&isApartment(o.material)){
   const windows=apartmentLights(o.material,state)
   swaps.set(o.material,windows);sources.set(windows,o.material)
  }
  if(active&&world&&o.material===solid&&o.geometry.userData.streetLanes&&spanMaterial){
   o.material=spanMaterial
   return
  }
  if(active&&world&&isDoorPair(o)&&!sources.has(o.material)){
   const original=o.material as T.MeshLambertMaterial
   if(!swaps.has(original)){
    const door=doorFinish(original)
    swaps.set(original,door);sources.set(door,original)
   }
   assignLeaves(o.geometry)
  }
  const mat=(active?swaps:sources).get(o.material)
  if(mat)o.material=mat
 }
 function paint(node:T.Object3D){
  if(node.userData.footageId||node.userData.placeId)return
  apply(node)
  for(const child of node.children)paint(child)
 }
 function watch(root:T.Object3D,cells?:{register:(node:T.Object3D)=>void,unregister:(node:T.Object3D)=>void}){
  if(roots.has(root))return
  roots.add(root)
  if(cells)for(const child of root.children)cells.register(child)
  if(active)paint(root)
  // Three reuses the event object. Adding a facade inside register() clears
  // event.child, so capture the cell once for the entire synchronous pass.
  root.addEventListener('childadded',({child})=>{
   cells?.register(child)
   if(active)paint(child)
  })
  if(cells)root.addEventListener('childremoved',({child})=>cells.unregister(child))
 }
 watch(quarter)
 function use(next:boolean){
  if(next===active)return
  active=next;for(const root of roots)paint(root)
 }
 if(axis)use(true) // Link street materials during the normal boot prepare pass.
 let gridX=Infinity,gridZ=Infinity,gridY=Infinity
 const location=new T.Vector3()
 const localProbe={weight:0,completed:0,faces:0}
 if(kaiyuan)scene.userData.kaiyuanProbe=localProbe
 let warmFrames=0,skipped=0,previousBuilt=-1
 function update(enabled:boolean,day:number,wet:number,east:boolean,along=0,eyePos?:T.Vector3,near=true,pressure=0,sample=0,ground=0){
  const renderFace=pressure<.38||++probeTick%(pressure>.76?3:2)===0
  const zone=(day<.22?0:day<.88?1:2)+(east?3:0)+(wet>.54?6:0)
  state.set(day,wet,east?1:0)
  useLocalGlass.value=near&&reflection.value?1:0
  if(axis){
   use(enabled)
   const local=kaiyuan&&enabled&&world&&near&&sample>.15
   if(local!==(warmFrames>0)){
    gridX=Infinity;last=job=-1;face=0;warmFrames=0;localProbe.weight=0
   }
   if(local)warmFrames++
   if(enabled&&world&&eyePos&&near){
    if(Math.hypot(eyePos.x-gridX,eyePos.z-gridZ)>23||Math.abs(gridY-eyePos.y)>7){
     if(Math.hypot(eyePos.x-gridX,eyePos.z-gridZ)>80)reflection.value=null
     gridX=eyePos.x;gridZ=eyePos.z;gridY=eyePos.y
     location.set(gridX,gridY+.38,gridZ)
     if(local){
      // Use a position in the open street, avoiding captures inside a
      // canopy, overhang or vestibule when the player walks to a window.
      const offset=(gridX+217.7)*.325+(gridZ+1266.6)*.946
      location.x-=offset*.325;location.z-=offset*.946
      location.y=ground+3.06+Math.max(0,gridY-ground-6)*.66
     }
     last=job=-1;face=0
    }
    // Finish the first visible frame before issuing any offscreen passes.
    // Spread the six faces over distinct frames, publishing only a complete cube.
    // Avoid uploading a new block of buildings and beginning a new cube
    // face in the same frame. The cap also keeps up with continuous flight.
    const built=scene.userData.buildingStream?.built??0
    const busy=local&&localProbe.completed>0&&built!==previousBuilt
    previousBuilt=built
    const defer=local&&localProbe.completed>0&&(busy||warmFrames%2===1)&&skipped<2
    if(defer)skipped++
    else if((renderFace||local&&localProbe.completed===0)&&(!local||warmFrames>1)){
     skipped=0
     const before=face
     capture(zone-(east?3:0),0,location,local)
     if(local&&before!==face){
      localProbe.faces++
      if(face===0)localProbe.completed++
     }
    }
    if(local&&reflection.value&&last!==-1)localProbe.weight=Math.min(1,localProbe.weight+.125)
   }else if(enabled&&!world){
    if(!Number.isFinite(station)||Math.abs(along-station)>28){
     station=Math.max(-132,Math.min(132,24+Math.floor(along/48)*48))
    }
    const id=zone-(east?3:0)+(station+150)*16
    if(renderFace)capture(id,station)
   }else{last=job=-1;face=0;station=gridX=Infinity}
  }else if(enabled&&last!==zone){
   use(false)
   eye.position.set(east?25:-23,4.25,east?8:-1.76)
   const shadow=renderer.shadowMap.autoUpdate
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
   try{eye.update(renderer,scene);last=zone}
   finally{renderer.shadowMap.autoUpdate=shadow}
  }
  use(enabled)
  if(enabled&&spanMaterial){
   spanMaterial.emissive.copy(solid.emissive)
   spanMaterial.emissiveIntensity=solid.emissiveIntensity
  }
  if(enabled)for(const [src,copy] of swaps){
   const mat=src as T.MeshLambertMaterial
   copy.emissive.copy(mat.emissive)
   copy.emissiveIntensity=mat.emissiveIntensity
  }
 }
 return {update,watch,paint,reflection,center,localProbe}
}
