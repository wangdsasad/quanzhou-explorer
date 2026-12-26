import type {Pair,V} from './geometry'
import type {POI,Sources} from './explorerTypes'
import type {StreetBuilding,FacadeProfile} from '../expansion/world/streets'
import {footprints} from '../expansion/world/streets'
import {worldPoint} from './county'
import {sites} from './views'
import {destinations,places,stops} from './map'
import {expansionPlaces,landingFor} from './expansion'
import {oldBuildings} from './poiCatalogOld'

// Site and expansion roots use rotation.y. Pen.at in the old town uses the opposite sign.
function project(root:V,[u,v]:Pair):Pair{
 const p=worldPoint(root,u,0,v)
 return [p.x,p.z]
}

const placeCategories:Record<string,string>={
 'fz-qingyuan':'古迹','fz-beifeng':'车站','fz-donghu':'园林','fz-huada':'校园',
 'fz-donghai':'寺庙','fz-donghai-wharf':'码头','fz-chengdong':'商圈','fz-quanxiu':'商圈',
 'jn-wudian':'古厝','jn-lingyuan':'古厝','jn-chendai':'产业','jn-xintang':'产业',
 'js-cizao-kiln':'古迹','js-neikeng-station':'车站','js-anhai-anping-bridge':'桥梁',
 'js-dongshi-old-street':'古厝','js-yonghe-stoneworks':'产业','js-yinglin-apparel':'产业',
 'js-longhu-weaving':'产业','js-shenhu-port':'码头','js-jingjing-tangdong':'古厝','js-dev-wuli':'产业',
 'lc-lizhong-yuanhe':'园区','lc-linjiang-tianhou':'寺庙','lc-linjiang-deji':'古迹',
 'lc-hightech-nanhuan':'园区','lc-jinlong-industry':'产业'
}

// luoyang.ts places the origin between the abutments. The deck bends away
// from that chord. Pins follow the actual deck and the two shores of 中洲.
const between=(z:number,x1:number,z1:number,x2:number,z2:number)=>x1+(x2-x1)*(z-z1)/(z2-z1)
const middle=(z:number)=>between(z,-12.98,-133.83,-16.03,98.41)

function museumFronts({area}:Sources):POI[]{
 // Independent approaches on the street side, over 150 m from the halls.
 // The lodges face the gate. Stand inside the perimeter fence, clear of its posts.
 const pieces:[number,string,string,Pair,Pair,string][]=[
  [0,'stele','闽台缘博物馆题名石',[0,206],[0,210.5],'馆前广场南端，题名石背后是中轴水池。'],
  [1,'arch','泉州博物馆石牌坊',[0,161],[0,168],'三开间石牌坊，可由中央门洞步行穿过。'],
  [1,'west','泉州博物馆西门房',[-32,160.18],[-25.2,157],'石牌坊西侧的红瓦门房，入口朝向牌坊。'],
  [1,'east','泉州博物馆东门房',[32,160.18],[25.2,157],'石牌坊东侧的红瓦门房，入口朝向牌坊。']
 ]
 return pieces.map(([i,id,name,anchor,door,description])=>{
  const root=area.sites[i],[x,z]=project(root,anchor)
  return {id:'museum:'+id,kind:'old',name,category:'博物馆',district:sites[i].district,town:'北峰街道',
   x,z,door:project(root,door),description}
 })
}

function bridgeBuildings(root:V):POI[]{
 const north=between(-353.8,0,-365.77,-8.53,-222.41)
 const south=between(283.7,-5.87,197.15,0,365.77)
 const moon=-365.77+(98.41+365.77)*21/40
 const models:[string,string,string,Pair,Pair][]=[
  ['zhaohui','昭惠庙','寺庙',[23.2,-505.15],[23.2+12*Math.sin(.434),-505.15+12*Math.cos(.434)]],
  ['north-w','洛阳桥北端西塔','石塔',[north-3.39,-353.8],[north-.8,-353.8]],
  ['north-e','洛阳桥北端东塔','石塔',[north+3.39,-353.8],[north+.8,-353.8]],
  ['moon','月光菩萨经幢','石塔',[middle(moon)-3.32,moon],[middle(moon),moon]],
  ['island','中洲北端石塔','石塔',[-19.8,100.6],[-16,100.6]],
  ['middle','洛阳桥中亭','园林',[-23.6,125.7],[-19,125.7]],
  ['house','中洲石厝','古厝',[-37.6,151.25],[-29.5,151.8]],
  ['tablet','天下第一桥碑亭','园林',[-19.6,163],[-15,163]],
  ['wind','洛阳桥镇风塔','石塔',[-9.4,194],[-6.5,194]],
  ['south-w','洛阳桥南段六角塔','石塔',[south-4.38,283.7],[south-1.3,283.7]],
  ['south-e','洛阳桥南段东塔','石塔',[south+4.38,283.7],[south+1.3,283.7]]
 ]
 return models.map(([id,name,category,anchor,door])=>{
  const [x,z]=project(root,anchor)
  const town=anchor[1]<-365?'洛阳桥北岸':anchor[1]>197?'洛阳桥南段':anchor[1]<98?'洛阳桥北段':'洛阳桥中洲'
  return {id:'luoyang:'+id,name,kind:'old',category,x,z,door:project(root,door),
   district:sites[3].district,town,description:town+' · '+name+'，可在附近步行观赏。'}
 })
}

