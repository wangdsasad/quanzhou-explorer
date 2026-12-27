import type {BusLine} from './routes'

// 石狮18路按常规双向站序选站，服装城公交站与跨市线的客运站分设。
// https://m.icauto.com.cn/chuxing/bl_19523.html 和 bl_19524.html
export const shishiLines:BusLine[]=[
 {
  id:'石狮18路',regions:['石狮'],color:'#276884',retro:false,towards:['鸿山公交站','服装城公交站'],
  stops:['服装城公交站','狮标','德辉广场','石光中学','梧园村','锦尚镇政府','石狮二中','东店小学','鸿山公交站']
 }
]

export const shishiHints:Record<string,string>={
 '服装城公交站':'石狮 · 灵秀镇 · 石狮服装城公交站',
 '德辉广场':'石狮 · 八七路',
 '石光中学':'石狮市石光中学 · 东港路',
 '梧园村':'石狮 · 宝盖镇 · 石锦路',
 '锦尚镇政府':'石狮 · 锦尚镇人民政府 · 厝上新大街',
 '石狮二中':'石狮市第二中学 · 锦尚镇',
 '东店小学':'石狮 · 锦尚镇 · 东店村',
 '鸿山公交站':'石狮 · 鸿山镇 · 伍鸿路'
}
