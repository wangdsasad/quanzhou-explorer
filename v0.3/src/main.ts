import {rain} from './rain'
import {planner,directions,along} from './navigation'
import {FollowCamera} from './follow'
import {viewPass} from './grade'
import * as T from 'three'
import {Region,Bounds,Pair,clamp,min,max,abs,hypot,atan2,PI,sin,cos} from './geometry'
import {prepareArt} from './art'
import {city} from './city'
import {monastery,clockTower} from './landmarks'
import {protagonist,scooter,traveler,streetLife,letterBox} from './actors'
import {wardrobe} from './wardrobe'
import {cast} from './costumes'
import {sky} from './sky'
import {drawMaps,places,stops,destinations} from './map'
import type {Area} from './area'
import {sites,views,regionWorld} from './views'
import {atlas} from './atlas'
import {rideStreet} from './rideStreet'
import {rideOld} from './rideOld'
import {rideNorth} from './rideNorth'
import {Cycling,metres} from './ridePath'
import {rideGuide,trail} from './rideGuide'
import {busStops} from './rideStops'
import {expansionPlaces,landingFor,mergeExpansionBase,expansionBase,placeSurface,legacySources,type ExpansionPlace,type Evidence,type LegacySourceRecord} from './expansion'
const $=<A extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as A
const world=$<HTMLCanvasElement>('world'),panel=$<HTMLDialogElement>('panel')
const angle=(a:number)=>atan2(sin(a),cos(a))
const mixAngle=(a:number,b:number,t:number)=>a+angle(b-a)*t
const keys=new Set<string>()
const held=(...names:string[])=>Number(names.some(n=>keys.has(n)))
const set=(id:string,text:string)=>{if($(id).textContent!==text)$(id).textContent=text}
let noticeTimer=0
function notify(msg:string){
 set('notice',msg);$('notice').style.opacity='1'
 clearTimeout(noticeTimer);noticeTimer=window.setTimeout(()=>$('notice').style.opacity='0',2300)
}
function shortcuts(items:string[][]){return items.map(([k,v])=>'<span><kbd>'+k+'</kbd>'+v+'</span>').join('')}
const info=[['W A S D','移动'],['Shift','奔跑'],['空格','跳跃'],['E','骑车 / 下车'],['拖动','环顾'],['滚轮','拉近 / 拉远'],['W / S','加速 / 刹车倒车'],['A / D','转向'],['F','沿西街巡航'],['空格','手刹'],['M','地图 / 快速前往'],['N','切换时段'],['P','拍照 / 退出拍照'],['R','复位到钟楼'],['H','打开操作指南'],['V','隐藏 / 恢复界面'],['B','切换晴雨'],['Esc','关闭面板'],['Q / E','拍照时升降'],['Enter','拍照时保存'],['双击','镜头回正'],['C','选择角色']]
$('keys').innerHTML=shortcuts([...info,['G','航拍 / 落地'],['1 / 2 / 3','航拍近、中、远景']])
function hints(ride:boolean){
 const tips=$('tips')
 tips.innerHTML=shortcuts(ride?[['W S','加减速'],['A D','转向'],['空格','手刹']]:[info[0],info[1],info[2]])
 for(const animation of tips.getAnimations()){animation.currentTime=0;animation.play()}
}
async function start(){
 const embedded=document.getElementById('district')?.textContent
 const data:Region=embedded?JSON.parse(embedded):await (await fetch('/west.json')).json()
 const payload=document.getElementById('area')?.textContent
 const baseArea:Area=payload?JSON.parse(payload):await (await fetch('/region.json')).json()
 const area=mergeExpansionBase(baseArea)
 const mapExport={original:baseArea,increment:expansionBase??null,places:expansionPlaces,attribution:expansionBase?.credit||'© OpenStreetMap contributors · ODbL 1.0'}
 const regionLink=$<HTMLAnchorElement>('regionLink');regionLink.href=URL.createObjectURL(new Blob([JSON.stringify(mapExport)],{type:'application/json'}))
 const incrementLink=$<HTMLAnchorElement>('incrementLink')
 if(expansionBase)incrementLink.href=URL.createObjectURL(new Blob([JSON.stringify(expansionBase)],{type:'application/json'}))
 else incrementLink.hidden=true
 if(embedded)$<HTMLAnchorElement>('dataLink').href=URL.createObjectURL(new Blob([embedded],{type:'application/json'}))
 const renderer=new T.WebGLRenderer({canvas:world,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.075,550)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(min(devicePixelRatio,1.5,Math.sqrt(3000000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
 }
 const weather=rain(scene,data),draw=viewPass(renderer,scene,cam,weather)
 resize();addEventListener('resize',resize)
 await prepareArt()
 const quarter=new T.Scene()
 scene.add(quarter)
 const walls=new Bounds(),stream=city(quarter,data,walls),clock=clockTower(quarter,walls),temple=monastery(quarter,data,walls)
 const daylight=sky(scene,cam),map=drawMaps(data)
 const region=regionWorld(scene,walls,baseArea),air=views(cam,world,baseArea)
 const sections=[rideStreet(data,area,walls,scene),rideOld(data,area,walls,scene),rideNorth(data,area,walls,scene),busStops(scene,walls)]
 const trip=new Cycling(area.sites[0],walls,region.floor)
 const travelMap=rideGuide(trip,area,data),paintRoute=trail(scene,trip,region.floor)
 const follow=new FollowCamera(cam,walls,region.cameraWall)
 let selectedPlace:ExpansionPlace|undefined
 const plans=atlas(area,data,i=>{
  if(i<4)flyTo(i)
  else if(i===4)toTown(0)
  else if(i===5)toTown(3)
  else {const place=expansionPlaces[i-6];if(place)flyPlace(place)}
 },expansionPlaces,expansionBase?.boundaries?.filter(boundary=>['丰泽区','鲤城区','晋江市'].includes(boundary.name)),expansionBase?.shorelines)
 let look=0,player=protagonist()
 const players=[player]
 const bike=scooter(0x68a89e),recipient=traveler(0xb95539,false,0xecc17a,2)
 letterBox(quarter,walls)
 const life=streetLife(quarter,data,walls,bike)
 recipient.root.position.set(-560.1,0,-97);recipient.root.rotation.y=-.48
 scene.add(player.root,bike,recipient.root)
 const uplight=new T.PointLight(0xffbf64,0,17,1.7)
 uplight.position.set(6.1,6.5,3.2);scene.add(uplight)
 walls.add(-560.1,-97,.43,.38,-.48,1.73)
 const arrows=directions(scene)
 const [left,north,right,south]=data.limits
 const pos={x:0,z:0},free=new T.Vector3(),dir=new T.Vector3()
 const inTown=()=>pos.x>=left&&pos.x<=right&&pos.z>=north&&pos.z<=south
 let floor=0
 let yaw=0,pitch=.065,heading=0,stage=0,hour=15.64,time=0,step=0,phase=0,jump=0,vy=0,ride=false,speed=0,drag=false,photo=false,cruise=0,lastDrag=-100
 let oldYaw=0,borderTime=-5,lean=0,turnOff=Infinity
 const west=data.roads.find(v=>v.id==='166164157')!.p
 const track:[[number,number],...[number,number][]]=[[24,8.4],[15,6.9],[6,5.1],[1,4.3],[-3,3.24],[-6,1.82],...west]
 const plan=planner(data,walls,track)
 let manual=-1,tracking=true,route:{path:Pair[],distance:number}={path:[],distance:0}
 let hudTime=-1,wet=false
 const target=()=>trip.active||!inTown()?undefined:manual>=0?destinations[manual]:tracking?stops[stage]:undefined
 const label=()=>manual>=0?places[manual][0]:stage?'开元寺山门':'西街茶铺'
 const navigate=()=>{route=inTown()?plan([pos.x,pos.z],target()):{path:[],distance:0}}
 function routeZ(x:number){
  const j=max(1,track.findIndex(([u])=>u<=x))
  if(x<track.at(-1)![0])return track.at(-1)![1]
  const [a,b]=track[j-1],[c,d]=track[j]
  return b+(x-a)*(d-b)/(c-a)
 }
 function clearBike(x:number,z:number,a:number){
  return [-.56,0,.56].every(d=>!walls.obstructed(x+d*sin(a),z+d*cos(a),0,.34)&&region.floor(x+d*sin(a),z+d*cos(a))!==null)
 }
 function spawn(i=0,landmark=-1,landing?:{x:number,z:number,a:number}){
  const [,u,v,b]=places[i]
  const {x,z,a}=landing??(landmark<0?{x:u,z:v,a:b}:region.spawn(landmark))
  floor=region.floor(x,z)??0
  pos.x=x;pos.z=z;yaw=heading=a;follow.reset()
  speed=jump=vy=cruise=step=phase=lean=0;ride=false;lastDrag=-100;hints(false)
  hudTime=-1;drag=false;$('notice').style.opacity='0'
  bike.visible=false
  for(const offset of [1.47,-1.47,2.1,-2.1]){
   const u=x-cos(a)*offset,v=z+sin(a)*offset
   if(clearBike(u,v,a+.88)){
    bike.position.set(u,(region.floor(u,v)??floor)+.009,v);bike.rotation.set(0,a+.88,0,'YXZ');bike.visible=true
    break
   }
  }
  keys.clear()
 }
 const previewCast=location.hash==='#characters'||document.body.hasAttribute('data-cast')
 spawn(previewCast?1:0)
 let rideHintTime=-8,blockedTime=0
 function setRidingUI(){
  $('hud').classList.toggle('cycling',trip.active)
  $('rideNav').hidden=$('rideConsole').hidden=!trip.active
  $('fromClock').hidden=true
  $('locate').title=trip.active?'骑行路线 (M)':'查看地图 (M)'
  $('locate').setAttribute('aria-label',trip.active?'骑行小地图':'打开小地图')
  $('guide').hidden=true;arrows([],0,false);hudTime=-1
  if(trip.active)$('tips').innerHTML=shortcuts([['W','前进'],['A D','转向'],['空格','刹车']])
  else hints(ride)
 }
 function endRide(){
  if(cruise===2){cruise=0;speed=0}
  trip.clear();setRidingUI()
 }
 function beginRide(){
  if(panel.open)panel.close()
  keys.clear();drag=false;manual=-1;cruise=0
  trip.start(pos.x,pos.z)
  if(!ride)toggleRide()
  setRidingUI()
 }
 function action(){
  if(trip.arrived){endRide();return}
  auto()
 }
 $('rideAction').onclick=action
 $('mount').onclick=toggleRide
 $('fromClock').onclick=beginRide
 $('rideStop').onclick=endRide
 $('rideCancel').onclick=()=>{panel.close();endRide()}
 $('rideGo').onclick=()=>{
  if(trip.active){panel.close();action();return}
  beginRide()
 }
 $('rideOverview').onclick=()=>open('route')
 function cleanup(){
  if(panel.open)panel.close()
  if(photo)togglePhoto()
  if(trip.active)endRide()
  keys.clear();drag=false;manual=-1;cruise=speed=0
  document.body.classList.remove('clean')
  $('notice').style.opacity='0'
 }
 function flyTo(i:number){
  cleanup();selectedPlace=undefined;air.open(i)
  player.root.visible=bike.visible=false;recipient.root.visible=false
  if(hour<7||hour>17.5)hour=14
 }
 function toTown(i=0){
  cleanup();selectedPlace=undefined;air.close();spawn(i);recipient.root.visible=true
 }
 function landAt(i:number){
  cleanup();selectedPlace=undefined;air.close();spawn(0,i);recipient.root.visible=true
  notify('已到达 · '+sites[i].short+'　按 G 返回航拍')
 }
 function flyPlace(place:ExpansionPlace){
  cleanup();selectedPlace=place;air.openFree(place.x,place.z,place.name,`${place.district} · ${place.town}`,place.radius,place.yaw)
  player.root.visible=bike.visible=false;recipient.root.visible=false
  if(hour<7||hour>17.5)hour=14
 }
 function walkToPlace(place:ExpansionPlace){
  const preferred=landingFor(place.id)
  if(!preferred){notify('这个地点还没有可验证的落地点');return}
  const candidates=[preferred]
  for(let radius=3;radius<=96;radius+=3)for(let j=0;j<16;j++){
   const a=j*PI/8;candidates.push({x:preferred.x+radius*sin(a),z:preferred.z+radius*cos(a),a:preferred.a})
  }
  const landing=candidates.find(p=>region.floor(p.x,p.z)!==null&&!walls.obstructed(p.x,p.z,0,.65))
  if(!landing){notify('附近没有可落脚的地面，请先查看航拍');return}
  cleanup();selectedPlace=place;air.close();spawn(0,-1,landing);recipient.root.visible=false
  notify('已到达 · '+place.name)
 }
 const areaLabel=(x:number,z:number,oldTown:boolean)=>{
  if(oldTown)return '鲤城'
  let closest:ExpansionPlace|undefined,distance=Infinity
  for(const place of expansionPlaces){const d=hypot(x-place.x,z-place.z);if(d<distance){distance=d;closest=place}}
  if(closest&&distance<Math.max(160,closest.radius*3)){
   const district=closest.district.replace(/区$/,'').replace(/市$/,'')
   const town=closest.town==='晋江经济开发区（五里园，跨镇片区）'?'五里园':closest.town.replace(/(?:街道|镇|乡)$/,'')
   return `${district} · ${town}`
  }
  const [bridgeX,bridgeZ]=area.sites[3]
  if(hypot(x-bridgeX,z-bridgeZ)<900)return '洛阳江'
  return '泉州'
 }
 function landCamera(){
  if(!air.city){landAt(air.current);return}
  const p=air.target
  if(selectedPlace&&hypot(p.x-selectedPlace.x,p.z-selectedPlace.z)<=Math.max(180,selectedPlace.radius*7)){
   walkToPlace(selectedPlace);return
  }
  const a=atan2(p.x-cam.position.x,p.z-cam.position.z)
  for(let r=0;r<90;r+=2)for(let j=0;j<16;j++){
   const x=p.x+r*sin(j*PI/8),z=p.z+r*cos(j*PI/8)
   if(region.floor(x,z)===null||walls.obstructed(x,z,0,.65))continue
   cleanup();air.close();spawn(0,-1,{x,z,a});recipient.root.visible=true
   notify('已落地　按 G 返回航拍');return
  }
  notify('此处没有可落脚的地面，请移至附近街道')
 }
 const flyNearby=()=>{
  if(inTown()){flyTo(0);return}
  let closest:ExpansionPlace|undefined,distance=Infinity
  for(const place of expansionPlaces){const d=hypot(pos.x-place.x,pos.z-place.z);if(d<distance){distance=d;closest=place}}
  const place=selectedPlace&&hypot(pos.x-selectedPlace.x,pos.z-selectedPlace.z)<Math.max(200,selectedPlace.radius*8)?selectedPlace:
    closest&&distance<1800?closest:undefined
  cleanup()
  air.openFree(pos.x,pos.z,place?.name??locationName(),place?`${place.district} · ${place.town}`:'自由航拍',place?.radius??100,place?.yaw??yaw)
  player.root.visible=bike.visible=recipient.root.visible=false
 }
 $('skyView').onclick=flyNearby
 $('allPlaces').onclick=()=>open('city')
 $('land').onclick=landCamera
 $('toStreet').onclick=()=>toTown()
 $('airPhoto').onclick=shoot
 document.querySelectorAll<HTMLButtonElement>('#stops [data-site]').forEach(b=>b.onclick=()=>flyTo(Number(b.dataset.site)))
 if(matchMedia('(pointer:coarse)').matches)set('airTips','单指旋转　双指缩放或平移　双击复位')
 const hashes=['#mintai','#museum','#pavilion','#luoyang']
 const initial=hashes.indexOf(location.hash)
 if(!previewCast){
  if(initial>=0)flyTo(initial)
  else if(location.hash==='#ride'||document.body.dataset.start==='ride'&&location.hash!=='#west')beginRide()
 }
 const closet=wardrobe(id=>{
  if(id===look)return
  scene.remove(player.root)
  player=players[id]??=protagonist(id)
  scene.add(player.root);look=id
  notify('现在是'+cast[id].name+' · '+cast[id].role)
 })
 function choosePlayer(){
  keys.clear();drag=false
  closet.open(look)
 }
 $('cast').onclick=choosePlayer
 const locationName=()=>{
  const {x,z}=pos
  if(trip.active&&trip.away<49)return trip.street
  if(z< -23&&z> -2480&&x> -300&&x<310){
   const p=trip.way.nearest(x,z)
   if(p.d<24)return p.at<trip.cues[1].at?'中山北路':p.at<trip.cues[2].at?'北门街':p.at<trip.cues[3].at?'朝天门环岛':p.at<trip.cues[5].at?'泉山路':p.at<trip.cues[6].at?'北清东路':'馆前广场'
  }
  if(!inTown()){
   let closest:ExpansionPlace|undefined,distance=Infinity
   for(const place of expansionPlaces){const d=hypot(x-place.x,z-place.z);if(d<distance){distance=d;closest=place}}
   if(closest&&distance<Math.max(90,closest.radius*5))return closest.name
   if(closest&&distance<1500)return closest.town
   const i=region.nearest(x,z)
   if(region.distance(i,x,z)<(i===3?540:223))return sites[i].short
   if(x> -1180&&x<140&&z< -1360&&z> -2460)return '西湖公园'
   const [bridgeX,bridgeZ]=area.sites[3]
   return hypot(x-bridgeX,z-bridgeZ)<900?'洛阳江畔':'泉州街巷'
  }
  if(hypot(x+562,z+94)<17)return '开元寺 · 山门'
  if(hypot(x,z)<29)return '泉州钟楼'
  if(z<routeZ(x)-10&&hypot(x+471,z+125)<64)return '镇国塔 · 东塔'
  if(z<routeZ(x)-10&&hypot(x+679,z+157)<66)return '仁寿塔 · 西塔'
  if(hypot(x+229,z+102)<20)return '小西埕'
  if(x<-426&&x>-704&&z<routeZ(x)-6&&z>-310)return '开元寺'
  if(x<0&&abs(z-routeZ(x))<9)return '西街'
  let nearest=13,name='鲤城古巷'
  for(const r of data.roads)if(r.n)for(let j=1;j<r.p.length;j++){
   const [u,v]=r.p[j-1],[a,b]=r.p[j]
   const dot=clamp(((x-u)*(a-u)+(z-v)*(b-v))/((a-u)**2+(b-v)**2),0,1)
   const d=hypot(x-u-dot*(a-u),z-v-dot*(b-v))
   if(d<nearest){nearest=d;name=r.n}
  }
  return name
 }
 function toggleRide(){
  if(jump>0)return
  if(!ride){
   if(!clearBike(pos.x,pos.z,yaw)){notify('这里太窄，往路中间走两步再骑车');return}
   heading=yaw;speed=0;ride=true;bike.visible=true

  }else{
   for(const a of [-PI/2,PI/2,PI,0,-2.25,2.25]){
    const r=a===PI||!a?1.42:1.08
    const x=pos.x+sin(heading+a)*r,z=pos.z+cos(heading+a)*r
    const y=region.floor(x,z)
    if(y!==null&&abs(y-floor)<.55&&!walls.obstructed(x,z,0,.36)){
     lean=0;bike.position.set(pos.x,floor+.009,pos.z);bike.rotation.set(0,heading,0,'YXZ')
     pos.x=x;pos.z=z;floor=y;ride=false;cruise=speed=0;step=0;break
    }
   }
   if(ride){notify('请在宽一点的地方下车');return}
  }
  hints(ride)
 }
 const atGate=()=>hypot(pos.x+562,pos.z+96.5)<12&&abs(pos.x+562)<7
 const canCruise=()=>pos.x<=24&&pos.x>=-719&&(abs(pos.z-routeZ(pos.x))<=5.2||atGate())
 function auto(){
  if(cruise){cruise=0;notify('已退出巡航');return}
  if(trip.active){
   if(trip.arrived){notify('已抵达闽台缘博物馆');return}
   trip.locate(pos.x,pos.z,true)
   if(!trip.join&&trip.away>5.5){notify('请先靠近地图上的骑行路线');return}
   if(!ride)toggleRide()
   if(!ride)return
   cruise=2;blockedTime=0;keys.clear();lastDrag=-100;notify('开始巡航　转向或刹车可接管')
   return
  }
  if(!canCruise()){notify('回到西街主路上即可巡航');return}
  turnOff=Infinity
  if(manual===2||manual>=4){
   navigate()
   const off=route.path.findIndex(([x,z])=>abs(z-routeZ(x))>4.6)
   if(off<1||abs(route.path[off-1][0]-pos.x)<3){
    notify('请沿路标前往，西街巡航只走主街');return
   }
   turnOff=route.path[off-1][0]
  }
  if(!ride)toggleRide()
  if(!ride)return
  cruise=sin(heading)>0||stage===2&&abs(pos.x+562)<14&&abs(sin(heading))<.3?1:-1
  if(pos.x<-708)cruise=1
  if(pos.x>10)cruise=-1
  if(atGate()&&stage===2)cruise=1
  if(manual>=0)cruise=(Number.isFinite(turnOff)?turnOff:destinations[manual][0])>pos.x?1:-1
  if(manual===-1&&tracking&&stage===0&&pos.x< -142)cruise=1
  notify(cruise===1?'沿西街返回钟楼':'沿西街向西骑行')
 }
 function open(kind:string){
  const help=kind==='help',cycling=kind==='route'||trip.active&&['map','mission','locate'].includes(kind)
  const regional=!cycling&&(kind==='city'||!help&&kind!=='town'&&(air.active||!inTown()))
  keys.clear();drag=false
  $('instructions').hidden=!help;$('atlas').hidden=help||regional||cycling;$('cityAtlas').hidden=!regional
  $('cyclingPlan').hidden=!cycling
  $('rideTab').setAttribute('aria-pressed',String(cycling))
  $('helpTab').setAttribute('aria-pressed',String(help))
  $('atlasTab').setAttribute('aria-pressed',String(!help&&!regional&&!cycling))
  $('cityTab').setAttribute('aria-pressed',String(regional))
  if(cycling){
   travelMap.overview(pos.x,pos.z,yaw)
   const close=trip.way.nearest(pos.x,pos.z).d<95&&!air.active
   $('rideCancel').hidden=!trip.active||trip.arrived
   $('rideGo').hidden=!trip.active&&!close
   set('rideGo',trip.arrived?'完成骑行':trip.active?cruise===2?'暂停巡航':'沿线自动巡航':'从当前位置导航')
   set('rideExplanation',trip.arrived?'已到馆前广场。可以下车步行，或按 G 航拍博物馆。':trip.active||close?
    '沿绿色箭头骑行，按 F 开关巡航。转向和刹车可随时接管。':'到钟楼或沿线道路后即可从当前位置开始骑行。')
  }else if(regional){
   const i=selectedPlace?6+expansionPlaces.indexOf(selectedPlace):air.active?air.current:inTown()?4:region.nearest(pos.x,pos.z)
   const p=air.active?air.target:pos
   plans.draw(p.x,p.z,air.active&&!selectedPlace&&i<4?area.sites[i][2]+PI:yaw,i)
   Array.from($('cityGo').children).forEach(r=>{
    const index=Number((r as HTMLElement).dataset.mapIndex)
    r.firstElementChild?.setAttribute('aria-pressed',String(index===i))
   })
  }else if(!help){
   navigate()
   const away=air.active||!inTown()||trip.active
   map(away?0:pos.x,away?0:pos.z,yaw,stage,true,away?[]:route.path,away?null:target()||null)
   $('track').hidden=away
   $('legend').hidden=away
   set('routeName',target()?label()+(route.distance?' · '+Math.round(route.distance)+' m':''):stage===2?'西街信使 · 已送达':'自由漫游')
   set('track',manual>=0?'结束地点导航':stage===2?'再送一封家书':tracking?'隐藏送信路线':'继续跟随家书路线')
   if(away)set('routeName','点地名返回古城后可沿街导航')
   Array.from($('go').children).forEach((r,i)=>{
    r.lastElementChild!.setAttribute('aria-pressed',String(manual===i))
    ;(r.lastElementChild as HTMLElement).hidden=away
   })
  }
  if(!panel.open)panel.showModal()
 }
 places.forEach(([title],i)=>{
  const row=document.createElement('div'),b=document.createElement('button'),n=document.createElement('button')
  b.textContent=title;b.setAttribute('aria-label',title);b.dataset.order='0'+(i+1);b.title='快速前往'+title
  b.onclick=()=>{toTown(i);notify('已到达 · '+title)}
  n.innerHTML='<svg><use href="#i-route"/></svg>';n.title='导航至'+title;n.setAttribute('aria-label',n.title)
  n.onclick=()=>{
   panel.close();manual=i;cruise=speed=0;hudTime=-1;notify('沿路前往 · '+title)
  }
  row.append(b,n);$('go').append(row)
 })
 $('track').onclick=()=>{
  if(manual>=0)manual=-1
  else if(stage===2){stage=0;tracking=true}
  else tracking=!tracking
  hudTime=-1;open('map')
 }
 $('close').onclick=()=>panel.close()
 const cityGo=$('cityGo'),placeSearch=$<HTMLInputElement>('placeSearch'),placeDetails=$('placeDetails')
 const evidenceNames={frame:'已看正片',preview:'已看预览',photo:'照片',map:'地图',text:'文字资料',lead:'线索'}
 function showSources(records:Array<{name:string,summary:string,sources:Evidence[]}>){
  $('placeSummary').textContent=records.length?records.map(record=>`${record.name} · ${record.summary}`).join('　'):'西街与中山路来源资料尚未载入'
  placeDetails.replaceChildren();placeDetails.hidden=false
  if(!records.length){const empty=document.createElement('span');empty.textContent='尚未登记可复核来源';placeDetails.append(empty);return}
  for(const record of records){
   const heading=document.createElement('strong');heading.className='placeDetailTitle';heading.textContent=record.name;placeDetails.append(heading)
   if(record.summary){const summary=document.createElement('div');summary.textContent=record.summary;placeDetails.append(summary)}
   if(!record.sources?.length){const empty=document.createElement('div');empty.textContent='尚未登记可复核来源';placeDetails.append(empty);continue}
   for(const source of record.sources){
    const line=document.createElement('div'),kind=document.createElement('span')
    kind.className='evidenceKind';kind.textContent=`${evidenceNames[source.kind]??source.kind} · ${source.title}${source.time?` · ${source.time}`:''}`
    line.append(kind)
    if(source.note){const note=document.createElement('div');note.textContent=source.note;line.append(note)}
    if(source.url){const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener';link.textContent='打开来源';line.append(link)}
    placeDetails.append(line)
   }
  }
 }
 function showPlaceSources(place:ExpansionPlace){showSources([{name:`${place.name} · ${place.district} · ${place.town}`,summary:place.summary||'',sources:place.sources||[]}])}
 function cityRow(title:string,index:number,view:()=>void,walk:(()=>void)|undefined,place?:ExpansionPlace,legacy?:LegacySourceRecord[]){
  const row=document.createElement('div'),button=document.createElement('button')
  row.dataset.mapIndex=String(index);row.dataset.search=[title,place?.district,place?.town,place?.summary,...(legacy??[]).flatMap(record=>[record.name,record.summary,...record.sources.map(source=>source.title)])].join(' ').toLowerCase()
  button.textContent=title;button.title=(place?'航拍 · ':'前往 · ')+title;button.dataset.mapIndex=String(index)
  button.onclick=view
  row.append(button)
  if(walk){const foot=document.createElement('button');foot.textContent='步行';foot.title='步行到'+title;foot.setAttribute('aria-label','步行 · '+title);foot.onclick=()=>{if(place)showPlaceSources(place);walk()};row.append(foot)}
  if(place){const evidence=document.createElement('button');evidence.textContent='来源';evidence.title='查看来源 · '+title;evidence.onclick=()=>showPlaceSources(place);row.append(evidence)}
  else if(legacy!==undefined){const evidence=document.createElement('button');evidence.textContent='来源';evidence.title='查看西街与中山路来源';evidence.onclick=()=>showSources(legacy);row.append(evidence)}
  else if(!walk){const inactive=document.createElement('button');inactive.textContent='—';inactive.disabled=true;row.append(inactive)}
  cityGo.append(row)
 }
 for(const [i,title] of [...sites.map(s=>s.short),'泉州钟楼 · 西街','开元寺'].entries()){
  cityRow(title,i,()=>i<4?flyTo(i):toTown(i===4?0:3),i<4?()=>landAt(i):undefined,undefined,i===4?legacySources:undefined)
 }
 expansionPlaces.forEach((place,i)=>cityRow(place.name,6+i,()=>flyPlace(place),()=>walkToPlace(place),place))
 $('placeSummary').textContent=expansionPlaces.length?`已载入 ${expansionPlaces.length} 处新增地点，选择“来源”查看复核记录。`:'扩建地点文件尚未到达，当前显示旧版地标。'
 placeSearch.oninput=()=>{
  const query=placeSearch.value.trim().toLowerCase(),rows=Array.from(cityGo.children) as HTMLElement[]
  let shown=0
  for(const row of rows){const match=!query||row.dataset.search?.includes(query);row.hidden=!match;if(match)shown++}
  if(query)$('placeSummary').textContent=`找到 ${shown} 个匹配地点`
  else $('placeSummary').textContent=expansionPlaces.length?`已载入 ${expansionPlaces.length} 处新增地点，选择“来源”查看复核记录。`:'扩建地点文件尚未到达，当前显示旧版地标。'
 }
 $('cityTab').onclick=()=>open('city')
 $('rideTab').onclick=()=>open('route')
 $('atlasTab').onclick=()=>open('town')
 $('helpTab').onclick=()=>open('help')
 panel.onclick=e=>{
  const r=panel.getBoundingClientRect()
  if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()
 }
 for(const id of ['help','locate','map','mission'])$(id).onclick=()=>open(id)
 $('prompt').onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(btn?.dataset.action==='ride')toggleRide()
  if(btn?.dataset.action==='auto')auto()
 }
 const changeWeather=()=>{
  wet=!wet;$('weather').setAttribute('aria-pressed',String(wet));notify(wet?'古城小雨':'雨过天晴')
 }
 $('weather').onclick=changeWeather
 function changeTime(){
  hour=hour>=19||hour<6?8:hour<14?15.5:hour<17.75?18:20
  notify(hour===8?'晨光':hour===18?'日落':hour===20?'灯火初上':'午后')
 }
 $('time').onclick=changeTime
 function togglePhoto(){
  photo=!photo;keys.clear();drag=false
  if(photo){
   oldYaw=yaw;pitch=follow.pitch;free.copy(cam.position)
  }else{
   yaw=oldYaw;cam.fov=60;cam.updateProjectionMatrix()
  }
  $('hud').hidden=photo;$('photo').hidden=!photo
  player.root.visible=!photo
  if(ride)bike.visible=!photo
  $('notice').style.opacity='0'
 }
 $('camera').onclick=togglePhoto;$('quit').onclick=togglePhoto
 function shoot(){
  draw()
  const out=document.createElement('canvas');out.width=world.width;out.height=world.height
  const ctx=out.getContext('2d')!
  ctx.drawImage(world,0,0);ctx.font='14px Arial';ctx.fillStyle='#0008';ctx.fillRect(0,out.height-26,274,26)
  ctx.fillStyle='white';ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',8,out.height-8)
  const a=document.createElement('a');a.href=out.toDataURL('image/png');a.download='网上泉州-'+(air.active?sites[air.current].short:locationName())+'-'+Date.now()+'.png';a.click()
  notify('照片已保存')
 }
 $('shoot').onclick=shoot
 world.addEventListener('pointerdown',e=>{if(!air.active){world.setPointerCapture(e.pointerId);drag=true}})
 world.addEventListener('lostpointercapture',()=>drag=false)
 world.addEventListener('pointermove',e=>{
  if(drag){yaw-=e.movementX*.0041;if(photo)pitch=clamp(pitch-e.movementY*.0034,-1.55,1.55);else follow.tilt(-e.movementY*.0034);lastDrag=time}
 })
 world.ondblclick=()=>{if(air.active)air.preset(0);else if(!photo){follow.reset();yaw=heading;lastDrag=-100}}
 world.oncontextmenu=e=>e.preventDefault()
 world.onwheel=e=>{
  if(air.active)return
  if(photo){cam.fov=clamp(cam.fov+e.deltaY*.036,24,94);cam.updateProjectionMatrix()}
  else follow.wheel(e.deltaY)
 }
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.code
  if(closet.active||e.target instanceof Element&&e.target.closest('#wardrobe'))return
  if(panel.open){
   if(!e.repeat&&(k==='KeyM'||k==='KeyH')){
    if((k==='KeyM')!==$('instructions').hidden)open(k==='KeyM'?'map':'help')
    else panel.close()
   }
   return
  }
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(k))e.preventDefault()
  keys.add(k)
  if(e.repeat)return
  if(air.active){
   if(k==='KeyG')landCamera()
   if(k==='KeyM'||k==='KeyH')open(k==='KeyM'?'city':'help')
   if(k==='KeyP')shoot()
   if(k==='KeyV'||k==='Escape'&&document.body.classList.contains('clean'))document.body.classList.toggle('clean')
   if(k==='KeyN')changeTime()
   if(k==='KeyR')air.preset(0)
   if(k==='Space')air.rotate(!air.spinning)
   if(['Digit1','Digit2','Digit3','Digit4'].includes(k))air.preset(Number(k.slice(-1))-1)
   return
  }
  if(k==='KeyP'||(k==='Escape'&&photo)){togglePhoto();return}
  if(k==='KeyV'){document.body.classList.toggle('clean');return}
  if(k==='KeyN'){changeTime();return}
  if(k==='KeyB'){changeWeather();return}
  if(photo){if(k==='Enter')shoot();return}
  if(k==='KeyG'){flyNearby();return}
  if(k==='KeyC'){choosePlayer();return}
  if(k==='KeyR'){
   if(trip.active){
    cruise=speed=0;follow.reset();yaw=heading;lastDrag=-100;notify('镜头已回正')
   }else{manual=-1;spawn();notify('已回到钟楼')}
  }
  if(k==='KeyH'||k==='Escape')open('help')
  if(k==='KeyM')open('map')
  if(k==='KeyE')toggleRide()
  if(k==='KeyF')auto()
  if(k==='Space'&&!ride&&jump===0)vy=6.3
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',()=>{keys.clear();drag=false;cruise=0;speed=0})
 const touchesBlockedPlaceSurface=(x:number,z:number,radius:number)=>{
  const samples:[[number,number],...[number,number][]]=[[0,0],...[0,1,2,3,4,5,6,7].map(i=>[cos(i*PI/4)*radius,sin(i*PI/4)*radius] as [number,number])]
  return samples.some(([dx,dz])=>placeSurface(x+dx,z+dz)===null)
 }
 function update(dt:number){
  const f=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),s=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  const run=held('ShiftLeft','ShiftRight')
  if(photo){
   const k=dt*(run?21:6)
   free.x+=k*(f*sin(yaw)-s*cos(yaw));free.z+=k*(f*cos(yaw)+s*sin(yaw));free.y+=k*(held('KeyE')-held('KeyQ'))
   free.y=clamp(free.y,.32,82);free.x=clamp(free.x,pos.x-75,pos.x+75);free.z=clamp(free.z,pos.z-75,pos.z+75)
   return
  }
  const oldX=pos.x,oldZ=pos.z
  if(trip.active&&!trip.arrived)trip.locate(pos.x,pos.z)
  if(ride){
   const priorHeading=heading
   if(f||s||held('Space'))cruise=0
   if(trip.active&&!trip.arrived&&(cruise===2||f===1&&!s&&!held('Space'))){
    const v=trip.drive(pos.x,pos.z,heading,speed,dt,cruise===2)
    heading=v.heading;speed=v.speed
   }else if(cruise){
    const gate=(manual===3||manual<0&&stage===1)&&abs(pos.x+562)<6.5
    if(abs(pos.x-turnOff)<1.2){
     cruise=speed=0;notify('已到路口，请沿路标前往'+label())
    }else if(cruise===1&&pos.x>=16||cruise===-1&&pos.x<=-714){
     cruise=speed=0;heading+=PI;notify('已到达，按 F 反向巡航')
    }else{
     const targetX=gate?-562:pos.x+cruise*(atGate()?6.8:3.7)
     const targetZ=gate?-96.5:routeZ(targetX)
     const desired=atan2(targetX-pos.x,targetZ-pos.z)
     heading=mixAngle(heading,desired,min(1,dt*12))
     const limit=gate?3.6:abs(pos.x-turnOff)<13?4:hypot(pos.x,pos.z)<18?6.8:stage===1&&abs(pos.x+562)<18?5:stage===0&&abs(pos.x+138)<13?6:11.5
     speed=clamp(limit,speed-dt*9,speed+dt*6)
    }
   }else{
    speed=clamp(speed+f*dt*(speed*f<0?11:6),-4,12.5)
    if(!f||held('Space'))speed=Math.sign(speed)*max(0,abs(speed)-(held('Space')?22:3.95)*dt)
    heading-=s*dt*(abs(speed)>7?1.44:2.12)*(speed<-.01?-1:1)
   }
   if(!trip.active&&f===1&&!s&&!cruise&&(pos.x<10||sin(heading)<0)&&pos.x<21&&pos.x>-714&&abs(pos.z-routeZ(pos.x))<3.42){
    // Light steering assistance along the curved main street. Steering always overrides it.
    const ahead=pos.x+Math.sign(sin(heading))*5.8
    const bearing=atan2(ahead-pos.x,routeZ(ahead)-pos.z)
    if(abs(angle(bearing-heading))<.6)heading=mixAngle(heading,bearing,min(1,dt*4.5))
   }
   const rate=angle(heading-priorHeading)/dt
   lean=T.MathUtils.damp(lean,clamp(-rate*speed*.012,-.125,.125),8,dt)
   if(!drag&&time-lastDrag>.78)yaw=mixAngle(yaw,heading,min(1,dt*6))
   pos.x+=sin(heading)*speed*dt;pos.z+=cos(heading)*speed*dt
  }else{
   // When leaving the spawn, follow the bend around the planted roundabout.
   // Manual camera input, strafing or reversing restores fully free movement.
   if(lastDrag<0&&f===1&&!s&&!drag&&pos.x<22&&pos.x>-715&&sin(yaw)<-.8&&abs(pos.z-routeZ(pos.x))<3.3){
    const along=atan2(-4.1,routeZ(pos.x-4.1)-pos.z)
    yaw=mixAngle(yaw,along,min(1,dt*3))
   }
   const v=(run?4.65:1.82)*dt/max(1,hypot(f,s))
   pos.x+=(sin(yaw)*f-cos(yaw)*s)*v;pos.z+=(cos(yaw)*f+sin(yaw)*s)*v
   if(f||s)heading=mixAngle(heading,atan2(pos.x-oldX,pos.z-oldZ),min(1,dt*14))
   vy-=16*dt;jump=max(0,jump+vy*dt);if(!jump)vy=0
  }
  if(ride){
   // Two tyre contact points and the floorboard form a capsule along the bike.
   for(const d of [0,-.55,.55]){
    const dx=sin(heading)*d,dz=cos(heading)*d
    pos.x+=dx;pos.z+=dz;walls.solve(pos,.336,0);pos.x-=dx;pos.z-=dz
   }
  }else{
   if(bike.visible&&jump<.89){
    const a=bike.rotation.y,dx=pos.x-bike.position.x,dz=pos.z-bike.position.z
    const k=clamp(dx*sin(a)+dz*cos(a),-.55,.55)
    const u=dx-k*sin(a),v=dz-k*cos(a),r=hypot(u,v)
    if(r>0&&r<.595){pos.x+=u*(.595/r-1);pos.z+=v*(.595/r-1)}
   }
   // Elevated model edges can return an explicit null for water or a railing.
   // Reject those steps before the broader wall solver searches for a distant
   // free point, which could otherwise slide the player down the bridge axis.
   if(touchesBlockedPlaceSurface(pos.x,pos.z,.31)){pos.x=oldX;pos.z=oldZ}
   else walls.solve(pos,.31,jump)
   const travel=hypot(pos.x-oldX,pos.z-oldZ),stride=run?.98:.69
   step+=((travel>.05*dt?stride:0)-step)*min(1,dt*16)
   phase=(phase+travel*PI/(run?1.326:stride))%(2*PI)
  }
  const [minX,minZ,maxX,maxZ]=region.bounds
  if(pos.x<minX||pos.x>maxX||pos.z<minZ||pos.z>maxZ){
   if(time-borderTime>3){notify('已到漫游边界，按 M 前往其他地标');borderTime=time}
   pos.x=clamp(pos.x,minX,maxX);pos.z=clamp(pos.z,minZ,maxZ)
  }
  if(pos.x!==oldX||pos.z!==oldZ){
   // Use the same collision surface for all three render levels. Try sliding along
   // an edge if the full movement would cross a pool, wall or landing parapet.
   const valid=(x:number,z:number)=>{
    const h=region.floor(x,z)
    if(h===null||abs(h-floor)>.54)return false
    if(ride&&!clearBike(x,z,heading))return false
    floor=h;return true
   }
   if(!valid(pos.x,pos.z)){
    if(valid(pos.x,oldZ))pos.z=oldZ
    else if(valid(oldX,pos.z))pos.x=oldX
    else{pos.x=oldX;pos.z=oldZ}
   }
  }
  if(ride&&hypot(pos.x-oldX,pos.z-oldZ)<abs(speed*dt)*.17){
   if(cruise===2){cruise=0;notify('前方受阻，请接管方向后再开启巡航')}
   speed=0;cruise=0
  }
  if(trip.active){
   if(!trip.arrived&&hypot(pos.x-trip.end[0],pos.z-trip.end[1])<1.23){
    trip.arrived=true;trip.at=trip.way.size;speed=cruise=0;hudTime=-1
    notify('已到达中国闽台缘博物馆　按 E 下车参观')
   }else if(!trip.arrived&&trip.away>8&&time-rideHintTime>8){
    rideHintTime=time;notify(trip.join?'已重新规划回到主路的路线':'已偏离路线，按 M 查看位置')
   }
   if(trip.arrived&&hypot(pos.x-trip.end[0],pos.z-trip.end[1])>20)endRide()
   return
  }
  if(manual>=0&&hypot(pos.x-destinations[manual][0],pos.z-destinations[manual][1])<3){
   notify('已到达 · '+label());manual=-1;hudTime=-1
   if(cruise)cruise=speed=0
  }
  if(stops[stage]&&hypot(pos.x-stops[stage][0],pos.z-stops[stage][1])<(stage?3:4.2)){
   stage++;hudTime=-1
   notify(stage===1?'收到家书，沿西街继续向西':'家书已送达 · 获得「西街信使」纪念章')
   if(stage===2){
    if(cruise){heading=PI;lastDrag=-100}
    cruise=speed=0
   }
  }
 }
 function camera(dt:number){
  if(air.active){
   air.step(dt,held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),
    held('KeyE')-held('KeyQ'),held('ShiftLeft','ShiftRight'))
   return
  }
  if(photo){
   dir.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
   cam.position.copy(free);cam.lookAt(dir.add(free));cam.updateMatrixWorld()
  }else{
   player.root.visible=follow.follow(pos.x,pos.z,yaw,jump,ride,dt)
   if(floor){cam.position.y+=floor;cam.updateMatrixWorld()}
   if(ride)bike.visible=player.root.visible
  }
 }
 const guide=$('guide'),guideIcon=guide.querySelector('svg')!,projected=new T.Vector3()
 let prompt=''
 function ui(){
  const {x,z}=pos,end=target()
  const clean=photo||air.active||document.body.classList.contains('clean')
  paintRoute(x,z,!clean)
  if(clean){arrows([],0,false);return}
  if(time-hudTime>=.09){
   hudTime=time
   navigate()
   const town=inTown()
   if(trip.active)travelMap.update(x,z,yaw,speed,cruise===2)
   else if(town)map(x,z,yaw,stage,false,route.path,end||null)
   else plans.radar(x,z,yaw)
   $('location').querySelector('small')!.textContent=areaLabel(x,z,town)
   set('mapCaption',trip.active?trip.street:town?'西街见':'网上泉州')
   $('fromClock').hidden=trip.active||z< -2420||trip.way.nearest(x,z).d>35
   if(trip.active){
    set('rideActionName',trip.arrived?'完成骑行':cruise===2?'暂停巡航':'自动巡航')
    $('rideAction').classList.toggle('on',cruise===2)
    set('mountLabel',ride?'下车':'骑车')
    $('rideAction').querySelector('kbd')!.hidden=trip.arrived
    $('location').querySelector('small')!.textContent=z< -1100?'丰泽':'鲤城'
   }
   $('time').querySelector('strong')!.textContent=[Math.floor(hour),Math.floor(hour*60)%60].map(n=>String(n).padStart(2,'0')).join(':')
   $('time').querySelector('use')!.setAttribute('href',hour>=6&&hour<18.5?'#i-sun':'#i-moon')
   set('drive',ride?(cruise?'巡航　':'')+Math.round(abs(speed)*3.6)+' km/h':'')
   set('location-name',locationName())
   const active=manual>=0
   set('job',active?'地点导航':stage===2?'西街信使':!tracking?'鲤城漫游':'西街来信　'+(stage+1)+' / 2')
   set('task',active?'前往'+label():stage===2?'家书已送达':!tracking?'自由漫游':stage?'送至开元寺山门':'到西街茶铺取信')
   set('distance',end?(route.distance?Math.round(route.distance)+' m':'请回主路'):stage===2?'✓':'')
   $('mission').classList.toggle('roam',!end||active)
   $('mission').querySelector('use')!.setAttribute('href',active?'#i-route':end?'#i-mail':'#i-eaves')
   if(!town){
    set('job','全城地标　·　M');set('task','前往其他地点');set('distance','')
    $('mission').querySelector('use')!.setAttribute('href','#i-map')
   }
   const next='<button data-action="ride"><kbd>E</kbd>'+(ride?'下车':'骑车')+'</button>'+
    (cruise||canCruise()?'<button data-action="auto"><kbd>F</kbd>'+(cruise?'停止巡航':'西街巡航')+'</button>':'')
   if(next!==prompt){prompt=next;$('prompt').innerHTML=prompt}
  }
  const {path,distance}=route
  arrows(path,distance,!!end)
  guide.hidden=true
  if(!end||path.length<2)return
  const [u,v]=along(path,Math.min(10,distance))
  const ahead=(u-x)*sin(yaw)+(v-z)*cos(yaw)
  const side=-(u-x)*cos(yaw)+(v-z)*sin(yaw)
  const outside=ahead<0||abs(side)>ahead*cam.aspect*.57
  if(outside||distance<31){
   guide.hidden=false
   guide.classList.toggle('edge',outside)
   guideIcon.querySelector('use')!.setAttribute('href',outside?'#i-arrow':manual>=0?'#i-pin':'#i-mail')
   if(outside){
    guide.style.left=side>0?'96%':'4%';guide.style.top='50%'
    guideIcon.style.transform=side>0?'':'rotate(180deg)'
   }else{
    projected.set(end[0],2.32+.07*sin(2*time),end[1]).project(cam)
    guide.style.left=clamp((projected.x+1)*50,8,92)+'%'
    guide.style.top=clamp((1-projected.y)*50,23,68)+'%'
    guideIcon.style.transform=''
    guide.querySelector('span')!.textContent=label()
   }
  }
 }
 let last=performance.now()
 const lastView=new T.Matrix4()
 let lastSun=-1,lastSize='',wasAir=false
 function frame(now:number){
  requestAnimationFrame(frame)
  if(panel.open||closet.active){last=now;return}
  const dt=min(.125,(now-last)/1000);last=now
  time+=dt
  if(!air.active){
   if(!photo)hour=(hour+dt/163)%24
   for(let remain=dt;remain>0;remain-=1/90)update(min(remain,1/90))
   player.root.position.set(pos.x,floor,pos.z);player.root.rotation.set(0,heading,ride?lean:0,'YXZ')
   player.letter.visible=stage===1;player.badge.visible=stage===2
   player.pose(phase,step,jump,ride)
   bike.userData.mounted(ride)
   if(ride){bike.position.set(pos.x,floor+.009,pos.z);bike.rotation.set(0,heading,ride?lean:0,'YXZ')}
  }
  camera(dt)
  const wide=air.active||trip.active||!inTown(),eye=cam.position
  const size=world.width+'/'+world.height+'/'+cam.fov
  if(air.active&&wasAir&&!wet&&weather.uniforms.amount.value<.001&&hour===lastSun&&size===lastSize&&lastView.equals(cam.matrixWorld))return
  wasAir=air.active;lastSun=hour;lastView.copy(cam.matrixWorld);lastSize=size
  const near=air.active?clamp(eye.y*.007,.14,3.6):.075
  const far=wide?2580:550
  if(cam.near!==near||cam.far!==far){cam.near=near;cam.far=far;cam.updateProjectionMatrix()}
  quarter.visible=hypot(eye.x+300,eye.z+25)<1530
  if(quarter.visible){
   stream(air.active||photo?eye.x:pos.x,air.active||photo?eye.z:pos.z,air.active)
   if(air.active)temple(-558,-164);else temple(eye.x,eye.z)
   life(air.active?1e5:pos.x,pos.z,time);clock(hour)
  }
  region.update(eye,wide,air.active)
  for(const section of sections)section(eye.x,eye.z)
  if(air.active)air.readout(region.levels[air.current])
  daylight(hour,time,weather.update(wet,dt),wide,air.active?air.target:undefined)
  weather.uniforms.skyShade.value.copy(scene.fog!.color)
  uplight.intensity=clamp((abs(hour-12)-5.6)*1.5,0,1)*145;ui()
  draw()
 }
 Object.assign(window,{quanzhou:{get state(){return {...pos,look,ride,speed,stage,jump,yaw,heading,hour,photo,cruise,wet,manual,tracking,distance:trip.active?trip.distance:route.distance,path:route.path,cam:cam.position.toArray(),airTarget:air.active?[air.target.x,air.target.z]:null,back:follow.back,pitch:follow.pitch,visible:player.root.visible,draw:renderer.info.render.calls,tris:renderer.info.render.triangles,air:air.active,landmark:air.current,levels:region.levels.slice(),floor,worldBounds:region.bounds,cycling:trip.active,arrived:trip.arrived,covered:trip.at,offRoad:trip.away}},spawn:toTown,flyTo,landAt,flyPlace:(id:string)=>{const p=expansionPlaces.find(v=>v.id===id);if(p)flyPlace(p)},walkPlace:(id:string)=>{const p=expansionPlaces.find(v=>v.id===id);if(p)walkToPlace(p)},landingPlace:landingFor,placeSurface,probePoint:(x:number,z:number)=>({floor:region.floor(x,z),blocked:walls.obstructed(x,z,0,.65)})}})
 frame(last)
 if(previewCast)choosePlayer()
 $('loading').remove()
}
start().catch(e=>{console.error(e);$('loading').querySelector('p')!.textContent='场景载入失败，请确认浏览器已启用 WebGL 2 并刷新。'})
