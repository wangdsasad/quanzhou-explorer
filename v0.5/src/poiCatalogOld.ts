import type {Pair} from './geometry'
import type {POI} from './explorerTypes'
import type {Survey} from './street'
import {parcels,type Use} from './rideNorthPlan'
import {beimenBack,zhongshan} from './rideSurvey'

// Only surveyed fronts used by street.frontage. The numbered rows of generic
// houses and the random shop atlas do not identify individual businesses.
const fronts:Record<string,string>={
 N01:'旺巴蜀门面',N02:'串串香门面',N03:'乐桐家茶空间',N04:'钟楼西北角骑楼',
 N05:'中山北路露台骑楼',N06:'西街北侧露台骑楼',N07:'西街窗罩骑楼',N08:'西街铁艺阳台骑楼',
 N09:'85°C 烘焙店',N10:'西街北侧院落',N11:'西街北侧商廊东段',N12:'西街北侧商廊西段',
 S00:'糖业烟酒公司钟楼商店',S01:'绝味鸭脖门面',S02:'安香炸鸡腿门面',S03:'钟楼扇窗骑楼',
 S04:'钟楼西南角骑楼',S05:'西街南侧骑楼东段',S06:'西街南侧骑楼西段',S07:'西街尖顶街屋',
 S08:'西街凹阳台街屋',S09:'D COFFEE 门面',S10:'西街南侧商廊中段',S11:'西街南侧商廊西段',
 E01:'钟楼百货大楼西翼',E02:'泉州钟楼百货大楼',E03:'七栩 · 钟楼百货大楼东翼',
 E04:'东街南侧骑楼',E05:'东街转角骑楼',E06:'中山中路东侧骑楼',P01:'钟楼警务亭'
}
const north:Partial<Record<Use,[string,string]>>={
 clinic:['清源街道社区卫生服务中心','公共服务'],patrol:['交警鲤城大队一中队','公共服务'],
 market:['永相逢','商圈'],puming:['普明古地','寺庙'],office:['清源街道办事处','公共服务'],
 vienna:['维也纳酒店','食宿'],restaurant:['万鸿大酒楼','食宿'],spahotel:['缘泉美食水疗酒店','食宿']
}
// Walk a little to the side of the bay centre at the four locations where
// street furniture or a neighbouring post narrows the pavement.
const clearance:Record<string,Pair>={N11:[-1.4,0],S04:[1,0],S08:[1,0],E05:[1.2,.6]}

