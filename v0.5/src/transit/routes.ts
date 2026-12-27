import {batch11Lines,addDongtianStops} from './batch11.ts'
import {batch10Lines} from './batch10.ts'
import {batch9Lines} from './batch9.ts'
import {batch8Lines} from './batch8.ts'
import {jinjiangLines} from './jinjiangRoutes.ts'
import {regionalLines} from './regionalRoutes.ts'
import {northLines} from './northRoutes.ts'
import {westLines} from './westRoutes.ts'
import {southLines} from './southRoutes.ts'
import {nananWestLines} from './nananWestRoutes.ts'
import {quangangLines} from './quangangRoutes.ts'
import {honglaiLines} from './honglaiRoutes.ts'
import {nananHillsLines} from './nananHillsRoutes.ts'
import {nananMatouLines} from './nananMatouRoutes.ts'
import {nananNorthLines} from './nananNorthRoutes.ts'
import {villageLines} from './villageRoutes.ts'
import {nananVillageLines} from './nananVillageRoutes.ts'
import {nananSouthLines} from './nananSouthRoutes.ts'
import {coastVillageLines} from './coastVillageRoutes.ts'
import {southVillageLines} from './southVillageRoutes.ts'
import {eastCoastLines} from './eastCoastRoutes.ts'
import {shishiLines} from './shishiRoutes.ts'
import {qingmengLines} from './qingmengRoutes.ts'
import {donghaiLines} from './donghaiRoutes.ts'
import {jinjiangExtraLines} from './jinjiangExtraRoutes.ts'
import {nananLines} from './nananRoutes.ts'
import {hongshanCoastLines} from './hongshanCoastRoutes.ts'

/** stops 只含可下车的游戏站点。towards 供辨别方向，可与截取区间的端点不同。 */
export type BusLine={
 id:string
 color:string
 stops:string[]
 towards:[string,string] // 顺序、逆序
 retro:boolean
 loop?:boolean // 单向环线，首站不在数组尾部重复
 service?:'古城小白'|'旅游专线'|'游戏接驳'|'城乡客运'|'跨区客运'|'游戏快线'
 regions?:string[] // 可同时按主分组和途经地区筛选，共用同一条线路
}

const north=['北门街','华侨新村','医大二院鲤城院区','钟楼']
const museums=['泉州博物馆','闽台缘博物馆','清源街道办事处']
const quanxiu=['海关大楼','浦西路口','客运中心站南门']
const donghai=['东海滨城','泉州师院']
const oldTown=['新门菜市','府文庙','关帝庙']
const airport='泉州晋江国际机场',south='福厦高铁泉州南站',rail='福厦铁路泉州站'
// Local connections between modelled landmarks and the public network. No
// real route number or scheduled service is implied for these short links.
function shuttle(id:string,color:string,stops:string[]):BusLine{
 return {id,color,stops,service:'游戏接驳',retro:false,towards:[stops.at(-1)!,stops[0]]}
}

