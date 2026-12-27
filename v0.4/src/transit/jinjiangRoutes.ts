import type {BusLine} from './routes'

// 从公开站序中选取游戏开放站点。换乘用同一站名，保留晋江公交独立编号。
// 泉州南站 2026 年调整背景 https://www.jinjiang.gov.cn/xxgk/jjyw/202605/t20260525_3294536.htm
// 晋江 3 路铛铛车投放 https://www.jinjiang.gov.cn/xxgk/jjyw/202512/t20251229_3247566.htm
const airport='泉州晋江国际机场',south='福厦高铁泉州南站',train='晋江动车站'
const zengjing='曾井公交站',school='华侨职校',museum='晋江博物馆'

export const jinjiangLines:BusLine[]=[
 // 晋江机场至安平桥公园。原表“博物馆”加市名，避免与泉州博物馆混淆。
 // https://www.modiauto.com.cn/cx/bus_104876.html
 // https://www.modiauto.com.cn/cx/bus_104301.html
 {
  id:'晋江3路',color:'#a73c28',towards:['安平桥公园',airport],retro:true,
  stops:[airport,zengjing,'晋江酒厂','五店市东（石鼓庙）',museum,'草庵','灵源山景区','安平桥公园']
 },
 // 泉州南站经芯智造产业园、拥军路口至西滨。“晋江长途车站”与“晋江汽车站”分开处理。
 // https://www.modiauto.com.cn/cx/bus_29089.html
 // https://m.icauto.com.cn/chuxing/bl_76025.html
 {
  id:'晋江5路',color:'#21697a',towards:['西滨镇政府',south],retro:false,
  stops:[south,'芯智造产业园','拥军路口','阳光东路','西滨镇政府']
 },
 // 实线继续开往泉州出口加工区，游戏在岭畔截取。华侨职校又称晋江电大。
 // https://m.icauto.com.cn/chuxing/bl_19508.html
 // https://www.modiauto.com.cn/cx/bus_26971.html
 {
  id:'晋江14路',color:'#885337',towards:['泉州出口加工区',zengjing],retro:false,
  stops:[zengjing,school,'西园办事处','磁灶电商园','磁灶','岭畔']
 },
 // 双站接驳走城区，经福埔及拥军路口，与经安海的 46 路区分。
 // https://www.modiauto.com.cn/cx/bus_69141.html
 // https://m.icauto.com.cn/chuxing/bl_19512.html
 {
  id:'晋江15路',color:'#415695',towards:[train,south],retro:false,
  stops:[south,'福埔','拥军路口','晋江酒厂','晋江汽车站',school,'西园办事处',train]
 },
 // 2025 年紫帽片区优化，保留与 K602、K608 共用的池店站。
 // https://www.jinjiang.gov.cn/xxgk/jjyw/202504/t20250418_3161356.htm
 // https://www.modiauto.com.cn/cx/bus_76302.html
 // https://www.icauto.com.cn/chuxing/bl_57585.html
 {
  id:'晋江23路',color:'#48732c',towards:['紫帽山',zengjing],retro:false,
  stops:[zengjing,'晋江汽车站','池店','紫帽镇政府','紫帽山']
 },
 // 华侨职校经博物馆、五里园路口和龙湖至深沪公交站。
 // https://www.modiauto.com.cn/cx/bus_52204.html
 // https://www.modiauto.com.cn/cx/bus_23706.html
 {
  id:'晋江33路',color:'#136577',towards:['深沪公交站',school],retro:false,
  stops:[school,museum,'拥军路口','五里园路口','永和市场监督管理所','龙湖电信','深沪公交站']
 },
 // 采用福州大学晋江校区方向。内坑中学北门与 46 路内坑中学不合并。
 // https://www.modiauto.com.cn/cx/bus_31081.html
 // https://www.modiauto.com.cn/cx/bus_56407.html
 {
  id:'晋江36路',color:'#814871',towards:['福州大学晋江校区公交站',train],retro:false,
  stops:[train,'上悦城','东石邮政','英林东街','金井镇政府','福州大学晋江校区公交站']
 },
 // 南站线经内坑、安海和灵源。草庵路口与 3 路草庵景区站分开处理。
 // https://news.ijjnews.com/system/2023/09/22/030134902.shtml
 // https://www.modiauto.com.cn/cx/bus_58761.html
 {
  id:'晋江46路',color:'#266947',towards:[south,train],retro:false,
  stops:[train,'内坑中学','安海镇政府','上悦城','灵水居委会','福埔','芯智造产业园',south]
 }
]
