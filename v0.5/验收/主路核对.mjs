import {save,table,read,label,digest,file,dir,param} from './浏览器.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {norm} from './清单.mjs'
const folder=param('data')||'../tests/router'
const front=async name=>read(label+'/'+name+'.json')
const rt=async name=>read(folder+'/'+name+'.json')
const [meta,paths,det,res,streets,catalog,nav,far,baseline,routeSource]=await Promise.all([rt('connectivity'),rt('physicalPaths'),rt('detached'),rt('residual'),front('街段'),front('地图入口'),front('百镇入口导航'),front('第二入口导航'),front('逐街通行'),read('../expansion/region5/corridors.json')])
const sha=await digest(file)
const assert=(v,m)=>{if(!v)throw Error(m)}
assert([nav,far,baseline].every(r=>r.sha===sha&&r.passed),'换包或离线检测未结束')
const all=new Set(streets.map(r=>r.id)),net=new Map(paths),pairs=new Map([...det,...res].map(r=>[r.id,r])),check=new Map(meta.gaps.map(r=>[r.id,r]))
assert(meta.corridors===all.size&&net.size===meta.eligible&&!meta.blocked.length&&meta.origin[0]===16.7&&meta.origin[1]===8.06,'场景版本或入口不对')
assert([...net.keys()].every(id=>all.has(id))&&[...check.keys()].every(id=>all.has(id)&&!net.has(id)),'版本有差异')
const byId=new Map(routeSource.map(r=>[r.id,r])),district=new Map(catalog.map(t=>[norm(t.town),t]))
const coastal=new Set((await read('../tests/router/coastline.json')).map(r=>r.id))
const missing=new Map((await read('../tests/router/remaining.json')).map(r=>[r.id,r.reason]))
const direct=new Map([...nav.rows,...far.rows].map(r=>[r.id,r]))
const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const list=streets.map(s=>{
 const c=byId.get(s.id),t=district.get(norm(s.town)),test=direct.get(s.id)
 const route=pairs.get(s.id)
 const status=net.has(s.id)?1:route?.walk?.ok?2:route?.walk?-1:0
 assert(s.safe&&s.missing<.06&&t,s.id+' 街段数据异常')
 if(route&&Array.isArray(route.entry))assert(delta(s.entry,route.entry)<.01,'入口位置版本不一致 '+s.id)
 if(status===2)assert(route.walk.metres>=0&&route.clearEntry,'寻路没有验证入口')
 if(test&&!test.ok&&status>0)throw Error('离线未到达，请核实 '+s.id)
 if(s.id===t.entryId)assert(test?.ok&&status>0,'无法到达镇街入口 '+s.id)
 return {id:s.id,town:s.town,stage:t.stage,district:t.district,name:s.name,way:c?.wayId,entrance:s.entry,status,island:!!c?.island||coastal.has(s.id),buildings:s.retained,links:s.linked,nav:test?.ok?Math.round(test.meters):undefined,why:status<0?missing.get(s.id)||route.walk.reason||'通行验证未通过':undefined}
})
const summary=rows=>{
 const n=fn=>rows.filter(fn).length
 const lost=rows.filter(s=>s.status<0)
 return {total:rows.length,network:n(s=>s.status===1),route:n(s=>s.status===2),connected:n(s=>s.status>0),failed:lost.length,unproven:n(s=>!s.status),island:n(s=>s.island),direct:n(s=>s.nav!==undefined),buildingsOnFailed:lost.reduce((a,s)=>a+s.buildings,0),townsWithFailed:new Set(lost.map(r=>r.town)).size}
}
const groups=[0,1,2,3].map(k=>summary(list.filter(r=>r.stage===k)))
const head=['阶段','区县','镇街','编号','道路名','原道路号','入口 XZ','本地通行','接入钟楼路网','判定依据','原始离岛标记','街段楼体','有接路楼','离线实测路程米','查看街段']
const make=s=>[s.stage,s.district,s.town,s.id,s.name,s.way,s.entrance,'通过',s.status>0?'已验证':s.status<0?'未找到连续路线':'待复核',s.status===1?'逐边通行检查':s.status===2?'完整路径通过':s.why||'缺记录',s.island?'是':'',s.buildings,s.links,s.nav,'网上泉州·百镇漫游.html#street='+s.id]
const report={sha,summary:summary(list),new:summary(list.filter(r=>r.stage)),groups,samples:meta.samples,coastal:[...coastal],why:Object.fromEntries(list.filter(r=>r.status<0).map(s=>[s.id,s.why])),rows:list.map(r=>[r.id,r.status])}
await save('主路核对',report)
await table('主路核对',[head,...list.map(make)])
await table('未接主路',[head,...list.filter(s=>s.status<=0).map(make)])
console.log(report.summary,report.new)
assert(!report.summary.unproven,'剩余疑点未覆盖')
assert(report.summary.connected+report.summary.failed===all.size,'统计不一致')