export const batch10Network:BusLine[]=[
 {
  id:'21路',color:'#087766',towards:['泉州师院','西湖公园'],retro:false,
  stops:['西湖公园','普明村',...north,'承天寺','关帝庙',...quanxiu,'真武庙',...donghai]
 },
 {
  id:'旅游5路',color:'#416b36',towards:['清源山风景区','泉州北附中学'],retro:false,
  stops:[...quanxiu.slice().reverse(),...oldTown.slice().reverse(),'开元寺西门','西湖小区','西湖公园',...museums,'清源山风景区']
 },
 {
  id:'旅游1路',color:'#ae4331',towards:['东宏路公交首末站','清源山风景区'],retro:true,
  stops:['清源山风景区','泉州木偶剧院','普明村',...north,'泉州一院','泉州华侨历史博物馆',
   '侨乡体育馆','圣墓','客运中心站东门','真武庙',
   '黎明大学','嘉吉路口（市井十洲城）','蟳埔路口','蟳埔菜市','东宏路公交首末站']
 },
 {
  id:'旅游4路',color:'#965512',towards:['福厦高铁泉州东站','开元盛世广场'],retro:true,
  regions:['洛江','台商区'],
  stops:[...north,'泉州一院','泉州华侨历史博物馆','华侨大学','洛江区政府','洛阳桥（桥南）',
   '洛阳三角牌','洛阳镇政府','华光学院','玉坂村口','福厦高铁泉州东站']
 },
 {
  id:'203路',color:'#266498',towards:['埭头公交首末站','福厦铁路泉州站'],retro:false,
  stops:[rail,'北峰工业区',...museums,'泉州华侨历史博物馆','华侨大学','海峡体育中心北门','世界城东门']
 },
 {
  id:'K608路',color:'#74428c',towards:['安平桥公园','文化宫'],retro:false,
  stops:['文化宫','关帝庙','海关大楼','义全街西段','华洲','池店','晋江汽车站','晋江酒厂','拥军路口','福埔','灵水居委会','上悦城','安平桥公园']
 },
 {
  id:'4路',color:'#aa394d',towards:['成辉国际','泉州北附中学'],retro:false,
  regions:['南安'],
  stops:['客运中心站东门',...quanxiu.slice().reverse(),...oldTown.slice().reverse(),'甲第巷口','蔬菜公司','浮桥街道办事处','常泰路中段','仙塘',
   '四黄','霞美镇政府','霞美镇政府路口','成辉国际']
 },
 {
  id:'14路',color:'#596729',towards:['港务码头公交首末站','市消防支队古城中队'],retro:false,
  stops:['蔬菜公司','甲第巷口',...oldTown,'丰泽区政府',...donghai]
 },
 {
  id:'22路',color:'#00698b',towards:['院前公交站',rail],retro:false,
  stops:[rail,'浮桥街口','市中医院','浦西村口','客运中心站东门']
 },
 {
  id:'24路',color:'#814e89',towards:['客运中心站','市中医院首末站'],retro:false,
  stops:['市中医院首末站','古店','王宫','浮桥站','蔬菜公司','甲第巷口',...oldTown,'海关大楼','浦西村口','客运中心站南门']
 },
 {
  id:'K602路',color:'#24498a',towards:[airport,rail],retro:false,
  stops:[rail,'清源山风景区','普明村','开元寺西门','义全街西段','华洲','池店',airport]
 },
 {
  id:'K607路',color:'#006f75',towards:[south,'洛江区政府'],retro:false,
  stops:['洛江区政府','世界城东门','泉州师院','东海滨城','陈埭鞋都',airport,'芯智造产业园',south]
 },
 ...jinjiangLines,
 ...regionalLines,
 {
  id:'小白1号',service:'古城小白',loop:true,color:'#8b5432',retro:false,
  towards:['文化宫','文化宫'],stops:['文化宫','承天寺','泉州一中','泉州一院','关帝庙']
 },
 {
  id:'小白2号',service:'古城小白',loop:true,color:'#5b675c',retro:false,
  towards:['源和堂1916','源和堂1916'],stops:['源和堂1916','甲第巷口',...oldTown,'海关大楼','中山南路（天后宫）','金洲街']
 },
 {
  id:'蟳埔专线',service:'旅游专线',color:'#a13660',retro:false,
  towards:['蟳埔渔人码头','蟳埔菜市'],stops:['蟳埔菜市','蟳埔渔人码头']
 },
 {
  id:'滨海专线',service:'旅游专线',color:'#006d92',retro:false,
  towards:['自在海','福州大学晋江校区公交站'],
  stops:['福州大学晋江校区公交站','塘东','围头观光区','南江','福全','自在海']
 },
 shuttle('深沪接驳','#24678c',['深沪公交站','深沪中心渔港','自在海']),
 shuttle('江南接驳','#765730',['浮桥街口','江南大街口','池峰路北段','市中医院首末站','古店','市中医院','南环路高新区','江南街道','王宫']),
 shuttle('北峰接驳','#456353',['北峰工业区','北峰街道','西湖公园']),
 shuttle('桥南接驳','#705774',['华洲','桥南片区','池店']),
 shuttle('磁灶接驳','#98502a',['金交椅山窑址','岭畔','磁灶','晋江动车站']),
 shuttle('青阳接驳','#386462',['梅岭街道','五店市东（石鼓庙）','青阳街道','晋江酒厂','拥军路口','罗山街道','福埔']),
 {
  id:'K501路',regions:['台商区'],color:'#12639a',retro:false,towards:['福厦高铁泉州东站','文化宫'],
  stops:['文化宫','关帝庙','海关大楼','浦西村口','客运中心站南门','黎明大学',...donghai,'泉州行政中心','海星小区',
   '上埔村','海丝生态公园东一区','玉坂村口','福厦高铁泉州东站']
 },
 ...westLines,
 ...southLines,
 ...northLines,
 ...donghaiLines,
 ...jinjiangExtraLines,
 ...nananLines,
 ...hongshanCoastLines,
 ...qingmengLines,
 ...eastCoastLines,
 ...shishiLines,
 ...nananWestLines,
 ...quangangLines,
 ...honglaiLines,
 ...nananHillsLines,
 ...nananMatouLines,
 ...nananNorthLines,
 ...villageLines,
 ...nananSouthLines,
 ...coastVillageLines,
 ...southVillageLines,
 ...nananVillageLines,
 ...batch8Lines,
 ...batch9Lines,
 ...batch10Lines
]

export const lines:BusLine[]=[...batch10Network.map(addDongtianStops),...batch11Lines]

export const serviceName=(line:BusLine)=>line.service??(line.retro?'铛铛车':'普通公交')
export const lineGroup=(line:BusLine)=>line.service==='游戏快线'?'快线':line.service==='跨区客运'?'客运':line.service==='游戏接驳'?'接驳':line.service==='古城小白'||line.service==='旅游专线'?'特色':
 line.id.startsWith('晋江')?'晋江':/^[KE]\d/.test(line.id)?'跨区':line.regions?.find(d=>line.id.startsWith(d))??'市区'
export const lineGroups=[...new Set([...lines.map(lineGroup),...lines.flatMap(l=>l.regions??[])])]
export const matchesLine=(line:BusLine,filter:string)=>!filter||line.id===filter||lineGroup(line)===filter||!!line.regions?.includes(filter)
export const routeStops=(line:BusLine)=>line.loop?[...line.stops,line.stops[0]]:line.stops
export function direction(line:BusLine,from:string,to:string){
 const i=line.stops.indexOf(from)
 return line.loop?line.stops[(i+1)%line.stops.length]+' · 单向环线':line.towards[i<line.stops.indexOf(to)?0:1]
}
