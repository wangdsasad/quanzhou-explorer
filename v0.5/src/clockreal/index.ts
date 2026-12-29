import * as T from 'three'
import {clamp,cos,sin,PI,type Region,type Bounds} from '../geometry'
import {local} from '../clock100/detail'
import {loadArt} from './assets'
import {landscape} from './landscape'
import {surfaces} from './surfaces'
import {cast} from './actors'
import {cockpit} from './cockpit'
import type {Person} from '../crowd/types'
import {film} from './film'
import {daylight} from './daylight'
import {sway,wind} from './canopy'
import {clockAxis} from './alignment'
import {blocks} from './blocks'
import {junctionLights,fixturePlan,lightPool} from './lamps'
import {worldStreets,type StreetContext} from './world'
import {arbor} from './arbor'
import {neighborhoods} from './neighborhoods'
import {grove} from './grove'
import {kaiyuan,kaiyuanWeight} from './kaiyuanArea'
import {skyDetail,kaiyuanSky} from './kaiyuanSky'
import {terrainY} from '../terrain/height'
const world=import.meta.env.VITE_REAL_WORLD==='on'
const extended=world||import.meta.env.VITE_CLOCK300==='on'

function controls(rig:ReturnType<typeof cockpit>){
 const bar=document.createElement('div'),style=document.createElement('style')
 bar.id='clock-real'
 style.textContent=`
 #clock-real{position:fixed;z-index:27;top:18px;left:50%;transform:translateX(-50%);display:flex;gap:1px;
 background:#182528dc;box-shadow:0 2px 20px #1113;overflow:hidden;border:1px solid #ece4ce42;border-radius:22px}
 #clock-real button{display:block;white-space:nowrap;padding:10px 15px;font:600 13px system-ui;
 color:#f6f4ee;border:0;background:transparent;cursor:pointer}
 #clock-real button+button{border-left:1px solid #fcf8e724}
 #clock-real button:first-child{color:#ffdb97}
 #clock-real button:hover{background:#ffffff23}
 body.clean #clock-real,body:has(dialog[open]) #clock-real{display:none}
 body.cr-riding #hud :is(#tools,#tips,#rideConsole,#context,#props){display:none!important}
 @media(max-width:900px){#clock-real{top:80px}#clock-real button{font-size:11px;padding:8px 10px}}
 `
 const button=document.createElement('button'),view=document.createElement('button')
 button.id=world?'world-look':'clock100-toggle'
 if(world){
  document.getElementById('playMenu')!.append(button,view)
  rig.toggle()
 }else{
  bar.append(button,view);document.body.append(bar);document.head.append(style)
 }
 let on=true
 function refresh(){
  button.textContent=on?'写实版 · 看原版':'原版 · 看写实版'
  button.setAttribute('aria-pressed',String(on))
  view.textContent=rig.first()?'切换跟随视角':'切换骑行视角'
  if(world){
   button.textContent=on?'写实画质 · 开':'写实画质 · 关'
   view.textContent=rig.first()?'骑行 · 第一人称':'骑行 · 跟随'
   for(const [el,key] of [[button,'`'],[view,']']] as const){
    const k=document.createElement('kbd');k.textContent=key;el.append(k)
   }
  }
 }
 button.onclick=()=>{on=!on;refresh();button.blur()}
 view.onclick=()=>{rig.toggle();refresh();view.blur()}
 addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target instanceof HTMLElement&&e.target.matches('input,textarea,select,[contenteditable]'))return
  if(e.code==='Backquote'){button.click();e.preventDefault()}
  if(e.code==='BracketRight')view.click()
 })
 refresh()
 return ()=>on
}

