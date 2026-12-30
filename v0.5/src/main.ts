import {eastStationFoundation} from './terrain/stationCut'
import {hikeQingyuan} from './terrain/hikeQingyuan'
import {mountainRoute} from './terrain/route'
import {inXinhua,xinhuaPoint} from './infillRoads'
import {densityNav} from './densityNav'
import {woodland} from './terrain/forest'
import {trailPanel} from './terrain/panel'
import {relief,terrainY,lift as liftLevel,grade} from './terrain/height'
import {mountains} from './terrain/land'
import {mountainStone} from './terrain/stone'
import {tunnelLining} from './terrain/tunnels'
import {plotStats} from './terrain/foundation'
import {alignWorld} from './terrain/drape'
import {linkTiles} from './terrain/linkTiles'
import './style.css'
import {addFootagePanel} from './footagePanel'
import {footageView,footageInfo,footageFieldState,footageVideos,footageFrames,footageBuildings,footageStreets,footageForBuilding,footageForStreet} from '../expansion/footage'
import {createExplorer} from './explorer'
import {createGodFlight} from './godFlight'
import {ferryRoutes} from './roadRouterFerry'
import {FerryTrip,boardingAt,lineLength} from './ferryMotion'
import {ferryConsole} from './ferryView'
import {createFerryFleet} from './sceneLinksFerry'
import {layerFloor,layers5} from '../expansion/world/layers5'
import {roadLinks,roadAccess,roadDirections} from './roadRouterData'
import {roadTags} from './roads/catalog'
import {createRoadRouter} from './roadRouter'
import {buildPOIs} from './poiCatalog'
import type {POI,PathResult,Live} from './explorerTypes'
import {rain} from './rain'
import {planner,directions,along} from './navigation'
import {FollowCamera} from './follow'
import {Locomotion,gaitSpeeds,lowObstacle} from './locomotion'
import {makeFootsteps} from './footsteps'
import {createProps} from './props'
import {ledger} from './activities/ledger'
import {createVehicles} from './market/vehicles'
import {createMarket} from './market'
import {products,productById,type Product} from './market/catalog'
import {createDessertShop} from './dessert'
import {viewPass} from './grade'
import * as T from 'three'
import {labels,Region,Bounds,Pair,clamp,min,max,abs,hypot,atan2,PI,sin,cos} from './geometry'
import {prepareArt} from './art'
import {releaseSceneGPU} from './contextLoss'
import {windows} from './junction/materials'
import {shopGlass} from './storefront'
import {wall,leaf} from './streetscape/materials'
import {city} from './city'
import {createCrowd} from './crowd'
import {arcadeLots} from './arcadePlan'
import {monastery} from './landmarks'
import {heritage,heritageSlots,reserveMonuments,withMonumentFloors,eastStationSite} from './heritage'
import {belfryLOD} from './belfryLOD'
import {bingzhengPoint,bingzhengStart,bingzhengCounter,shopVisual} from './bingzhengtang'
import {createDelivery} from './delivery'
import {served} from './delivery/dispatch'
import {foodShops} from './foodShops'
import {foodSites} from './foodSites'
import {detailBuildings} from './detailBuildings'
import {scooter,traveler,streetLife,letterBox} from './actors'
import {wardrobe} from './characterMenu'
import {restoreModel,saveOutfit} from './models/storage'
import masterKit from '../creator/master.blend?inline&url'
import {loadTitle,saveTitle,nameplate} from './titles'
import {displayName,hasResident,loadAvatar} from './avatar'
import {actionControls} from './actions/controls'
import {createDuel} from './duel'
import {createNearby,type LiveRound} from './duel/nearby'
import {streetDuel} from './duel/street'
import {protagonist} from './performer'
import {trialMenu,trialSites} from './car/trial'
import './play.css'
import {sky} from './sky'
import {drawMaps,places,stops,destinations} from './map'
import type {Area} from './area'
import {sites,views,regionWorld} from './views'
import {kaiyuan,inKaiyuan} from './clockreal/kaiyuanArea'
import {atlas} from './atlas'
import {alignmentQA,buildingLink,type BuildingLink,sceneGeometry,streetChanges} from './streets'
import {townDirectory,townCoverage,closestStreet,streetDistanceAt,corridors,streetEvidence,streetById,evidenceByIdForStreet,streetIds,streetLanding as declaredStreetLanding,streetDataProblems,type StreetCorridor,type StreetBuilding} from './streets'
import {rideStreet} from './rideStreet'
import {rideOld} from './rideOld'
import {rideNorth} from './rideNorth'
import {Cycling,metres} from './ridePath'
import {rideGuide,trail} from './rideGuide'
import {icon} from './explorerIcons'
import {createStations} from './transit/stations'
import {villageStops} from './transit/villageStops'
import {createTransit} from './transit'
import {heritagePlaces,heritageLanding} from './heritageStops'
import {expansionPlaces as originalPlaces,landingFor,mergeExpansionBase,expansionBase,placeSurface,legacySources,type ExpansionPlace,type Evidence,type LegacySourceRecord} from './expansion'
import {installSceneLinks} from './sceneLinks'
import {inferredCrossings,roadSlices} from '../expansion/world/crossings'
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
const info=[['W A S D','移动'],['Shift','奔跑'],['空格','跳跃'],['E','骑车 / 下车'],['拖动','环顾'],['滚轮','拉近 / 拉远'],['W / S','加速 / 刹车倒车'],['A / D','转向'],['F','沿西街巡航'],['空格','手刹'],['M','地图 / 快速前往'],['N','切换时段'],['P','拍照 / 退出拍照'],['R','复位到钟楼'],['H','打开操作指南'],['V','上帝飞行 / 返回原位'],['Enter','飞行时安全落地'],['空格','飞行时慢速精检'],['U','隐藏 / 恢复界面'],['B','切换晴雨'],['Esc','关闭面板'],['Q / E','拍照时升降'],['Enter','拍照时保存'],['双击','镜头回正'],['C','角色设计']]
$('keys').innerHTML=shortcuts([...info,['O','公交线路和站点'],['Enter','站旁乘车 / 继续换乘'],['X','乘车时选择中途站'],['空格','跳过车程 / 下一站'],['B','码头登船 / 靠岸下船'],['空格','切换渡运倍速'],['R','航行中返航'],['Y','四果汤店接单'],['G','航拍 / 落地'],['1 / 2 / 3','航拍近、中、远景'],['Z / Q','按住缓步 / 慢跑'],['T','切换跟随距离'],['K','游戏音效开关'],
 ['5','刺桐商行 · 买东西 / 赚金币'],['6','我的背包 · 装备 / 提车'],['1','步行 · 四果汤发射器'],['2','步行 · 手持仙女棒'],['3','步行 · 升空烟花'],['4','步行 · 烟花工坊（34 款）'],['[ / ]','调整摆放距离'],['I','旋转地面烟花'],['J','使用 / 按住蓄力后松开'],['L','切换发射模式或烟花花型'],['X','收起道具'],['P → J','装备烟花后取景燃放'],['C','持道具拍照时显隐人物']])
