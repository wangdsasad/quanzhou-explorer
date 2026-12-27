import type {BusLine} from './routes'

// 按两条试运行定制专线的起点区分游戏显示名，沿用旅游专线的全天双向玩法。
// https://www.qzwb.com/gb/content/2026-12/18/content_9267710.htm
export const donghaiLines:BusLine[]=[
 {
  id:'师院微公交',service:'旅游专线',color:'#926017',retro:false,towards:['市井十洲城','泉州师院'],
  stops:['泉州师院','幼高专南门','市井十洲城']
 },
 {
  id:'蟳埔微公交',service:'旅游专线',color:'#077466',retro:false,towards:['市井十洲城','蟳埔菜市'],
  stops:['蟳埔菜市','市井十洲城']
 }
]

export const donghaiHints:Record<string,string>={
 '幼高专南门':'泉州幼儿师范高等专科学校 · 培英路',
 '市井十洲城':'海丝大街 · 东海微公交临时站',
 '嘉吉路口（市井十洲城）':'丰海路 · 嘉吉路口 · 市井十洲城'
}
