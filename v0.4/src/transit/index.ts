import type * as T from 'three'
import type {Pair} from '../geometry'
import type {POI} from '../explorerTypes'
import {expansionPlaces,landingFor} from '../expansion'
import {icon} from '../explorerIcons'
import {createBusPanel} from './panel'
import {createRideControls} from './rideControls'
import {busAudio} from './audio'
import {createBusRide,type RideOptions} from './ride'
import {afterNextStop,alightAt,linesAt,stopNames,type Leg,type Trip} from './planner'
import {nearby as stopHints} from './stationInfo'
import {viaPoints} from './shape'
import type {Platform} from './stations'
import './transit.css'

type Options={
 platforms:Platform[]
 renderer:T.WebGLRenderer
 sound:{unlock:()=>void;toggle:()=>boolean;enabled:boolean;context?:AudioContext}
 position:()=>{x:number;z:number;floor:number;walk:boolean;hour:number;rain:boolean}
 pause:()=>void
 leave:()=>void
 landing:(door:Pair)=>Pair|undefined
 arrive:(door:Pair,stop:Platform,info:string)=>void
 navigate:(stop:POI)=>void
 locate:(stop:string)=>void
 notify:(msg:string)=>void
}

function scenery({from,to,line,via}:Leg):RideOptions['area']{
 const segment=[from,...via,to]
 if(segment.includes('义全街西段')&&segment.includes('华洲')||segment.includes('安平桥公园'))return 'river'
 if(line.service==='古城小白')return 'old'
 if(line.service==='旅游专线'||line.id==='深沪接驳')return 'coast'
 for(const name of [to,from]){
  if(/洛阳桥|真武庙|蟳埔|东海滨城|泉州师院|深沪|东石|金井|福州大学晋江/.test(name))return 'coast'
  if(/西湖公园|闽台缘|泉州博物馆|清源|普明村|紫帽山|灵源山/.test(name))return 'lake'
 }
 if(/五店市|草庵|金交椅山|源和堂/.test(to))return 'old'
 if(line.id==='203路'||line.id==='K607路'||line.id.startsWith('晋江')||/华侨大学|华侨历史|世界城|铁路泉州站|浦西|客运中心站|丰泽|池店|机场|晋江|福埔|拥军路口/.test(to))return 'city'
 return 'old'
}