// Same frame as Pen.at(x,z,angle). The front of a building is local +Z.
function offset([x,z]:Pair,a:number,v:number,u=0):Pair{
 return [x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
}

// rideOld.ts sets back individual gates from the local tangent of the road.
function frontage(line:Pair[],t:number,side:number,dist:number){
 const i=line.findIndex(([,z])=>-z>=t)
 const [x,a]=line[i-1],[y,b]=line[i],m=(y-x)/(a-b)
 const origin:Pair=[x+(t+a)*m+side*dist*Math.hypot(1,m),-t]
 const angle=side*Math.PI/2+Math.atan(m)
 return (v:number,u=0)=>offset(origin,angle,v,u)
}

export function oldBuildings(data:Survey):POI[]{
 const result:POI[]=[]
 // Unindexed legacy models have no old map camera preset. Use their door
 // directly, leaving indices 0..5 exclusively for the entries in map.ts.
 function add(id:string,name:string,category:string,[x,z]:Pair,door:Pair,description:string,town='开元街道'){
  result.push({id,kind:'old',name,category,x,z,door,description,
   district:town==='清源街道'||town==='北峰街道'?'丰泽区':'鲤城区',town})
 }
 add('kaiyuan:hall','开元寺大雄宝殿','寺庙',[-564,-207.4],[-564,-185],'双塔之间向北行，穿过香炉前的石铺院落可到殿前。')
 add('kaiyuan:altar','开元寺甘露戒坛','寺庙',[-564,-251.5],[-564,-232],'沿大雄宝殿两侧绕行，到后方院内看戒坛。')
 for(const [x,z,w,d,a,k] of data.houses){
  const f=data.fronts?.[k-100]
  if(!f)continue
  const {code,signs}=f
  const u=w*((Math.floor((signs.length-1)/2)+.5)/signs.length-.5)
  const [side,forward]=clearance[code]??[0,0]
  add('front:'+code,fronts[code]??'钟楼街屋 '+code,code==='P01'?'公共服务':'骑楼街景',[x,z],offset([x,z],a,d/2+1.7+forward,u+side),
   '钟楼街口 · '+code+'，'+signs.length+' 个开间。名称按场景立面及招牌区分。',
   code.startsWith('S')||f.style==='eastArc'?'鲤中街道':'开元街道')
 }
 const street=data.roads.find(r=>String(r.id)==='294931672')
 const line=street?.p.length===zhongshan.length?[...street.p].sort((a,b)=>b[1]-a[1]):zhongshan
 const base=Math.max(street?.w??13,13)/2+3.39
 const med=frontage(line,132.3,1,base+5.05),school=frontage(line,342,1,base+1.65)
 const park=frontage(line,416.75,-1,base+1.45)
 const post=frontage([...beimenBack].reverse(),(891+899.21)/2,-1,7.18)
 add('ride:hospital','福建医科大学附属第二医院 · 鲤城院区','公共服务',med(-.286),med(4),'中山北路院区门楼，沿入口可走到红砖惠世楼。')
 add('ride:huishi','惠世楼','古迹',med(-29),med(-17),'医大二院鲤城院区内的三层红砖楼，正中设有山花和楼名匾额。')
 add('ride:weiyuan','威远楼','古迹',[64.304,-276.06],offset([64.304,-276.06],.2494,13),'石狮背后的七开间城楼。可从前庭穿过中央券洞。')
 add('ride:xincun','泉州市新村小学','校园',school(-23),school(3),'中山北路东侧的校门、林木与走廊式教学楼。')
 add('ride:shiyan','泉州市实验小学西门','校园',offset([185.7,-397.42],Math.PI/2+.112,-1.55),[182,-397.8],'县后街内侧的砖柱校门。')
 // The park sign sits on the first planted strip north of the gate.
 const span=22.5*Math.hypot(1,6.62/58.75)
 add('ride:park','中山公园入口','园林',park(-.43,-span*.286),park(2,-span*.286),'中山北路西侧的公园题名墙，南侧有入园通道。')
 add('ride:quanshan','泉山门','古迹',[97.31,-521.635],[97.31,-512],'中山公园北侧，青砖城墙围合的券门。')
 add('ride:earth','泉山土地公宫','寺庙',[89,-570],[89,-577],'爱国路口南侧的小庙，正面有牌匾与石柱。')
 add('ride:huaqiao','华侨新村','古厝',[115.7,-594.8],[115.8,-591],'沿爱国路从题名墙向西，可见三座红砖洋楼。')
 add('ride:post','中国邮政 · 北门街','公共服务',post(-3.65),post(2.2),'北门街西侧有绿色邮政招牌的街屋。')
 add('ride:chaotian','朝天门','古迹',[89.42,-1076.69],offset([89.42,-1076.69],.084,13),'北门街尽头环岛中的城门，门洞上方是双层歇山城楼。')
 for(const [x,z,,d,a,floors,use] of parcels){
  const info=north[use]
  if(!info)continue
  add('ride:'+use,...info,[x,z],offset([x,z],a,d/2+3), '北行骑行沿线 · '+floors+' 层建筑，按模型正面设置步行落点。',
   ['vienna','restaurant','spahotel'].includes(use)?'北峰街道':'清源街道')
 }
 add('ride:gateway','西湖豪庭入口','街区',[164.58,-1647.5],offset([164.58,-1647.5],-1.374,4),'泉山路西侧的双柱门楼。','清源街道')
 add('ride:xihu','西湖公园题名石','园林',[-89,-2249],[-86,-2253],'北清东路沿线，公园围栏旁的石质题名牌。','清源街道')
 return result
}
