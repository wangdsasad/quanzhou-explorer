import * as north from './bus8-north.mjs'
import * as shijing from './bus8-shijing.mjs'
import * as shuitou from './bus8-shuitou.mjs'
import * as xiamei from './bus8-xiamei.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const parts=[north,xiamei,shuitou,shijing]
export const routes=parts.flatMap(p=>p.routes)
export const inserts=parts.flatMap(p=>p.inserts??[])
const read=file=>JSON.parse(readFileSync(new URL('../expansion/region5/'+file+'.json',import.meta.url),'utf8'))
export const directory=read('villageDirectory')
const streets=read('corridors'),ways=read('ways').filter(w=>w.walkable&&!w.bridge&&!w.tunnel&&w.layer==='0')
export const towns=['丰州镇','洪濑镇','霞美镇','水头镇','石井镇']
const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])

// 街段目录没有收录全部村道。只在本镇可步行道路的真实折线上选村道入口，
// 不把远处的街段或站牌自身当作村口。可按 OSM way 和路段复算位置。
export function roadEntries(town,p){
 const result=[]
 for(const w of ways){
  if(w.town!==town)continue
  for(let i=1;i<w.points.length;i++){
   const a=w.points[i-1],b=w.points[i],dx=b[0]-a[0],dz=b[1]-a[1]
   const f=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)))
   const entry=[a[0]+dx*f,a[1]+dz*f].map(n=>+n.toFixed(2))
   result.push({entry,wayId:w.wayId,roadId:w.roadId,metres:d(entry,p)})
  }
 }
 return result.sort((a,b)=>a.metres-b.metres)
}
export function streetEntries(town,p){
 return streets.filter(c=>c.town===town&&c.district==='南安市').map(({id,entry})=>({id,entry,metres:d(entry,p)})).sort((a,b)=>a.metres-b.metres)
}

// 例外按实机双向步行结果选择另一条街段或就近村道。
const selections={
 '南侨中学':1,
 '丰州西华村':'q5-c-571f5566f3eb84ee',
 '四黄':'q5-c-b86038893cc1ebb3',
 '世纪新城社区':'q5-c-4f7dde31ee795553',
 '跃进村口':'road',
 '前瑶跃进':'road'
}
const backups={
 '山美村':'q5-c-6bcd71f1c7d7de8d',
 '厝斗村':'q5-c-d86560d1068dc0a0',
 '仙河村':[-10276.30,-6204.31],
 '昔坂村':[-18913.21,33097.70]
}
const anchors={
 '西山村':[-7282,-2591,4355],
 '世纪新城社区':[-17253.8,23343.1],
 '丰州西华村':[-4078.46,-6728.92],
 '温山路口':[-12526,-2125],
 '前瑶跃进':[-3170,-12750]
}
export const shared=['丰州','东滨村','四黄','霞美镇政府路口','大盈','水头中骏世界城']
function pick([town,village,stop,x,z,source]){
 const point=[x,z],roads=streetEntries(town,point),choice=selections[stop]
 const access=choice==='road'||choice===undefined&&roads[0].metres>650?roadEntries(town,point)[0]:
  typeof choice==='string'?roads.find(r=>r.id===choice):roads[choice??0]
 assert.ok(access,stop)
 const second=backups[village]
 const alternate=!second?undefined:typeof second==='string'?roads.find(r=>r.id===second):
   roadEntries(town,point).find(r=>d(second,r.entry)<.1)
 if(second)assert.ok(alternate&&alternate.metres<=650,village+' 备用入口 '+alternate?.metres)
 return {town,village,stop,point,source,access,alternate}
}
export const villages=parts.flatMap(p=>p.rows.map(pick))
export const extras=parts.flatMap(p=>(p.extra??[]).map(pick))
export const batch8Anchors=Object.fromEntries([...villages,...extras].filter(r=>!shared.includes(r.stop)).map(r=>
 [r.stop,anchors[r.stop]??(extras.includes(r)?r.point:r.access.entry)]))
assert.deepEqual(villages.map(r=>r.town+r.village).sort(),towns.flatMap(t=>directory[t].map(v=>t+v.name)).sort())
assert.equal(villages.length,110)
assert.equal(new Set(routes.map(r=>r[0])).size,routes.length)