export function createTransit(o:Options){
 const trigger=document.createElement('button')
 trigger.id='busNearby';trigger.hidden=true
 trigger.innerHTML=icon('bus')+'<span><small></small><strong></strong></span><kbd>Enter</kbd>'
 document.getElementById('hud')!.append(trigger)
 let opened=false,remainder:Trip=[],previous='',variant=0
 type Journey={
  trip:Trip;leg:Leg;local:boolean;door:Pair;stop:Platform;opt:RideOptions
  shot:ReturnType<typeof createBusRide>;time:number;start?:number;off?:()=>void
  status:'moving'|'choosing'|'stopped'
 }
 let journey:Journey|undefined
 const controls=createRideControls({pause,resume,select,next,finish,skip,toggle})
 const distanceSq=(p:Platform,{x,z}:{x:number;z:number})=>(p.x-x)**2+(p.z-z)**2
 const byName=new Map(stopNames.map(n=>[n,o.platforms.filter(p=>p.name===n)]))
 // Use the nearest actual boarding point for both map and trip searches.
 const terms=new Map(stopNames.map(n=>[n,stopHints[n]??'']))
 for(const place of expansionPlaces){
  const {x,z}=landingFor(place.id)??place
  let best:Platform|undefined,min=Infinity
  for(const p of o.platforms){
   const d=Math.hypot(p.door[0]-x,p.door[1]-z)
   if(d<min){min=d;best=p}
  }
  if(best&&min<=800)terms.set(best.name,[terms.get(best.name),place.name,place.town,place.district].join(' '))
 }
 function nearest(candidates=o.platforms,player=o.position()){
  let best:Platform|undefined,min=Infinity
  for(const p of candidates){
   const d=distanceSq(p,player)
   if(d<min){min=d;best=p}
  }
  return best
 }
 function nearby(){
  const p=o.position(),stop=nearest(o.platforms,p)
  return stop&&distanceSq(stop,p)<=7.5**2&&Math.abs(p.floor-stop.y)<1.8?stop:undefined
 }
 function asPoint(p:Platform):POI{
  const routes=linesAt(p.name).map(l=>l.id),hint=stopHints[p.name]
  return {id:'bus:'+p.name,name:p.name,kind:'street',category:'公交站',district:'',town:routes.join(' · '),
   x:p.x,z:p.z,door:p.door,searchTerms:terms.get(p.name),description:(hint?'附近 · '+hint+'。':'')+'到站步行后按 Enter 选择目的地。'+(routes.length>1?'本站可以换乘。':'')}
 }
 const points=stopNames.flatMap(name=>{
  const p=nearest(byName.get(name))
  return p?[asPoint(p)]:[]
 })
 function chooseArrival(leg:Leg){
  // Pick the arrival curb facing along the final leg when both exist.
  const before=nearest(byName.get(leg.via.at(-1)??leg.from))
  const last=viaPoints(leg.via.at(-1)??leg.from,leg.to).at(-1)??(before?[before.x,before.z]:undefined)
  const score=(p:Platform)=>last?Math.cos(p.heading-Math.atan2(p.z-last[1],p.x-last[0])):0
  for(const p of [...(byName.get(leg.to)??[])].sort((a,b)=>score(b)-score(a))){
   const door=o.landing(p.door)
   if(door&&Math.hypot(p.x-door[0],p.z-door[1])<6)return {door,stop:p}
  }
 }
 function close(){
  panel.close();opened=false;o.leave()
 }
 function open(focus?:string){
  if(journey||opened)return
  const stop=nearby(),station=o.position().walk?stop?.name:undefined
  o.pause();o.sound.unlock()
  opened=true
  panel.open({station,focus,nearest:nearest()?.name,transfer:station&&(!focus||focus===station)?remainder:undefined})
 }
 // trip holds the through itinerary. The filmed leg can end earlier when
 // stopping at each station. No player movement occurs until actual alighting.
 function begin(trip:Trip,each:boolean,retarget=false){
  const planned=trip[0],local=each&&planned.via.length>0
  const leg=local?alightAt(trip,0,planned.via[0])[0]:planned
  const target=chooseArrival(leg)
  if(!target){o.notify('目的站没有安全的下车位置');return false}
  const {line,from,to}=leg,p=o.position(),old=journey
  const opt:RideOptions={line:line.id,color:line.color,retro:line.retro,area:scenery(leg),from,to,
   variant:retarget&&old?old.opt.variant:variant++%3,
   night:p.hour>=19||p.hour<6,sunset:p.hour>=17.6&&p.hour<19,rain:p.rain}
  // A new destination needs matching boards, scenery, door, and speech.
  // Leave enough time for even the longest recorded station name.
  const time=retarget&&old?Math.min(2.1,old.time):0
  const shot=createBusRide(opt)
  if(old){old.off?.();old.shot.dispose()}
  else{close();o.pause()}
  journey={trip,leg,local,...target,opt,shot,time,status:'moving'}
  controls.start(planned,leg,local,o.sound.enabled)
  return true
 }
 function play(trip:Trip,local:boolean){
  if(!o.position().walk||!trip[0]||nearby()?.name!==trip[0].from){close();o.notify('请步行至站牌旁再乘车');return}
  o.sound.unlock()
  if(!begin(trip,local))close()
 }
 function finish(){
  if(!journey)return
  const {trip,local,stop,door,shot,off}=journey
  journey=undefined;off?.();shot.dispose()
  controls.hide()
  o.leave()
  remainder=local?[]:trip.slice(1);previous=''
  o.arrive(door,stop,stop.name+'，到了'+(remainder.length?'　换乘 '+remainder[0].line.id:''))
 }
 function pause(){
  if(!journey)return
  journey.status='choosing'
  journey.off?.();journey.off=undefined
 }
 function resume(){
  if(!journey)return
  journey.status='moving';journey.start=undefined
 }
 function select(name:string){
  const j=journey
  if(!j||j.status!=='choosing')return
  const short=alightAt(j.trip,0,name)
  if(short===j.trip||!begin(short,false,true))resume()
 }
 function next(express:boolean){
  const j=journey
  if(!j||j.status!=='stopped')return
  if(!begin(afterNextStop(j.trip),!express))finish()
 }
 function skip(){
  const j=journey
  if(!j||j.status!=='moving')return
  if(!j.local){finish();return}
  j.off?.();j.off=undefined
  j.status='stopped';j.time=6.62
  o.renderer.info.reset()
  j.shot.render(o.renderer,j.time)
  controls.draw(j.time,'已停靠 · '+j.leg.to)
  controls.hold(j.trip[0])
 }
 function toggle(){
  if(!journey)return
  o.sound.toggle();journey.off?.();journey.off=undefined;controls.showSound(o.sound.enabled)
 }
 function frame(now:number){
  const j=journey
  if(!j)return opened
  if(j.status!=='moving')return true
  j.start??=now-j.time*1000
  const sec=j.time=Math.max(0,(now-j.start)/1000)
  if(j.local&&sec>=6.62){skip();return true}
  if(sec>=7){finish();return false}
  const {trip,shot,leg}=j
  if(!j.off&&o.sound.enabled&&o.sound.context)j.off=busAudio(o.sound.context,leg.to,sec,j.opt)
  o.renderer.info.reset()
  shot.render(o.renderer,sec)
  const label=j.local?'逐站停靠 · '+(sec<5.65?'下一站 ':'已到 ')+leg.to:
   sec<1.25?'开往'+leg.towards:sec<4.6?
    (leg.via.length?'途经 '+leg.via.length+' 站 · 可中途下车':'下一站 '+leg.to)
    :sec<5.65?'即将到站':trip.length>1?'请换乘 '+trip[1].line.id:'已到站 · 请下车'
  controls.draw(sec,label)
  return true
 }
 function update(hidden:boolean){
  if(hidden){trigger.hidden=true;return}
  const stop=nearby()
  if(remainder.length&&stop?.name!==remainder[0].from)remainder=[]
  trigger.hidden=!stop
  if(trigger.hidden||!stop)return
  const walk=o.position().walk,change=remainder[0]
  const services=linesAt(stop.name)
  const label=services.slice(0,3).map(l=>l.id).join(' / ')+(services.length>3?' 等 '+services.length+' 条':'')
  const detail=!walk?'下车后可乘公交':change?'换乘 '+change.line.id+' · 去'+remainder.at(-1)!.to:'乘坐公交 · '+label
  if(previous!==stop.name+detail){
   const point=points.find(p=>p.name===stop.name)
   if(point)Object.assign(point,asPoint(stop))
   previous=stop.name+detail
   trigger.querySelector('strong')!.textContent=stop.name
   trigger.querySelector('small')!.textContent=detail
   trigger.querySelector('kbd')!.textContent=walk?'Enter':'E'
  }
 }
 const panel=createBusPanel({ride:play,close,terms,
  locate:name=>{close();o.locate(name)},
  navigate:name=>{
   const stop=nearest(byName.get(name))
   close();if(stop)o.navigate(asPoint(stop))
  }
 })
 trigger.onclick=()=>o.position().walk?open():o.notify('请按 E 下车，站稳后按 Enter')
 window.addEventListener('keydown',e=>{
  if(!opened&&!journey)return
  e.stopImmediatePropagation()
  if(opened)panel.key(e)
  else controls.key(e)
 },true)
 return {open,frame,update,points,nearby,get active(){return opened||!!journey},
  get state(){return structuredClone({platforms:o.platforms,opened,nearest:nearest()?.name,nearby:nearby()?.name,
   current:journey?.leg,status:journey?.status,destination:journey?.trip[0].to,scene:journey?.opt,
   time:journey?.time,transfer:remainder,sound:!!journey?.off})}}
}