function hints(ride:boolean){
 const tips=$('tips')
 tips.innerHTML=shortcuts(ride?[['W S','加减速'],['A D','转向'],['空格','手刹']]:[info[0],info[1],info[2]])
 for(const animation of tips.getAnimations()){animation.currentTime=0;animation.play()}
}
async function start(){
 const bootTimes:Record<string,number>={}
 const markBoot=(key:string)=>{bootTimes[key]=Math.round(performance.now())}
 markBoot('data')
 const paving=linkTiles()
 const artwork=prepareArt()
 // The standalone sample already knows the first view. Decode the embedded
 // JPEG/GLB resources in parallel with the street atlas and city indexing.
 const expansionPlaces=[...originalPlaces,...heritagePlaces]
 const kaiyuanBoot=import.meta.env.VITE_KAIYUAN100==='on'&&!location.hash&&!new URLSearchParams(location.search).has('terrainTest')
 const earlyArt=import.meta.env.VITE_KAIYUAN100==='on'?import('./clockreal/assets').then(a=>a.loadArt()):undefined
 if(earlyArt)earlyArt.catch(()=>{}) // install() awaits the same promise and reports errors.
 const embedded=document.getElementById('district')?.textContent
 const data:Region=embedded?JSON.parse(embedded):await (await fetch('/west.json')).json()
 const payload=document.getElementById('area')?.textContent
 const baseArea:Area=payload?JSON.parse(payload):await (await fetch('/region.json')).json()
 const area=mergeExpansionBase(baseArea)
 // Serialize only the requested download. Building both JSON blobs during
 // startup duplicates the entire street and county data in browser memory.
 function dataDownload(link:HTMLAnchorElement,make:()=>unknown){
  let url=''
  const prepare=()=>{
   if(!url){
    url=URL.createObjectURL(new Blob([JSON.stringify(make())],{type:'application/json'}))
    link.setAttribute('href',url)
   }
   return url
  }
  Object.defineProperty(link,'href',{configurable:true,get:prepare})
  for(const event of ['pointerdown','click','contextmenu'])link.addEventListener(event,prepare,{once:true})
 }
 dataDownload($<HTMLAnchorElement>('regionLink'),()=>({original:baseArea,surfaceCorrections:{water0:area.water[0]},increment:expansionBase??null,places:expansionPlaces,townCoverage,towns:townDirectory,corridors,streetChanges:streetChanges(),evidence:streetEvidence,footage:{correctedLots:alignmentQA.footageCorrections,videos:footageVideos,frames:footageFrames.map(({video,...row})=>row),streets:footageStreets.map(({buildings,...row})=>row),buildings:footageBuildings},attribution:expansionBase?.credit||'© OpenStreetMap contributors · ODbL 1.0'}))
 const incrementLink=$<HTMLAnchorElement>('incrementLink')
 if(expansionBase)dataDownload(incrementLink,()=>expansionBase)
 else incrementLink.hidden=true
 type Boundary={name:string,district?:string,adminLevel?:number,rings:Pair[][]}
 const boundaries=(expansionBase?.boundaries??[]) as Boundary[]
 const boundaryIndex=boundaries.flatMap(({district,name,adminLevel,rings})=>{
  if(!district||!name||(adminLevel!==6&&adminLevel!==8))return []
  return rings.filter(r=>r.length>=3).map(ring=>{
   let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
   for(const [x,z] of ring){l=min(l,x);r=max(r,x);t=min(t,z);b=max(b,z)}
   return {l,t,r,b,ring,name,district,adminLevel}
  })
 }).sort((a,b)=>b.adminLevel-a.adminLevel)
 function administrativeArea(x:number,z:number){
  for(const {l,t,r,b,ring,name,district,adminLevel} of boundaryIndex){
   if(x<l||x>r||z<t||z>b)continue
   let inside=false
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [u,v]=ring[i],[a,b]=ring[j]
    if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside
   }
   if(inside)return {district,town:adminLevel===8?name:undefined}
  }
 }
 function townLabel(district:string,town?:string,inferred=false){
  const prefix=district==='泉州台商投资区'?'台商区':district.replace(/(?:区|市|县)$/,'')
  return town?prefix+' · '+shortTown(town)+(inferred?'附近':''):prefix
 }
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
 const sample=import.meta.env.VITE_WEST100
 const west100=sample==='on'||(sample!=='off'&&location.hash==='#west100')?await import('./west100/index'):undefined
 await artwork
 markBoot('textures')
 const quarter=new T.Scene()
 scene.add(quarter)
 let wasAir=false
 const stationGround=eastStationFoundation(eastStationSite)
 const heritageParts=heritageSlots(scene)
 const walls=new Bounds(),stream=city(quarter,data,walls,west100,heritageParts)
 const clock=belfryLOD(quarter,walls,()=>{wasAir=false}),temple=monastery(quarter,data,walls,heritageParts)
 const daylight=sky(scene,cam,west100?.sunPatch)
 const streetTrial=import.meta.env.VITE_CLOCK100==='on'
  ?(await import('./clock100/index')).install(scene,quarter,cam,data,renderer):undefined
 const streetReal=import.meta.env.VITE_CLOCKREAL==='on'&&!west100
  ?await (await import('./clockreal/index')).install(scene,quarter,cam,data,renderer,walls,earlyArt):undefined
 const uplight=new T.PointLight(0xffbf64,0,17,1.7)
 const clockLight=new T.Vector3(6.1,6.5,3.2)
 uplight.position.copy(clockLight);scene.add(uplight)
 // Start linking the old-city materials while the CPU builds county indices.
 // The actual first frame still waits for the complete playable world.
 if(kaiyuanBoot)stream(-191.7628,-1280.7556,true)
 else if(!location.hash||location.hash==='#west')stream(places[0][1],places[0][2])
 // Match the sky's first daylight update before compiling the label shader.
 labels.emissiveMap=labels.map
 draw.prepare()
 for(const material of [labels,windows,shopGlass,wall,leaf])if(material.map)renderer.initTexture(material.map)
 renderer.getContext().flush()
 markBoot('city')
 let townMap:ReturnType<typeof drawMaps>|undefined
 const reserved=reserveMonuments(scene,heritageParts,walls)
 const region=regionWorld(scene,walls,{...baseArea,terrainEnabled:!!relief,terrainCampus:relief?.campus},[...arcadeLots(data),...reserved]),air=views(cam,world,baseArea)
 region.floor=withMonumentFloors(region.floor)
 const mountain=hikeQingyuan(scene,()=>sceneGeometry().roads,baseArea.water)
 const monuments=heritage(scene,quarter,heritageParts,()=>{wasAir=false})
 draw.finishPrograms()
 markBoot('county')
 const god=createGodFlight(cam,world,region.bounds,{exit:()=>exitFlight(),land:landFlight,map:openExplorer,shoot})
 const flightFocus=new T.Vector3()
 const fleet=createFerryFleet(scene,ferryRoutes)
 let sailing:FerryTrip|undefined
 let ferryOrbit=0,ferryLift=0,ferryZoom=1
 let parkedBike=false,lastPointer=0
 let waypoint:POI|undefined,navRoute:PathResult|undefined,aerialPoint:POI|undefined
 const sections=[rideStreet(data,area,walls,scene),rideOld(data,area,walls,scene),rideNorth(data,area,walls,scene)]
 // A single installation, outside per-frame streaming and map redraws.
 const sceneLinkRoots=new WeakSet<T.Object3D>()
 markBoot('linkRequest')
 const pavement=await paving
 markBoot('linkReply')
 {
  const existing=new Set(scene.children)
  installSceneLinks(scene,relief?.campus,pavement)
  for(const root of scene.children)if(!existing.has(root)){
   sceneLinkRoots.add(root)
   if(!root.name)root.name='sceneLinks'
   root.traverse(obj=>{if(obj instanceof T.Mesh&&!obj.name)obj.name='sceneLinks · 楼前接路'})
  }
 }
 const stone=mountainStone(scene,(x,z)=>{
  const near=closestStreet(x,z)
  return !near||near.distance>Math.max(2.25,near.street.width*.5+.8)
 })
 const lift=(x:number,z:number,level:number|null)=>mountain.surface(x,z,stone.surface(x,z,liftLevel(x,z,level)))
 const outside=(x:number,z:number)=>lift(x,z,region.floor(x,z))
 const details=detailBuildings(scene,()=>{wasAir=false}),feetAt=new T.Vector3()
 const isolateShop=new URLSearchParams(location.search).has('terrainTest')&&new URLSearchParams(location.search).has('singleDetail')
 const dessertShop=foodShops(details,walls,outside,isolateShop)
 let delivery:ReturnType<typeof createDelivery>
 const groundAt=(x:number,z:number)=>dessertShop.surface(x,z,outside(x,z))
 const drawLand=mountains(scene),tunnels=tunnelLining(scene)
 const groundEye=new T.Vector3(),orbitEye=new T.Vector3(),orbitAim=new T.Vector3()
 const stripEye=kaiyuan?new T.Vector3(-234.69,0,-1260.65):undefined
 let stripActive=false
 const orbitRotation=new T.Quaternion()
 const trip=new Cycling(area.sites[0],walls,region.floor)
 const travelMap=rideGuide(trip,area,data),paintRoute=trail(scene,trip,groundAt)
 const follow=new FollowCamera(cam,walls,(x,z,y)=>region.cameraWall(x,z,y)||(y>3.05&&y<4.7&&dessertShop.inside(x,z)))
 let selectedPlace:ExpansionPlace|undefined
 let selectedStreetId:string|undefined
 let plans:ReturnType<typeof atlas>|undefined
 const prepareAtlas=()=>plans??=atlas(area,data,i=>{
  if(i<4)flyTo(i)
  else if(i===4)toTown(0)
  else if(i===5)toTown(3)
  else {const place=expansionPlaces[i-6];if(place)flyPlace(place)}
 },expansionPlaces,boundaries.filter(b=>b.adminLevel===6),expansionBase?.shorelines,corridors)
 const previewModel=location.hash==='#models'
 const previewLooks=previewModel||location.hash==='#looks'||location.hash==='#create'||(!location.hash&&document.body.dataset.start==='looks')
 let avatar=loadAvatar()
 const restored=await restoreModel(avatar)
 $<HTMLAnchorElement>('masterKit').href=masterKit
 let look=avatar.template,player=protagonist(look,avatar)
 let equipped=loadTitle()
 const titleElement=$('playerTitle'),plate=nameplate(titleElement)
 plate.set(equipped,avatar)
 const bike=scooter(0x68a89e),recipient=traveler(0xb95539,false,0xecc17a,2)
 letterBox(quarter,walls)
 const life=streetLife(quarter,data,walls,bike)
 recipient.root.position.set(-560.1,0,-97);recipient.root.rotation.y=-.48
 scene.add(player.root,bike,recipient.root)
 walls.add(-560.1,-97,.43,.38,-.48,1.73)
 markBoot('links')
 const stations=createStations(scene,walls,region.floor,data,area)
 streetReal?.connect({area,floor:region.floor,platforms:stations.platforms,districtClear:region.districtClear,roadClearance:region.roadClearance})
 markBoot('stations')
 const drawWoods=woodland(scene,[...stations.clearings,...mountain.clearings,...stationGround])
 const fitWorld=alignWorld(scene,sceneLinkRoots,pavement?.prepared)
 markBoot('alignment')
 const markers=new T.Scene()
 scene.add(markers)
 const arrows=directions(markers)
 const [left,north,right,south]=data.limits
 const pos={x:0,z:0},free=new T.Vector3(),dir=new T.Vector3()
 const ridge=mountainRoute()
 const inTown=()=>pos.x>=left&&pos.x<=right&&pos.z>=north&&pos.z<=south
 let floor=0
 // Collision, map routing and level selection keep their existing local Y.
 // Contacts, movement and renderable objects use physical world Y.
 const localLevel=()=>floor-terrainY(pos.x,pos.z)
 const surfaceAt=(x:number,z:number,previous:number)=>dessertShop.surface(x,z,lift(x,z,layerFloor(x,z,previous)??region.floor(x,z)))
 let yaw=0,pitch=.065,heading=0,stage=0,hour=15.64,time=0,jump=0,ride=false,speed=0,drag=false,photo=false,cruise=0,lastDrag=-100
 let oldYaw=0,borderTime=-5,lean=0,turnOff=Infinity
 const west=data.roads.find(v=>v.id==='166164157')!.p
 const track:[[number,number],...[number,number][]]=[[24,8.4],[15,6.9],[6,5.1],[1,4.3],[-3,3.24],[-6,1.82],...west]
 const plan=planner(data,walls,track)
 let manual=-1,tracking=true,route:{path:Pair[],distance:number}={path:[],distance:0}
 let hudTime=-1,wet=false
 const pedestrians=createCrowd(scene,cam,data,walls,bike,life,stations.platforms,{
  roads:area.roads,offset:baseArea.roads.length,corridors,floor:region.floor,
  cuts:roadSlices(area.roads,baseArea.roads.length,true),access:roadAccess(area.roads.length),
  directions:roadDirections(area.roads.length),tags:roadTags
 },closestStreet)
 const landingTools=import.meta.env.VITE_KAIYUAN100==='on'&&kaiyuanBoot?await import('./clockreal/kaiyuanBoot'):undefined
 const landingWarmup=landingTools&&earlyArt?landingTools.prepareKaiyuanLanding(scene,await earlyArt):undefined
 // Compile traffic, paving and the terrain against the same off-screen
 // pass before preparing the search and transit indices.
 if(import.meta.env.VITE_CLOCK300==='on'&&(location.hash==='#west300'||location.hash==='#east300')){
  // A start at either end would otherwise first link the distant facade
  // shader during the ride. Let the existing city stream supply its real
  // materials at boot. The first normal frame restores the player cells.
  region.update(new T.Vector3(-36,1.6,-4),false,false)
  draw.prepare()
 }
 if(!location.hash||location.hash==='#west'){
  const origin=kaiyuanBoot?new T.Vector3(-191.7628,0,-1280.7556):new T.Vector3(places[0][1],0,places[0][2])
  drawLand(origin,0)
  drawWoods(origin,world.height)
  draw.prepare()
 }
 markBoot('ground')
 const steps=makeFootsteps(scene,data,area)
 if(kaiyuanBoot)steps.prepare()
 const props=createProps(scene,cam,world,{
  walls:{obstructed:(x,z,y,r)=>walls.obstructed(x,z,y-terrainY(x,z),r)},floor:groundAt,structure:(x,z,y)=>region.cameraWall(x,z,y-terrainY(x,z)),
  bike,people:pedestrians.people,splash:pedestrians.splash},steps,notify,pauseInput)
 const book=ledger('street')
 const vehicles=createVehicles({scene,cam,bike,walls,groundAt,data,region,steps,bump:life.bump,isWet:()=>wet,notify,onExit:exitCar,onSites:openTrials,getHour:()=>hour,
  owns:id=>book.count(id)>0,character:()=>({avatar,head:player.root.getObjectByName('head')!})})
 function restoreEquipment(){
  vehicles.equip(book.bike)
  props.setSkin(book.skin)
 }
 restoreEquipment();book.watch(restoreEquipment)
 let showToken='',pendingUse:(()=>void)|undefined
 let parcel:{from:number,to:number,passed:boolean,ready:boolean}|undefined
 function resetProps(){
  actions.player.stop(true)
  pendingUse=undefined
  props.reset()
  if(showToken){book.cancelShow(showToken);showToken=''}
 }
 window.addEventListener('pagehide',()=>{if(showToken)resetProps()})
 const wharf=expansionPlaces.find(p=>p.id==='fz-donghai-wharf')
 const motion=new Locomotion((x,z)=>surfaceAt(x,z,localLevel()),(x,y,z,strength,side)=>{
  const deck=wharf!==undefined&&abs(y-terrainY(x,z)-.06)<.001&&hypot(x-wharf.x,z-wharf.z)<36
  steps.contact(x,y,z,strength,side,wet,deck)
 })
 type SeatChange={x:number,z:number,y:number,a:number,bx:number,bz:number,by:number,ba:number,progress:number}
 let transfer:SeatChange|undefined,brakeToPark=false
 motion.setStyle(avatar.gait)
 const actions=actionControls(pauseInput,()=>{
  if(props.showActive)return '请等烟花演出结束再做动作'
  if(air.active||god.active)return '请先退出飞行再做单人动作，划拳可直接开始'
  if(ride||transfer)return '单人动作需先下车，按 I 可直接划拳'
  if(photo&&props.id)return '请先收起拍照道具，按 I 可直接划拳'
  if(motion.jumping||motion.speed>.12||motion.stumble>.01||motion.brace>.1)return '请站稳再做单人动作，按 I 可直接划拳'
  return ''
 },()=>{
  if(props.id)props.key('KeyX',false)
  if(photo){
   $('photoPerson').hidden=false;$('photoFire').hidden=true
   if(!actions.player.clip)framePortrait()
   showPhotographer(true)
  }
 },local=>{
  if(local||photo||air.active||god.active)openDuel()
  else{document.body.classList.remove('clean');nearby.host()}
 })
 // A round only takes control of the two poses and the camera arm. The
 // world's existing render loop, weather, lighting and passers-by stay live.
 const street=streetDuel(scene,cam,world,{
  floor:groundAt,free:passable,
  wall:(x,z,y)=>walls.obstructed(x,z,y-terrainY(x,z),.19)||region.cameraWall(x,z,y-terrainY(x,z))
 })
 const parkedScooter={position:new T.Vector3(),rotation:new T.Euler(),visible:false}
 const duel=createDuel(steps,()=>{
  bike.position.copy(parkedScooter.position);bike.rotation.copy(parkedScooter.rotation)
  bike.visible=parkedScooter.visible;bike.userData.mounted(motion.seat>.54)
  pauseInput();hudTime=-1
 },street)
 function openDuel(link?:LiveRound){
  if(vehicles.active){notify('请先按 E 停车下车');return}
  if(sailing||explorer.isOpen()||panel.open||closet.active||duel.active||shop.active||market.active||trials.active||transit.active||hill.active)return
  if(actions.active)actions.close()
  if(!link)nearby.cancel()
  pauseInput();props.detach();hudTime=-1
  // The walker stays exactly where they are. In free flight, use the ground
  // below the current view and keep the original flight pose for the return.
  const aerial=god.active?cam.position:air.active?air.target:undefined
  const ground=aerial?landingNear([aerial.x,aerial.z],42):undefined
  const [x,z]=ground??[pos.x,pos.z]
  cam.getWorldDirection(dir)
  const anchor=link?.site??{x,y:ground?(groundAt(x,z)??0):floor,z,bearing:atan2(-dir.x,-dir.z)}
  const site=street.place(player,anchor.x,anchor.y,anchor.z,anchor.bearing)
  parkedScooter.position.copy(bike.position);parkedScooter.rotation.copy(bike.rotation);parkedScooter.visible=bike.visible
  // Put the scooter on its stand only when it occupies the playing space.
  if(bike.visible&&(ride||transfer||hypot(site.x-bike.position.x,site.z-bike.position.z)<1.89)){
   bike.visible=false;bike.userData.mounted(false)
   for(const offset of [-1.7,1.7,-2.5,2.5]){
    const a=site.yaw,u=site.x+offset*cos(a)-1.3*sin(a),v=site.z-offset*sin(a)-1.3*cos(a)
    if(!clearBike(u,v,a+1.16))continue
    bike.position.set(u,(groundAt(u,v)??floor)+.009,v)
    bike.rotation.set(0,a+1.16,0,'YXZ');bike.visible=true;break
   }
  }
  duel.open(avatar,link)
 }
 $('duelRide').onclick=()=>openDuel()
 let crowd=0
 let tapTime=0,tapForward=0,tapSide=0
 let refreshLandingHUD:(()=>void)|undefined
 const target=()=>waypoint||trip.active||!inTown()?undefined:manual>=0?destinations[manual]:tracking?stops[stage]:undefined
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
 function spawn(i=0,landmark=-1,landing?:{x:number,z:number,a:number},parkLeft=false,byBus=false){
  vehicles.leave();parcel=undefined
  // A bus ride is a real travel event. Other respawns cannot carry an order.
  if(!byBus||!delivery?.active){
   delivery?.cancel(true)
   dessertShop.putAway()
  }
  ridge.stop()
  resetProps();life.clear()
  const [,u,v,b]=places[i]
  const {x,z,a}=landing??(landmark<0?{x:u,z:v,a:b}:region.spawn(landmark))
  floor=groundAt(x,z)??terrainY(x,z)
  pos.x=x;pos.z=z;yaw=heading=a;follow.reset()
  speed=jump=cruise=lean=crowd=tapTime=0;ride=false;lastDrag=-100;hints(false)
  brakeToPark=false;transfer=undefined;motion.reset(x,z,floor,a)
  hudTime=-1;drag=false;$('notice').style.opacity='0'
  bike.visible=false
  for(const offset of parkLeft?[-2.8,-2.1,-1.47,2.1]:[1.47,-1.47,2.1,-2.1]){
   const u=x-cos(a)*offset,v=z+sin(a)*offset
   if(clearBike(u,v,a+.88)){
    bike.position.set(u,(groundAt(u,v)??floor)+.009,v);bike.rotation.set(-Math.atan(grade(u,v,a+.88)),a+.88,0,'YXZ');bike.visible=true
    break
   }
  }
  keys.clear()
  if(waypoint)recalculate()
  refreshLandingHUD?.()
 }
 const previewCast=location.hash==='#characters'||document.body.hasAttribute('data-cast')
 const foodStart=foodSites.find(r=>location.hash==='#'+r.poi.id||location.hash==='#delivery'&&r.id==='lanshi')
 const clockStart=location.hash==='#clock',shopStart=location.hash==='#bingzhengtang'||!!foodStart
 if(shopStart&&!previewCast){
  spawn(0,-1,foodStart?.start??bingzhengStart)
  bike.visible=tracking=false
 }else if(clockStart&&!previewCast){
  spawn(0,-1,{x:-8.87,z:-.224,a:-Math.PI/2-.15})
  follow.streetLift=.194
  tracking=false
 }else if(streetReal&&!previewCast&&(!streetReal.world||location.hash==='#west300'||location.hash==='#east300')){
  streetReal.shortcuts(pose=>{
   if(photo||duel.active||air.active||god.active||sailing||vehicles.active||trip.active||transfer)return
   spawn(0,-1,pose)
   heading=yaw;ride=true;bike.visible=true;motion.seat=motion.park=1
   tracking=false
  })
  spawn(0,-1,location.hash==='#east'?streetReal.east:streetReal.start)
  heading=yaw;ride=true;bike.visible=true;motion.seat=motion.park=1
  tracking=false
 }else if(streetTrial&&!previewCast){
  spawn(0,-1,streetTrial.start)
  follow.streetLift=.195
  tracking=false
 }else if(west100&&!previewCast){
  spawn(0,-1,west100.start)
  follow.streetLift=.239
  follow.wheel(365)
  tracking=false
 }else if(location.hash==='#fireworks'&&!previewCast){
  // Use the existing open forecourt so passing traffic and pedestrians
  // won't obscure the low jets. Ordinary street starts stay unchanged.
  spawn(0,0,undefined,true)
 }else spawn(previewCast?1:0)
 let rideHintTime=-8,blockedTime=0
 function setRidingUI(){
  $('hud').classList.toggle('cycling',trip.active)
  $('rideNav').hidden=$('rideConsole').hidden=!trip.active
  $('fromClock').hidden=true
  $('locate').title='查看全城地图 (M)'
  $('locate').setAttribute('aria-label','打开全城地图')
  $('guide').hidden=true;arrows([],0,false);hudTime=-1
  if(trip.active)$('tips').innerHTML=shortcuts([['W','前进'],['A D','转向'],['空格','刹车']])
  else hints(ride)
 }
 function endRide(){
  if(cruise===2){cruise=0;speed=0}
  trip.clear();setRidingUI()
 }
 function beginRide(initial=false){
  if(delivery?.active){notify('请先完成外卖，或按 0 取消订单');return}
  parcel=undefined
  ridge.stop()
  if(panel.open)panel.close()
  if(waypoint)clearNavigation()
  keys.clear();drag=false;manual=-1;cruise=0
  trip.start(pos.x,pos.z)
  if(!ride){
   if(initial&&clearBike(pos.x,pos.z,yaw)){
    heading=yaw;ride=true;bike.visible=true;motion.seat=motion.park=1
   }else toggleRide()
  }
  setRidingUI()
 }
 function action(){
  if(trip.arrived){endRide();return}
  auto()
 }
 $('rideAction').onclick=action
 $('mount').onclick=toggleRide
 $('fromClock').onclick=()=>beginRide()
 $('rideStop').onclick=endRide
 $('rideCancel').onclick=()=>{panel.close();endRide()}
 $('rideGo').onclick=()=>{
  if(trip.active){panel.close();action();return}
  beginRide()
 }
 $('rideOverview').onclick=()=>open('route')
 function cleanup(){
  parcel=undefined
  ridge.stop()
  resetProps();life.clear()
  if(explorer.isOpen())closeExplorer()
  if(god.active)exitFlight(false)
  aerialPoint=undefined
  if(panel.open)panel.close()
  if(photo)togglePhoto()
  if(trip.active)endRide()
  keys.clear();drag=false;manual=-1;cruise=speed=0
  document.body.classList.remove('clean')
  $('notice').style.opacity='0'
 }
 function flyTo(i:number){
  cleanup();selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet();air.open(i)
  player.root.visible=bike.visible=false;recipient.root.visible=false
  if(hour<7||hour>17.5)hour=14
 }
 function toTown(i=0){
  cleanup();selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet();air.close();spawn(i);recipient.root.visible=true
 }
 function landAt(i:number){
  cleanup();selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet();air.close();spawn(0,i);recipient.root.visible=true
  notify('已到达 · '+sites[i].short+'　按 G 返回航拍')
 }
 function flyPlace(place:ExpansionPlace){
  cleanup();selectedPlace=place;selectedStreetId=undefined;plans?.highlightStreet();air.openFree(place.x,place.z,place.name,`${place.district} · ${place.town}`,place.radius,place.yaw)
  player.root.visible=bike.visible=false;recipient.root.visible=false
  if(hour<7||hour>17.5)hour=14
 }
 function walkToPlace(place:ExpansionPlace){
  const preferred=place.id.startsWith('heritage-')?heritageLanding(place):landingFor(place.id)
  if(!preferred){notify('这个地点还没有可验证的落地点');return}
  const candidates=[preferred]
  for(let radius=3;radius<=96;radius+=3)for(let j=0;j<16;j++){
   const a=j*PI/8;candidates.push({x:preferred.x+radius*sin(a),z:preferred.z+radius*cos(a),a:preferred.a})
  }
  const landing=candidates.find(p=>region.floor(p.x,p.z)!==null&&!walls.obstructed(p.x,p.z,0,.65))
  if(!landing){notify('附近没有可落脚的地面，请先查看航拍');return}
  cleanup();selectedPlace=place;selectedStreetId=undefined;plans?.highlightStreet();air.close();spawn(0,-1,landing);recipient.root.visible=false
  notify('已到达 · '+place.name)
 }
 function crossingAt(x:number,z:number){
  return inferredCrossings.find(span=>span.parts.some(({a,b,start,end})=>{
   const dx=b[0]-a[0],dz=b[1]-a[1],n=hypot(dx,dz)
   if(!n)return false
   const along=((x-a[0])*dx+(z-a[1])*dz)/n
   return along>=start&&along<=end&&abs((x-a[0])*dz-(z-a[1])*dx)<=span.width*n/2
  }))
 }
 // Use actual proximity, not the last map selection. Both doors share
 // the rest of their path, so the door radius stops before the junction.
 function nearbyEntrance(x:number,z:number){
  // 村口步道不一定接入城镇街段。站牌旁显示站名，走到门楼显示目录村名。
  for(const {gate,town,village} of villageStops.values()){
   if(abs(x-gate[0])<20&&abs(z-gate[1])<25)
    return {name:village+'入口',area:townLabel('南安市',town)}
  }
  for(const id of ['base-lot:1542','base-lot:1543']){
   const door=buildingLink(id)?.path[0]
   if(door&&hypot(x-door[0],z-door[1])<=4.5)return {name:'底图楼 · '+id.slice(9)}
  }
  for(const route of ferryRoutes)for(const side of [0,1]){
   const [u,v]=side?route.island:route.main
   if(hypot(x-u,z-v)>9)continue
   const street=streetById(route.streetIds[0])
   return {name:route.name+' · '+(side?'岛侧':'大陆侧'),area:street?townLabel(street.district,street.town):'游戏渡口'}
  }
 }
 const areaLabel=(x:number,z:number,oldTown:boolean)=>{
  const near=nearbyEntrance(x,z)
  if(near?.area)return near.area
  const street=selectedStreetId??crossingAt(x,z)?.streets[0]
  const selected=street?streetById(street):undefined
  if(selected&&streetDistanceAt(selected,x,z)<streetSelectionRadius(selected)){
   return townLabel(selected.district,selected.town,selected.townBasis==='place')
  }
  if(oldTown)return '鲤城'
  let closest:ExpansionPlace|undefined,distance=Infinity
  for(const place of expansionPlaces){const d=hypot(x-place.x,z-place.z);if(d<distance){distance=d;closest=place}}
  if(closest&&distance<Math.max(160,closest.radius*3)){
   const district=closest.district.replace(/区$/,'').replace(/市$/,'')
   const town=closest.town==='晋江经济开发区（五里园，跨镇片区）'?'五里园':closest.town.replace(/(?:街道|镇|乡)$/,'')
   return `${district} · ${town}`
  }
  const nearby=closestStreet(x,z)
  const admin=administrativeArea(x,z)
  if(admin?.town)return townLabel(admin.district,admin.town)
  if(nearby&&(!admin||admin.district===nearby.street.district)){
   const {street}=nearby
   return townLabel(street.district,street.town,street.townBasis==='place')
  }
  if(admin)return townLabel(admin.district)
  const [bridgeX,bridgeZ]=area.sites[3]
  if(hypot(x-bridgeX,z-bridgeZ)<900)return '洛阳江'
  return '泉州'
 }
 const streetRadius=(corridor:StreetCorridor)=>{
  let length=0
  for(let i=1;i<corridor.points.length;i++)length+=hypot(corridor.points[i][0]-corridor.points[i-1][0],corridor.points[i][1]-corridor.points[i-1][1])
  return clamp(length*.56+24,55,900)
 }
 const streetSelectionRadius=(corridor:StreetCorridor)=>Math.max(45,Number(corridor.width||0)*3+18)
  const resolvedStreetLandings=new Map<string,{x:number,z:number,a:number}>()
  function safeStreetLanding(id:string){
   const cached=resolvedStreetLandings.get(id)
   if(cached)return cached
   const corridor=streetById(id),preferred=declaredStreetLanding(id)
   if(!corridor||!preferred)return undefined
   const safe=(point:{x:number,z:number})=>passable(point.x,point.z,.65)&&streetDistanceAt(corridor,point.x,point.z)<=Math.max(6,Number(corridor.width||0)*.75+3)
   if(safe(preferred)){resolvedStreetLandings.set(id,preferred);return preferred}
   for(let radius=.25;radius<=18;radius+=.25){
    let landing:{x:number,z:number,a:number}|undefined
    for(let spoke=0;spoke<32;spoke++){
     const a=spoke*PI/16,point={x:preferred.x+radius*sin(a),z:preferred.z+radius*cos(a),a:preferred.a}
     if(safe(point)){landing=point;break}
    }
    if(landing){resolvedStreetLandings.set(id,landing);return landing}
   }
   const routeCandidates:{x:number,z:number,a:number,distance:number}[]=[]
   const lateralLimit=clamp(Number(corridor.width||0)*.5+3,3,16),sampleStep=.5
   for(let i=1;i<corridor.points.length;i++){
    const [ax,az]=corridor.points[i-1],[bx,bz]=corridor.points[i],dx=bx-ax,dz=bz-az,length=hypot(dx,dz)
    if(length<.01)continue
    const samples=Math.max(1,Math.ceil(length/sampleStep)),nx=-dz/length,nz=dx/length,heading=atan2(dx,dz),offsetSteps=Math.ceil(lateralLimit/sampleStep)
    for(let sample=0;sample<=samples;sample++){
     const t=sample/samples,cx=ax+dx*t,cz=az+dz*t
     for(let offsetIndex=-offsetSteps;offsetIndex<=offsetSteps;offsetIndex++){
      const offset=offsetIndex*sampleStep,x=cx+nx*offset,z=cz+nz*offset
      routeCandidates.push({x,z,a:heading,distance:hypot(x-preferred.x,z-preferred.z)})
     }
    }
   }
   routeCandidates.sort((a,b)=>a.distance-b.distance)
   for(const candidate of routeCandidates){
    if(safe(candidate)){const landing={x:candidate.x,z:candidate.z,a:candidate.a};resolvedStreetLandings.set(id,landing);return landing}
   }
   return undefined
  }
 function flyStreet(id:string){
   const corridor=streetById(id),landing=safeStreetLanding(id)
  if(!corridor||!landing){notify('这段街景尚无有效落点');return}
  cleanup();selectedPlace=undefined;selectedStreetId=id;plans?.focusStreet(id)
  air.openFree(landing.x,landing.z,corridor.name,`${corridor.district} · ${corridor.town}`,streetRadius(corridor),corridor.heading)
  player.root.visible=bike.visible=recipient.root.visible=false
  if(hour<7||hour>17.5)hour=14
 }
 function walkStreet(id:string){
   const corridor=streetById(id),landing=safeStreetLanding(id)
   if(!corridor||!landing){notify('这段街景门口及邻近街面都没有安全落点');return}
  cleanup();selectedPlace=undefined;selectedStreetId=id;plans?.focusStreet(id);air.close()
  spawn(0,-1,landing);player.root.visible=true;recipient.root.visible=false
  notify('已到达 · '+corridor.name+'　W 沿街前进')
 }
 function landCamera(){
  if(aerialPoint&&hypot(air.target.x-aerialPoint.x,air.target.z-aerialPoint.z)<64){visitPoint(aerialPoint,'walk');return}
  if(!air.city){landAt(air.current);return}
  const p=air.target
  if(selectedPlace&&hypot(p.x-selectedPlace.x,p.z-selectedPlace.z)<=Math.max(180,selectedPlace.radius*7)){
   walkToPlace(selectedPlace);return
  }
  if(selectedStreetId){
   const corridor=streetById(selectedStreetId)
   if(corridor&&streetDistanceAt(corridor,p.x,p.z)<=Math.max(120,streetRadius(corridor)*1.5)){walkStreet(selectedStreetId);return}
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
  if(delivery.active){notify('配送中可按 V 查看空中视角，返回后继续送餐');return}
  if(selectedStreetId){
   const corridor=streetById(selectedStreetId)
   if(corridor&&streetDistanceAt(corridor,pos.x,pos.z)<=Math.max(180,streetRadius(corridor)*1.5)){
    cleanup();air.openFree(pos.x,pos.z,corridor.name,`${corridor.district} · ${corridor.town}`,streetRadius(corridor),corridor.heading)
    player.root.visible=bike.visible=recipient.root.visible=false;return
   }
  }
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
 $('allPlaces').onclick=openExplorer
 $('land').onclick=landCamera
 $('toStreet').onclick=()=>toTown()
 $('airPhoto').onclick=shoot
 document.querySelectorAll<HTMLButtonElement>('#stops [data-site]').forEach(b=>b.onclick=()=>flyTo(Number(b.dataset.site)))
 if(matchMedia('(pointer:coarse)').matches)set('airTips','单指旋转　双指缩放或平移　双击复位')
 const hashes=['#mintai','#museum','#pavilion','#luoyang']
 const initial=hashes.indexOf(location.hash)
 const closet=wardrobe(async (next,title)=>{
  const changed=title!==equipped
  equipped=title
  const titleSaved=saveTitle(equipped)
  const saved=await saveOutfit(next)
  if(JSON.stringify(next)!==JSON.stringify(avatar)){
   // Props own their own meshes, detach before releasing the old avatar.
   props.detach();vehicles.clearDrivers()
   scene.remove(player.root);player.dispose()
   avatar=next;look=next.template;player=protagonist(look,avatar)
   scene.add(player.root);motion.setStyle(next.gait)
  }
  plate.set(equipped,avatar)
  notify(!saved||!titleSaved?'已应用，浏览器未允许保存':changed?(title?'已佩戴 · '+title.name:'已卸下称号'):
   displayName(next)+' · 角色已保存')
 })
 function choosePlayer(){
  pauseInput()
  closet.open(avatar,equipped)
 }
 $('cast').onclick=choosePlayer
 $('looks').onclick=choosePlayer
 const locationName=()=>{
  const {x,z}=pos
  if(dessertShop.nearby(x,z))return dessertShop.current(x,z)?.name??'秉正堂 · 天后宫店'
  if(trip.active&&trip.away<49)return trip.street
  const summit=mountain.nameAt(x,z)
  if(summit)return summit
  if(sailing)return sailing.route.name
  const platform=transit.nearby()
  if(platform)return platform.name
  const entrance=nearbyEntrance(x,z)
  if(entrance)return entrance.name
  const span=crossingAt(x,z)
  if(span?.water===6967611)return '九十九溪 · 跨水路面'
  if(span?.id.startsWith('inferred5:'))return span.basis
  const selectedStreet=selectedStreetId?streetById(selectedStreetId):undefined
  if(selectedStreet&&streetDistanceAt(selectedStreet,x,z)<streetSelectionRadius(selectedStreet))return selectedStreet.name
  if(import.meta.env.VITE_XINHUA==='on'&&inXinhua(x,z))return '新华路 · 样段'
  if(z< -23&&z> -2480&&x> -300&&x<310){
   const p=trip.way.nearest(x,z)
   if(p.d<24)return p.at<trip.cues[1].at?'中山北路':p.at<trip.cues[2].at?'北门街':p.at<trip.cues[3].at?'朝天门环岛':p.at<trip.cues[5].at?'泉山路':p.at<trip.cues[6].at?'北清东路':'馆前广场'
  }
  if(!inTown()){
   let closest:ExpansionPlace|undefined,distance=Infinity
   for(const place of expansionPlaces){const d=hypot(x-place.x,z-place.z);if(d<distance){distance=d;closest=place}}
   if(closest&&distance<Math.max(90,closest.radius*5))return closest.name
   const nearest=closestStreet(x,z)
   if(nearest)return nearest.distance<Math.max(70,nearest.street.width*4)?nearest.street.name:nearest.street.town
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
 // Check the entire crossing, not just the seat or the dismount endpoint.
 function seatPath(x:number,z:number){
  const n=Math.ceil(hypot(x-pos.x,z-pos.z)/.115)
  let y=floor
  for(let i=1;i<=n;i++){
   const u=pos.x+(x-pos.x)*i/n,v=pos.z+(z-pos.z)*i/n
   const h=groundAt(u,v)
   if(h===null||abs(h-y)>.21||abs(h-floor)>.29||!passable(u,v,.326))return
   y=h
  }
  return y
 }
 function toggleRide(){
  delivery?.stop()
  ridge.stop()
  if(motion.jumping||god.active||air.active||photo)return
  if(!ride&&dessertShop.inside(pos.x,pos.z)){notify('请出店后再骑车');return}
  actions.player.stop(true)
  if(vehicles.active){exitCar();return}
  if(!delivery?.active&&!ride&&!transfer&&!trip.active&&!parcel&&vehicles.near(pos.x,pos.z)){
   if(vehicles.enter()){pauseInput();props.enable(false);bike.visible=player.root.visible=false}
   return
  }
  if(transfer){ride=!ride;cruise=0;hints(ride);return}
  if(ride&&abs(speed)>.5){
   brakeToPark=!brakeToPark;cruise=0
   notify(brakeToPark?'正在刹车，停稳后下车':'继续骑行')
   return
  }
  let change:SeatChange|undefined
  if(!ride){
   const candidates:number[][]=[]
   if(bike.visible&&hypot(pos.x-bike.position.x,pos.z-bike.position.z)<1.85)
    candidates.push([bike.position.x,bike.position.z,bike.rotation.y])
   for(const side of [.83,-.83,.63,-.63,0])candidates.push([pos.x+cos(yaw)*side,pos.z-sin(yaw)*side,yaw])
   for(const [bx,bz,ba] of candidates){
    const by=seatPath(bx,bz)
    if(by===undefined||!clearBike(bx,bz,ba))continue
    change={...pos,a:heading,y:floor,bx,bz,by,ba,progress:0};break
   }
   if(!change){notify('这里太窄，往路中间走两步再骑车');return}
  }else{
   for(const a of [-PI/2,PI/2,-2.25,2.25,PI,0]){
    const r=a===PI||!a?1.42:.91
    const x=pos.x+sin(heading+a)*r,z=pos.z+cos(heading+a)*r
    const y=seatPath(x,z)
    if(y===undefined||!passable(x,z,.36))continue
    change={x,z,y,a:heading,bx:pos.x,bz:pos.z,by:floor,ba:heading,progress:1};break
   }
   if(!change){notify('请在宽一点的地方下车');return}
  }
  props.enable(false)
  transfer=change;lean=cruise=speed=tapTime=0;ride=!ride;brakeToPark=false
  const {x,z,y,a,bx,bz,by,ba,progress}=change
  motion.reset(x,z,y,a)
  motion.mountSide=Math.sign((x-bx)*cos(ba)-(z-bz)*sin(ba))||1
  motion.seat=progress;motion.park=progress
  bike.visible=true;bike.position.set(bx,by+.009,bz);bike.rotation.set(-Math.atan(grade(bx,bz,ba)),ba,0,'YXZ')
  hints(ride)
 }
 function changeSeat(dt:number,moving:boolean){
  const t=transfer!
  t.progress=clamp(t.progress+(ride?1:-1)*dt*(moving?2.85:1.56),0,1)
  const w=T.MathUtils.smoothstep(t.progress,0,1)
  pos.x=T.MathUtils.lerp(t.x,t.bx,w);pos.z=T.MathUtils.lerp(t.z,t.bz,w)
  floor=T.MathUtils.lerp(t.y,t.by,w);heading=mixAngle(t.a,t.ba,T.MathUtils.smoothstep(t.progress,0,.7))
  motion.seat=T.MathUtils.smoothstep(t.progress,.19,1)
  motion.park=T.MathUtils.smoothstep(t.progress,.66,1)
  motion.handleX=(t.bx-pos.x)*cos(heading)-(t.bz-pos.z)*sin(heading)
  motion.handleZ=(t.bx-pos.x)*sin(heading)+(t.bz-pos.z)*cos(heading)
  if(t.progress===(ride?1:0)){
   transfer=undefined
   if(!ride){
    motion.reset(pos.x,pos.z,floor,heading)
    steps.contact(pos.x,floor,pos.z,.56,motion.mountSide,wet)
   }
  }
 }
 const atGate=()=>hypot(pos.x+562,pos.z+96.5)<12&&abs(pos.x+562)<7
 const canCruise=()=>pos.x<=24&&pos.x>=-719&&(abs(pos.z-routeZ(pos.x))<=5.2||atGate())
 function storeCup(){
  if(delivery.active){notify('这是待送餐品，按 0 查看或取消订单');return}
  const dish=dessertShop.dish
  dessertShop.putAway();hudTime=-1
  notify('已收起'+dish)
 }
 // A pedestrian facing the door on West Street can be within cruise range.
 // Let the shop handle F here, without taking over a rider's transport jobs.
 function foodApproach(){
  if(ride||transfer||parcel||trip.active||waypoint||cruise)return false
  const shop=dessertShop.current(pos.x,pos.z)
  return !!shop&&(shop.inside(pos.x,pos.z)||(
   shop.d(pos.x,pos.z)>=-5.4&&Math.abs(shop.u(pos.x,pos.z)-shop.entry)<1.52&&Math.cos(yaw-shop.facing)>.62))
 }
 function auto(){
  if(delivery?.active){delivery.interact();return}
  if(!ride&&!transfer&&!parcel&&!trip.active&&dessertShop.atCounter(pos.x,pos.z)){
   if(dessertShop.carrying){notify('手上已有'+dessertShop.dish+'，按 X 收起');return}
   const shopHere=dessertShop.current(pos.x,pos.z)
   if(motion.jumping){notify('请站稳后取餐');return}
   if(!dessertShop.take(pos.x,pos.z)){notify('正在准备'+(shopHere?.dish??'四果汤')+'，请稍候');return}
   resetProps();hudTime=-1
   notify('已取餐 · '+(shopHere?shopHere.name+'　'+shopHere.dish:'秉正堂四果汤')+'　按 X 收起')
   return
  }
  if(foodApproach()){
   notify(dessertShop.carrying?'已取餐，按 X 收起':'请走到店内取餐台再按 F')
   return
  }
  if(parcel?.ready){deliver();return}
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
  if(waypoint){notify('自选路线请手动骑行，按 M 查看路线');return}
  if(!canCruise()){notify('回到西街主路上即可巡航');return}
  turnOff=Infinity
  if(parcel){
   if(!ride)toggleRide()
   if(ride){keys.clear();cruise=Math.sign(parcel.to-pos.x);lastDrag=-100;notify('西街跑腿 · 转向或刹车可接管')}
   return
  }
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
  if(sailing){notify('航行中请用 M 查看航线或更换导航');return}
  const help=kind==='help',cycling=kind==='route'||trip.active&&['map','mission','locate'].includes(kind)
  const regional=!cycling&&(kind==='city'||!help&&kind!=='town'&&(air.active||!inTown()))
  pauseInput()
  $('instructions').hidden=!help;$('atlas').hidden=help||regional||cycling;$('cityAtlas').hidden=!regional
  $('cyclingPlan').hidden=!cycling
  $('rideTab').setAttribute('aria-pressed',String(cycling))
  $('helpTab').setAttribute('aria-pressed',String(help))
  $('atlasTab').setAttribute('aria-pressed',String(!help&&!regional&&!cycling))
  $('cityTab').setAttribute('aria-pressed',String(regional&&!streetMode))
  $('streetTab').setAttribute('aria-pressed',String(regional&&streetMode))
  // Canvas labels use the visible CSS width for screen-space spacing.
  if(!panel.open)panel.showModal()
  if(cycling){
   travelMap.overview(pos.x,pos.z,yaw)
   const close=trip.way.nearest(pos.x,pos.z).d<95&&!air.active&&!god.active
   $('rideCancel').hidden=!trip.active||trip.arrived
   $('rideGo').hidden=god.active||!trip.active&&!close
   set('rideGo',trip.arrived?'完成骑行':trip.active?cruise===2?'暂停巡航':'沿线自动巡航':'从当前位置导航')
   set('rideExplanation',trip.arrived?'已到馆前广场。可以下车步行，或按 G 航拍博物馆。':trip.active||close?
    '沿绿色箭头骑行，按 F 开关巡航。转向和刹车可随时接管。':'到钟楼或沿线道路后即可从当前位置开始骑行。')
  }else if(regional){
   const p=position()
   const i=god.active?-1:selectedPlace?6+expansionPlaces.indexOf(selectedPlace):air.active?air.current:inTown()?4:region.nearest(pos.x,pos.z)
   if(!plans&&streetMode)prepareAtlas().highlightStreet(selectedStreetId)
   prepareAtlas().draw(p.x,p.z,p.yaw,i)
   Array.from($('cityGo').children).forEach(r=>{
    const index=Number((r as HTMLElement).dataset.mapIndex)
    r.firstElementChild?.setAttribute('aria-pressed',String(index===i))
   })
  }else if(!help){
   navigate()
   const away=air.active||god.active||!inTown()||trip.active
   townMap??=drawMaps(data)
   townMap(away?0:pos.x,away?0:pos.z,yaw,stage,true,away?[]:route.path,away?null:target()||null)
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
 }
 places.forEach(([title],i)=>{
  const row=document.createElement('div'),b=document.createElement('button'),n=document.createElement('button')
  b.textContent=title;b.setAttribute('aria-label',title);b.dataset.order='0'+(i+1);b.title='快速前往'+title
  b.onclick=()=>{toTown(i);notify('已到达 · '+title)}
  n.innerHTML='<svg><use href="#i-route"/></svg>';n.title='导航至'+title;n.setAttribute('aria-label',n.title)
  n.onclick=()=>{
   if(waypoint)clearNavigation()
   panel.close();manual=i;cruise=speed=0;hudTime=-1;notify('沿路前往 · '+title)
  }
  row.append(b,n);$('go').append(row)
 })
 $('track').onclick=()=>{
  if(waypoint)clearNavigation()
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
 const streetDistrict=$<HTMLSelectElement>('streetDistrict'),streetTown=$<HTMLSelectElement>('streetTown'),streetSearch=$<HTMLInputElement>('streetSearch'),streetEvidenceFilter=$<HTMLSelectElement>('streetEvidenceFilter')
 const streetRows=$('streetRows'),streetDetails=$('streetDetails'),streetPane=$('streetPane')
 const streetMore=$<HTMLButtonElement>('streetMore')
 const shortTown=(town:string)=>town==='晋江经济开发区（五里园，跨镇片区）'?'五里园':town.replace(/(?:街道|镇|乡)$/,'')
 const streetValue=(value:unknown)=>typeof value==='string'?value:value===undefined||value===null?'':JSON.stringify(value)
 const expectedStreetTowns=townCoverage.reduce((n,row)=>n+row.expected,0)
 for(const district of new Set(townDirectory.map(row=>row.district)))streetDistrict.add(new Option(district,district))
 type CorridorRenderStatus={corridorId:string,requested:number,rendered?:number,retained?:number,skipped:number,skipReasons?:Record<string,number>,skippedItems?:Array<{id:string,reason:string}>}
 type CountyStreetStats={corridors:number,requestedBuildings:number,buildings:number,skippedBuildings:number,walks:number,footprints:number,skippedCount:number,byCorridor?:CorridorRenderStatus[]}
 const countyStreetStats=region.streetStats() as unknown as CountyStreetStats
 const streetRenderById=new Map((countyStreetStats.byCorridor??[]).map(status=>[status.corridorId,status]))
 const retainedCount=(status:CorridorRenderStatus|undefined)=>{
  const count=status?.rendered??status?.retained
  return Number.isFinite(count)?Number(count):undefined
 }
 // Use the same world bounds, ground masks and body clearance as walking.
 const sources={area,old:data,corridors}
 const accepted=new Set<string>()
 for(const corridor of corridors){
  const status=streetRenderById.get(corridor.id)
  if(!status||!retainedCount(status))continue
  const skipped=new Set(status.skippedItems?.map(row=>row.id))
  for(const building of corridor.buildings??[])if(!skipped.has(building.id))accepted.add(building.id)
 }
 const pois=buildPOIs(sources,accepted)
 pois.push(bingzhengPoint)
 if(!isolateShop)pois.push(...foodSites.map(r=>r.poi))
 const footageNames=new Map(footageBuildings.map(b=>[b.buildingId,footageInfo(b.buildingId).name]))
 const museum={...pois.find(p=>p.kind==='site'&&p.index===0)!,door:trip.end}
 const guide=$('guide'),guideIcon=guide.querySelector('svg')!,projected=new T.Vector3()
 const radar=$<HTMLCanvasElement>('radar')
 const [minX,minZ,maxX,maxZ]=region.bounds
 function passable(x:number,z:number,r=.31){
  if(!(x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ)||walls.obstructed(x,z,0,r))return false
  const h=region.floor(x,z)
  if(h===null||!Number.isFinite(h))return false
  return !mountain.blocked(x,z)&&(h===0&&placeSurface(x,z)===undefined||!touchesBlockedPlaceSurface(x,z,r))
 }
 // Validate the whole approach against the actual world, including the same
 // maximum floor change enforced by the walking loop. Never smooth across a bend.
 function inspectPath(path:Pair[],spacing=.2){
  let samples=0,distance=0,previous:number|undefined,previousLevel:number|undefined
  const result=(reason:string,point?:Pair)=>({ok:!reason,reason,point,samples,distance})
  if(!Array.isArray(path)||path.length<2||path.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))return result('路径无效')
  const step=Number.isFinite(spacing)?clamp(spacing,.05,1):.2
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],length=hypot(u-x,v-z)
   const count=max(1,Math.ceil(length/step))
   for(let j=i===1?0:1;j<=count;j++){
    const a=x+(u-x)*j/count,b=z+(v-z)*j/count
    if(j)distance+=length/count
    samples++
    if(!passable(a,b))return result('地面或墙体受阻',[a,b])
    previousLevel=layerFloor(a,b,previousLevel)??region.floor(a,b)!
    const h=lift(a,b,previousLevel)!
    if(previous!==undefined&&abs(previous-h)>.54)return result('地面高差超出步行范围',[a,b])
    previous=h
   }
  }
  return result('')
 }
 // Inspect only meshes currently attached to the visible scene. This function
 // never advances a stream, changes LOD, or creates geometry.
 function inspectGround(x:number,z:number){
  if(!Number.isFinite(x)||!Number.isFinite(z))return []
  const ray=new T.Raycaster(new T.Vector3(x,2048,z),new T.Vector3(0,-1,0),0,2304)
  const hits:T.Intersection<T.Mesh>[]=[]
  scene.traverseVisible(obj=>{
   if(!(obj instanceof T.Mesh)||!obj.layers.test(cam.layers))return
   if(obj.renderOrder===-100&&obj.material instanceof T.ShaderMaterial)return // sky dome
   obj.raycast(ray,hits) // sort once after traversal, including instanced meshes
  })
  hits.sort((a,b)=>a.distance-b.distance)
  const seen=new Set<string>(),surfaces=[]
  const footprintIds=new Set<string>()
  // Merged city meshes have no per-house object name. Record the footprint
  // under the ray, without claiming a specific face is a surveyed roof.
  for(const {ring,id} of sceneGeometry().buildings){
   let inside=false
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j]
    if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))inside=!inside
   }
   if(inside)footprintIds.add(id)
  }
  for(const hit of hits){
   const mesh=hit.object,face=hit.face
   const mat=(Array.isArray(mesh.material)?mesh.material[face?.materialIndex??0]:mesh.material) as T.Material&{color?:T.Color,map?:T.Texture}
   if(!mat?.visible||mat.opacity===0)continue
   const y=hit.point.y,parents:string[]=[],flags:Record<string,unknown>={}
   let link=false
   for(let node:T.Object3D|null=mesh;node;node=node.parent){
    if(node!==mesh&&node.name)parents.push(node.name)
    if(sceneLinkRoots.has(node))link=true
    for(const [key,value] of Object.entries(node.userData)){
     if(typeof value==='boolean'||typeof value==='number'||typeof value==='string')flags[key]??=value
    }
   }
   const tint=mesh.geometry.getAttribute('color')
   const hex=face&&tint?new T.Color().fromBufferAttribute(tint,face.a).getHexString():mat.color?.getHexString()
   const key=[mesh.id,hit.instanceId,mat.uuid,hex,y.toFixed(5)].join('/')
   if(seen.has(key))continue
   seen.add(key)
   // The inferred crossing top has its own finish and elevation in county.ts.
   if((hex==='c7bda8'||hex==='929697')&&abs(y-terrainY(x,z)-.065)<.0001)flags.inferredCrossing=true
   const kind=flags.ferryId?(flags.deckHeight!==undefined?'ferry':'dock'):link?'sceneLink':flags.inferredCrossing||['d4c9b2','a7a398','7e8485'].includes(hex??'')?'road':
    ['99a77b','8cab65'].includes(hex??'')?'grass':hex==='a79f8f'?'sidewalk':
    mesh.parent===quarter&&mat.map&&abs(y)<.08?'oldPaving':'mesh'
   const roofCandidate=kind==='mesh'&&footprintIds.size>0&&y-terrainY(x,z)>2
   surfaces.push({name:mesh.name||mesh.geometry.name||mat.name||kind,y,kind,link,parents,flags,
    roofCandidate,footprintIds:roofCandidate?[...footprintIds]:undefined,
    tileLinkIds:link&&Array.isArray(mesh.userData.linkIds)?mesh.userData.linkIds.slice():undefined,
    meshId:mesh.id,instanceId:hit.instanceId,faceIndex:hit.faceIndex,material:mat.name||mat.type,color:hex?'#'+hex:null})
  }
  if(surfaces.length<=32)return surfaces
  const ground=groundAt(x,z)??0
  return surfaces.filter((hit,i)=>i<12||hit.link||abs(hit.y-ground)<.5).slice(0,32)
 }
 function probeSurface(x:number,z:number){
  return {floor:groundAt(x,z),base:terrainY(x,z),level:region.floor(x,z),deck:layerFloor(x,z),placeFloor:placeSurface(x,z),wall:walls.obstructed(x,z,0,.31),
   clearanceWall:walls.obstructed(x,z,0,.65),walkable:passable(x,z),inBounds:x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ}
 }
 function approachFor(point:POI){
  // Ordinary footprints have the map's building: prefix. Keep dedicated
  // landmark doors intact even when a model with the same ID has a link.
  return point.id.startsWith('building:')?buildingLink(point.id.slice(9)):undefined
 }
 const failure=(reason:string):PathResult=>({ok:false,path:[],distance:0,reason})
 function approachRoute(from:Pair,link:BuildingLink):PathResult{
  const {path}=link,check=inspectPath(path)
  if(!check.ok)return failure('楼前接路未确认 · '+check.reason)
  // Already on the approach? Join at the nearest valid projection so the
  // player does not have to return to the road before reaching the same door.
  let best=1.1,joining:Pair[]|undefined
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[x,z]=path[i],dx=x-a,dz=z-b
   const t=clamp(((from[0]-a)*dx+(from[1]-b)*dz)/(dx*dx+dz*dz||1),0,1)
   const p:Pair=[a+dx*t,b+dz*t],d=hypot(from[0]-p[0],from[1]-p[1])
   if(d<best&&inspectPath([from,p]).ok){
    joining=[from,p,...path.slice(0,i).reverse()]
    best=d
   }
  }
  if(joining){
   const verified=inspectPath(joining)
   if(verified.ok)return {ok:true,path:joining,distance:verified.distance}
  }
  const road=journey(router!,from,path.at(-1)!)
  if(!road.ok)return road
  const lastFerry=road.ferries?.at(-1)
  const end=(lastFerry?.after??road.path).at(-1)
  if(!end||hypot(end[0]-path.at(-1)![0],end[1]-path.at(-1)![1])>.01)return failure('路网未能接到楼前步道')
  if(lastFerry){
   const extended={...lastFerry,after:lastFerry.after.concat(path.slice(0,-1).reverse())}
   return {...road,distance:road.distance+check.distance,ferries:[...road.ferries!.slice(0,-1),extended]}
  }
  return {ok:true,path:road.path.concat(path.slice(0,-1).reverse()),distance:road.distance+check.distance}
 }
 function landingNear([x,z]:Pair,limit:number){
  if(passable(x,z,.65))return [x,z] as Pair
  for(let d=.5;d<=limit;d+=d<6?.5:d<24?1:2){
   for(let j=0;j<32;j++){
    const a=j*PI/16,u=x+d*sin(a),v=z+d*cos(a)
    if(passable(u,v,.65))return [u,v] as Pair
   }
  }
 }
 // The optional infill layer can change the wall probe. Keep verification
 // dynamic and isolate QA queries from the player's cached route.
 let router:ReturnType<typeof createRoadRouter>|undefined,qaRouter:typeof router
 function journey(network:NonNullable<typeof router>,from:Pair,to:Pair):PathResult{
  return network.journey(from,to)
 }
 let lastOrigin:Pair=[Infinity,Infinity],lastPlan=-Infinity
 function position(){
  if(god.active)return {x:cam.position.x,z:cam.position.z,yaw:god.yaw,air:true}
  if(air.active){
   cam.getWorldDirection(dir)
   return {x:cam.position.x,z:cam.position.z,yaw:atan2(dir.x,dir.z),air:true}
  }
  return {...pos,yaw,air:false}
 }
 const ferryHUD=ferryConsole($('hud'),{primary:boardOrLeave,turn:turnFerry,rate:changeFerryRate,map:openExplorer,photo:shoot})
 function dockHere(){
  if(sailing||photo||air.active||god.active||trip.active||transfer||motion.jumping)return
  return boardingAt(ferryRoutes,[pos.x,pos.z],path=>inspectPath(path,.1).ok)
 }
 function onboardRoute(active:FerryTrip):PathResult|undefined{
  if(!navRoute?.ok)return navRoute
  const water=active.waterLeft
  const segment={id:active.route.id,name:active.route.name,reverse:active.reverse,
   from:active.phase==='boarding'?active.from:active.vessel,to:active.to,water,
   after:navRoute.path,distance:active.remaining}
  return {ok:true,path:[],ferries:[segment,...navRoute.ferries??[]],distance:active.remaining+navRoute.distance}
 }
 function boardOrLeave(){
  if(sailing){
   if(sailing.phase==='arrived'){
    if(!passable(...sailing.to,.65)){notify('下船口受阻，请返航');return}
    sailing.leave();pauseInput();hudTime=-1
   }else notify('抵达后按 B 或点下船')
   return
  }
  const boarding=dockHere()
  if(!boarding)return
  if(ride){notify('请先按 E 下车再登船');return}
  const {route,reverse}=boarding
  const from=reverse?route.island:route.main,to=reverse?route.main:route.island
  if(!passable(...from,.65)||!passable(...to,.65)){notify('码头净空不足，暂时无法登船');return}
  pauseInput()
  parcel=undefined;resetProps();props.enable(false);life.clear()
  transfer=undefined;brakeToPark=false;speed=jump=lean=cruise=0
  manual=-1;tracking=false;bike.visible=recipient.root.visible=false
  selectedStreetId=undefined;selectedPlace=undefined
  ferryOrbit=ferryLift=0;ferryZoom=1
  sailing=new FerryTrip(boarding,[pos.x,pos.z],floor,groundAt(...to)!)
  document.body.classList.remove('clean')
  motion.reset(pos.x,pos.z,floor,heading)
  if(waypoint)recalculate()
  guide.hidden=true;arrows([],0,false);hudTime=-1
  ferryHUD(undefined,sailing,false)
  notify('沿栈桥登船 · 空格调速 · R 返航')
 }
 function changeFerryRate(){
  if(sailing?.phase!=='sailing')return
  sailing.cycleRate();hudTime=-1
 }
 function turnFerry(){
  if(!sailing?.returnTrip())return
  if(waypoint)recalculate()
  pauseInput();hudTime=-1
  notify('已调头 · 沿原航线返航')
 }
 function sail(dt:number){
  const active=sailing!,before=active.phase,x=pos.x,z=pos.z
  active.step(dt,!!held('ShiftLeft','ShiftRight'))
  ;[pos.x,pos.z]=active.passenger
  floor=active.y;heading=active.heading;yaw=active.yaw
  if(active.phase!==before){
   hudTime=-1
   if(active.phase==='arrived')notify('船已靠岸 · 按 B 下船或 R 返航')
   if(active.phase==='sailing')motion.reset(pos.x,pos.z,floor,heading)
  }
  if(active.phase==='landed'){
   sailing=undefined;pauseInput()
   yaw=heading=active.heading;lastDrag=-100
   motion.reset(pos.x,pos.z,floor,heading);follow.reset()
   player.root.visible=true
   if(waypoint)recalculate()
   hints(false);notify(waypoint?'已下船 · 继续按地图导航':'已下船 · 可沿街步行')
   return
  }
  if(active.phase==='boarding'||active.phase==='leaving'){
   const length=hypot(pos.x-x,pos.z-z)
   if(length>0&&dt>0){
    motion.plan(dt,heading,(pos.x-x)/length,(pos.z-z)/length,length/dt,floor)
    motion.commit(dt,pos.x,pos.z,floor,pos.x-x,pos.z-z)
   }
  }
  player.root.visible=true
 }
 function sailCamera(){
  const a=yaw+ferryOrbit,distance=ferryZoom*(cam.aspect<.9?18:12)
  const dx=sin(a),dz=cos(a)
  cam.position.set(pos.x-dx*distance,6.1*ferryZoom+ferryLift,pos.z-dz*distance)
  cam.lookAt(pos.x+dx*2,1.15,pos.z+dz*2);cam.updateMatrixWorld()
 }
 function rideRoute():PathResult{
  const {way,join,joinAt,joinEnd,at,arrived,distance}=trip
  if(arrived)return {ok:true,path:[],distance:0}
  const start=join?joinEnd:at
  const path:Pair[]=join?[join.sample(joinAt),...join.points.filter((_,i)=>join.distance[i]>joinAt)]:[way.sample(start)]
  path.push(...way.points.filter((_,i)=>way.distance[i]>start))
  return {ok:true,path,distance}
 }
 function live():Live{
  const p=position()
  if(sailing){
   const {reverse,progress,phase}=sailing
   return {...p,yaw:sailing.yaw,ferry:{id:sailing.route.id,reverse,progress,phase},waypoint,route:onboardRoute(sailing)}
  }
  if(trip.active&&!p.air)return {...p,waypoint:museum,route:rideRoute()}
  if(waypoint)return {...p,waypoint,route:navRoute}
  if(!p.air&&target()&&route.path.length){
   const legacy=manual>=0?pois.find(point=>point.kind==='old'&&point.index===manual):undefined
   return {...p,waypoint:legacy,route:{...route,ok:true}}
  }
  return p
 }
 function recalculate(){
  if(delivery?.active){delivery.progress(true);return}
  if(!waypoint)return
  const {x,z}=position()
  lastOrigin=sailing?sailing.to:[x,z];lastPlan=time
  router??=createRoadRouter(sources,passable,{level:localLevel})
  const approach=approachFor(waypoint)
  navRoute=approach?approachRoute(lastOrigin,approach):journey(router,lastOrigin,waypoint.door)
  hudTime=-1
 }
 function clearNavigation(){
  if(delivery?.active){notify('配送路线已保留，按 0 查看或取消订单');return}
  resetNavigation()
 }
 function resetNavigation(){
  parcel=undefined
  if(trip.active)endRide()
  tracking=false
  waypoint=undefined;navRoute=undefined
  manual=-1;cruise=speed=0;hudTime=-1
  guide.hidden=true;arrows([],0,false)
  $('clearNav').hidden=true
 }
 function selectPoint(point:POI){
  if(delivery.active)return failure('配送中已为你保留路线，按 0 查看订单')
  clearNavigation()
  const link=approachFor(point)
  if(point.id.startsWith('building:')&&!link)return failure('入口待核，暂不提供楼前导航')
  const street=!link&&point.kind==='street'&&point.streetId?safeStreetLanding(point.streetId):undefined
  const door=link?link.path[0]:street?[street.x,street.z] as Pair:
   passable(...point.door)?point.door:landingNear(point.door,point.kind==='street'?24:12)
  waypoint=door?{...point,door}:point
  if(door)recalculate()
  else{
   const {x,z}=position()
   lastPlan=time;lastOrigin=[x,z]
   navRoute={ok:false,path:[],distance:0,reason:'落点附近没有可通行的地面'}
  }
  return sailing?onboardRoute(sailing)??navRoute!:navRoute!
 }
 // RoadRouter reuses verified route segments after the first metre.
 // Limit expensive retry searches when a destination cannot be reached.
 function progressNavigation(){
  if(sailing||!waypoint||!navRoute)return
  if(delivery.active){
   delivery.progress(!navRoute.ok&&time-lastPlan>2.5)
   return
  }
  const {x,z}=pos,[tx,tz]=waypoint.door,drift=hypot(x-lastOrigin[0],z-lastOrigin[1])
  if(navRoute.ok&&hypot(tx-x,tz-z)<(approachFor(waypoint)?.path.length ? .55 : 2.2)&&navRoute.distance<5){
   const name=waypoint.name
   clearNavigation();notify('已到达 · '+name);return
  }
  if(navRoute.ok?drift>=1.05&&time-lastPlan>=.2:drift>=6&&time-lastPlan>=3)recalculate()
 }
 function pauseInput(){
  delivery?.stop()
  ridge.stop()
  props.cancel()
  keys.clear();drag=false;god.pause()
  motion.halt();tapTime=0
  if(world.hasPointerCapture(lastPointer)){
   if(air.active)world.dispatchEvent(new PointerEvent('pointercancel',{pointerId:lastPointer}))
   if(world.hasPointerCapture(lastPointer))world.releasePointerCapture(lastPointer)
  }
 }
 let viewingFacade:string|undefined
 function openExplorer(){
  if(panel.open)panel.close()
  pauseInput()
  if(waypoint&&(air.active||god.active))recalculate()
  else if(waypoint)progressNavigation()
  else if(!waypoint&&!trip.active)navigate()
  explorer.open()
  if(viewingFacade&&god.active)explorer.audit.focusFootage(viewingFacade)
 }
 function closeExplorer(){
  explorer.hide();pauseInput();hudTime=-1
 }
 function visitPoint(point:POI,mode:'walk'|'fly'){
  if(delivery.active){closeExplorer();notify('配送中不能快速前往，按 0 查看或取消订单');return}
  if(sailing){closeExplorer();notify('请先靠岸下船，途中可在地图选择导航');return}
  closeExplorer()
  const {x,z,name,index,kind}=point
  if(mode==='walk'){
   const link=approachFor(point)
   if(point.id.startsWith('building:')&&!link){notify('入口待核，请先查看航拍');return}
   const street=!link&&kind==='street'&&point.streetId?safeStreetLanding(point.streetId):undefined
   // A house visit must use its own approach, never the parent street entrance.
   const door=link?link.path[0]:street?[street.x,street.z] as Pair:landingNear(point.door,kind==='street'?32:18)
   if(link&&(!inspectPath(link.path).ok||!door||!passable(...door,.65))){
    notify('楼前入口暂无足够净空，请先查看航拍');return
   }
   if(!door){notify('附近没有安全落点，请移至街面或选择航拍');return}
   clearNavigation();cleanup();air.close()
   selectedStreetId=point.streetId;plans?.highlightStreet(selectedStreetId)
   selectedPlace=kind==='place'&&index!==undefined?expansionPlaces[index]:undefined
   // Only dock cards use the waterward bearing. Ordinary road, house and
   // free-map destinations keep their existing facing rules.
   const dock=point.id.startsWith('dock:')?ferryRoutes.find(r=>point.id==='dock:'+r.id+':0'||point.id==='dock:'+r.id+':1'):undefined
   const berth=dock?.water.at(point.id.endsWith(':1')?-1:0)
   const platform=point.category==='公交站'?stations.platforms.find(p=>p.name===point.name&&p.x===x&&p.z===z):undefined
   const a=berth?atan2(berth[0]-door[0],berth[1]-door[1]):platform?.angle??street?.a??(hypot(x-door[0],z-door[1])>.1?atan2(x-door[0],z-door[1]):yaw)
   const store=foodSites.find(t=>point.id===t.poi.id)
   spawn(0,-1,{x:door[0],z:door[1],a:store?.facing??a})
   if(store||point.id===bingzhengPoint.id)bike.visible=false
   if(platform){bike.visible=false;follow.frameStation(platform.shelter)}
   recipient.root.visible=player.root.visible=true
   notify('已到达 · '+name);return
  }
  if(kind==='site'&&index!==undefined){flyTo(index);return}
  if(kind==='place'&&index!==undefined){flyPlace(expansionPlaces[index]);return}
  cleanup();selectedPlace=undefined;selectedStreetId=point.streetId;plans?.highlightStreet(selectedStreetId)
  aerialPoint=point
  air.openFree(x,z,name,[point.district,point.town].filter(Boolean).join(' · ')||'自由航拍',kind==='facade'?19:38,atan2(point.door[0]-x,point.door[1]-z))
  player.root.visible=bike.visible=recipient.root.visible=false
 }
 let resumeOrbit:(()=>void)|undefined
 function suspendOrbit(){
  const eye=cam.position.clone(),target=air.target.clone(),fov=cam.fov,site=air.current
  const free=air.city||!!selectedPlace||!!aerialPoint
  const name=$('landmarkName').textContent!,district=$('locality').textContent!,spinning=air.spinning
  const radius=selectedPlace?.radius??eye.distanceTo(target)/2.95
  const bearing=atan2(eye.x-target.x,eye.z-target.z)
  air.close()
  return ()=>{
   if(free)air.openFree(target.x,target.z,name,district,radius,bearing)
   else air.open(site)
   air.target.copy(target);cam.position.copy(eye);cam.lookAt(target)
   cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
   air.rotate(spinning)
  }
 }
 function startFlight(point?:POI){
  ridge.stop()
  if(sailing){closeExplorer();notify('请先靠岸下船');return}
  const here=position()
  closeExplorer()
  if(!god.active){
   parcel=undefined;resetProps();life.clear()
   if(photo)togglePhoto()
   resumeOrbit=air.active?suspendOrbit():undefined
   parkedBike=bike.visible||ride;cruise=speed=0
   $('hud').hidden=true;document.body.classList.remove('clean')
   player.root.visible=bike.visible=recipient.root.visible=false
   god.start(here.x,here.z,here.yaw)
  }
  viewingFacade=undefined
  if(point)god.flyTo(point.x,point.z,point.name)
 }
 function showFacade(id:string){
  if(sailing){notify('请先靠岸下船');return}
  const supplied=footageView(id)
  if(!supplied)return
  const [x,y,z]=supplied.target
  // Use the existing production stream. The entrance and simplified geometry
  // can differ from the close-up, so read the camera again after construction.
  region.update(new T.Vector3(x,y,z),true,true)
  if(hypot(x+300,z+25)<1530)stream(x,z,true)
  const view=footageView(id)
  const row=footageForBuilding(id)
  if(!view||!row||!Object.keys(row.params).some(key=>footageFieldState(id,key)==='已绘制')){
   region.update(cam.position,true,air.active||god.active)
   if(quarter.visible)stream(cam.position.x,cam.position.z,air.active||god.active)
   if(!panel.open&&!explorer.isOpen()){openExplorer();explorer.audit.focusFootage(id)}
   notify('该局部尚未绘制，保留当前视角');return
  }
  if(panel.open)panel.close()
  const wasFlying=god.active
  startFlight()
  if(!god.inspect(view.at,view.target,footageInfo(id).name+' · M 返回资料')){
   if(!wasFlying)exitFlight()
   notify('取景点超出飞行范围');return
  }
  viewingFacade=id
 }
 window.addEventListener('viewFootage',e=>{
  const id=(e as CustomEvent).detail?.id
  if(typeof id==='string')showFacade(id)
 },true)
 function exitFlight(resume=true){
  if(!god.active)return
  viewingFacade=undefined
  pauseInput();god.stop();$('hud').hidden=false;document.body.classList.remove('clean')
  const restore=resumeOrbit
  resumeOrbit=undefined
  if(resume&&restore)restore()
  else{
   player.root.visible=recipient.root.visible=true;bike.visible=parkedBike
   follow.reset()
  }
  hudTime=-1
  if(resume&&waypoint)recalculate()
 }
 function landFlight(){
  if(delivery.active){notify('配送中不能异地降落，按 V 回到原处继续送餐');return}
  const door=landingNear([cam.position.x,cam.position.z],90)
  if(!door){notify('此处附近没有安全落点，请飞到街道上方');return}
  const a=god.yaw
  if(trip.active)endRide()
  resumeOrbit=undefined;aerialPoint=undefined
  viewingFacade=undefined
  god.stop();pauseInput();$('hud').hidden=false;document.body.classList.remove('clean')
  manual=-1;cruise=speed=0
  selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet()
  spawn(0,-1,{x:door[0],z:door[1],a});player.root.visible=recipient.root.visible=true
  notify('已安全落地')
 }
 const transit=createTransit({
  platforms:stations.platforms,renderer,sound:steps,notify,
  position:()=>({...pos,floor:localLevel(),walk:!vehicles.active&&!ride&&!transfer&&!motion.jumping&&!photo&&!air.active&&!god.active&&!sailing,hour,rain:wet}),
  pause:()=>{pauseInput();props.enable(false);cruise=speed=0},
  leave:()=>{pauseInput();hudTime=-1},
  landing:door=>landingNear(door,2),
  arrive:(door,stop,msg)=>{
   clearNavigation();cleanup()
   selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet()
   spawn(0,-1,{x:door[0],z:door[1],a:stop.angle},false,true)
   follow.frameStation(stop.shelter)
   bike.visible=false
   player.root.visible=recipient.root.visible=true
   notify(msg)
  },
  navigate:p=>{
   const result=selectPoint(p)
   if(!result.ok){openExplorer();notify(result.reason||'暂无可行路线');return}
   notify('前往公交站 · '+p.name)
  },
  locate:name=>{openExplorer();explorer.showBus(name)}
 })
 const explorer=createExplorer({...sources,pois,accepted,live,select:selectPoint,clear:clearNavigation,visit:visitPoint,god:startFlight,close:closeExplorer,
  bus:{points:transit.points,browse:transit.open}})
 const playMenu=$('playMenu')
 playMenu.addEventListener('click',e=>{
  if(e.target instanceof Element&&e.target.closest('button'))playMenu.hidePopover()
 },true)
 const nearby=createNearby({
  scene,cam,map:(west100?'west100':'city')+(relief?'-terrain':'-flat'),notify,start:openDuel,end:duel.close,receive:duel.receive,
  local:()=>({
   x:pos.x,y:floor,z:pos.z,heading,lift:jump+motion.groundOffset,braking:!!transfer||ride&&abs(speed)>.25,bearing:atan2(cam.matrixWorld.elements[8],cam.matrixWorld.elements[10]),avatar,
   free:!playMenu.matches(':popover-open')&&!vehicles.active&&!trials.active&&!shop.active&&!market.active&&!hill.active&&!sailing&&!document.querySelector('dialog[open]')&&!duel.active&&!transit.active&&!explorer.isOpen()&&
    !photo&&!air.active&&!god.active&&!document.body.classList.contains('clean')
  })
 })
 $('busOpen').insertAdjacentHTML('afterbegin',icon('bus'))
 $('busOpen').onclick=()=>transit.open()
 $('godView').onclick=()=>startFlight()
 $('airGod').onclick=()=>startFlight()
 $('clearNav').onclick=clearNavigation
 const streetSearchIndex=new Map<string,string>()
 const streetSourceIndex=new Map<string,StreetCorridor[]>()
 const streetEvidenceIndex=new Map<string,{count:number,frames:number}>()
 const normalizeStreetSearch=(value:string)=>value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,'')
 streetSearch.placeholder='搜索街名、楼名、街段 ID 或参数'
 streetEvidenceFilter.add(new Option('实拍复核 · 楼体及局部','footage'))
 function prepareStreetSearch(){
 if(streetSearchIndex.size)return
 for(const corridor of corridors){
  const sources=evidenceByIdForStreet(corridor.id)
  const refs=new Set([...sources.map(v=>v.id),...footageForStreet(corridor.id)?.frameIds??[]])
  for(const id of refs){
   const entries=streetSourceIndex.get(id)??[]
   entries.push(corridor);streetSourceIndex.set(id,entries)
  }
  const renderStatus=streetRenderById.get(corridor.id),kept=retainedCount(renderStatus)
  const buildingText=(corridor.buildings??[]).map(building=>[
   building.id,building.kind,building.style,building.basis,building.wall,building.roof,building.roofType,
   building.bays,building.floors,building.w,building.d,building.h,building.yaw,building.footprintId,
   ...(building.sourceIds??[])
  ].join(' ')).join(' ')
  const sourceText=sources.map(source=>[
   source.id,source.platform,source.title,source.url,source.time,source.note,streetValue(source.params),
   streetValue(source.locate),streetValue(source.confidence)
  ].join(' ')).join(' ')
  streetSearchIndex.set(corridor.id,normalizeStreetSearch([
   corridor.id,corridor.district,corridor.town,corridor.name,corridor.roadId,corridor.originRoadId,corridor.wayId,corridor.highway,corridor.summary,
   ...(footageForStreet(corridor.id)?.buildings??[]).flatMap(b=>[b.buildingId,footageNames.get(b.buildingId),b.note,...b.anchors]),
   ...(corridor.sourceIds??[]),buildingText,sourceText,renderStatus?.requested,kept,renderStatus?.skipped,
   ...Object.keys(renderStatus?.skipReasons??{})
  ].join(' ')))
  streetEvidenceIndex.set(corridor.id,{count:sources.length,frames:sources.filter(source=>source.kind==='frame').length})
 }
 }
 const streetBatchSize=60
 let filteredStreetRows:StreetCorridor[]=[]
 let visibleStreetRows=0
 function hideStreetDetails(){streetDetails.hidden=true;streetDetails.replaceChildren();streetPane.dataset.view='list'}
 function renderStreetDetails(corridor:StreetCorridor){
  streetDetails.replaceChildren();streetDetails.hidden=false;streetPane.dataset.view=matchMedia('(max-width:800px)').matches?'details':'list'
  const detailNav=document.createElement('div');detailNav.className='streetDetailNav'
  const back=document.createElement('button');back.className='streetBackButton';back.type='button';back.textContent='返回街段列表';back.onclick=()=>hideStreetDetails()
  detailNav.append(back);streetDetails.append(detailNav)
  const title=document.createElement('h4');title.textContent=`${corridor.town} · ${corridor.name}`;streetDetails.append(title)
  const summary=document.createElement('p');summary.className='streetSummary';summary.textContent=corridor.summary||'暂无街段说明';summary.title=summary.textContent;streetDetails.append(summary)
  let length=0;for(let i=1;i<corridor.points.length;i++)length+=hypot(corridor.points[i][0]-corridor.points[i-1][0],corridor.points[i][1]-corridor.points[i-1][1])
  const routeInfo=document.createElement('p');routeInfo.textContent=`${corridor.district} · ${corridor.town}　${length.toFixed(0)} m　路宽参考 ${Number(corridor.width).toFixed(1)} m　路源 ${corridor.roadId}`;streetDetails.append(routeInfo)
  const buildings=corridor.buildings??[],renderStatus=streetRenderById.get(corridor.id),retained=retainedCount(renderStatus)
  const renderSummary=document.createElement('p');renderSummary.className='streetRenderSummary'
  if(renderStatus&&retained!==undefined)renderSummary.textContent=`逐栋模型筛选 · 参数 ${buildings.length} 栋 · 请求 ${renderStatus.requested} 栋 · 可渲染保留 ${retained} 栋 · 避让 ${renderStatus.skipped} 栋`
  else if(renderStatus)renderSummary.textContent=`逐栋模型筛选 · 参数 ${buildings.length} 栋 · 请求 ${renderStatus.requested} 栋 · 避让 ${renderStatus.skipped} 栋 · 保留数待县级统计接口补齐`
  else renderSummary.textContent=`逐栋参数 ${buildings.length} 栋 · 当前构建没有逐街渲染保留/避让统计，参数数量不代表实际场景中可见数量。`
  streetDetails.append(renderSummary)
  const reasonEntries=Object.entries(renderStatus?.skipReasons??{}).filter(([,count])=>count>0).sort((a,b)=>b[1]-a[1])
  if(reasonEntries.length){const reasons=document.createElement('p');reasons.className='streetRenderReasons';reasons.textContent=`避让原因 · ${reasonEntries.slice(0,5).map(([reason,count])=>`${reason} ${count}`).join('；')}`;streetDetails.append(reasons)}
  if(!buildings.length){const empty=document.createElement('p');empty.className='streetEmpty';empty.textContent='此街段没有登记逐栋建筑参数。沿街底图或周边补景不等于本街实拍建筑覆盖。';streetDetails.append(empty)}
  else if(retained===0){const empty=document.createElement('p');empty.className='streetEmpty';empty.textContent='这条街的登记模型均未通过场景避让筛选，当前没有可渲染的逐栋模型。';streetDetails.append(empty)}
  const actions=document.createElement('div');actions.className='streetActions'
  const aerial=document.createElement('button');aerial.textContent='航拍';aerial.onclick=()=>flyStreet(corridor.id)
  const walk=document.createElement('button');walk.textContent='落地步行';walk.onclick=()=>walkStreet(corridor.id)
  const routeButton=document.createElement('button');routeButton.textContent='导航'
  routeButton.onclick=()=>{
   const door=safeStreetLanding(corridor.id)
   if(!door){notify('暂无安全入口');return}
   panel.close()
   selectPoint({id:'street:'+corridor.id,streetId:corridor.id,kind:'street',name:corridor.name,category:'街段',
    district:corridor.district,town:corridor.town,door:[door.x,door.z],x:door.x,z:door.z,description:corridor.summary})
   openExplorer()
  }
  actions.append(aerial,walk,routeButton);streetDetails.append(actions)
  addFootagePanel(streetDetails,corridor.id,footageNames)
  const sources=evidenceByIdForStreet(corridor.id),sourceDetails=document.createDocumentFragment()
  const evidenceTitle=document.createElement('h4');evidenceTitle.textContent=`影像出处 ${sources.length}`;sourceDetails.append(evidenceTitle)
  if(!sources.length){const missing=document.createElement('p');missing.textContent='当前街段没有可关联的视频画面，建筑推估不会标成实拍。';sourceDetails.append(missing)}
  for(const source of sources){
   const block=document.createElement('div');block.className='streetEvidence'
   const heading=document.createElement('strong');heading.textContent=`${source.kind==='frame'?'实拍帧':'预览'} · ${source.platform} · ${source.title}${source.time?` · ${source.time}`:''}`;block.append(heading)
   for(const [label,value] of [['画面定位',source.locate],['参数记录',source.params],['核验说明',source.note],['置信说明',source.confidence]] as const){
    const text=streetValue(value);if(!text)continue;const line=document.createElement('p');line.textContent=`${label} · ${text}`;block.append(line)
   }
   if(/^https?:\/\//i.test(source.url)){const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener';link.textContent='打开公开来源';block.append(link)}
   sourceDetails.append(block)
  }
  const buildingTitle=document.createElement('h4');buildingTitle.textContent=`沿街建筑参数 ${buildings.length} 栋`;streetDetails.append(buildingTitle)
  if(!buildings.length){const missing=document.createElement('p');missing.textContent='暂无逐栋建筑参数';streetDetails.append(missing)}
  const basisName={observed:'画面可定位',footprint:'OSM 轮廓',inferred:'参数推估'}
  const skippedById=new Map((renderStatus?.skippedItems??[]).map(item=>[item.id,item.reason]))
  for(const building of buildings){
   const block=document.createElement('div');block.className='streetBuilding'
   const headline=document.createElement('strong');headline.textContent=`${building.id} · ${building.kind} · ${building.floors} 层 · ${Number(building.h).toFixed(1)} m`;block.append(headline)
   const basis=document.createElement('span');basis.className=`basisTag basis-${building.basis}`;basis.textContent=basisName[building.basis]??building.basis;block.append(' ',basis)
   const skipped=skippedById.get(building.id)
   const outcome=document.createElement('span');outcome.className=`streetOutcome ${skipped?'streetOutcomeSkipped':'streetOutcomeKept'}`
   outcome.textContent=skipped?`已避让 · ${skipped}`:retained!==undefined?'通过筛选 · 可渲染保留':'渲染状态待核对';block.append(' ',outcome)
   const dimensions=document.createElement('p');dimensions.textContent=`平面 ${Number(building.w).toFixed(1)} × ${Number(building.d).toFixed(1)} m　檐墙 ${building.wall}　屋面 ${building.roof} · ${building.roofType}　开间 ${building.bays}　方位 ${Number(building.yaw).toFixed(2)} rad`;block.append(dimensions)
   if(building.style){const style=document.createElement('p');style.textContent=`样式 ${building.style}`;block.append(style)}
   if(building.footprintId){const id=document.createElement('p');id.textContent=`轮廓 ID ${building.footprintId}`;block.append(id)}
   const linked=[...new Set([...(building.sourceIds??[]),...footageForBuilding(building.id)?.frameIds??[]])].map(id=>streetEvidence.find(item=>item.id===id)).filter(Boolean)
   const proof=document.createElement('p');proof.textContent=linked.length?`证据 ${linked.map(item=>`${item!.title}${item!.time?` ${item!.time}`:''}`).join('；')}`:'未关联影像证据';block.append(proof)
   streetDetails.append(block)
  }
  streetDetails.append(sourceDetails)
  const townFrames=streetEvidence.filter(source=>source.kind==='frame'&&source.town===corridor.town).slice().sort((a,b)=>a.time.localeCompare(b.time,'en'))
  const townPreviews=streetEvidence.filter(source=>source.kind==='preview'&&source.town===corridor.town).slice().sort((a,b)=>a.time.localeCompare(b.time,'en'))
  const appendTownEvidenceIndex=(kind:'frame'|'preview',items:typeof townFrames)=>{
   const townIndex=document.createElement('details');townIndex.className=`townEvidenceIndex townEvidenceIndex-${kind}`;townIndex.dataset.kind=kind
   const label=kind==='frame'?'本镇街实拍资料':'本镇街视频预览'
   const entryType=kind==='frame'?'实拍帧':'已看预览'
   const townIndexSummary=document.createElement('summary');townIndexSummary.textContent=`${label} ${items.length} 条 · 含未绑定资料`;townIndex.append(townIndexSummary)
   townIndex.ontoggle=()=>{
    if(!townIndex.open||townIndex.dataset.loaded)return
    townIndex.dataset.loaded='true'
    if(!items.length){const empty=document.createElement('p');empty.textContent=kind==='frame'?'当前没有登记到可查阅的本镇街实拍帧。':'当前没有登记到可查阅的本镇街视频预览。';townIndex.append(empty);return}
    for(const source of items){
     const routeRefs=streetSourceIndex.get(source.id)??[]
     const modelRefs=routeRefs.flatMap(item=>{
      const buildings=(item.buildings??[]).filter(building=>building.sourceIds?.includes(source.id))
      const refs=buildings.map(building=>`${item.name} · ${building.id}（${basisName[building.basis]??building.basis}）`)
      const observed=footageForStreet(item.id)
      for(const b of observed?.buildings??[])if(b.frameIds.includes(source.id))refs.push(item.name+' · '+footageInfo(b.buildingId).name+'（逐项复核）')
      if(item.sourceIds?.includes(source.id)||observed?.roadFrameIds.includes(source.id))refs.unshift(`${item.name} · 街段来源`)
      return refs
     })
     const record=document.createElement('details');record.className='townEvidenceRecord';record.dataset.kind=source.kind
     const recordSummary=document.createElement('summary');recordSummary.textContent=`${source.time||'时码未登记'} · ${source.title} · ${modelRefs.some(t=>!t.endsWith(' · 街段来源'))?'已关联模型 · 楼体或局部':modelRefs.length?'已关联模型 · 仅街段':'待定位'}`;record.append(recordSummary)
     const metadata=document.createElement('p');metadata.textContent=`资料类型 ${entryType} · 平台 ${source.platform} · 资料街段 ${source.street||'未登记'} · 时码 ${source.time||'未登记'} · 置信 ${streetValue(source.confidence)||'未登记'}`;record.append(metadata)
     const location=document.createElement('p');location.textContent=`定位依据 · ${streetValue(source.locate)||'未登记'}`;record.append(location)
     const appearance=document.createElement('p');appearance.textContent=`可见外观参数（片段级） · ${streetValue(source.params)||'未登记'}`;record.append(appearance)
     const note=document.createElement('p');note.textContent=`核验说明 · ${source.note||'未登记'}`;record.append(note)
     const refs=document.createElement('p');refs.textContent=modelRefs.length?`模型引用 · ${modelRefs.join('；')}`:'模型引用 · 待定位，未绑定具体街段或楼栋，不计入逐栋实测覆盖';record.append(refs)
     if(/^https?:\/\//i.test(source.url)){const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener';link.textContent='打开真实节目页';record.append(link)}
     townIndex.append(record)
    }
   }
   streetDetails.append(townIndex)
  }
  appendTownEvidenceIndex('frame',townFrames)
  appendTownEvidenceIndex('preview',townPreviews)
 }
 function refreshStreetTowns(){
  const current=streetTown.value,district=streetDistrict.value
  const towns=[...new Set(townDirectory.filter(c=>!district||c.district===district).map(c=>c.town))].sort((a,b)=>a.localeCompare(b,'zh-CN'))
  streetTown.replaceChildren(new Option('全部镇街',''))
  for(const town of towns)streetTown.add(new Option(town,town))
  if(towns.includes(current))streetTown.value=current
 }
 function appendStreetRows(){
  const end=Math.min(visibleStreetRows+streetBatchSize,filteredStreetRows.length),fragment=document.createDocumentFragment()
  for(const corridor of filteredStreetRows.slice(visibleStreetRows,end)){
   const row=document.createElement('div');row.className='streetRow';row.dataset.streetId=corridor.id
   const select=document.createElement('button');select.textContent=`${shortTown(corridor.town)} · ${corridor.name}`;select.setAttribute('aria-pressed',String(selectedStreetId===corridor.id));select.onclick=()=>{
    selectedStreetId=corridor.id;plans?.focusStreet(corridor.id);renderStreetDetails(corridor);streetDetails.scrollIntoView({block:'nearest',behavior:'smooth'})
    for(const button of streetRows.querySelectorAll<HTMLButtonElement>('.streetRow button:first-child'))button.setAttribute('aria-pressed',String(button.closest('.streetRow')?.getAttribute('data-street-id')===corridor.id))
   }
   const go=document.createElement('button');go.textContent='查看';go.title='在地图中高亮街段';go.setAttribute('aria-label',`查看${corridor.town}${corridor.name}`);go.onclick=select.onclick
   const evidence=streetEvidenceIndex.get(corridor.id)??{count:0,frames:0}
   const renderStatus=streetRenderById.get(corridor.id),rendered=retainedCount(renderStatus),buildingCount=(corridor.buildings??[]).length
   row.dataset.evidenceCount=String(evidence.count);row.dataset.frameCount=String(evidence.frames);row.dataset.buildingCount=String(buildingCount)
   row.dataset.renderedCount=rendered===undefined?'':String(rendered);row.dataset.skippedCount=renderStatus?String(renderStatus.skipped):''
   const buildingLabel=renderStatus&&rendered!==undefined?`楼 ${rendered}/${renderStatus.requested} 保留 · 避让 ${renderStatus.skipped}`:`楼参数 ${buildingCount} · 渲染筛选待核对`
   const evidenceLabel=evidence.frames?`实拍帧 ${evidence.frames}`:evidence.count?`影像 ${evidence.count}`:'无影像'
   const meta=document.createElement('span');meta.className='streetMeta';meta.textContent=`${corridor.district} · ${corridor.town} · ${buildingLabel} · ${evidenceLabel}`
   const checked=footageForStreet(corridor.id),pictured=checked?.buildings
   if(checked?.attachmentOnly)meta.textContent+=' · 仅楼体归属，路面未核'
   if(pictured?.length)meta.textContent+=' · 实拍复核 '+pictured.map(b=>footageNames.get(b.buildingId)).join(' / ')
   row.append(select,go,meta);fragment.append(row)
  }
  streetRows.append(fragment);visibleStreetRows=end
  streetMore.hidden=visibleStreetRows>=filteredStreetRows.length
  streetMore.textContent=`加载更多街段 · 已显示 ${visibleStreetRows}/${filteredStreetRows.length}`
 }
 function renderStreetRows(reset=true){
  prepareStreetSearch()
  if(reset){
   const district=streetDistrict.value,town=streetTown.value,query=normalizeStreetSearch(streetSearch.value.trim()),evidenceFilter=streetEvidenceFilter.value
   filteredStreetRows=corridors.filter(c=>{
    if(district&&c.district!==district||town&&c.town!==town)return false
    const evidence=streetEvidenceIndex.get(c.id)??{count:0,frames:0}
    const renderStatus=streetRenderById.get(c.id),rendered=retainedCount(renderStatus),buildingCount=(c.buildings??[]).length
    if(evidenceFilter==='footage'&&!footageForStreet(c.id)?.buildings.length||evidenceFilter==='buildings'&&!buildingCount||evidenceFilter==='rendered'&&!(rendered&&rendered>0)||evidenceFilter==='linked'&&!evidence.count||evidenceFilter==='frame'&&!evidence.frames||evidenceFilter==='rendered-frame'&&!(rendered&&rendered>0&&evidence.frames>0))return false
    return !query||(streetSearchIndex.get(c.id)??'').includes(query)
   })
   streetRows.replaceChildren();visibleStreetRows=0
   const selectedVisible=selectedStreetId&&filteredStreetRows.slice(0,streetBatchSize).some(c=>c.id===selectedStreetId)
   if(filteredStreetRows.length&&!selectedVisible){selectedStreetId=filteredStreetRows[0].id;plans?.highlightStreet(selectedStreetId);hideStreetDetails()}
   else if(!filteredStreetRows.length){if(selectedStreetId)plans?.highlightStreet();selectedStreetId=undefined;hideStreetDetails()}
  }
  appendStreetRows()
  const covered=townDirectory.length,missing=Math.max(0,expectedStreetTowns-covered)
  const matched=filteredStreetRows.length,shown=Math.min(visibleStreetRows,matched)
  const withBuildings=corridors.filter(c=>(c.buildings??[]).length>0).length,withFrames=corridors.filter(c=>(streetEvidenceIndex.get(c.id)?.frames??0)>0).length
  const renderSummary=countyStreetStats.byCorridor?` · 可渲染保留 ${countyStreetStats.buildings}/${countyStreetStats.requestedBuildings} 栋 · 避让 ${countyStreetStats.skippedBuildings} 栋`:''
  $('streetSummary').textContent=corridors.length?`${shown}/${matched} 条已显示 · 共 ${corridors.length} 段 · 有楼 ${withBuildings} 条 · 有帧引用 ${withFrames} 条 · 本轮关联 ${footageStreets.length} 段（实见 ${footageStreets.filter(s=>!s.attachmentOnly).length}，仅楼体归属 ${footageStreets.filter(s=>s.attachmentOnly).length}）${renderSummary} · 覆盖 ${covered}/${expectedStreetTowns} 镇街（原有 ${townCoverage[0].towns}，新增 ${covered-townCoverage[0].towns}）${missing?' · 尚缺 '+missing+' 个镇街':''}`:
   `街段数据尚未到达，预期覆盖 ${expectedStreetTowns} 个镇街。${streetDataProblems.length?` 数据问题 ${streetDataProblems.length} 项。`:''}`
 }
 streetMore.onclick=()=>renderStreetRows(false)
 let streetMode=false
 function setStreetMode(enabled:boolean){
  streetMode=enabled;$('streetPane').hidden=!enabled;$('placePane').hidden=enabled
  $('streetMode').setAttribute('aria-pressed',String(enabled));$('placeMode').setAttribute('aria-pressed',String(!enabled))
  $('streetTab').setAttribute('aria-pressed',String(enabled));$('cityTab').setAttribute('aria-pressed',String(!enabled))
  if(enabled)renderStreetRows()
 }
 streetDistrict.onchange=()=>{refreshStreetTowns();renderStreetRows()}
 streetTown.onchange=()=>renderStreetRows();streetSearch.oninput=()=>renderStreetRows();streetEvidenceFilter.onchange=()=>renderStreetRows()
 $('streetMode').onclick=()=>setStreetMode(true);$('placeMode').onclick=()=>setStreetMode(false)
 refreshStreetTowns()
 $('cityTab').onclick=()=>{setStreetMode(false);open('city')}
 $('streetTab').onclick=()=>{setStreetMode(true);open('city')}
 $('rideTab').onclick=()=>open('route')
 $('atlasTab').onclick=()=>open('town')
 $('helpTab').onclick=()=>open('help')
 panel.onclick=e=>{
  const r=panel.getBoundingClientRect()
  if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()
 }
 $('help').onclick=()=>open('help')
 for(const id of ['locate','map'])$(id).onclick=openExplorer
 $('mission').onclick=()=>{if(delivery.active)delivery.show();else if(parcel)auto();else openExplorer()}
 $('cancelParcel').onclick=()=>{parcel=undefined;hudTime=-1;cruise=speed=0;notify('本单已取消，随时可以重新接单')}
 $('prompt').onclick=e=>{
  const btn=(e.target as Element).closest('button')
  if(btn?.dataset.action==='ride')toggleRide()
  if(btn?.dataset.action==='auto')auto()
  if(btn?.dataset.action==='order')delivery.interact()
  if(btn?.dataset.action==='pace')delivery.pace()
  if(btn?.dataset.action==='cup'&&dessertShop.carrying)storeCup()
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
 function showPhotographer(show:boolean){
  player.root.visible=show
  set('photoPerson',show?'隐藏人物　C':'显示人物　C')
 }
 $('faceLens').onclick=()=>actions.face(atan2(free.x-pos.x,free.z-pos.z)-heading)
 $('photoPerson').onclick=()=>showPhotographer(!player.root.visible)
 function framePortrait(){
  const dx=pos.x-free.x,dz=pos.z-free.z,dy=floor+.63-free.y
  yaw=atan2(dx,dz);pitch=atan2(dy,hypot(dx,dz))
  cam.fov=clamp(360/PI*Math.atan(2.02/hypot(dx,dy,dz)),24,87)
  cam.updateProjectionMatrix()
 }
 function togglePhoto(){
  photo=!photo;pauseInput()
  if(photo){
   oldYaw=yaw;pitch=Math.asin(clamp(cam.getWorldDirection(dir).y,-1,1));yaw=atan2(dir.x,dir.z);free.copy(cam.position)
   if(actions.player.clip)framePortrait()
  }else{
   yaw=oldYaw;cam.fov=60;cam.updateProjectionMatrix()
  }
  $('hud').hidden=photo;$('photo').hidden=!photo
  actions.setPhoto(photo,!vehicles.active&&!ride&&!transfer&&!props.id)
  const portrait=!!props.id||!!actions.player.clip
  $('photoPerson').hidden=!portrait;$('photoFire').hidden=props.id!==3&&props.id!==4
  showPhotographer(!vehicles.active&&(!photo||portrait))
  if(ride)bike.visible=!photo
  $('notice').style.opacity='0'
 }
 $('camera').onclick=togglePhoto;$('quit').onclick=togglePhoto
 function shoot(){
  if(!duel.active&&air.active&&relief){
   orbitEye.copy(cam.position);orbitRotation.copy(cam.quaternion)
   orbitAim.copy(air.target);orbitAim.y+=terrainY(orbitAim.x,orbitAim.z)
   cam.position.y=max(cam.position.y+terrainY(air.target.x,air.target.z),terrainY(cam.position.x,cam.position.z)+.72)
   cam.lookAt(orbitAim);cam.updateMatrixWorld()
   draw()
   cam.position.copy(orbitEye);cam.quaternion.copy(orbitRotation);cam.updateMatrixWorld()
  }else draw()
  const out=document.createElement('canvas');out.width=world.width;out.height=world.height
  const ctx=out.getContext('2d')!
  ctx.drawImage(world,0,0);ctx.font='14px Arial';ctx.fillStyle='#0008';ctx.fillRect(0,out.height-26,274,26)
  ctx.fillStyle='white';ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',8,out.height-8)
  const a=document.createElement('a');a.href=out.toDataURL('image/png');a.download='网上泉州-'+(god.active?'自由飞行':air.active?$('landmarkName').textContent:locationName())+'-'+Date.now()+'.png';a.click()
  notify('照片已保存')
 }
 $('shoot').onclick=shoot
 const pickRay=new T.Raycaster(),pickAt=new T.Vector2()
 let busPointer:Pair|undefined,propPointer:Pair|undefined
 world.addEventListener('pointerup',e=>{
  const start=busPointer,click=propPointer
  busPointer=propPointer=undefined
  if(click&&!sailing&&!god.active&&!air.active&&hypot(e.clientX-click[0],e.clientY-click[1])<=5&&props.interact(e.clientX,e.clientY))return
  if(!start||sailing||photo||god.active||air.active||hypot(e.clientX-start[0],e.clientY-start[1])>5)return
  const p=transit.nearby()
  if(!p)return
  const rect=world.getBoundingClientRect()
  pickRay.setFromCamera(pickAt.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),cam)
  if(stations.onDisplay(p,pickRay))$('busNearby').click()
 })
 world.addEventListener('pointerdown',e=>{
  propPointer=e.button===0?[e.clientX,e.clientY]:undefined
  busPointer=e.button===0&&transit.nearby()?[e.clientX,e.clientY]:undefined
  steps.unlock()
  lastPointer=e.pointerId
  if(!air.active&&!god.active&&!explorer.isOpen()){world.setPointerCapture(e.pointerId);drag=true}
 })
 world.addEventListener('lostpointercapture',()=>{drag=false;busPointer=propPointer=undefined})
 world.addEventListener('pointermove',e=>{
  if(drag&&sailing){ferryOrbit-=e.movementX*.004;ferryLift=clamp(ferryLift+e.movementY*.018,-2.5,10);return}
  if(drag){
   yaw-=e.movementX*.0041
   if(vehicles.active&&!photo)vehicles.tilt(-e.movementY*.0034)
   else if(photo)pitch=clamp(pitch-e.movementY*.0034,-1.55,1.55)
   else if(!streetReal?.tilt(-e.movementY*.0034))follow.tilt(-e.movementY*.0034)
   lastDrag=time
  }
 })
 world.ondblclick=()=>{if(vehicles.active){vehicles.recenter();yaw=heading;lastDrag=-100;return}if(sailing){ferryOrbit=ferryLift=0;ferryZoom=1;return}if(god.active||explorer.isOpen())return;if(air.active)air.preset(0);else if(!photo){follow.reset();yaw=heading;lastDrag=-100}}
 world.oncontextmenu=e=>e.preventDefault()
 world.onwheel=e=>{
  if(vehicles.active&&!photo){vehicles.zoom(e.deltaY);return}
  if(air.active||god.active||explorer.isOpen())return
  if(sailing){ferryZoom=clamp(ferryZoom+e.deltaY*.0008,.68,2.1);return}
  if(photo){cam.fov=clamp(cam.fov+e.deltaY*.036,24,94);cam.updateProjectionMatrix()}
  else follow.wheel(e.deltaY)
 }
 const shop=createDessertShop(steps)
 function walkRidge(s:number,sign:number){
  if(delivery.active){notify('请先完成外卖，或按 0 取消订单');return}
  if(!relief||sailing||s<0||s>ridge.end||!Number.isFinite(s)||abs(sign)!==1)return
  const {x,z}=ridge.at(s),a=ridge.yaw(s,sign)
  if(!passable(x,z)){notify('当前起点不可通行，请改选附近路段');return}
  cleanup();clearNavigation();air.close();selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet()
  spawn(0,-1,{x,z,a});player.root.visible=true;recipient.root.visible=false
  // No parked bike in the narrow turning apron. E still summons it.
  bike.visible=false;follow.streetLift=.094
  ridge.start(s,sign)
  notify(s>=ridge.stops.at(-2)!?'峰顶模拟段 · 实地路线未核实　WASD 接管':(ridge.names[ridge.stops.indexOf(s)]??'清源山')+'　正在带路 · WASD 接管')
 }
 function lakeLook(){
  cleanup();clearNavigation();air.close();startFlight()
  god.inspect([-791,14,-1486],[-449,15,-1732],'西湖望山')
 }
 function summitLook(){
  if(!relief||sailing)return
  cleanup();clearNavigation();air.close();startFlight()
  const [x,z]=relief.branch.peak
  god.inspect([x-110,108,z-148],[x,3,z],'清源山主峰 · 空中俯瞰')
 }
 const hill=trailPanel(ridge,{
  hold:pauseInput,lake:lakeLook,peak:summitLook,go:walkRidge,
  resume:d=>{
   if(ride||transfer||motion.jumping){notify('请先下车站稳');return}
   const here=ridge.nearest(pos.x,pos.z)
   if(here.offset<=1.7){clearNavigation();ridge.start(here.s,d)}
  }
 })
 function visitShop(){
  if(sailing||photo||god.active||air.active||explorer.isOpen()||panel.open||closet.active||shop.active)return
  pauseInput();cruise=speed=0
  $('notice').style.opacity='0'
  shop.open(displayName(avatar),$('time').querySelector('strong')!.textContent||'',hour)
 }
 $('openDessert').onclick=visitShop
 function exitCar(){
  const p=vehicles.exit()
  if(!p)return
  spawn(0,-1,p);restoreEquipment();bike.visible=false;player.root.visible=true
  notify('已停好'+vehicles.name+' · 车旁按 E 上车')
 }
 const trials=trialMenu(()=>{pauseInput();vehicles.pause()},driveTo,vehicles.returnTrial)
 $('tryCar').onclick=openTrials
 function openTrials(){
  if(photo||sailing||god.active||air.active||vehicles.active&&vehicles.trialIndex<0)return
  if(parcel||delivery.active){notify('请先完成或取消送货，再开始试驾');return}
  if(props.showActive||props.state.preparingShow){notify('请先完成演出或收起烟花券');return}
  if(transfer||motion.jumping){notify('请站稳后再试驾');return}
  trials.open(vehicles.trialIndex,vehicles.active)
 }
 function driveTo(i:number){
  const bay=i<0?vehicles.resumeTrial():vehicles.trial(i)
  if(!bay){notify('试驾点暂时无法安全停车，请换个地点');return false}
  marketLanding();spawn(0,-1,bay)
  if(!vehicles.enter()){vehicles.returnTrial();return false}
  bike.visible=player.root.visible=false;props.enable(false)
  notify((i<0?'回到停车处':trialSites[i].name)+' · 免费试驾，F 换点，E 下车')
  return true
 }
 function marketLanding(){
  cleanup();clearNavigation();air.close()
  selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet()
  player.root.visible=true
 }
 function onFootUse(fn:()=>void){
  if(ride)toggleRide()
  if(ride||motion.jumping){notify('请先找个开阔的地方站稳，物品仍在背包里');return}
  if(transfer){pendingUse=fn;return}
  props.enable(true);fn()
 }
 function useProduct(p:Product,venue:boolean){
  if(delivery.active&&(p.kind==='car'||venue)){notify('配送期间不能传送，请先完成外卖或按 0 取消');return}
  if(p.kind==='bike'){notify('已换上'+p.name+(ride?'':' · 按 E 骑行'));return}
  if(p.kind==='car'){
   const bay=vehicles.summon(p.id)
   if(!bay)return
   marketLanding();spawn(0,-1,bay)
   if(vehicles.enter()){
    bike.visible=player.root.visible=false;props.enable(false)
    notify(p.name+' · W / S 前进倒车 · A / D 转向 · E 下车'+(p.id==='nanfeng'?' · B 开合篷':''))
   }else notify('车辆已入库，暂时无法上车，请从背包重新提车')
   return
  }
  if(p.kind==='skin'){
   onFootUse(()=>{if(props.id!==1)props.key('Digit1',false);notify(p.name+' · 按住 J 瞄准，松开发射')})
   return
  }
  if(props.showActive){notify('请等当前演出结束再摆放，演出券已保留');return}
  if(venue){marketLanding();spawn(0,0,undefined,true);hour=20}
  onFootUse(()=>{
   const prepared=props.prepareShow(p.id,()=>{
    showToken=book.startShow(p.id)
    if(!showToken)notify(book.error)
    return !!showToken
   },()=>{
    book.finishShow(showToken);showToken=''
    notify(p.name+' · 演出结束，可保存合影')
   })
   notify(prepared?'绿圈时按 J 点燃 · X 收起不耗券':'请先站稳，演出券已保留')
  })
 }
 function startRun(){
  if(delivery.active){notify('请先完成外卖，或按 0 取消订单');return}
  const from=pos.x< -348?-558:-138,to=from===-138?-558:-138
  marketLanding()
  const z=routeZ(from),d=Math.sign(to-from)*4
  spawn(0,-1,{x:from,z,a:atan2(d,routeZ(from+d)-z)})
  parcel={from,to,passed:false,ready:false};hudTime=-1
  ride=true;bike.visible=true;motion.seat=motion.park=1;hints(true)
  auto()
 }
 function incomeFeedback(label:string,amount:number){
  const goal=productById(book.goal)
  const progress=goal?(book.wallet>=goal.price?'可购买'+goal.name:goal.name+'还差 '+(goal.price-book.wallet)):'按 5 查看商场'
  notify(`${label} +${amount} 金币 · 余额 ${book.wallet} · ${progress}`)
 }
 async function deliver(){
  if(!parcel?.ready)return
  parcel=undefined;cruise=speed=0;hudTime=-1
  await book.exclusive(()=>book.credit(160,'西街跑腿'))
  incomeFeedback('送货成功',160)
 }
 const storeKey=()=>dessertShop.current(pos.x,pos.z)?.id??'bingzhengtang'
 delivery=createDelivery({
  stores:[
   {point:{...bingzhengPoint,name:'秉正堂四果汤'},key:'bingzhengtang',dish:'四果汤',counter:bingzhengCounter,upstairs:false},
   ...(isolateShop?[]:foodSites.map(t=>({point:t.poi,key:t.id,dish:t.dish,counter:t.at(t.entry,t.stairs+5.7),upstairs:!!t.stairs})))
  ],points:pois,book,scene,at:()=>[pos.x,pos.z],
  canOpen(){
   if(god.active||air.active||photo||vehicles.active||sailing||transfer||motion.jumping)return '请先回到街上站稳'
   if(parcel)return '请先完成或取消西街跑腿'
   if(trials.active||transit.active||panel.open||explorer.isOpen()||duel.active||shop.active||closet.active||hill.active)return '请先回到街上'
   return ''
  },
  inZone(){
   const district=administrativeArea(pos.x,pos.z)?.district??closestStreet(pos.x,pos.z)?.street.district
   return inTown()||dessertShop.nearby(pos.x,pos.z)||!!district&&served(district)
  },
  inside:()=>dessertShop.inside(pos.x,pos.z)?storeKey():undefined,
  counter:()=>dessertShop.atCounter(pos.x,pos.z)?storeKey():undefined,
  carrying:()=>dessertShop.carrying,
  take(){
   if(!dessertShop.take(pos.x,pos.z))return false
   resetProps();return true
  },
  putAway:()=>dessertShop.putAway(),
  stowBike(){
   if(ride||transfer||!bike.visible||hypot(pos.x-bike.position.x,pos.z-bike.position.z)>3)return false
   bike.visible=false
   return true
  },
  standing:()=>!ride&&!transfer&&!vehicles.active&&!sailing&&!motion.jumping&&!air.active&&!god.active&&!photo,
  route:(from,to)=>{
   router??=createRoadRouter(sources,passable,{level:localLevel})
   return router.route(from,to)
  },
  clear:path=>inspectPath(path,.23).ok,
  height:p=>groundAt(...p)??terrainY(...p),
  setNav(goal,r){
   waypoint=goal;navRoute=r;lastPlan=time;lastOrigin=[pos.x,pos.z]
  },
  clearNav:resetNavigation,
  stopInput(){pauseInput();speed=cruise=0;$('notice').style.opacity='0'},
  notify,refresh(){hudTime=-1}
 })
 const market=createMarket(book,{
  pause(){pauseInput();cruise=speed=0;$('notice').style.opacity='0'},
  use:useProduct,dessert:visitShop,run:startRun,delivery:delivery.show,
  workshop:()=>onFootUse(()=>props.key('Digit4',false))
 })
 function visitMarket(tab:'store'|'bag'|'history'|'garage'){
  if(sailing||photo||vehicles.active||god.active||air.active||explorer.isOpen()||panel.open||closet.active||shop.active||hill.active)return
  if(transfer||motion.jumping){notify('站稳后再打开商行');return}
  market.open(tab)
 }
 $('openMarket').onclick=()=>visitMarket('store')
 $('openBag').onclick=()=>visitMarket('bag')
 $('qz-balance').onclick=()=>visitMarket('history')
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.code
  if(e.defaultPrevented||explorer.isOpen()||closet.active||shop.active||market.active||delivery.open||delivery.busy)return
  if(duel.active){
   if(e.repeat||e.target instanceof HTMLSelectElement&&k.startsWith('Arrow'))return
   if(k==='KeyN')changeTime()
   if(k==='KeyB')changeWeather()
   if(k==='KeyP')shoot()
   if(k==='KeyW'||k.startsWith('Arrow'))duel.close()
   else return
  }
  if(actions.active||trials.active)return
  if(playMenu.matches(':popover-open')){
   if(['Tab','Enter','Space'].includes(k)||k.startsWith('Arrow'))return
   playMenu.hidePopover()
   if(k==='Escape'){e.preventDefault();return}
  }
  // Chromium can leave focus on a just-closed map button until the next
  // paint. An immediate M/Enter must still reach the street controls.
  if(e.target instanceof Element&&e.target.closest('dialog[open]:not(#panel)'))return
  if(panel.open){
   if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
   if(!e.repeat&&k==='KeyM')openExplorer()
   if(!e.repeat&&k==='KeyH'){
    if($('instructions').hidden)open('help')
    else panel.close()
   }
   return
  }
  if(sailing){
   if(['Space','KeyB','KeyM','KeyP','KeyR','Enter'].includes(k))e.preventDefault()
   if(k==='ShiftLeft'||k==='ShiftRight')keys.add(k)
   if(!e.repeat){
    if(k==='KeyB'||k==='Enter')boardOrLeave()
    else if(k==='KeyM')openExplorer()
    else if(k==='KeyP')shoot()
    else if(k==='Space')changeFerryRate()
    else if(k==='KeyR')turnFerry()
   }
   return
  }
  if(vehicles.active){
   if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
   keys.add(k)
   if(photo){
    if(!e.repeat&&(k==='KeyP'||k==='Escape'))togglePhoto()
    if(!e.repeat&&k==='Enter'){e.preventDefault();shoot()}
    return
   }
   if(vehicles.trialIndex>=0&&!e.repeat){
    steps.unlock()
    vehicles.press(k,keys.has('KeyZ'))
    // Escape must not also perform the native cancel on the newly opened dialog.
    if(['KeyF','KeyH','Digit8','Escape'].includes(k)){e.preventDefault();openTrials();return}
    if(k==='KeyK'){notify(steps.toggle()?'游戏音效已开启':'游戏音效已关闭');return}
    if(k==='KeyP'){vehicles.pause();togglePhoto();return}
    if(k==='KeyM'){vehicles.pause();openExplorer();return}
   }
   if(!e.repeat&&k==='KeyE')exitCar()
   if(!e.repeat&&k==='KeyB')vehicles.trialIndex>=0?changeWeather():vehicles.toggleRoof()
   if(!e.repeat&&k==='KeyT')notify('驾驶镜头 · '+vehicles.cycle())
   if(!e.repeat&&k==='KeyN')changeTime()
   if(!e.repeat&&k==='KeyR'){
    if(vehicles.trialIndex>=0){
     if(vehicles.recover())notify('已退回上一个通畅路段')
     else driveTo(vehicles.trialIndex)
    }
    else{toTown();notify('已回到钟楼 · 可从背包重新提车')}
   }
   return
  }
  if(k==='Digit7'&&!e.repeat){actions.open(true);return}
  if(k==='KeyI'&&!e.repeat&&(props.id!==4||photo||air.active||god.active)){openDuel();return}
  if(k==='Digit8'&&!e.repeat){openTrials();return}
  if(photo&&e.target instanceof HTMLInputElement&&k.startsWith('Arrow'))return
  if(k==='KeyB'&&!e.repeat&&!photo&&!air.active&&!god.active&&dockHere()){boardOrLeave();return}
  if(k==='Enter'&&e.target instanceof HTMLButtonElement&&e.target.closest('#tools')&&!transit.nearby())return
  if(e.repeat&&!keys.has(k))return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(k))e.preventDefault()
  keys.add(k)
  if(e.repeat)return
  if(!god.active&&!air.active&&!photo){
   if(k==='Digit0'||k==='Numpad0'){delivery.show();return}
   if(k==='Digit5'||k==='Digit6'){visitMarket(k==='Digit5'?'store':'bag');return}
   if(k==='KeyL'&&![1,3,4].includes(props.id)){hill.open();return}
   if(['KeyW','KeyS','KeyA','KeyD','Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Escape'].includes(k))ridge.stop()
   if(k==='KeyO'){transit.open();return}
   if(k==='Enter'&&transit.nearby()){
    if(ride||transfer||motion.jumping)notify('按 E 下车，站稳后按 Enter 乘车')
    else transit.open()
    return
   }
   if(k==='KeyY'){visitShop();return}
   if(k==='KeyK'){notify(steps.toggle()?'脚步与道具音效已开启':'脚步与道具音效已关闭');return}
   if(k==='KeyT'){notify('跟随镜头 · '+follow.cycle());return}
   const direction=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)
   if(direction||k==='Space'||k==='KeyX')actions.player.stop()
   if(!ride&&(direction||k==='Space')||k==='KeyE')steps.unlock()
   // An entire key tap may happen between two browser frames. Preserve one
   // short first step, but never append a delay to release while running.
   if(direction&&!ride&&!transfer&&motion.speed<.08){
    tapForward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
    tapSide=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
    tapTime=.082
   }
  }
  if(k==='KeyM'&&!photo){openExplorer();return}
  if(k==='KeyU'){document.body.classList.toggle('clean');return}
  if(k==='KeyV'&&!photo){if(god.active)exitFlight();else startFlight();return}
  if(god.active){
   if(k==='Escape')exitFlight()
   if(k==='Enter')landFlight()
   if(k==='KeyP')shoot()
   return
  }
  if(air.active){
   if(k==='KeyG')landCamera()
   if(k==='KeyH')open('help')
   if(k==='KeyP')shoot()
   if(k==='Escape'&&document.body.classList.contains('clean'))document.body.classList.toggle('clean')
   if(k==='KeyN')changeTime()
   if(k==='KeyR')air.preset(0)
   if(k==='Space')air.rotate(!air.spinning)
   if(['Digit1','Digit2','Digit3','Digit4'].includes(k))air.preset(Number(k.slice(-1))-1)
   return
  }
  if(k==='KeyP'||(k==='Escape'&&photo)){togglePhoto();return}
  if(k==='KeyN'){changeTime();return}
  if(k==='KeyB'){changeWeather();return}
  if(photo){
   if(k==='Enter')shoot()
   if(k==='KeyC'&&(props.id||actions.player.clip))showPhotographer(!player.root.visible)
   props.key(k,true)
   return
  }
  if(k==='KeyX'&&!props.id&&dessertShop.carrying){storeCup();return}
  props.key(k,false)
  if(k==='KeyG'){flyNearby();return}
  if(k==='KeyC'){choosePlayer();return}
  if(k==='KeyR'){
   if(delivery.active){delivery.progress(true);follow.reset();yaw=heading;notify('已更新配送路线');return}
   if(trip.active){
    cruise=speed=0;follow.reset();yaw=heading;lastDrag=-100;notify('镜头已回正')
   }else{manual=-1;spawn();notify('已回到钟楼')}
  }
  if(k==='KeyH'||k==='Escape')open('help')
  if(k==='KeyE')toggleRide()
  if(k==='KeyF'&&!e.repeat)auto()
  if(k==='Space'&&!ride&&!transfer){
   const forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),right=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
   const facing=forward*cos(yaw-heading)+right*sin(yaw-heading)
   const hurdle=facing>.8*hypot(forward,right)&&!motion.jumping?lowObstacle(heading,d=>{
    const x=pos.x+sin(heading)*d,z=pos.z+cos(heading)*d,h=region.floor(x,z)
    if(h===null||abs(h-localLevel())>.04||x<minX||z<minZ||x>maxX||z>maxZ||
     touchesBlockedPlaceSurface(x,z,.31)||walls.obstructed(x,z,.92,.32)||
     bike.visible&&hypot(x-bike.position.x,z-bike.position.z)<1.16)return 'blocked'
    return walls.obstructed(x,z,0,.32)?'low':'free'
   }):undefined
   motion.requestJump(hurdle)
  }
 })
 addEventListener('keyup',e=>{
  if(e.code==='KeyJ'&&keys.has(e.code))props.release()
  keys.delete(e.code)
 })
 addEventListener('blur',()=>{pauseInput();cruise=0;speed=0})
 function touchesBlockedPlaceSurface(x:number,z:number,radius:number){
  const samples:[[number,number],...[number,number][]]=[[0,0],...[0,1,2,3,4,5,6,7].map(i=>[cos(i*PI/4)*radius,sin(i*PI/4)*radius] as [number,number])]
  return samples.some(([dx,dz])=>mountain.blocked(x+dx,z+dz)||placeSurface(x+dx,z+dz)===null)
 }
 function update(dt:number){
  let f=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),s=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  if(tapTime>0){
   tapTime=max(0,tapTime-dt)
   if(!f&&!s&&!ride&&!photo){f=tapForward;s=tapSide}
  }
  const run=held('ShiftLeft','ShiftRight')
  if(photo){
   const k=dt*(run?21:6)
   free.x+=k*(f*sin(yaw)-s*cos(yaw));free.z+=k*(f*cos(yaw)+s*sin(yaw));free.y+=k*(held('KeyE')-held('KeyQ'))
   free.x=clamp(free.x,pos.x-75,pos.x+75);free.z=clamp(free.z,pos.z-75,pos.z+75)
   const ground=terrainY(free.x,free.z)
   free.y=clamp(free.y,ground+.32,ground+82)
   return
  }
  if(vehicles.active){
   vehicles.step(dt,keys)
   const car=vehicles.state
   pos.x=car.x;pos.z=car.z;floor=car.y;speed=car.speed;heading=car.a
   return
  }
  if(transfer){changeSeat(dt,!!(f||s||cruise));return}
  const oldX=pos.x,oldZ=pos.z
  if(trip.active&&!trip.arrived)trip.locate(pos.x,pos.z)
  if(ride){
   const priorHeading=heading
   if(f||s||held('Space'))cruise=0
   if(brakeToPark){
    speed=Math.sign(speed)*max(0,abs(speed)-18*dt)
    if(abs(speed)<.5){brakeToPark=false;speed=0;toggleRide();return}
   }else if(trip.active&&!trip.arrived&&(cruise===2||f===1&&!s&&!held('Space'))){
    const v=trip.drive(pos.x,pos.z,heading,speed,dt,cruise===2)
    heading=v.heading;speed=v.speed
   }else if(cruise){
    const gate=!parcel&&(manual===3||manual<0&&stage===1)&&abs(pos.x+562)<6.5
    if(abs(pos.x-turnOff)<1.2){
     cruise=speed=0;notify('已到路口，请沿路标前往'+label())
    }else if(cruise===1&&pos.x>=16||cruise===-1&&pos.x<=-714){
     cruise=speed=0;heading+=PI;notify('已到达，按 F 反向巡航')
    }else{
     const targetX=gate?-562:pos.x+cruise*(atGate()?6.8:3.7)
     const targetZ=gate?-96.5:routeZ(targetX)
     const desired=atan2(targetX-pos.x,targetZ-pos.z)
     heading=mixAngle(heading,desired,min(1,dt*12))
     const limit=parcel?7.6:gate?3.6:abs(pos.x-turnOff)<13?4:hypot(pos.x,pos.z)<18?6.8:stage===1&&abs(pos.x+562)<18?5:stage===0&&abs(pos.x+138)<13?6:11.5
     speed=clamp(limit,speed-dt*9,speed+dt*6)
    }
   }else{
    speed=clamp(speed+f*dt*(speed*f<0?11:6),-4,12.5)
    if(!f||held('Space'))speed=Math.sign(speed)*max(0,abs(speed)-(held('Space')?22:3.95)*dt)
    heading-=s*dt*(abs(speed)>7?1.44:2.12)*(speed<-.01?-1:1)
   }
   if(!waypoint&&!trip.active&&f===1&&!s&&!cruise&&(pos.x<10||sin(heading)<0)&&pos.x<21&&pos.x>-714&&abs(pos.z-routeZ(pos.x))<3.42){
    // Light steering assistance along the curved main street. Steering always overrides it.
    const ahead=pos.x+Math.sign(sin(heading))*5.8
    const bearing=atan2(ahead-pos.x,routeZ(ahead)-pos.z)
    if(abs(angle(bearing-heading))<.6)heading=mixAngle(heading,bearing,min(1,dt*4.5))
   }
   const rate=angle(heading-priorHeading)/dt
   lean=T.MathUtils.damp(lean,clamp(-rate*speed*.012,-.125,.125),8,dt)
   motion.park=T.MathUtils.damp(motion.park,abs(speed)<.27?1:0,12,dt)
   motion.seat=1
   if(!drag&&time-lastDrag>.78)yaw=mixAngle(yaw,heading,min(1,dt*6))
   pos.x+=sin(heading)*speed*dt;pos.z+=cos(heading)*speed*dt
  }else{
   // When leaving the spawn, follow the bend around the planted roundabout.
   // Manual camera input, strafing or reversing restores fully free movement.
   if(lastDrag<0&&f===1&&!s&&!drag&&pos.x<22&&pos.x>-715&&sin(yaw)<-.8&&abs(pos.z-routeZ(pos.x))<3.3){
    const along=atan2(-4.1,routeZ(pos.x-4.1)-pos.z)
    yaw=mixAngle(yaw,along,min(1,dt*3))
   }
   const top=held('KeyZ')?gaitSpeeds.careful:run?gaitSpeeds.run:held('KeyQ')?gaitSpeeds.jog:gaitSpeeds.walk
   if(f||s||held('Space'))delivery.stop()
   const bearing=delivery.steer(dt)
   const assisted=bearing!==undefined?{yaw:bearing,speed:gaitSpeeds.run}:
    ridge.steer(pos.x,pos.z,held('KeyZ')?gaitSpeeds.careful:run?gaitSpeeds.run:held('KeyQ')?gaitSpeeds.walk:gaitSpeeds.jog,dt)
   if(assisted&&typeof assisted!=='string'){
    if(!drag&&time-lastDrag>.75)yaw=mixAngle(yaw,assisted.yaw,min(1,6*dt))
    motion.plan(dt,heading,sin(assisted.yaw),cos(assisted.yaw),assisted.speed,floor)
   }else{
    if(assisted)notify(assisted)
    motion.plan(dt,heading,sin(yaw)*f-cos(yaw)*s,cos(yaw)*f+sin(yaw)*s,top,floor)
   }
   heading=motion.heading;jump=motion.height
   pos.x+=motion.vx*dt;pos.z+=motion.vz*dt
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
    const h=surfaceAt(x,z,floor-terrainY(oldX,oldZ))
    if(h===null||abs(h-floor)>.54||vehicles.blocks(x,z,ride?.55:.31))return false
    if(ride&&(dessertShop.inside(x,z)||!clearBike(x,z,heading)))return false
    floor=h;return true
   }
   if(!valid(pos.x,pos.z)){
    if(valid(pos.x,oldZ))pos.z=oldZ
    else if(valid(oldX,pos.z))pos.x=oldX
    else{pos.x=oldX;pos.z=oldZ}
   }
  }
  if(!ride){
   motion.commit(dt,pos.x,pos.z,floor,pos.x-oldX,pos.z-oldZ)
   jump=motion.height
   const low=motion.brace>.01&&!walls.obstructed(pos.x+sin(heading)*.28,pos.z+cos(heading)*.28,1,.22)
   motion.lowBrace=T.MathUtils.damp(motion.lowBrace,low?1:0,16,dt)
   const rightX=.42*cos(heading),rightZ=-.42*sin(heading)
   const side=walls.obstructed(pos.x+rightX,pos.z+rightZ,.8,.12)?1:walls.obstructed(pos.x-rightX,pos.z-rightZ,.8,.12)?-1:0
   motion.avoid=T.MathUtils.damp(motion.avoid,side||crowd,11,dt)
  }
  if(ride&&hypot(pos.x-oldX,pos.z-oldZ)<abs(speed*dt)*.17){
   if(cruise===2){cruise=0;notify('前方受阻，请接管方向后再开启巡航')}
   speed=0;cruise=0
  }
  if(parcel){
   const {from,to}=parcel
   if(abs(pos.x-(from+to)/2)<4&&canCruise())parcel.passed=true
   const here=hypot(pos.x-to,pos.z-routeZ(to))<3
   if(here&&parcel.passed&&!parcel.ready){
    cruise=speed=0;hudTime=-1;notify('到达收货点 · 按 F 交货，领取 160 金币')
   }
   parcel.ready=here&&parcel.passed
   return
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
  if(waypoint)return
  if(manual>=0&&hypot(pos.x-destinations[manual][0],pos.z-destinations[manual][1])<3){
   notify('已到达 · '+label());manual=-1;hudTime=-1
   if(cruise)cruise=speed=0
  }
  if(tracking&&stops[stage]&&hypot(pos.x-stops[stage][0],pos.z-stops[stage][1])<(stage?3:4.2)){
   stage++;hudTime=-1
   notify(stage===1?'收到家书，沿西街继续向西':'家书已送达 · 获得「西街信使」纪念章')
   if(stage===2){
    void book.exclusive(()=>book.creditOnce('west-letter',200,'西街家书')).then(ok=>{
     if(ok)incomeFeedback('西街信使纪念章',200)
    })
    if(cruise){heading=PI;lastDrag=-100}
    cruise=speed=0
   }
  }
 }
 function camera(dt:number){
  if(sailing){sailCamera();return}
  if(god.active){god.step(dt,keys);return}
  if(air.active){
   air.step(dt,held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),
    held('KeyE')-held('KeyQ'),held('ShiftLeft','ShiftRight'))
   return
  }
  if(photo){
   dir.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
   cam.position.copy(free);cam.lookAt(dir.add(free));cam.updateMatrixWorld()
  }else if(vehicles.active){
   player.root.visible=bike.visible=false
   yaw=vehicles.camera(dt,yaw,drag||time-lastDrag<.75)
  }else{
   const manualView=(drag&&!busPointer)||time-lastDrag<.68
   player.root.visible=follow.follow(pos.x,pos.z,yaw,jump,ride,dt,motion,floor,manualView,
    dessertShop.framing(pos.x,pos.z),dessertShop.streetView(pos.x,pos.z,yaw),dessertShop.indoorArm(pos.x,pos.z))
   props.camera(dt,follow.back,follow.pitch)
   if(ride||transfer)bike.visible=player.root.visible
  }
 }
 let prompt=''
 function ui(){
  const {x,z}=pos
  const clean=duel.active||photo||vehicles.active||air.active||god.active||document.body.classList.contains('clean')
  if(!clean&&!sailing)hill.tick(time,x,z,heading)
  transit.update(clean||!!sailing)
  paintRoute(x,z,!clean)
  if(clean){ferryHUD(undefined,undefined,false);arrows([],0,false);return}
  if(sailing){
   if(hudTime<0||time-hudTime>=.065){
    hudTime=time;ferryHUD(undefined,sailing,false)
    $('hud').removeAttribute('data-near-entrance')
    explorer.radar(radar)
    $('location').querySelector('small')!.textContent='游戏渡运'
    set('location-name',sailing.route.name)
    set('mapCaption','航线 · M')
    set('job',sailing.phase==='arrived'?'已靠岸 · B 下船':'水路航行 · M')
    set('task',waypoint?.name??(sailing.reverse?'返回大陆':'前往离岛'))
    set('distance',metres(sailing.remaining))
    $('mission').title='游戏渡运 · 查看航线'
    $('mission').querySelector('use')!.setAttribute('href','#i-map')
    $('clearNav').hidden=!waypoint
   }
   guide.hidden=true;arrows([],0,false);return
  }
  if(hudTime<0||time-hudTime>=.09){
   hudTime=time
   progressNavigation()
   navigate()
   ferryHUD(dockHere(),undefined,ride)
   $('hud').toggleAttribute('data-near-entrance',!!nearbyEntrance(x,z))
   const town=inTown(),end=target()
   if(trip.active)travelMap.update(x,z,yaw,speed,cruise===2)
   explorer.radar(radar)
   $('location').querySelector('small')!.textContent=areaLabel(x,z,town)
   set('mapCaption',trip.active?trip.street:waypoint?'地点导航':town?'西街见':'网上泉州')
   $('fromClock').hidden=!!parcel||!!waypoint||trip.active||z< -2420||trip.way.nearest(x,z).d>35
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
   $('clearNav').hidden=!waypoint
   if(waypoint){
    set('job',navRoute?.ok?(navRoute.ferries?.length?'前往码头 · 游戏渡运':'沿路导航 · M'):'暂无可行路线 · M')
    set('task',waypoint.name);set('distance',navRoute?.ok?metres(navRoute.distance):'')
    $('mission').querySelector('use')!.setAttribute('href','#i-route')
    $('mission').title=navRoute?.reason||'查看路线 · '+waypoint.name
   }else $('mission').title='查看路线 (M)'
   $('cancelParcel').hidden=!parcel
   if(parcel){
    const name=parcel.to===-138?'西街茶铺':'开元寺街口'
    set('job','西街跑腿 · 160 金币')
    set('task',parcel.ready?'按 F 交货':name+' · '+(cruise?'暂停':'巡航')+' F')
    set('distance',parcel.ready?'✓':Math.round(hypot(x-parcel.to,z-routeZ(parcel.to)))+' m')
    $('mission').title=parcel.ready?'交货 (F)':'巡航 / 暂停 (F)'
   }
   const shopping=!ride&&!transfer&&!parcel&&!trip.active&&dessertShop.nearby(x,z)
   const counter=shopping&&dessertShop.atCounter(x,z)
   const localStore=shopping?dessertShop.current(x,z):undefined,dish=localStore?.dish??'四果汤'
   if(shopping&&!waypoint){
    set('job',localStore?localStore.name+' · '+localStore.address:'秉正堂 · 天后路 3 号')
    set('task',dessertShop.carrying?'已取餐 · '+dessertShop.dish:counter?'按 F 取'+dish:
     localStore?.stairs&&localStore.d(x,z)<localStore.stairs?'从正门直上二楼取餐':dessertShop.inside(x,z)?'沿过道走到柜台':'进店取'+dish)
   }
   const order=delivery.hud(ride,time)
   if(order){
    set('job',order.job);set('task',order.title);set('distance',order.distance)
    $('clearNav').hidden=true;$('mission').title='查看外卖订单 (0)'
   }
   const next=(shopping&&dessertShop.inside(x,z)?'':'<button data-action="ride"><kbd>E</kbd>'+(ride?'下车':!order&&!parcel&&!trip.active&&vehicles.near(x,z)?'驾驶'+vehicles.name:'骑车')+'</button>')+
    (order?order.button:(counter&&!dessertShop.carrying?'<button data-action="auto"><kbd>F</kbd>取'+dish+'</button>':
     !waypoint&&(cruise||canCruise())&&!foodApproach()?'<button data-action="auto"><kbd>F</kbd>'+(parcel?.ready?'交货':cruise?'停止巡航':'西街巡航')+'</button>':'')+
    (dessertShop.carrying&&!ride&&!props.id?'<button data-action="cup"><kbd>X</kbd>收起'+dessertShop.dish+'</button>':''))
   if(next!==prompt){prompt=next;$('prompt').innerHTML=prompt}
  }
  const {path}=navRoute??route
  const distance=navRoute?.ferries?.length?lineLength(path):(navRoute??route).distance
  const end=waypoint?(navRoute?.ok?path.at(-1):undefined):target()
  arrows(path,distance,!!end)
  if(relief&&end)for(const arrow of markers.children[0].children){
   if(!arrow.visible)continue
   const {x,z}=arrow.position
   const y=surfaceAt(x,z,localLevel())??terrainY(x,z)
   if(arrow instanceof T.Mesh)arrow.position.y=y+.059
   else{
    const a=arrow.rotation.y
    arrow.position.y=y;arrow.rotation.set(-Math.atan(grade(x,z,a)),a,0,'YXZ')
   }
  }
  guide.hidden=true
  if(!end||path.length<2)return
  const [u,v]=along(path,Math.min(10,distance))
  const ahead=(u-x)*sin(yaw)+(v-z)*cos(yaw)
  const side=-(u-x)*cos(yaw)+(v-z)*sin(yaw)
  const outside=ahead<0||abs(side)>ahead*cam.aspect*.57
  if(outside||distance<31){
   guide.hidden=false
   guide.classList.toggle('edge',outside)
   guideIcon.querySelector('use')!.setAttribute('href',outside?'#i-arrow':waypoint||manual>=0?'#i-pin':'#i-mail')
   if(outside){
    guide.style.left=side>0?'96%':'4%';guide.style.top='50%'
    guideIcon.style.transform=side>0?'':'rotate(180deg)'
   }else{
    projected.set(end[0],(groundAt(...end)??0)+2.32+.07*sin(2*time),end[1]).project(cam)
    guide.style.left=clamp((projected.x+1)*50,8,92)+'%'
    guide.style.top=clamp((1-projected.y)*50,23,68)+'%'
    guideIcon.style.transform=''
    guide.querySelector('span')!.textContent=navRoute?.ferries?.[0]?.name??waypoint?.name??label()
   }
  }
 }
 // The initial spawn precedes UI construction. Later landings update the HUD
 // synchronously, so a newly streamed scene cannot show the previous location.
 refreshLandingHUD=ui
 let last=performance.now(),nextFrame=0,closed=false,parked=false,lost=false
 const lastView=new T.Matrix4()
 let lastSun=-1,lastSize=''
 // A flight can reuse its previous view, but the restored GL context has
 // no framebuffer. Redraw it and restart the ride clock from its last frame.
 function suspend(){
  cancelAnimationFrame(nextFrame);nextFrame=0
  transit.suspend()
 }
 function resume(){
  if(closed||parked||lost||nextFrame)return
  wasAir=false;last=performance.now()
  transit.redraw()
  nextFrame=requestAnimationFrame(frame)
 }
 world.addEventListener('webglcontextlost',()=>{
  lost=true;suspend()
  releaseSceneGPU(scene)
  transit.releaseGPU()
  draw.dispose()
  notify('画面中断，正在等待浏览器恢复图形设备')
 })
 world.addEventListener('webglcontextrestored',()=>{
  lost=false;resume()
  notify('图形设备已恢复')
 })
 addEventListener('pagehide',event=>{
  parked=true;suspend()
  // A bfcache entry still owns its scene. A reload or final navigation
  // must release this context before the next document allocates its own.
  if(event.persisted||closed)return
  closed=true
  removeEventListener('resize',resize)
  dessertShop.putAway();details.dispose();monuments.dispose();mountain.dispose()
  transit.dispose()
  draw.dispose()
  renderer.dispose()
  if(!renderer.getContext().isContextLost())renderer.forceContextLoss()
 })
 addEventListener('pageshow',event=>{
  if(event.persisted){parked=false;resume()}
 })
 function frame(now:number,preparing=false){
  if(closed||parked||lost)return
  if(!preparing)nextFrame=requestAnimationFrame(frame)
  if(delivery.open||delivery.busy){last=now;return}
  if(market.active){last=now;market.frame(now);return}
  if(props.menuFrame(max(0,(now-last)/1000))){last=now;return}
  if(hill.active){last=now;return}
  if(shop.active){last=now;shop.frame(now);return}
  if(transit.frame(now)){last=now;return}
  if(explorer.isOpen()||panel.open||closet.active||actions.active||trials.active){last=now;return}
  // On a cold start the first RAF timestamp may predate the synchronous
  // initial render. Negative simulation time delays every timed HUD update.
  const elapsed=max(0,(now-last)/1000),dt=min(elapsed,.125);last=now
  time+=dt
  const playing=duel.active,flying=!playing&&(air.active||god.active)
  const center=playing?street.site:pos
  let pose:ReturnType<typeof actions.tick>
  if(playing){
   hour=(hour+dt/163)%24
   duel.tick(dt,elapsed)
  }else if(!flying){
   if(!photo)hour=(hour+dt/163)%24
   if(sailing)sail(dt)
   else for(let remain=dt;remain>1e-8;remain-=1/120)update(min(remain,1/120))
   player.root.position.set(pos.x,floor,pos.z);player.root.rotation.set(ride?-Math.atan(grade(pos.x,pos.z,heading)):0,heading,ride?lean:0,'YXZ')
   player.letter.visible=stage===1;player.badge.visible=stage===2
   props.enable(!vehicles.active&&!sailing&&!ride&&!transfer)
   if(pendingUse&&!transfer){
    const use=pendingUse;pendingUse=undefined
    if(!ride&&!vehicles.active&&!sailing)use()
   }
   if(props.id||sailing||vehicles.active||ride||transfer)actions.player.stop(true)
   player.root.rotation.y+=actions.angle
   pose=actions.tick(dt)
   const prop=props.pose(dt,time,heading,photo?oldYaw:yaw,follow.pitch,player.root)
   const cup=dessertShop.pose(!prop&&!pose&&!ride&&!transfer&&!sailing&&!vehicles.active)
   player.perform(motion,prop??cup,pose)
   bike.userData.mounted(motion.seat>.54)
   if(ride&&!transfer){bike.position.set(pos.x,floor+.009,pos.z);bike.rotation.set(-Math.atan(grade(pos.x,pos.z,heading)),heading,lean,'YXZ')}
  }
  fleet.update(dt,sailing?{id:sailing.route.id,x:sailing.vessel[0],z:sailing.vessel[1],yaw:sailing.yaw,speed:sailing.speed}:null)
  if(!playing)camera(dt)
  if(streetReal?.rider(!playing&&!flying&&!photo&&!sailing&&!vehicles.active&&ride&&!transfer,pos,floor,yaw,heading,lean,speed,time,follow.pitch)){
   bike.visible=player.root.visible=false
  }
  if(playing||flying||photo||nearby.hosting||!player.root.visible||props.id===1){
   if(!titleElement.hidden)titleElement.hidden=true
  }else plate.place(cam,innerWidth,innerHeight,player.root.position,avatar,jump+motion.groundOffset,motion.seat,pose)
  nearby.tick(dt)
  steps.tick(dt,!vehicles.active&&!flying&&!photo&&!sailing&&!playing)
  const wide=flying||trip.active||!inTown(),eye=cam.position
  const size=world.width+'/'+world.height+'/'+cam.fov
  if(!playing&&air.active&&wasAir&&!wet&&!details.needsFrame()&&weather.uniforms.amount.value<.001&&hour===lastSun&&size===lastSize&&lastView.equals(cam.matrixWorld))return
  wasAir=!playing&&air.active;lastSun=hour;lastView.copy(cam.matrixWorld);lastSize=size
  // OrbitControls owns a relative camera and target. Transform only the
  // render pose so that panning cannot accumulate a new elevation each frame.
  if(!playing&&air.active&&relief){
   orbitEye.copy(eye);orbitRotation.copy(cam.quaternion)
   orbitAim.copy(air.target);orbitAim.y+=terrainY(orbitAim.x,orbitAim.z)
   eye.y=Math.max(eye.y+terrainY(air.target.x,air.target.z),terrainY(eye.x,eye.z)+.72)
   cam.lookAt(orbitAim);cam.updateMatrixWorld()
  }
  groundEye.copy(eye);groundEye.y-=terrainY(eye.x,eye.z)
  const near=flying?clamp(groundEye.y*.007,.14,3.6):.075
  const far=relief?12500:god.active?max(2580,eye.y+1400):air.active?max(2580,eye.distanceTo(air.target)+1250):wide?2580:550
  if(cam.near!==near||cam.far!==far){cam.near=near;cam.far=far;cam.updateProjectionMatrix()}
  quarter.visible=hypot(eye.x+300,eye.z+25)<1530
  if(quarter.visible){
   stream(flying||photo&&!playing?eye.x:center.x,flying||photo&&!playing?eye.z:center.z,flying)
   if(flying)temple(-558,-164);else temple(eye.x,eye.z)
   crowd=life(flying||sailing?1e5:center.x,center.z,time,heading,pedestrians.low,vehicles.trialIndex>=0?vehicles.obstacle:undefined,playing)
   clock.update(eye,hour)
  }else{crowd=0;life.neighbors.length=0}
  // Keep the coarse county cells resident for the short sample. The
  // street, collision, shadows, reflections and trees follow the real eye.
  if(stripEye){
   const dx=eye.x-stripEye.x,dz=eye.z-stripEye.z
   stripActive=groundEye.y<65&&(inKaiyuan(eye.x,eye.z,14)||
    (stripActive&&hypot(dx,dz)<61&&abs(.3285*dx+.9445*dz)<14))
   stripEye.y=groundEye.y
  }
  region.update(stripActive&&stripEye?stripEye:groundEye,wide,flying)
  mountain.update(eye.x,eye.z)
  monuments.update(eye,hour)
  details.update(eye,hour,flying||photo||playing?undefined:feetAt.set(pos.x,floor+1.4,pos.z))
  if(!bootTimes.firstFrame)markBoot('cells')
  const avoid=pedestrians.update(dt,elapsed,hour,time,center,heading,ride&&!playing,flying||!!sailing,vehicles.obstacle,playing)
  if(abs(avoid)>abs(crowd))crowd=avoid
  if(!playing&&!flying&&!sailing)props.tick(dt,time,player.root,photo,document.body.classList.contains('clean'))
  for(const section of sections)section(eye.x,eye.z)
  if(!bootTimes.firstFrame){
   markBoot('crowd')
   // Streaming and the initial traffic tick have added new material
   // variants. Submit the link work before fitting nearby pavement.
   draw.prepare()
   markBoot('trafficPrograms')
  }
  fitWorld(eye,flying?2950:wide?1600:685,stripActive)
  if(!bootTimes.firstFrame)markBoot('pavement')
  stations.update(eye.x,eye.z,hour,time)
  const rainLevel=weather.update(wet,dt)
  drawLand(eye,rainLevel)
  stone.update(eye.x,eye.z)
  tunnels.update(eye.x,eye.z)
  drawWoods(eye,world.height/(2*Math.tan(cam.fov*PI/360)))
  daylight(hour,time,rainLevel,wide,playing?undefined:god.active?flightFocus.set(eye.x,terrainY(eye.x,eye.z),eye.z):air.active?(relief?orbitAim:air.target):undefined)
  weather.uniforms.skyShade.value.copy(scene.fog!.color)
  // The clock and the shop are nearly 2 km apart. Share their existing
  // light slot so the rest of the map still uses the same shader variants.
  const porch=dessertShop.porchLight(pos.x,pos.z),byShop=eye.distanceToSquared(porch)<32*32
  uplight.position.copy(byShop?porch:clockLight)
  uplight.intensity=byShop?17:clamp((abs(hour-12)-5.6)*1.5,0,1)*145
  ui()
  streetTrial?.update(hour,rainLevel)
  streetReal?.update(hour,rainLevel,time,life.neighbors,pedestrians.walkers!(),uplight,wide,flying||!!sailing)
  if(!bootTimes.firstFrame)markBoot('draw')
  if(!bootTimes.firstFrame)draw.finishPrograms()
  draw()
  streetReal?.restore()
  props.capture()
  if(!playing&&air.active){
   if(relief){eye.copy(orbitEye);cam.quaternion.copy(orbitRotation);cam.updateMatrixWorld()}
   air.readout(region.levels[air.current])
  }
 }
  const terrainTest=new URLSearchParams(location.search).has('terrainTest')
  Object.assign(window,{quanzhou:Object.defineProperties({
  get belfry(){return clock.state},
  get bingzhengtang(){return dessertShop.first.status(pos.x,pos.z)},
  get foodShop(){return dessertShop.status(pos.x,pos.z)},
  get delivery(){return delivery.status()},
  get detailBuildings(){return details.snapshot()},
  get avatar(){return {...avatar}},
  get duel(){return duel.state},
  get nearby(){return nearby.state},
  get action(){const p=actions.player;return {id:p.clip?.id??null,time:p.time,paused:p.paused,angle:actions.angle}},
  get props(){return props.state},
  get car(){return {...vehicles.state,pedestrians:life.impacts()}},
  get market(){return {active:market.active,tab:market.tab,wallet:book.wallet,bike:book.bike,skin:book.skin,goal:book.goal,
   items:Object.fromEntries(products.map(p=>[p.id,book.count(p.id)])),history:book.history,run:parcel?{...parcel}:null}},
  get traffic(){return pedestrians.traffic.snapshot()},
  get crowd(){return pedestrians.snapshot()},
  get bus(){return transit.state},
  get motion(){
   return {mode:transfer?(ride?'mount':'dismount'):ride?'ride':motion.mode,seat:motion.seat,
    x:pos.x,z:pos.z,y:floor,yaw,heading,look,ride,velocity:ride?speed:motion.speed,travel:motion.travel,
    phase:motion.beat,contacts:motion.contacts,air:motion.height,compression:motion.landing,
    lean:motion.lean,impact:motion.impact,brace:motion.brace,avoid:motion.avoid,vault:motion.vault,stumble:motion.stumble,
    back:follow.back,fov:cam.fov,audio:steps.enabled,audioActive:steps.active,surface:steps.surface,
    feet:motion.feet.map(({x,y,z,fixed})=>({x,y,z,fixed:!transfer&&!ride&&fixed})),...player.jointState()}
  },
  get pois(){return structuredClone(pois)},
  administrativeArea,
  get ferryRoutes(){return structuredClone(ferryRoutes)},
  get ferry(){return sailing?.snapshot()??null},
  get layers(){return structuredClone(layers5)},
  layerFloorAt:(x:number,z:number,previousY?:number)=>layerFloor(x,z,previousY),
  journeyBetween:(from:Pair,to:Pair)=>{
   qaRouter??=createRoadRouter(sources,passable)
   return structuredClone(journey(qaRouter,from,to))
  },
  get roadLinks(){return structuredClone(roadLinks)},
  getRoadLink:(id:string)=>structuredClone(roadLinks.find(row=>row.id===id)),
  get worldSummary(){
   return {bounds:region.bounds.slice(),roads:area.roads.length,lots:area.lots.length,water:area.water.length,trees:area.trees.length,
    streets:corridors.length,towns:townDirectory.length,pois:pois.length,crossings:inferredCrossings.length,roadLinks:roadLinks.length,layers:layers5.length,ferries:ferryRoutes.length,requested:countyStreetStats.requestedBuildings,retained:accepted.size}
  },
  getStreetModels:(id:string)=>structuredClone((streetById(id)?.buildings??[]).map(b=>({...b,retained:accepted.has(b.id)}))),
  getBaseLot:(index:number)=>structuredClone(expansionBase?.lots?.[index]),
  getBaseRoad:(index:number)=>structuredClone(expansionBase?.roads?.[index]),
  getBaseWater:(index:number)=>structuredClone(expansionBase?.water?.[index]),
  getAreaRoad:(index:number)=>structuredClone(area.roads[index]),
  getAreaLot:(index:number)=>structuredClone(area.lots[index]),
  getAreaWater:(index:number)=>structuredClone(area.water[index]),
  routeBetween:(from:Pair,to:Pair)=>{
   qaRouter??=createRoadRouter(sources,passable)
   return structuredClone(qaRouter.route(from,to))
  },
  get sceneLinksInstalled(){return scene.children.some(node=>sceneLinkRoots.has(node))},
  get surfaceWater(){return structuredClone(area.water)},
  probeSurface,inspectPath,inspectGround,
  floorAt:groundAt,
  terrain:{enabled:!!relief,cells:relief?.cells??0,fingerprint:relief?.fingerprint,at:terrainY,
   ...(terrainTest?{waterAt:relief?.waterSample,waterCells:relief?.waterCount,wetCampus:relief?.campus?.source}:{}),
   get path(){return structuredClone(ridge.path)},get breaks(){return ridge.stops.slice()},get route(){return ridge.index},
   get direction(){return ridge.direction},seams:relief?.inspectSeams,stepCount:stone.count,
   get startup(){return {...bootTimes}},
   // A spread evaluates a getter once. Read each live checkpoint on demand.
   ...(terrainTest?{walkRidge,selectRoute:ridge.select,peak:relief?.branch.peak.slice(),linings:()=>tunnels.visible,flights:structuredClone(stone.flights),
    makeShopVisual:shopVisual,registerDetail:details.register,
    setHour:(value:number)=>{if(Number.isFinite(value)&&value>=0&&value<24)hour=value},
    plotStats,viewSite:(x:number,z:number,height=120,shift=90)=>{
     if(sailing||![x,z,height,shift].every(Number.isFinite))return false
     if(!god.active){cleanup();clearNavigation();air.close();startFlight()}
     return god.inspect([x+shift,height,z+shift],[x,1,z],'地形核对')
    },advance:(frames:number)=>{
    let peak=0,drift=0
    for(let i=0;i<Math.min(frames,360000)&&ridge.direction;i++){
     const previous=floor
     update(1/120)
     peak=max(peak,abs(previous-floor))
     drift=max(drift,ridge.nearest(pos.x,pos.z).offset)
    }
    return {...pos,floor,peak,drift,s:ridge.nearest(pos.x,pos.z).s,dir:ridge.direction}
   }}:{}),
   get slope(){return grade(pos.x,pos.z,heading)},get eye(){return groundEye.toArray()}},
  wallAt:(x:number,z:number,r=.31)=>walls.obstructed(x,z,0,r),
  get state(){const snapshot=structuredClone(live());return {...pos,ferry:sailing?.snapshot()??null,god:god.active,viewingFacade:viewingFacade??null,camDirection:cam.getWorldDirection(new T.Vector3()).toArray(),camFov:cam.fov,explorer:explorer.isOpen(),waypoint:snapshot.waypoint??null,navOk:snapshot.waypoint?snapshot.route?.ok??false:false,navDistance:snapshot.waypoint?snapshot.route?.distance??0:0,live:snapshot,look,ride,speed,stage,jump,yaw,heading,hour,photo,cruise,wet,manual,tracking,distance:snapshot.route?.distance??route.distance,path:snapshot.route?.path??structuredClone(route.path),cam:cam.position.toArray(),airTarget:air.active?[air.target.x,air.target.z]:null,back:follow.back,pitch:follow.pitch,visible:player.root.visible,draw:renderer.info.render.calls,tris:renderer.info.render.triangles,air:air.active,landmark:air.current,levels:region.levels.slice(),floor,worldBounds:region.bounds.slice(),cycling:trip.active,arrived:trip.arrived,covered:trip.at,offRoad:trip.away,street:selectedStreetId,streetIds:streetIds.slice()}},get streetIds(){return streetIds.slice()},spawn:toTown,flyTo,landAt,flyPlace:(id:string)=>{const p=expansionPlaces.find(v=>v.id===id);if(p)flyPlace(p)},walkPlace:(id:string)=>{const p=expansionPlaces.find(v=>v.id===id);if(p)walkToPlace(p)},landingPlace:landingFor,placeSurface,
  isWalkable:(x:number,z:number)=>passable(x,z,.31),
  probePoint:(x:number,z:number)=>({floor:groundAt(x,z),level:region.floor(x,z),blocked:walls.obstructed(x,z,0,.65)}),streetLanding:(id:string)=>structuredClone(safeStreetLanding(id)),streetRuntimeLanding:declaredStreetLanding,flyStreet,walkStreet,getStreet:(id:string)=>structuredClone(streetById(id)),evidenceForStreet:evidenceByIdForStreet,get streetEvidence(){return streetEvidence},get streetRenderStats(){return countyStreetStats},getStreetRenderStatus:(id:string)=>streetRenderById.get(id)
 },Object.getOwnPropertyDescriptors(alignmentQA))})
 function openStreetHash(){
  const footage=location.hash.startsWith('#footage=')
  if(!footage&&!location.hash.startsWith('#street='))return
  let id=''
  try{id=decodeURIComponent(location.hash.slice(footage?9:8))}catch{/* A malformed escape opens the normal map. */}
  if(explorer.isOpen())closeExplorer()
  clearNavigation()
  const wasViewing=viewingFacade
  viewingFacade=undefined
  openExplorer()
  viewingFacade=wasViewing
  if(footage){explorer.audit.focusFootage(id);return}
  if(streetById(id))explorer.audit.focus(id)
 }
 const streetStart=location.hash.startsWith('#street=')||location.hash.startsWith('#footage=')
 if(!previewCast&&!previewLooks&&!streetStart){
  const trial=import.meta.env.VITE_DENSITY_TRIAL==='on'&&!terrainTest&&densityNav((site,fly)=>{
   if(sailing){notify('请先靠岸下船');return}
   const [x,z,a]=site.walk
   cleanup();clearNavigation();air.close();spawn(0,-1,{x,z,a})
   follow.tilt(.183);hour=15.5;tracking=false;manual=-1
   player.root.visible=true;recipient.root.visible=false
   if(fly){startFlight();god.inspect(site.air,site.aim,site.name+' · 样区俯瞰')}
   else notify(site.name+' · 补密样区　按 V 自由飞行，回车落地')
  })
  const monumentStart=location.hash.startsWith('#visit=')?expansionPlaces.find(p=>p.id===location.hash.slice(7)):undefined
  if(trial){/* The preview supplies its own landing. */}
  else if(monumentStart)walkToPlace(monumentStart)
  else if(location.hash==='#heritage-xixi')toTown(2)
  else if(location.hash==='#heritage-kaiyuan')toTown(3)
  else if(location.hash==='#heritage-east')toTown(4)
  else if(location.hash==='#heritage-west')toTown(5)
  else if(kaiyuanBoot){
   // Match the actual camera that supplied the Kaiyuan material reference.
   const x=-191.7628,z=-1280.7556,dx=-.9919744618924877,dy=.1226900041481833,dz=.030558629472352772
   const tx=x+dx,tz=z+dz,h=1.68+terrainY(x-1,z-1)-terrainY(tx,tz)
   cleanup();clearNavigation();air.close()
   hour=15.5;tracking=false;manual=-1
   // Link-only preparation misses the driver's first draw of the player,
   // vehicle and shadow passes. Render one zero-time walk frame under the
   // loading screen without starting a second animation loop.
   const previous={x:pos.x,z:pos.z,a:yaw}
   const door=landingNear([x,z],90)
   if(door){
    spawn(0,-1,{x:door[0],z:door[1],a:-1.234})
    frame(last,true)
    await landingWarmup?.present()
    // The original return point stays unchanged. It is hidden in flight,
    // so do not overwrite the cached walking map with that distant view.
    const refresh=refreshLandingHUD
    refreshLandingHUD=undefined
    try{spawn(0,-1,previous)}finally{refreshLandingHUD=refresh}
   }
   startFlight()
   god.inspect([x,h,z],[tx,h+dy,tz],'开元街道 · 100 米材质样段')
   notify('开元街道 · 100 米　拖动看四周，按回车落地，按 V 飞行')
  }
  else if(import.meta.env.VITE_XINHUA==='on'&&!terrainTest&&!location.hash){
   const {x,z}=xinhuaPoint(102.6,8.86)
   cleanup();air.close();spawn(0,-1,{x,z,a:-.61})
   follow.tilt(.187);hour=15.5;tracking=false;manual=-1
   player.root.visible=true;recipient.root.visible=false
   notify('新华路 · 300 米样段　按 V 自由飞行，回车落地')
  }else if(location.hash==='#drive')driveTo(0)
  else if(['#actions','#duel'].includes(location.hash))tracking=false
  else if(location.hash==='#fireworks'){hour=20;tracking=false}
  else if(['#market','#bag','#garage'].includes(location.hash))tracking=true
  else if(relief&&location.hash==='#qingyuan')walkRidge(ridge.stops[3],1)
  else if(relief&&location.hash==='#ridge')walkRidge(ridge.stops[4],1)
  else if(relief&&location.hash==='#downhill')walkRidge(ridge.end,-1)
  else if(relief&&location.hash==='#summit')walkRidge(ridge.stops[7],1)
  else if(relief&&location.hash==='#laojun'){ridge.select(1);walkRidge(0,1)}
  else if(relief&&location.hash==='#statue'){ridge.select(1);walkRidge(ridge.end,-1)}
  else if(relief&&location.hash==='#crest')walkRidge(ridge.stops.at(-2)!,1)
  else if(relief&&location.hash==='#peak')summitLook()
  else if(relief&&location.hash==='#xihu')lakeLook()
  else if(location.hash==='#bus'){
   const clockStop=transit.points.find(p=>p.name==='钟楼')
   if(clockStop)visitPoint(clockStop,'walk')
  }else if(initial>=0)flyTo(initial)
  else if(location.hash==='#ride'||document.body.dataset.start==='ride'&&!west100&&!streetTrial&&(!streetReal||streetReal.world&&!['#west300','#east300'].includes(location.hash))&&!clockStart&&!shopStart&&location.hash!=='#west')beginRide(true)
 }
 markBoot('ready')
 frame(last)
 markBoot('firstFrame')
 if(kaiyuanBoot){
  landingWarmup?.release()
  await landingTools!.settleKaiyuan(renderer,scene,landingWarmup)
  markBoot('playable')
 }
 addEventListener('hashchange',openStreetHash)
 if(streetStart)openStreetHash()
 // Normal entry uses the local title screen. Explicit activity links still
 // land on the requested activity, including offline model testing.
 const homeEntry=['','#west','#ride','#home'].includes(location.hash)&&!streetTrial&&!kaiyuanBoot&&!terrainTest
 if(previewLooks||previewCast)closet.open(avatar,equipped,previewModel?'model':hasResident(avatar)?'edit':'create')
 else if(homeEntry){pauseInput();closet.open(avatar,equipped,'home')}
 else if(location.hash==='#actions')actions.open()
 else if(location.hash==='#duel')openDuel()
 if(location.hash==='#fireworks')props.key('Digit4',false)
 $('loading').remove()
 if(!restored)notify('本机模型读取失败，已临时使用原造型。可在角色面板重新导入。')
 if(location.hash==='#delivery')delivery.show()
 else if(location.hash==='#garage')visitMarket('garage')
 else if(location.hash==='#market'||location.hash==='#bag')visitMarket(location.hash==='#market'?'store':'bag')
}
start().catch(e=>{
 console.error(e)
 const message=document.querySelector('#loading p')
 if(!message)return
 const reason=e instanceof Error?e.message:String(e)
 message.textContent=reason.startsWith('Error creating WebGL context')
  ?'图形初始化失败，请确认浏览器已启用 WebGL 2 并刷新。'
  :`场景载入失败（${reason.slice(0,160)}）。`
})
