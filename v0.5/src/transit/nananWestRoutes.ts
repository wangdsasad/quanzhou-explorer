import type {BusLine} from './routes'

// 南安西线由客运中心站站内始发。两方向都停靠中国水暖城，在此分线。
// https://www.nanan.gov.cn/zwgk/zfxxgkzl/bmzfxxgk/jtysj/zfxxgkml/202405/t20240527_3040939.htm
const luncang=['南安客运中心站','大泳工业区路口','高新园区','坑口（大泳村）','中国水暖城']
export const nananWestLines:BusLine[]=[
 {
  // https://m.icauto.com.cn/chuxing/bl_75962.html 和 bl_75963.html
  id:'南安117路',regions:['南安'],color:'#356839',retro:false,towards:['天山村委会','南安客运中心站'],
  stops:[...luncang,'仑苍大桥','园美村委会','大宇村三落','丰富村委会','观山村口','观音村委会','眉山乡政府','天山村委会']
 },
 {
  // https://m.icauto.com.cn/chuxing/bl_19677.html 和 bl_19676.html
  id:'南安118路',regions:['南安'],color:'#98532e',retro:false,towards:['申鹭达','南安客运中心站'],
  stops:[...luncang,'仑苍转盘','芸林工业区','英都中学','恒阪阀门基地','申鹭达']
 }
]

export const nananWestHints:Record<string,string>={
 '大泳工业区路口':'南安 · 仑苍镇 · 大泳村',
 '高新园区':'南安 · 仑苍镇 · 仑苍高新园区',
 '中国水暖城':'南安 · 仑苍镇 · 中国水暖城市场',
 '仑苍大桥':'南安 · 仑苍镇 · 园美方向',
 '园美村委会':'南安 · 仑苍镇 · 园美村',
 '大宇村三落':'南安 · 仑苍镇 · 大宇村',
 '丰富村委会':'南安 · 仑苍镇 · 丰富村',
 '观音村委会':'南安 · 眉山乡 · 观音村',
 '眉山乡政府':'南安 · 眉山乡人民政府 · 大眉村',
 '仑苍转盘':'南安 · 仑苍镇 · 英都方向',
 '芸林工业区':'南安 · 英都镇 · 芸林村',
 '英都中学':'南安 · 英都镇 · 南安市英都中学',
 '恒阪阀门基地':'南安 · 英都镇 · 恒阪阀门产业基地',
 '申鹭达':'南安 · 英都镇 · 英都申鹭达'
}
