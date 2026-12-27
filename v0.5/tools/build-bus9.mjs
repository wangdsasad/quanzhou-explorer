// 在 v0.5 运行 node tools/build-bus9.mjs [--check]。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {routes,villages,extras,courtRows,directory} from './bus9-plan.mjs'
// 可选。地名缓存由 bus8-places.py --nanan 生成，正常构建不依赖 PBF。
if(process.argv.includes('--check-places')){
 const points=new Map(JSON.parse(readFileSync('node_modules/.cache/bus9/places.json','utf8')).map(p=>[p.type+'/'+p.id,p]))
 let checked=0
 for(const {town,village,source,point} of villages){
  const osm=source.match(/^OSM(-way)?:(\d+)/)
  if(!osm)continue
  const p=points.get((osm[1]?'way/':'node/')+osm[2])
  assert.ok(p&&Math.hypot(p.x-point[0],p.z-point[1])<.1,'地图参考点不符 '+town+village)
  checked++
 }
 console.log('地图节点及地块坐标复核',checked,'项')
}
const colors=['#256695','#65508a','#167162','#90432c','#a02e61','#3f7037','#385393','#8b5231','#176e82','#7c3955','#53722d','#705191']
const lines=routes.map(([id,stops,kind],i)=>{
 assert.ok(['公交','城乡客运','游戏接驳'].includes(kind)&&stops.length>=2,id)
 assert.equal(new Set(stops).size,stops.length,id)
 return {id,color:colors[i%colors.length],regions:['南安'],retro:false,...kind==='公交'?{}:{service:kind},towards:[stops.at(-1),stops[0]],stops}
})
const out=["import type {BusLine} from './routes'","import type {Pair} from '../geometry'",'',
 '// 由 tools/build-bus9.mjs 生成。道路和地名 © OpenStreetMap contributors, ODbL 1.0。']
function emit(id,type,rows){
 out.push('export const '+id+':'+type+'[]=[')
 for(const row of rows)out.push(' '+JSON.stringify(row)+',')
 out.push(']','')
}
emit('batch9Lines','BusLine',lines)
emit('batch9Access','[string,string,string,string|Pair,(string|Pair)?]',villages.filter(r=>!r.access.court).map(
 ({stop,town,village,access:a,alternate:b})=>[stop,town,village,a.id??a.entry,...b?[b.id??b.entry]:[]]))
emit('batch9Courts','[string,string,number,number,string]',courtRows.map(r=>[r.stop,r.town,...r.access.entry,r.village]))
const hints=Object.fromEntries(extras.map(r=>[r.stop,'南安 · '+r.town+r.village]))
for(const {town,village,stop} of villages){
 if(town==='蓬华镇')hints[stop]=town+village+'村'+(village==='蕗荇'?' · 蓬华镇路荇村':'')
}
hints['灯埔村']='梅山镇灯埔村 · 尚林花苑 · 林坑安置区方向'
hints['林坑村']='九都镇林坑村 · 原村址'
out.push('export const batch9Hints:Record<string,string>='+JSON.stringify(hints,null,1),'')
const rows=[['镇街','村落或社区','下车站','位置依据','参考点 X','参考点 Z','入口类型','街段编号或村道路段','入口 X','入口 Z','参考点至入口直线（米）','村居目录来源','备用入口编号','备用入口 X','备用入口 Z','至备用入口直线（米）','游戏路网镇街']]
for(const {town,village,stop,point,mapTown,access:a,alternate:b,source} of villages){
 const url=directory[town].filter(r=>r.name===village).map(r=>r.source).join(' ')
 rows.push([town,village,stop,source,...point,a.court?'游戏村口接驳场':a.id?'街段':'村道',a.id??a.roadId??'门楼',...a.entry,Math.ceil(a.metres),url,b?.id??b?.roadId??'',...b?.entry??['',''],b?Math.ceil(b.metres):'',a.court?'':mapTown])
}
const csv=rows=>'\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
for(const [file,data] of [['src/transit/batch9.ts',out.join('\n')],['tests/bus/第九批村居接入.csv',csv(rows)]]){
 if(process.argv.includes('--check'))assert.ok(readFileSync(file,'utf8').replaceAll('\r\n','\n')===data.replaceAll('\r\n','\n'),file)
 else writeFileSync(file,data)
}
console.log('第九批',lines.length,'条新线',villages.length,'村居',courtRows.length,'处村口接驳场',extras.length,'个配套站')
