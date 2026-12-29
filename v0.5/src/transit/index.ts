import type * as T from 'three'
import type {Pair} from '../geometry'
import type {POI} from '../explorerTypes'
import {expansionPlaces,landingFor} from '../expansion'
import {icon} from '../explorerIcons'
import {createBusPanel} from './panel'
import {createRideControls} from './rideControls'
import {busAudio} from './audio'
import {createBusRide,RideMaterials,type RideOptions} from './ride'
import {afterNextStop,alightAt,linesAt,stopNames,type Leg,type Trip} from './planner'
import {villageAccess} from './villageAccess'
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
 if(/梧林传统村落|福林村|东埔路口|崇武古城|石渔村|六胜塔|圣墓/.test(to))return 'old'
 if(line.service==='游戏快线'||line.service==='跨区客运'){
  if(segment.some(n=>/深沪|石井|崇武|小岞|洛伽寺|泉港|蟳埔/.test(n)))return 'coast'
  if(segment.some(n=>/罗东|乐峰|梅山|向阳|诗山|眉山|翔云|九都|虹山|罗溪/.test(n)))return 'hills'
  if(segment.some(n=>/霞美|丰州|洪濑|王宫/.test(n)))return 'river'
 }
 if(['溪美老街接驳','官桥镇区接驳','金淘镇区接驳','诗山镇区接驳'].includes(line.id))return 'old'
 if(['南安8路','柳城接驳','溪口接驳','东溪接驳','山美湖接驳','英溪接驳','兰溪接驳'].includes(line.id))return 'river'
 if(['南安181路','南安182路','南安130路','南安152路','南安107路'].includes(line.id))return 'hills'
 if(['738路','江崎接驳','芯谷接驳','奎霞接驳','海联接驳','西福接驳','南安101路'].includes(line.id))return 'coast'
 if(['K204路','南安161路','洪濑江滨接驳','金鸡接驳','仙河接驳'].includes(line.id))return 'river'
 if(['南安112路','南安122路','南安106路'].includes(line.id))return 'hills'
 if(line.id==='丰州古城接驳'||line.id==='水头接驳')return 'old'
 if(line.regions?.includes('南安')&&line.service==='游戏接驳')return line.id==='官桥接驳'?'old':line.id==='美林接驳'?'river':'hills'
 if(line.id==='南安7路'||line.id==='南安26路'&&segment.includes('南安北站')||line.id==='南安117路'&&segment.includes('天山村委会'))return 'hills'
 if(['南安4路','南安10路','南安11路'].includes(line.id))return 'river'
 if(line.id==='旅游7路')return segment.includes('闽台缘博物馆')?'lake':'hills'
 if(line.id==='南安117路支线'||line.id==='南安107路'||line.id==='南安126路'&&segment.some(n=>/杏莲|白云寺|梅陵|梅岭|下都/.test(n)))return 'hills'
 if(line.id==='晋江31路'&&segment.some(n=>/英林|龙西|东埔/.test(n)))return 'old'
 if(line.id==='石狮滨海1号'||line.id==='惠安221路'||line.id==='崇武古城专线'||
    line.id==='石狮7路'&&segment.some(n=>/石湖港|石渔村|蚶江|石农村/.test(n)))return 'coast'
 if(line.id==='K208路'&&segment.some(n=>/九日山|石砻|兰田村|康美|雪峰|洪濑/.test(n)))return 'hills'
 if(line.id==='南安13路'&&segment.some(n=>/蓝溪村|南安四中|东田|盖凤村|美洋村|山西村|桃园西/.test(n)))return 'hills'
 if(line.service==='城乡客运'&&(line.id!=='南安翔云班线'||segment.some(n=>/翔云|翔山|良山村/.test(n))))return 'hills'
 if(line.id==='南安117路'&&segment.some(n=>/仑苍大桥|园美村|大宇村|丰富村|观音村|眉山乡/.test(n)))return 'hills'
 if(segment.some(n=>/玉沙湾|八仙过海|浮山村口|龟山湾|锦尚镇|鸿山公交站|赤屿岭|东张村委会|鸠林南庄/.test(n)))return 'coast'
 if(line.id==='302路'||line.id==='南安152路'||line.id==='南安151路'&&segment.some(n=>/康美|雪峰|洪濑|洪梅|梅山/.test(n)))return 'hills'
 if(line.id==='27路'&&segment.includes('义全街西段')&&segment.includes('展览城')||
    line.id==='35路'&&segment.includes('海关大楼')&&segment.includes('华洲'))return 'river'
 if(segment.some(n=>/市井十洲城|东宏路公交首末站|净峰|小岞|衙口|文头悦海|埕边/.test(n)))return 'coast'
 if(line.regions){
  if(segment.includes('海星小区')&&segment.includes('上埔村'))return 'river'
  if(/蔡氏古民居|八卦街/.test(to))return 'old'
  if(segment.some(n=>/峰尾|泉金客运码头|古浮村|湿地公园/.test(n)))return 'coast'
  if(segment.some(n=>/罗溪|马甲|泉州仙公山|金淘|蓬华|华美村|诗山|省新|凤山寺|叶飞故居|紫山大桥|驿坂|涂岭/.test(n)))return 'hills'
  if(segment.some(n=>/崇武|山霞|洛伽寺|永宁|泉港|百崎|海丝公园|海丝生态公园|海星小区/.test(n)))return 'coast'
  if(segment.includes('洛阳桥（桥南）')&&segment.includes('洛阳三角牌')||
    line.id==='K201路'&&segment.includes('四黄')&&segment.includes('客运中心站南门'))return 'river'
  if(!['旅游4路','4路'].includes(line.id)||segment.some(n=>/四黄|霞美|成辉国际|东站|洛阳三角牌|华光学院|玉坂村口|洛阳镇政府/.test(n)))return 'city'
 }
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
 const materials=new RideMaterials()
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
  // Show the new boards and scenery before the approach and door sequences.
  const time=retarget&&old?Math.min(2.1,old.time):0
  const shot=createBusRide(opt,materials)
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
  o.arrive(door,stop,stop.name+'，到了'+(remainder.length?'　换乘 '+remainder[0].line.id:villageAccess.has(stop.name)?' · 按 Enter 查看村口步行路线':''))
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
  if(!j.off&&o.sound.enabled&&o.sound.context)j.off=busAudio(o.sound.context,sec,j.opt)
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
 function suspend(){
  if(!journey)return
  journey.off?.();journey.off=undefined
  journey.start=undefined
 }
 function dispose(){
  suspend()
  journey?.shot.dispose()
  journey=undefined
  materials.dispose()
 }
 function redraw(){
  if(journey)journey.shot.render(o.renderer,journey.time)
 }
 function releaseGPU(){
  journey?.shot.releaseGPU()
  materials.dispose()
 }
 return {open,frame,update,points,nearby,suspend,dispose,redraw,releaseGPU,get active(){return opened||!!journey},
  get state(){return structuredClone({platforms:o.platforms,opened,nearest:nearest()?.name,nearby:nearby()?.name,
   current:journey?.leg,status:journey?.status,destination:journey?.trip[0].to,scene:journey?.opt,
   time:journey?.time,transfer:remainder,sound:!!journey?.off})}}
}
