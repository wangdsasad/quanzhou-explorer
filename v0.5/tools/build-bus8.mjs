// Emit only the route and walking data needed at runtime. The offline game
// never loads a raw OSM extract or a village research spreadsheet.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {routes,villages,extras,directory} from './bus8-plan.mjs'
const colors=['#267360','#7e472a','#296197','#833a60','#416934','#8a4937','#50538c','#166e73','#8b3b55','#156887','#80416d','#7e5725']
const format=JSON.stringify
const out=[
 "import type {BusLine} from './routes'",
 "import type {Pair} from '../geometry'",
 '',
 '// 第八批五镇公交。由 node tools/build-bus8.mjs 生成，选址、站序和资料见 tools/bus8-*.mjs。',
 'export const batch8Lines:BusLine[]=['
]
for(const [i,[id,stops,service]] of routes.entries()){
 assert.ok(['公交','游戏接驳'].includes(service))
 assert.equal(stops.length,new Set(stops).size,id)
 out.push(' '+format({id,color:colors[i%colors.length],regions:['南安'],retro:false,...service==='公交'?{}:{service},towards:[stops.at(-1),stops[0]],stops})+',')
}
out.push(']','','// 街段编号或已核实可走的本镇村道坐标。','export const batch8Access:[string,string,string,string|Pair,(string|Pair)?][]=[')
for(const {stop,town,village,access,alternate} of villages)out.push(' '+format([stop,town,village,access.id??access.entry,...alternate?[alternate.id??alternate.entry]:[]])+',')
out.push(']','','export const batch8Hints:Record<string,string>={')
const hints=new Map([...extras,...villages].map(({stop,town,village})=>[stop,town+village]))
for(const [name,value] of hints){
 const more={'菊江':' · 淗江村','联丰埭头':' · 埭头','梧坑村':' · 梧坑满族村','清境桃源':' · 环山村景区','石井溪东':' · 溪东','龙风中学':' · 风吹古'}[name]??''
 out.push(' '+format(name)+':'+format('南安 · '+value+more)+',')
}
out.push('}','')
const data=[['镇街','村落或社区','下车站','位置依据','参考点 X','参考点 Z','入口类型','街段编号或村道路段','入口 X','入口 Z','参考点至入口直线（米）','村居目录来源','备用入口编号','备用入口 X','备用入口 Z','参考点至备用入口直线（米）']]
for(const {town,village,stop,point,access,alternate,source} of villages){
 const url=directory[town].find(r=>r.name===village).source
 assert.ok(access.metres<=650,town+village)
 data.push([town,village,stop,source,...point,access.id?'街段':'村道',access.id??access.roadId,...access.entry,Math.ceil(access.metres),url,alternate?.id??alternate?.roadId??'',...alternate?.entry??['',''],alternate?Math.ceil(alternate.metres):''])
}
for(const [path,content] of [
 ['src/transit/batch8.ts',out.join('\n')],
 ['tests/bus/第八批村居接入.csv','\uFEFF'+data.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n']
]){
 if(process.argv.includes('--check'))assert.ok(readFileSync(path,'utf8').replaceAll('\r\n','\n')===content.replaceAll('\r\n','\n'),path)
 else writeFileSync(path,content)
}
console.log('第八批',routes.length,'线',villages.length,'村社',extras.length,'配套站')
