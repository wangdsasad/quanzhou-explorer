import {northHints} from './northRoutes.ts'
import {westHints} from './westRoutes.ts'
import {southHints} from './southRoutes.ts'
import {nananWestHints} from './nananWestRoutes.ts'
import {quangangHints} from './quangangRoutes.ts'
import {honglaiHints} from './honglaiRoutes.ts'
import {nananHillsHints} from './nananHillsRoutes.ts'
import {nananMatouHints} from './nananMatouRoutes.ts'
import {nananNorthHints} from './nananNorthRoutes.ts'
import {villageHints} from './villageRoutes.ts'
import {batch9Hints} from './batch9.ts'
import {batch8Hints} from './batch8.ts'
import {villageAccess} from './villageAccess.ts'
import {nananVillageHints} from './nananVillageRoutes.ts'
import {nananSouthHints} from './nananSouthRoutes.ts'
import {coastVillageHints} from './coastVillageRoutes.ts'
import {southVillageHints} from './southVillageRoutes.ts'
import {eastCoastHints} from './eastCoastRoutes.ts'
import {shishiHints} from './shishiRoutes.ts'
import {qingmengHints} from './qingmengRoutes.ts'
import {donghaiHints} from './donghaiRoutes.ts'
import {jinjiangExtraHints} from './jinjiangExtraRoutes.ts'
import {nananHints} from './nananRoutes.ts'
import {hongshanCoastHints} from './hongshanCoastRoutes.ts'