export async function install(scene:T.Scene,quarter:T.Scene,cam:T.PerspectiveCamera,data:Region,renderer:T.WebGLRenderer,walls:Bounds,preloaded?:ReturnType<typeof loadArt>){
 const art=await (preloaded??loadArt()),rig=cockpit(scene,cam),enabled=controls(rig)
 const finish=film(scene.userData.streetPass)
 const axis=extended?clockAxis(data):undefined
 const kit=axis?grove(art):undefined
 if(extended)scene.userData.streetFoliage=sway
 const stream=axis?blocks(quarter,data,art,axis,walls,kit):undefined
 const street=stream?undefined:landscape(art,data)
 if(street)quarter.add(street.root)
 const warm=stream?.warm??street!.warm
 const lighting=axis?lightPool(scene,fixturePlan(axis)):undefined
 if(stream){
  scene.userData.streetStream=stream.stats
  scene.environment=art.sky
  // These shared GLB maps are already decoded. Upload each only once,
  // during boot, before traffic can expose several new cars on one frame.
  const maps=new Set<T.Texture>()
  for(const {material:m} of [...art.cars,...art.riders,...art.people]){
   for(const map of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap,m.emissiveMap])if(map)maps.add(map)
  }
  for(const map of maps)renderer.initTexture(map)
 }
 const characters=cast(scene,art,axis?cam.position:undefined),look=surfaces(quarter,scene,renderer,data,art.sky,axis,world)
 let district:ReturnType<typeof worldStreets>|undefined
 let trees:ReturnType<typeof arbor>|undefined
 let neighborhood:ReturnType<typeof neighborhoods>|undefined
 // Keep the isolated samples independent. The directory is bundled in
 // the citywide client, with no new network requests during travel.
 const infillSource=world&&import.meta.env.VITE_DENSITY_TRIAL!=='on'&&
  import.meta.env.VITE_KAIYUAN100!=='on'&&import.meta.env.VITE_XINHUA!=='on'
  ?(await import('./densityTrial/world.json?raw')).default:undefined
 function connect(context:StreetContext){
  if(!world||!axis||!kit||district)return
  district=worldStreets(scene,quarter,data,context,walls,axis,kit,warm,look,art.sky)
  trees=arbor(scene,quarter,walls,context,district.groundRoads)
  if(import.meta.env.VITE_XINHUA!=='on')neighborhood=neighborhoods(scene,context,walls,look,district.facade,art,district.groundRoads,infillSource)
  scene.userData.worldStreetStream=district.stats
 }
 const sun=scene.children.find((o):o is T.DirectionalLight=>o instanceof T.DirectionalLight&&o.castShadow)!
 const sky=scene.children.find((o):o is T.HemisphereLight=>o instanceof T.HemisphereLight)!
 const dome=scene.children.find(o=>o instanceof T.Mesh&&o.material.uniforms?.horizon) as T.Mesh<T.SphereGeometry,T.ShaderMaterial>
 const sunRig=extended?daylight(scene,sun,cam,renderer):undefined
 const vapour=kaiyuan?skyDetail():undefined
 const paint=new T.Color(),sunny={value:0},localSky={value:0},sunDisc={value:new T.Vector4()},kaiyuanSun={value:0}
 dome.material.onBeforeCompile=s=>{
  s.uniforms.cloudPhoto={value:art.sky};s.uniforms.useClouds=sunny;s.uniforms.realSky=localSky;s.uniforms.realSun=sunDisc
  const sampleSky=kaiyuan?kaiyuanSky:''
  if(kaiyuan){
   s.uniforms.kySun=kaiyuanSun;s.uniforms.kyVapour={value:vapour}
   s.fragmentShader='uniform float kySun;uniform sampler2D kyVapour;\n'+s.fragmentShader
  }
  s.fragmentShader='uniform sampler2D cloudPhoto;uniform float useClouds,realSky;uniform vec4 realSun;\n'+s.fragmentShader
   .replace('step(.9988,hash','(1.-.91*realSky)*step(.9988,hash')
   .replace('gl_FragColor=vec4(sky,1.);',`
    vec2 sUV=vec2(atan(d.z,d.x)*.159154943+.5,asin(clamp(d.y,-1.,1.))*.318309886+.5);
    vec3 photo=texture2D(cloudPhoto,sUV).rgb;
    photo=photo/(photo+vec3(.78));
    sky=mix(sky,photo*vec3(.89,.98,1.1),useClouds*smoothstep(-.008,.09,d.y));
    ${sampleSky}
    float cone=max(0.,dot(d,realSun.xyz));
    float lowSun=1.-smoothstep(.18,.64,realSun.y);
    vec3 lightTint=mix(vec3(1.,.94,.82),vec3(1.,.52,.24),lowSun);
    sky+=lightTint*realSun.w*(.132*pow(cone,23.)+.35*pow(cone,410.)+2.1*smoothstep(.99989,.999986,cone));
    gl_FragColor=vec4(sky,1.);
  `)
 }
 dome.material.needsUpdate=true
 const lamps=(extended?[]:junctionLights).map(([u,v,h,power,color])=>{
   const [x,z]=local(u,v),l=new T.PointLight(color,0,h>4?17:10,2)
   l.position.set(x,h,z);l.visible=false;scene.add(l)
   return {l,power}
  })
 const pools=lamps.slice(0,2).map(({l},i)=>{
  const beam=new T.SpotLight(l.color,0,19,.991,.62,2)
  beam.position.copy(l.position)
  beam.target.position.set(l.position.x+(i?-1.76:1.73),.01,l.position.z+(i?-3.72:3.51))
  beam.castShadow=true;beam.shadow.mapSize.set(1536,1536)
  beam.shadow.bias=-.00019;beam.shadow.normalBias=.022
  beam.shadow.camera.near=.45
  beam.visible=false;scene.add(beam,beam.target)
  return beam
 })
 function update(hour:number,rain:number,time:number,old:T.Group[],walking:readonly Person[],uplight:T.PointLight,wide=false,flying=false){
  const {x,y,z}=cam.position,u=x*cos(.15)+z*sin(.15),v=z*cos(.15)-x*sin(.15)
  const road=axis?.project(x,z)
  const ground=terrainY(x,z),near=!flying&&y-ground<31
  const localArea=near&&(road?Math.abs(road.s)<165&&Math.abs(road.offset)<27:Math.abs(u)<56&&Math.abs(v-Math.max(0,u)*.07)<24)
  const active=enabled()&&(world||localArea)
  const height=sin((hour-6)*PI/12),day=clamp((height+.16)*3.6,0,1)
  const sunset=clamp(1-Math.abs(height)*3.6,0,1),night=1-day
  const clear=(1-rain)*day
  const lowFlight=world&&flying&&y-ground<85
  const sample=kaiyuan&&active?kaiyuanWeight(x,z)*clamp((96-y+ground)/48,0,1):0
  kaiyuanSun.value=sample*clear*(1-sunset)
  const pressure=sunRig?.update(active,near||lowFlight,hour,day,rain,time,
   lowFlight?ground+.78*(y-ground):ground,sample)??0
  if(sunRig){
   const d=sunRig.dir
   sunDisc.value.set(d.x,d.y,d.z,active?clear*(1-.26*sunset):0)
   wind(active,day,rain,time,d)
  }
  if(street)street.root.visible=active
  if(stream&&road)stream.update(active&&localArea,road.s,road.offset,cam.position,pressure)
  const streetFlight=lowFlight&&y-ground<48
  // Keep the same street cells across low flight and a safe landing.
  // Outside the sample, aerial cells retain their lighter road-only layout.
  const lights=district?.update(active&&(near||streetFlight),cam.position,pressure,streetFlight&&sample<=.15)
  district?.buildings(active,cam,day,rain,pressure,near)
  neighborhood?.(active&&(near||streetFlight),cam.position,pressure,time,rain,active)
  trees?.(active&&(near||streetFlight)&&scene.userData.neighborhoods?.options.trees!==false,cam.position,pressure,rain)
  lighting?.(cam,active&&(near||streetFlight&&y-ground<16)?Math.min(1,night+sunset*.32):0,time,lights,pressure)
  finish(active,day,rain,sunset,time,pressure,sample)
  scene.environment=active||extended?art.sky:null
  scene.environmentIntensity=active?.019+.234*day*(1-.55*rain):0
  sunny.value=active?clear*(1-sunset)*.94:0
  localSky.value=active?1:0
  for(const beam of pools){
   beam.intensity=174*(night+sunset*.33)
   beam.visible=active&&beam.intensity>.02
  }
  warm.color.set(0xffce91).multiplyScalar(1+night*1.36)
  for(const {l,power} of lamps){
   l.intensity=power*(night+sunset*.33)
   l.visible=active&&l.intensity>.02
  }
  if(active){
   const noon=clear*(1-sunset)
   sun.intensity*=.84+.38*clear+.095*sunset
   sky.intensity*=.51+.074*day+.21*rain
   sky.color.lerp(paint.set(0xb1cff2),noon*.83)
   sky.groundColor.lerp(paint.set(0xd3bfa5),clear*.68)
   sky.color.lerp(paint.set(0x7895cd),night*.59)
   sun.color.lerp(paint.set(0xfff1d9),noon*.61).lerp(paint.set(0xffac68),sunset*clear*.75)
   if(scene.fog instanceof T.Fog){
    if(!world||!wide){
     scene.fog.near=32-rain*17
     scene.fog.far=255-rain*92
    }else if(near){
     scene.fog.near=54-rain*27
     scene.fog.far=Math.min(scene.fog.far,945-rain*529)
    }
    scene.fog.color.lerp(paint.set(0xc6d6e4),noon*.82)
    dome.material.uniforms.horizon.value.copy(scene.fog.color)
   }
   uplight.intensity*=.53
  }
  const show=rig.bike.visible
  rig.bike.visible=false
  if(extended)characters.update(active&&near,time,old,walking,night>.38)
  if(sample>0){
   const daylight=sample*clear*(1-sunset)
   sky.intensity*=1+.255*daylight
   sky.color.lerp(paint.set(0xc4dafe),daylight*.48)
   sky.groundColor.lerp(paint.set(0xffdcaf),daylight*.64)
   sun.color.lerp(paint.set(0xffe3be),daylight*.56)
   sun.intensity*=1+.263*daylight
   scene.environmentIntensity+=.195*daylight
  }
  look.update(active,day,rain,u>5,road?.s,world?cam.position:undefined,near||sample>.15&&streetFlight,pressure,sample,ground)
  rig.bike.visible=show
  if(!extended)characters.update(active,time,old,walking,night>.38)
 }
 function rider(...args:Parameters<typeof rig.view>){
  const active=rig.view(...args)
  document.body.classList.toggle('cr-riding',active)
  return active
 }
 const center={x:-43.6,z:-5.37,a:PI/2-.126}
 const west=axis?.landing(-150,1)??center,east=axis?.landing(150,-1)??center
 const start=location.hash==='#west300'?west:location.hash==='#east300'?east:center
 function shortcuts(move:(pose:typeof center)=>void){
  if(!axis||world)return
  for(const [label,pose] of [['西端',west],['钟楼',center],['东端',east]] as const){
   const b=document.createElement('button')
   b.textContent=label;b.onclick=()=>{move(pose);b.blur()}
   document.getElementById('clock-real')!.append(b)
  }
 }
 return {start,shortcuts,east:{x:44.1,z:11.3,a:-PI/2-.247},update,rider,tilt:rig.tilt,restore:characters.restore,connect,world}
}
