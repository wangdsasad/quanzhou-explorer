import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {Bounds,V,Pair,PI,abs,clamp,hypot,sin,cos,soft,type House} from './geometry'
import {soft as countyShadow} from '../../v0.3/src/geometry'
import type {Area} from './area'
import {local,worldPoint} from './county'
import {county as integratedCounty} from '../expansion/world/index'
import {mergeExpansionBase,worldBounds,placeSurface} from './expansion'
import {mintai,mintaiSurface} from './mintai'
import {quanzhouMuseum,quanzhouSurface} from './quanzhouMuseum'
import {lakePavilion,pavilionSurface} from './lakePavilion'
import {luoyang,luoyangSurface} from './luoyang'
import {mangrove} from './mangrove'

type Level=0|1|2
type Site={
 name:string,short:string,district:string,build:(lod:Level)=>T.Group,floor:(u:number,v:number)=>number|null,
 door:Pair,eye:V,focus:V,fov:number,threshold:Pair,mid:V,far:V,aim:V
}
export const sites:Site[]=[
 {name:'中国闽台缘博物馆',short:'闽台缘博物馆',district:'丰泽区',build:mintai,floor:mintaiSurface,
 door:[0,100],eye:[0,61,168],focus:[0,15.9,30],fov:53.4,threshold:[225,461],mid:[-138,145,252],far:[-274,360,516],aim:[0,8,36]},
 {name:'泉州博物馆',short:'泉州博物馆',district:'丰泽区',build:quanzhouMuseum,floor:quanzhouSurface,
 door:[0,92],eye:[0,40,206],focus:[0,4,132],fov:54,threshold:[241,461],mid:[110,137,248],far:[304,330,512],aim:[0,6,43]},
 {name:'西湖公园 · 刺桐阁',short:'西湖刺桐阁',district:'丰泽区',build:lakePavilion,floor:pavilionSurface,
 door:[0,53],eye:[34,26,62],focus:[0,13,1],fov:49,threshold:[125,340],mid:[-96,86,157],far:[-182,283,369],aim:[0,8,0]},
 {name:'洛阳桥',short:'洛阳桥',district:'洛江区 · 惠安县',build:luoyang,floor:luoyangSurface,
 door:[-15.33,144],eye:[29,26,170],focus:[-15,3,122],fov:51,threshold:[166,391],mid:[182,146,370],far:[480,408,455],aim:[-11,2,38]}
]
const eyeLevel:[V,V,number][]=[
 [[0,3.65,179],[0,12.1,34],46],
 [[0,3.7,92],[0,8,36],53],
 [[0,3.8,54],[0,15,0],54],
 [[-14.4,4.4,142],[-15,4.2,118],63]
]
const el=(s:string)=>document.getElementById(s)!
export function distanceAt(i:number,origin:V,eye:T.Vector3){
 const [u,v]=local(origin,eye.x,eye.z)
 return hypot(u,i===3?v-clamp(v,-365,365):v,eye.y)
}
export function chooseLOD(i:number,d:number,old:number){
 const [near,mid]=sites[i].threshold
 const edge=(cut:number,l:number)=>cut*(old<0?1:old<=l?1.06:.94)
 return d<edge(near,0)?0:d<edge(mid,1)?1:d<edge(1460,2)?2:-1
}
export function regionWorld(scene:T.Scene,walls:Bounds,area:Area,reservedLots:House[]=[]){
 // Streamed trees use the legacy Pen. Supply its contact-shadow material
 // with the same radial opacity map as the landmark gardens. Untextured
 // quads otherwise look like white paving slabs when approaching a site.
 if(soft.map&&countyShadow.map!==soft.map){
  countyShadow.map=soft.map
  countyShadow.needsUpdate=true
 }
 const merged=mergeExpansionBase(area)
 const terrain=integratedCounty(scene,walls,area,reservedLots)
 const bounds=worldBounds(merged)
 let marsh:T.Group|undefined
 const cache=sites.map(()=>new Map<number,T.Group>()),levels=sites.map(()=>-1)
 const getLocal=(x:number,z:number,i:number)=>local(area.sites[i],x,z)
 function floor(x:number,z:number){
  const placeY=placeSurface(x,z)
  if(placeY!==undefined)return placeY
  if(x>8050&&x<9990&&z< -3500){
   const [u,v]=getLocal(x,z,3)
   if(u>=-76&&u<=15&&abs(v)<=365.78||u>=6&&u<=45&&v< -480&&v> -523)return luoyangSurface(u,v)
   if(abs(u)<4&&abs(v)<371)return 0
  }
  if(x<190&&x> -850&&z< -1500&&z> -3000)for(const i of [0,1,2]){
   const [u,v]=getLocal(x,z,i)
   if(i===0&&abs(u)<=78&&v>=-91&&v<=210||i===1&&abs(u)<=76&&v>=-66&&v<=179||
    i===2&&abs(u)<=20&&abs(v)<=48)return sites[i].floor(u,v)
  }
  return terrain.blocked(x,z)?null:0
 }
 function distance(i:number,x:number,z:number){return hypot(x-area.sites[i][0],z-area.sites[i][1])}
 function nearest(x:number,z:number){
  let best=0
  for(let i=1;i<sites.length;i++)if(distance(i,x,z)<distance(best,x,z))best=i
  return best
 }
 function spawn(i:number){
  const p=area.sites[i],w=worldPoint(p,sites[i].door[0],0,sites[i].door[1])
  return {x:w.x,z:w.z,a:p[2]+PI+(i===3?.015:0)}
 }
 function update(eye:T.Vector3,wide:boolean,air:boolean){
  terrain.stream(eye.x,eye.z,air?Math.max(1120,(bounds[2]-bounds[0])*.025):wide?755:250)
  if(distance(3,eye.x,eye.z)<1810){
   if(!marsh){
    const [x,z,a]=area.sites[3]
    marsh=mangrove();marsh.position.set(x,0,z);marsh.rotation.y=a;scene.add(marsh)
   }
   marsh.visible=true
  }else if(marsh)marsh.visible=false
  for(let i=0;i<sites.length;i++){
   const p=area.sites[i],d=distanceAt(i,p,eye),old=levels[i]
   const lod=chooseLOD(i,d,old)
   if(old===lod)continue
   if(old>=0)scene.remove(cache[i].get(old)!)
   if(lod>=0){
    if(!cache[i].has(lod)){
     const g=sites[i].build(lod as Level)
     g.position.set(p[0],0,p[1]);g.rotation.y=p[2];g.name=sites[i].name+' · '+['近','中','远'][lod]
     g.updateMatrixWorld(true)
     cache[i].set(lod,g)
    }
    scene.add(cache[i].get(lod)!)
   }
   levels[i]=lod
  }
 }
 function cameraWall(x:number,z:number,y:number){
  if(x< -625||x>40||z> -1700||z< -2750)return false
  if(z> -2000){
   const [u,v]=getLocal(x,z,2)
   return abs(u)<10&&abs(v)<10&&y<27
  }
  if(x< -350){
   const [u,v]=getLocal(x,z,1)
   return abs(u)<70&&abs(v)<47&&quanzhouSurface(u,v)===null&&y<17
  }
  const [u,v]=getLocal(x,z,0)
  return y<18&&abs(v)<64&&abs(u)<69&&mintaiSurface(u,v)===null
 }
 return {floor,spawn,update,levels,nearest,distance,cameraWall,bounds,streetStats:terrain.streetStats,districtClear:terrain.districtClear,roadClearance:terrain.roadClearance}
}

