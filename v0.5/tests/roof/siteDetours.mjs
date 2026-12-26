import {writeFileSync} from 'node:fs'
import {sites,roads,world} from './siteData.mjs'
const road=id=>roads.find(r=>r.id.endsWith(id))
const at=(i,u,v)=>world(sites[i],[u,v]).map(v=>+v.toFixed(3))
const east=at(0,81,83.6),loop=road('63e2fe'),approach=road('1e7f72'),court=road('d0ad96')
const rows=[
 {id:loop.id,points:[east,at(0,81,-79),at(0,75,-88),loop.points[2],loop.points[3],at(0,-78,-86),at(0,-81,-78),at(0,-81,78),at(0,-77,86),at(0,-68,89.3),at(0,69,89.3),at(0,77,87.4),east],
 reason:'闽台缘博物馆环路按场景内侧园路外缘和南广场铺装纠偏，绕过四角绿地、石栏及南台阶，和东侧支路共用新路口。原线穿过花坛和台阶，保留待核。'},
 {id:approach.id,points:[approach.points[0],at(0,75.45,104),at(0,76.2,93.5),at(0,76.6,87.5),at(0,77.8,85),east],
 reason:'东侧支路原终点在闽台缘博物馆东南花坛内，沿两段院墙之间通道到达花坛外环路新路口，南端仍接原路。'},
 {id:court.id,points:[...court.points.slice(0,5),at(1,-25,152.3),at(1,-29.5,150),...court.points.slice(5)],
 reason:'泉州博物馆前院西侧沿现有花圃南侧铺装绕至西侧园路，保留园门、花圃和两端连接。'}
]
writeFileSync(new URL('../../expansion/world/siteDetours.json',import.meta.url),JSON.stringify(rows,null,2)+'\n')