// Aliases are search hints. Never create a transfer by merging similarly named
// stops, especially the two hospital stops, railway stations and terminal gates.
export const nearby:Record<string,string>={
 '山西埔边':'南安 · 东田镇 · 山西村西侧','东田街中':'南安 · 东田镇 · 镇区街市',
 '东田美洋小学':'南安 · 东田镇 · 美洋小学',
 '东湖公园':'丰泽 · 温陵北路','明湖路口':'丰泽街 · 明湖路',
 '宝洲街中段':'丰泽 · 宝洲街','惠安汽车南站':'惠安 · 螺阳 · 汽车南站',
 ...batch9Hints,
 ...batch8Hints,
 ...northHints,
 ...westHints,
 ...southHints,
 ...donghaiHints,
 ...jinjiangExtraHints,
 ...nananHints,
 ...hongshanCoastHints,
 ...qingmengHints,
 ...eastCoastHints,
 ...shishiHints,
 ...nananWestHints,
 ...quangangHints,
 ...honglaiHints,
 ...nananHillsHints,
 ...nananMatouHints,
 ...nananNorthHints,
 ...villageHints,
 ...nananSouthHints,
 ...nananVillageHints,
 ...coastVillageHints,
 ...southVillageHints,
 '黎明大学':'黎明职业大学 · 通港西街','泉州行政中心':'泉州市政府 · 东海 · 海星街',
 '海星小区':'丰海路 · 后渚大桥西','上埔村':'台商投资区 · 后渚大桥东',
 '海丝生态公园东一区':'西堡村 · 东西大道',
 '洛阳三角牌':'台商区 · 洛阳桥北','洛阳镇政府':'台商投资区 · 洛阳镇','华光学院':'泉州华光职业学院',
 '玉坂村口':'东园 · 玉坂村','福厦高铁泉州东站':'高铁东站 · 台商投资区','成辉国际':'霞美 · 五金机电城',
 '四黄':'南安 · 霞美','霞美镇政府':'霞美新街','霞美镇政府路口':'山美村口 · 霞美西路',
 '双阳街道办事处':'洛江 · 双阳街道','智能装备产业园':'洛江 · 西环路','泉州仙公山':'洛江 · 仙公山','马甲':'马甲镇','罗溪':'洛江 · 罗溪镇',
 '东宏路公交首末站':'东海 · 东宏路','溪东路口':'惠安 · 国道324','大红埔':'惠安 · 螺阳','泉港行政中心':'山腰 · 锦绣街',
 '泉港区大众公交总站':'泉港大众公交总站','泉州客运中心站':'泉秀街 · 客运中心','南安职专':'南安职业中专学校',
 '南安客运中心站':'南安市区 · 溪美','荆山':'石泉路 · 卡尔美体育用品公司','狮标':'石狮 · 塔前','凤凰城（八卦街）':'石狮老街','石狮中医院':'香江路',
 '闽南理工学院南门':'石狮 · 宝盖','洛伽寺':'石狮 · 洛迦寺 · 永宁海岸','永宁公交站':'石狮 · 永宁镇',
 '百崎回族乡':'台商区 · 百崎','海丝公园东门':'海丝生态公园','东园镇政府':'台商区 · 东园镇',
 '惠安体育馆':'世纪大道 · 体育馆','城北交通枢纽站':'惠安城北','惠安动车站':'惠安站 · 紫山','黄塘镇政府':'惠安 · 黄塘',
 '螺阳镇政府':'惠安 · 螺阳','涂寨镇政府':'惠安 · 涂寨','山霞镇政府':'惠安 · 山霞','崇武镇政府':'惠安 · 崇武镇','崇武公交站':'惠安 · 崇武镇 · 西沙湾方向',
 '省新镇政府':'南安 · 省新','金淘镇政府':'南安 · 金淘','叶飞故居路口':'金淘 · 叶飞故居','诗山车站':'南安 · 诗山汽车站',
 '凤山寺':'南安 · 诗山','蓬华镇政府':'南安 · 蓬华','华美村':'南安 · 蓬华侨乡',
 '钟楼':'西街东口','开元寺西门':'西街西口 · 东西塔','西湖公园':'西湖 · 刺桐阁',
 '北门街':'朝天门','华侨新村':'中山公园','医大二院鲤城院区':'威远楼',
 '新门菜市':'新门街','清源山风景区':'清源山南麓 · 老君岩','蟳埔菜市':'蟳埔村 · 顺济宫',
 '泉州华侨历史博物馆':'东湖公园','福厦铁路泉州站':'泉州站 · 动车站',
 '世界城东门':'中骏世界城','灵水居委会':'灵水古厝','关帝庙':'涂门街',
 '真武庙':'法石 · 临海','闽台缘博物馆':'中国闽台缘博物馆','华侨大学':'华大泉州校区',
 '泉州一中':'学府街','泉州一院':'东街','浦西村口':'浦西万达 · 泉秀','丰泽区政府':'丰泽中心街坊',
 '西湖小区':'西湖社区','源和堂1916':'源和1916创意产业园','中山南路（天后宫）':'德济门遗址',
 '江南大街口':'金龙产业街区','南环路高新区':'鲤城高新技术产业园','浮桥街道办事处':'桥头社区',
 '仙塘':'常泰街道 · 仙塘社区','洛阳桥（桥南）':'万安桥','蟳埔路口':'簪花围',
 '泉州师院':'泉州师范学院','蟳埔渔人码头':'东海 · 丰海路','晋江动车站':'晋江站 · 内坑',
 '泉州晋江国际机场':'晋江机场','福厦高铁泉州南站':'泉州南站 · 新塘','芯智造产业园':'新塘街道',
 '陈埭鞋都':'陈埭鞋纺产业街','华侨职校':'晋江电大','西园办事处':'西园街道',
 '五店市东（石鼓庙）':'五店市传统街区 · 梅岭','金交椅山窑址':'磁灶窑','塘东':'塘东古厝 · 触角沙堤',
 '深沪中心渔港':'深沪渔港','围头观光区':'围头金沙湾','南江':'南江彩虹村','福全':'福全古城',
 '自在海':'深沪自在海','福州大学晋江校区公交站':'福大晋江校区','桥南片区':'池店桥南',
 '安平桥公园':'安海 · 五里桥','五里园路口':'晋江经济开发区','东石邮政':'东石古寨',
 '龙湖电信':'龙湖织造镇区','英林东街':'英林服装街区','永和市场监督管理所':'永和石材街区',
 '华洲':'池店 · 华洲','罗山街道':'罗山工贸街廓','青阳街道':'青阳商圈'
}
for(const [name,targets] of villageAccess)for(const {town,village} of targets){
 const label=town+village
 if(!nearby[name]?.includes(label))nearby[name]=[nearby[name],label].filter(Boolean).join(' · ')
}
