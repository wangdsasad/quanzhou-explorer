import type {POI} from './explorerTypes'

// Single 24-unit drawing grid shared by the canvas symbols and the directory.
const artwork = {
  bus:'M4 16V6q0-3 8-3t8 3v10q0 3-3 3H7q-3 0-3-3ZM4 7h16M4 13h16M7 16h1m8 0h1M7 19v2m10-2v2',
  ferry:'M2 13l10-4 10 4-3 5-3 1-4-1-4 1-3-1-3-5Zm4-2V6h12v5M9 6V3h6v3M12 9v7M2 21q2-2 5 0 2 1 5-1 3 2 5 1 3-2 5 0',
  tower:'M12 2v3M8 5h8M4 9l8-4 8 4H4Zm3 1v4m10-4v4M3 15l4-2m14 2-4-2M3 15h18M6 15v6m12-6v6M4 21h16m-10 0v-4h4v4',
  clock:'M5 21V8l7-5 7 5v13M3 21h18M3 8h18m-9 2a4 4 0 1 0 .01 0M12 12v2l1.4 1',
  museum:'M2 9l10-6 10 6H2Zm3 3v6m5-6v6m4-6v6m5-6v6M3 21h18',
  bridge:'M2 17V7m20 10V7M2 10h20M2 17c4-8 16-8 20 0M2 20q2-2 5 0t5 0 5 0 5 0M7 6v4m5-4v4m5-4v4',
  tree:'M12 3 6 11h3l-5 7h16l-5-7h3L12 3Zm0 15v4',
  house:'M3 10l9-7 9 7M5 9v12h14V9M10 21v-7h4v7',
  shop:'M5 10v11h14V10M3 10l2-6h14l2 6q-2 4-6 0-3 4-6 0-4 4-6 0ZM9 21v-6h6v6',
  mail:'M3 5h18v14H3ZM3 6l9 7 9-7M3 18l6-7m12 7-6-7',
  hospital:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
  train:'M5 5q0-2 7-2t7 2v10q0 3-3 3H8q-3 0-3-3ZM5 11h14M12 3v8M8 14h1m6 0h1m-7 4-3 3m9-3 3 3',
  school:'M2 9l10-5 10 5-10 5ZM6 12v5q6 5 12 0v-5M22 9v7',
  street:'M8 3 4 21M16 3l4 18M12 4v2m0 4v3m0 4v3',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  close:'M6 6l12 12M6 18 18 6',
  arrow:'M9 6l6 6-6 6',
  back:'M20 12H4m7-7-7 7 7 7',
  down:'M6 9l6 6 6-6',
  plus:'M5 12h14M12 5v14',
  minus:'M5 12h14',
  target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 2v5m0 10v5M2 12h5m10 0h5m-5 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  fit:'M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5M8 12l4-4 4 4-4 4Z',
  route:'M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM9 18h8a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h13m-4-4 4 4-4 4',
  plane:'M21 3 3 11l8 2 2 8 8-18ZM11 13 21 3',
  camera:'M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  walk:'M15 4a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 1 1 15 4ZM6 13l1-4 5-2 3 4 4 1M12 7l-1 7 5 3 1 5m-7-8-1 4-4 4',
  layers:'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  bike:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm14 0a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM5 16l4-8h7l-5 8H5Zm6 0L8 6H6m13 10-4-12h3',
  book:'M3 4h5q4 0 4 3 0-3 4-3h5v15h-5q-4 0-4 2 0-2-4-2H3ZM12 7v14',
  map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15m6-12v15',
  filter:'M3 7h3m4 0h11M3 17h10m4 0h4M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm7 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'
}
export type Icon=keyof typeof artwork
export function icon(key:Icon){
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${artwork[key]}"/></svg>`
}
const paths=new Map<Icon,Path2D>()
export function glyph(key:Icon){
  if(!paths.has(key))paths.set(key,new Path2D(artwork[key]))
  return paths.get(key)!
}
export const isFront=(p:POI)=>p.kind==='facade'||p.id.startsWith('front:')
export function symbol(p:POI):Icon {
  if(p.category==='公交站')return 'bus'
  if(p.id.startsWith('building:')&&!p.name.includes('店面'))return 'house'
  if(p.category==='渡口')return 'ferry'
  if(isFront(p))return 'shop'
  if(p.kind==='street')return p.streetId?'street':'pin'
  const subject=p.name+p.category
  if(/信箱|邮政/.test(subject))return 'mail'
  if(/医院|卫生服务/.test(subject))return 'hospital'
  if(/学校|小学|校园/.test(subject))return 'school'
  if(/车站/.test(subject))return 'train'
  if(/商圈|市场|夜市|食宿|美食/.test(subject))return 'shop'
  if(/钟楼/.test(subject))return 'clock'
  if(/桥|码头|港口/.test(subject))return 'bridge'
  if(/博物|展馆|纪念馆|文化馆|学校/.test(subject))return 'museum'
  if(/寺|宫|塔|庙|祠|阁|庵|殿|古迹/.test(subject))return 'tower'
  if(/公园|湿地|山|海滩|生态/.test(subject))return 'tree'
  return 'house'
}
export const gold='#ffd18b',aqua='#65e4d3',gps='#c7a1ff'
export function color(p:POI){
  if(p.category==='公交站')return '#7ef1c9'
  if(p.category==='渡口')return '#65e4ff'
  if(p.kind==='street')return p.streetId?'#98c6ee':gps
  if(isFront(p))return aqua
  if(symbol(p)==='tree')return '#aade95'
  if(symbol(p)==='hospital')return '#ff9e96'
  if(symbol(p)==='mail')return '#c6adf7'
  return gold
}
