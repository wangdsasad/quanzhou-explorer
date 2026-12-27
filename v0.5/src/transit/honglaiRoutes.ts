import type {BusLine} from './routes'

// 取两个方向都经停的代表站。以151路的“洪濑汽车站”统一表示南安洪濑车站。
// https://qz.bendibao.com/traffic/2023724/24951.shtm
export const honglaiLines:BusLine[]=[
 {
  id:'K208路',regions:['南安'],color:'#0f7080',retro:false,
  towards:['洪濑汽车站','福厦铁路泉州站'],
  stops:['福厦铁路泉州站','丰州','侨中路路口','九日山','后田路口','亿达工业区','石砻','素雅工业区',
   '兰田村','七中','康美镇政府','雪峰路口','西林村路口','洪濑汽车站']
 }
]

export const honglaiHints:Record<string,string>={
 '丰州':'南安 · 丰州镇 · 南门街',
 '侨中路路口':'南安 · 丰州镇 · 华侨中学',
 '九日山':'南安 · 丰州镇 · 九日山祈风石刻',
 '亿达工业区':'南安 · 丰州镇 · 亿达',
 '石砻':'南安 · 丰州镇 · 石砻村',
 '素雅工业区':'南安 · 丰州镇 · 素雅村方向',
 '兰田村':'南安 · 康美镇 · 兰田村道'
}
