import type {BusLine} from './routes'

// 7路按双向代表站序取站。洋下村另有金相路站，取文创园、狮标换乘。
// https://www.icauto.com.cn/chuxing/bl_57568.html 和 bl_57569.html
// 石湖港、石渔村的括号名见 https://www.qzwb.com/gb/content/2025-09/17/content_9190182.htm
const tower='石湖港（六胜塔公园）',pier='石渔村（林銮渡）'
export const southVillageLines:BusLine[]=[
 {
  id:'石狮7路',regions:['石狮'],color:'#436b30',retro:false,
  towards:[tower,'服装城公交站'],
  stops:['服装城公交站','文创园','狮标','仑后村','洪窟村','石壁村','莲中村','莲西村',
   '蚶江新村','石农村',pier,tower]
 },
 // 五一滨海旅游公交定制专线1，截取至林銮渡，游戏内全天双向。
 // 两个遗产点分别共用7路的景区站。古浮绿地公园与12路古浮村分设。
 // https://www.shishi.gov.cn/zwgk/zwgkzdgz/ggqsydw/ggjt/202512/t20251219_3243536.htm
 {
  id:'石狮滨海1号',service:'旅游专线',regions:['石狮'],color:'#00707a',retro:false,
  towards:[pier,'洛伽寺'],
  stops:['洛伽寺','红塔湾','军事公园','五堡哨所休闲公园','祥芝南寨','古浮绿地公园',tower,pier]
 }
]

export const southVillageHints:Record<string,string>={
 '仑后村':'石狮 · 宝盖镇 · 仑后',
 '洪窟村':'石狮 · 蚶江镇 · 洪窟',
 '石壁村':'石狮 · 蚶江镇 · 石壁',
 '莲中村':'石狮 · 蚶江镇 · 莲中',
 '莲西村':'石狮 · 蚶江镇 · 莲西',
 '蚶江新村':'石狮 · 蚶江镇 · 石湖路',
 '石农村':'石狮 · 蚶江镇 · 港口大道',
 [pier]:'石狮 · 蚶江镇 · 石湖码头 · 林銮渡古渡口',
 [tower]:'石狮 · 蚶江镇 · 石湖村 · 六胜塔 · 海丝遗产',
 '红塔湾':'石狮 · 永宁镇 · 沙堤村 · 红塔湾沙滩',
 '军事公园':'石狮 · 永宁镇 · 石狮军事公园',
 '五堡哨所休闲公园':'石狮 · 鸿山镇 · 伍堡哨所休闲公园',
 '祥芝南寨':'石狮 · 祥芝镇 · 南寨',
 '古浮绿地公园':'石狮 · 祥芝镇 · 古浮海岸 · 滨海旅游公交定制专线1'
}
