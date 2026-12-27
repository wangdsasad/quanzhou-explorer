import type {BusLine} from './routes'

// 取泉港 9 路往返共同停靠站，仙游动车站在游戏底图外。
// https://www.icauto.com.cn/chuxing/bl_76003.html
// https://www.icauto.com.cn/chuxing/bl_76002.html
export const quangangLines:BusLine[]=[
 {
  id:'泉港9路',regions:['泉港'],color:'#315990',retro:false,towards:['鸠林南庄村路口','锦绣公园公交首末站'],
  stops:['锦绣公园公交首末站','泉港行政中心','泉港汽车站','泉港植物园','宏安市场',
   '西龙路口','先锋村委会','赤屿岭','东张村委会','鸠林南庄村路口']
 }
]

export const quangangHints:Record<string,string>={
 '锦绣公园公交首末站':'泉港 · 山腰街道 · 锦绣公园 · 百姓书房',
 '泉港植物园':'泉港 · 后龙镇 · 柳亭村 · 祥云中路',
 '宏安市场':'泉港 · 后龙镇 · 祥云中路',
 '西龙路口':'泉港 · 西龙 · 祥云北路',
 '先锋村委会':'泉港 · 先锋村 · 兴福路',
 '赤屿岭':'泉港 · 滨海北路 · 国道228',
 '东张村委会':'泉港 · 界山镇 · 东张村',
 '鸠林南庄村路口':'泉港 · 界山镇 · 鸠林村 · 南庄'
}
