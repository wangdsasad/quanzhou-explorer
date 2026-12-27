import type {BusLine} from './routes'

// 选取双向共同停靠站。两条跨市线在福兴路共线，过荆山后分别经洋下村、狮标。
const fuxing=['晋江SM广场','芯智造产业园','荆山']
const terminal='石狮服装城客运站'
export const southLines:BusLine[]=[
 // https://www.modiauto.com.cn/cx/bus_28061.html 和 bus_14540.html
 {
  id:'K901路',regions:['晋江','石狮'],color:'#87442b',retro:false,towards:[terminal,'福厦铁路泉州站'],
  stops:['福厦铁路泉州站','北峰工业区','西湖公园','西湖小区','王宫','展览城','池店','机场路口','拥军路口',
   ...fuxing,'洋下村','文创园',terminal]
 },
 // https://www.modiauto.com.cn/cx/bus_66569.html 和 bus_22208.html
 {
  id:'K902路',regions:['晋江','石狮'],color:'#3b548f',retro:false,towards:[terminal,'海峡体育中心首末站'],
  stops:['海峡体育中心首末站','客运中心站东门','浦西村口','华洲','池店','晋江体育馆','晋江博物馆',
   ...fuxing,'狮标','文创园',terminal]
 },
 // https://www.icauto.com.cn/chuxing/bl_57572.html 和 bl_57573.html
 {
  id:'石狮12路',regions:['石狮','晋江'],color:'#00735b',retro:false,towards:['古浮村','福厦高铁泉州南站'],
  stops:['福厦高铁泉州南站','石狮八中','洋下村','鸳鸯池公园','石狮中医院','石狮客运中心站',
   '湿地公园','高新区公交站','古浮村']
 }
]

export const southHints:Record<string,string>={
 '海峡体育中心首末站':'丰泽 · 城东 · 泉州海峡体育中心公交首末站',
 '机场路口':'晋江 · 和平中路 · 晋江机场路口',
 '晋江体育馆':'晋江市体育馆 · 世纪大道',
 '晋江SM广场':'晋江SM国际广场 · 华泰小区 · 福兴路',
 '洋下村':'石狮 · 洋下 · 八七路',
 '文创园':'石狮 · 文化创意产业园 · 南洋路',
 '石狮服装城客运站':'石狮服装城 · 服装城客运站 · 南洋路',
 '石狮八中':'石狮市第八中学 · 狮城大道',
 '鸳鸯池公园':'石狮 · 鸳鸯池 · 八七路',
 '石狮客运中心站':'石狮客运中心 · 海宁路 · 石泉二路',
 '湿地公园':'石狮湿地公园 · 石狮大道',
 '高新区公交站':'石狮高新区 · 石狮高新技术产业开发区',
 '古浮村':'石狮 · 祥芝镇 · 泉州海洋职业学院 · 泉州海洋学院'
}
