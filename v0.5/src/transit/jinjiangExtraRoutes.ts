import type {BusLine} from './routes'

// “超级晋江·工业旅游”专线二。游戏保留铛铛车和七站，全天可双向乘坐。
// https://www.jinjiang.gov.cn/xxgk/jjyw/202605/t20260530_3296080.htm
// https://www.ijjnews.com/mobile/zygl/rdxw/2026-06-01/489726.shtml?h5=true
export const jinjiangExtraLines:BusLine[]=[
 {
  id:'晋江工业游2号',service:'旅游专线',regions:['晋江'],color:'#ad4324',retro:true,
  towards:['福州大学晋江校区公交站','福厦高铁泉州南站'],
  stops:['福厦高铁泉州南站','梧林传统村落','荆山','西吴村','文头悦海酒店','埕边','福州大学晋江校区公交站']
 },
 // 32路取往返共同站。晋江SM广场对应SM广场（华泰小区），与SM天桥分开。
 // https://www.modiauto.com.cn/cx/bus_77894.html
 // https://m.icauto.com.cn/chuxing/bl_19576.html
 {
  id:'晋江32路',regions:['晋江'],color:'#13688c',retro:false,towards:['衙口风景区','曾井公交站'],
  stops:['曾井公交站','拥军路口','晋江SM广场','五里园路口','永和派出所','永和中学路口',
   '龙湖电信','龙湖镇政府','衙口村委会','衙口风景区']
 }
]

export const jinjiangExtraHints:Record<string,string>={
 '梧林传统村落':'晋江 · 新塘街道 · 梧林古村 · 超级晋江工业旅游专线2路',
 '西吴村':'晋江 · 龙湖镇 · 来旺良品堂 · 龙狮路',
 '文头悦海酒店':'晋江 · 金井镇 · 文头悦海大酒店 · 中兴路',
 '埕边':'晋江 · 金井镇 · 七匹狼男装博物馆',
 '永和派出所':'晋江 · 永和镇 · 古厝',
 '永和中学路口':'晋江 · 永和镇 · 永和中学',
 '龙湖镇政府':'晋江 · 龙湖镇人民政府',
 '衙口村委会':'晋江 · 龙湖镇 · 衙口村',
 '衙口风景区':'晋江 · 龙湖镇 · 衙口旅游区 · 施琅纪念馆'
}