export function views(cam:T.PerspectiveCamera,canvas:HTMLCanvasElement,area:Area){
 const bounds=worldBounds(mergeExpansionBase(area))
 const ctrl=new OrbitControls(cam,canvas)
 ctrl.enabled=false;ctrl.enableDamping=true;ctrl.dampingFactor=.134
 ctrl.rotateSpeed=.59;ctrl.autoRotateSpeed=.68;ctrl.panSpeed=.91;ctrl.zoomSpeed=1.08
 ctrl.minDistance=2;ctrl.maxDistance=1130;ctrl.maxPolarAngle=PI-.04
 let current=0,active=false,camPos=new T.Vector3(),aim=new T.Vector3(),progress=1
 let lastLevel=-2,lastNum=-1,savedFov=53
 const forward=new T.Vector3(),motion=new T.Vector3()
 let city=false,street=false
 let freeLabel='',freeDistrict='',freeRadius=0,freeYaw=0,freeX=0,freeZ=0,freeLevel=0
 const near=document.querySelectorAll<HTMLButtonElement>('[data-range]')
 const locations=document.querySelectorAll<HTMLButtonElement>('#stops [data-site]')
 function rotate(on:boolean){
  ctrl.autoRotate=on;el('orbit').setAttribute('aria-pressed',String(on))
  el('orbit').title=on?'停止环绕':'自动环绕'
 }
 function stop(){progress=1;rotate(false)}
 ctrl.addEventListener('start',stop)
 function preset(level:number,animate=true){
  stop()
  if(freeLabel&&freeRadius>0){
   const radius=Math.max(14,freeRadius),distances=[2.95,5.35,9.1,1.75]
   const distance=clamp(radius*distances[level],52,1050)
   const elevation=level===3?4.6:distance*[.48,.54,.59][level]
   const horizontal=Math.sqrt(Math.max(1,distance*distance-elevation*elevation))
   const target=new T.Vector3(freeX,level===3?3.15:Math.max(1.25,radius*.045),freeZ)
   const position=new T.Vector3(freeX+sin(freeYaw)*horizontal,target.y+elevation,freeZ+cos(freeYaw)*horizontal)
   freeLevel=level;savedFov=level===3?58:49
   const fov=2*Math.atan(Math.tan(savedFov*PI/360)*Math.max(1,1.28/cam.aspect))*180/PI
   cam.fov=Math.min(86,fov);cam.updateProjectionMatrix()
   if(cam.aspect<.61&&level!==3)position.sub(target).multiplyScalar(clamp(.61/cam.aspect,1,1.7)).add(target)
   ctrl.enableDamping=false;ctrl.update();ctrl.enableDamping=true
   if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){camPos.copy(position);aim.copy(target);progress=0}
   else{cam.position.copy(position);ctrl.target.copy(target);ctrl.update()}
   readout(level);return
  }
  const spec=sites[current],p=area.sites[current]
  const [low,look,lens]=eyeLevel[current]
  const v=[spec.eye,spec.mid,spec.far,low][level],a=level===3?look:level?spec.aim:spec.focus
  const target=worldPoint(p,...a)
  const position=worldPoint(p,...v)
  savedFov=level===3?lens:level?49:spec.fov
  const fov=2*Math.atan(Math.tan(savedFov*PI/360)*Math.max(1,1.35/cam.aspect))*180/PI
  cam.fov=Math.min(88,fov);cam.updateProjectionMatrix()
  if(cam.aspect<.61&&level!==3){
   const scale=clamp(.61/cam.aspect,1,current===1?1.05:level===1?1.13:1.17)
   position.sub(target).multiplyScalar(scale).add(target)
  }
  // Flush residual input from the last drag before re-framing a different building.
  ctrl.enableDamping=false;ctrl.update();ctrl.enableDamping=true
  if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   camPos.copy(position);aim.copy(target);progress=0
  }else{
   cam.position.copy(position);ctrl.target.copy(target);ctrl.update()
  }
 }
 function heading(i:number,outside=false,town=false){
  current=i;city=outside;street=town
  el('landmarkName').textContent=city?(freeLabel|| (street?'钟楼 · 西街':'泉州街巷')):sites[i].name
  el('locality').textContent=city?(freeDistrict||'自由航拍'):sites[i].district
  locations.forEach((b,j)=>b.setAttribute('aria-pressed',String(!city&&i===j)))
  el('toStreet').setAttribute('aria-pressed',String(street))
 }
 function open(i:number){
  active=ctrl.enabled=true
  freeLabel=freeDistrict=''
  el('aerial').hidden=false;el('hud').hidden=true
  heading(i)
  preset(0,false)
 }
 function openFree(x:number,z:number,name:string,district:string,radius=55,yaw=0){
  active=ctrl.enabled=true;city=true;street=false;freeLabel=name;freeDistrict=district
  freeRadius=radius;freeYaw=yaw;freeX=x;freeZ=z
  current=area.sites.reduce((best,p,i)=>hypot(p[0]-x,p[1]-z)<hypot(area.sites[best][0]-x,area.sites[best][1]-z)?i:best,0)
  el('aerial').hidden=false;el('hud').hidden=true
  heading(current,true,false)
  preset(0,false);cam.updateMatrixWorld()
 }
 function close(){
  stop();active=ctrl.enabled=false
  freeLabel=freeDistrict='';freeRadius=0;freeYaw=0;freeLevel=0
  el('aerial').hidden=true;el('hud').hidden=false
  cam.fov=60;cam.updateProjectionMatrix()
 }
 function step(dt:number,f:number,s:number,h:number,fast:number){
  if(f||s||h){
   stop()
   cam.getWorldDirection(forward);forward.y=0;forward.normalize()
   const speed=clamp(cam.position.distanceTo(ctrl.target)*.34,9,82)*(fast?3.3:1)
   motion.set(forward.x*f-forward.z*s,h,forward.z*f+forward.x*s).normalize().multiplyScalar(dt*speed)
   motion.y=clamp(motion.y,.75-cam.position.y,860-cam.position.y)
   cam.position.add(motion);ctrl.target.add(motion)
  }
  if(progress<1){
   const t=Math.min(1,dt*1.36/(1-progress))
   const s=1-(1-t)**3
   cam.position.lerp(camPos,s);ctrl.target.lerp(aim,s)
   progress=Math.min(1,progress+dt*1.36)
  }
  ctrl.target.y=clamp(ctrl.target.y,.42,680)
  ctrl.target.x=clamp(ctrl.target.x,bounds[0],bounds[2]);ctrl.target.z=clamp(ctrl.target.z,bounds[1],bounds[3])
  ctrl.update(dt)
  const {x,z}=ctrl.target
  const dist=(i:number)=>hypot(x-area.sites[i][0],z-area.sites[i][1])
  let next=current
  for(let i=0;i<4;i++)if(dist(i)+22<dist(next))next=i
  const outside=dist(next)>(next===3?555:394)
  const town=x>=-825&&x<=175&&z>=-540&&z<=460
  if(next!==current||city!==outside||town!==street)heading(next,outside,town)
  if(cam.position.y<.72){cam.position.y=.72;cam.lookAt(ctrl.target)}
  cam.updateMatrixWorld()
 }
 function readout(n:number){
  if(freeLabel)n=freeLevel
  if(n!==lastLevel){
   near.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.range)===n)))
   el('eyeLevel').setAttribute('aria-pressed',String(n===3))
   lastLevel=n
  }
  const num=Math.round(cam.position.y)
  if(num!==lastNum){el('heightValue').textContent=num+' m';lastNum=num}
 }
 near.forEach(b=>b.onclick=()=>preset(Number(b.dataset.range)))
 el('orbit').onclick=()=>{progress=1;rotate(!ctrl.autoRotate)}
 el('recenter').onclick=()=>preset(0)
 el('eyeLevel').onclick=()=>preset(3)
 return {open,openFree,close,step,readout,preset,stop,rotate,get current(){return current},get active(){return active},get city(){return city},get street(){return street},
  get target(){return ctrl.target},get spinning(){return ctrl.autoRotate}}
}