const profiles:Record<FacadeProfile,string>={
 'js-dongpu-cultural':'东埔村弧形文化楼','js-longxi-school':'龙西小学教学楼',
 'js-dongpu-minnan-house':'东埔村红瓦民居','js-fulin-overseas-house':'福林村红砖洋楼',
 'fz-tongyuan-night-market':'通源街夜市店面'
}
function specialFacades({corridors}:Sources,accepted:Set<string>){
 const result:POI[]=[],seen=new Set<string>()
 let stall=0
 for(const street of corridors)for(const row of street.buildings){
  // The world loader attaches these only after checking the referenced evidence.
  const b=row as StreetBuilding
  const {id,observedFacade,facadeProfile}=b
  if(!observedFacade&&!facadeProfile)continue
  if(seen.has(id))continue
  seen.add(id)
  const market=facadeProfile==='fz-tongyuan-night-market'
  if(market)stall++
  if(!accepted.has(id))continue
  const {x,z,d,yaw}=b.footprintId?footprints.find(f=>f.buildingId===b.footprintId)??b:b
  // The Ceylon doorway is offset along an irregular footprint. Its mapped
  // connector junction faces the red plaque, well away from the bounding box.
  const door:Pair=b.footprintId==='osm-way-1315123272-p01-lc'?[115.16,1146.38]:project([x,z,yaw],[0,d/2+2.5])
  const name=observedFacade?.sign.text??profiles[facadeProfile!]+(market?' '+String(stall).padStart(2,'0'):'（示意）')
  result.push({id,name,kind:'facade',streetId:street.id,category:'立面',district:street.district,
   town:street.town,x,z,door,description:street.name+' · '+b.style})
 }
 return result
}

export function buildPOIs(src:Sources,accepted:Set<string>):POI[]{
 const pois:POI[]=sites.map(({name,district,door},index)=>{
  const root=src.area.sites[index]
  const [x,z]=project(root,index===3?[middle(0),0]:[0,0])
  return {id:'site:'+index,kind:'site',index,name,district,x,z,door:project(root,door),
   town:['北峰街道','北峰街道','清源街道','洛阳桥'][index],category:['博物馆','博物馆','园林','桥梁'][index],
   description:['从馆前广场沿中轴望向红砖主馆与圆形露台。','穿过石牌坊，沿前庭走向西湖馆区的主展馆。',
    '西湖公园枫林岛上的楼阁，可在临水步道观赏飞檐。','又名万安桥。可从中洲出发，沿石梁桥面寻访亭塔。'][index]}
 })
 // Keep map.ts indices stable. destinations are approach points and places
 // are camera poses. Neither represents the masonry of the towers.
 const legacy:[Pair,string,string][]=[
  [[0,0],'钟楼','西街、东街与中山路交会处的四面钟楼。'],
  [[-92,-12.53],'街区','沿西街向西可到开元寺，向东可到钟楼。'],
  [[-229,-99.35],'街区','巷内的红墙、灯笼与泉州题字。'],
  [[-562.22,-109.28],'寺庙','从西街进入开元寺山门，沿中轴可到大雄宝殿和甘露戒坛。'],
  [[-470.925,-125.29],'石塔','开元寺东塔，又名镇国塔。'],
  [[-679.315,-157.665],'石塔','开元寺西塔，又名仁寿塔。']
 ]
 places.forEach(([title],index)=>{
  const [[x,z],category,description]=legacy[index]
  const name=index===3?'开元寺 · 山门':index===4?'开元寺东塔 · 镇国塔':index===5?'开元寺西塔 · 仁寿塔':title
  pois.push({id:'old:'+index,kind:'old',index,name,category,district:'鲤城区',town:'开元街道',
   x,z,door:[...destinations[index]],description})
 })
 expansionPlaces.forEach(({id,name,district,town,x,z,yaw,summary},index)=>{
  const landing=landingFor(id)!
  // The Donghu site origin is its shoreline landing. Its pavilion is a child group.
  if(id==='fz-donghu')[x,z]=project([x,z,yaw],[10.5,-10.1])
  pois.push({kind:'place',index,id,name,district,town,x,z,category:placeCategories[id]??'街区',
   door:[landing.x,landing.z],description:summary})
 })
 const mailbox:POI={id:'west:mailbox',name:'西街茶铺信箱',category:'任务',district:'鲤城区',town:'开元街道',
  kind:'old',x:-138.18,z:-23.75,door:[...stops[0]],description:'西街茶铺旁的绿色信箱，在这里取信后前往开元寺山门。'}
 return [...pois,...specialFacades(src,accepted),...oldBuildings(src.old),mailbox,...museumFronts(src),...bridgeBuildings(src.area.sites[3])]
}
