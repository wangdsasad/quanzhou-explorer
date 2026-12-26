import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const load=async name=>JSON.parse(await readFile(new URL(name+'.json',import.meta.url),'utf8'))
const csv=v=>'"'+String(v??'').replaceAll('"','""')+'"'
const cross=await load('waterCrossings'),review=await load('waterReview'),raw=await load('waterEvidence')
const sources=(await load('crossingData')).features
const check=await load('waterBrowser'),stats=await load('waterSweep'),before=await load('../../验收/通行返工/基线/逐街通行')
const geo=await load('sceneGeometry'),roads=new Map()
for(const r of geo.roads){
 if(!roads.has(r.id))roads.set(r.id,[])
 roads.get(r.id).push(r)
}
const dist=(p,a,b)=>{
 const x=p[0]-a[0],z=p[1]-a[1],dx=b[0]-a[0],dz=b[1]-a[1]
 const t=Math.max(0,Math.min(1,(x*dx+z*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(x-t*dx,z-t*dz)
}
const result=[]
for(const span of cross){
 const row=review.dryControls.find(r=>r.id===span.id)
 const browser=check.checks.find(r=>r.id===span.id)
 const trace=roads.get(span.roadId)
 assert(row&&browser&&trace,span.id)
 let mapSamples=0
 for(let i=1;i<span.points.length;i++){
  const a=span.points[i-1],b=span.points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.2)
  for(let j=0;j<=n;j++){
   const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]
   assert(trace.some(r=>r.width===span.width&&r.points.some((v,k)=>k&&dist(p,r.points[k-1],v)<.003)),span.id)
   mapSamples++
  }
 }
 assert(browser.hasWater&&browser.hasDeck&&!browser.wall&&browser.floor!==null,span.id)
 assert(row.wet&&!row.escaped&&!row.centerBlocked,span.id)
 result.push({id:span.id,mapSamples,waterUnderDeck:browser.hasWater,...row})
}
const rows=[['街段ID','原名','原一米受阻点','原线现状0.2米受阻点','运行线0.2米受阻点','运行线0.2米检查点','原线长度米','运行线长度米','最大地面高差米','操作','原始OSM道路','水系OSM编号','三维与地图路面ID','入口XZ','入口通行','说明']]
const counts={}
for(const r of review.rows){
 const base=before.streets.find(b=>b.id===r.id)
 const evidence=raw.filter(b=>b.id===r.id),spans=cross.filter(q=>q.streets.includes(r.id))
 const kind=r.reason?(r.water?'绕湖或同岸接点':'地标园路纠偏'):spans.length?'连续道路推估':r.water?'明示地下涵洞':'保留原线'
 counts[kind]=(counts[kind]??0)+1
 const way=[...new Set(evidence.flatMap(a=>a.road))]
 const water=[...new Set(spans.length?spans.map(a=>a.water):evidence.flatMap(a=>a.ways.filter(([,d,t])=>d<10&&(t.waterway||t.water)).map(v=>v[0])))]
 if(kind==='明示地下涵洞')assert(water.some(id=>sources.some(r=>r.way===id&&r.tags.tunnel==='culvert')),r.id)
 assert(base&&r.entryClear&&!r.current.faults,r.id)
 rows.push([r.id,r.name,base.faults,r.original.faults,r.current.faults,r.current.samples,r.original.meters,r.current.meters,r.current.maxStep.toFixed(3),kind,way.join('|'),water.join('|'),spans.map(s=>s.roadId).join('|'),JSON.stringify(r.entry),'是',r.reason??spans[0]?.basis??''])
}
assert.equal(review.rows.filter(r=>r.baseline).length,90)
assert.equal(stats.faults,0)
assert.deepEqual(review.registry.missing,[])
assert.deepEqual(review.registry.failures,[])
const sum=key=>result.reduce((s,r)=>s+r[key],0)
const coverage={counts,sourceRows:review.rows.length,baseline:90,originalFaults:review.rows.reduce((s,r)=>s+r.before,0),
 probes:review.rows.reduce((s,r)=>s+r.current.samples,0),crossings:result.length,mapSamples:sum('mapSamples'),overWater:sum('wet'),outside:sum('outside'),escaped:sum('escaped'),adjacent:sum('adjacent')}
console.log(coverage)
await writeFile(new URL('水路与改线核对.csv',import.meta.url),'\ufeff'+rows.map(row=>row.map(csv).join(',')).join('\r\n')+'\r\n')
await writeFile(new URL('waterLedger.json',import.meta.url),JSON.stringify({coverage,stats,result},null,1)+'\n')
