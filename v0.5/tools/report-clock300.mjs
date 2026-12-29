// Validate measurements against the actual pair of builds before publishing
// local review data. No CSV rounding is used to compute changes.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve('tests/clock300')
const read=async p=>JSON.parse(await readFile(resolve(root,p),'utf8'))
const perf=await read('perf/render.json'),live=await read('perf/stream.json'),diag=await read('perf/diagnose.json')
const photos=[await read('../clockreal/results.json'),await read('results.json')]
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]
const round=(n,j=2)=>+n.toFixed(j)
const stats=[]
for(const [index,tag] of ['base','real'].entries()){
 const file=perf.files[tag],f=await readFile(resolve('..',file.name))
 assert.equal(createHash('sha256').update(f).digest('hex'),file.sha256)
 assert.deepEqual(diag.files[tag],file)
 assert.equal(photos[index].bytes,file.bytes)
 const a=perf.runs.filter(r=>r.version===tag)
 assert.equal(a.length,3)
 for(const r of a){
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[])
  assert.equal(r.dusk.first.hour,18)
  assert.equal(r.gpu,perf.runs[0].gpu)
  assert.ok(!/SwiftShader|llvmpipe/i.test(r.gpu))
  for(const s of Object.values(r.shots))assert.deepEqual(s.buffer,[1920,1080])
 }
 const measure=fn=>median(a.map(fn))
 const shot=key=>({
  batch:measure(r=>r.shots[key].batchMs),tris:measure(r=>r.shots[key].avgTris),calls:measure(r=>r.shots[key].avgDraw),
  fps:measure(r=>r.shots[key].fps),p95:measure(r=>r.shots[key].p95),p99:measure(r=>r.shots[key].p99)
 })
 const transitions=diag.runs.find(r=>r.version===tag).transitions.slice(0,7)
 stats.push({tag,file,first:a.map(r=>round(r.dusk.ms,1)),dusk:measure(r=>r.dusk.ms),
  programs:a.map(r=>[r.dusk.programs,r.dusk.first.programs]),
  next:Math.max(...a.flatMap(r=>r.dusk.following)),load:measure(r=>r.loadMs)/1000,
  gpu:measure(r=>r.gpuLoadedMiB-r.gpuIdleMiB),ram:measure(r=>r.chromePrivateBytes)/2**30,
  shots:Object.fromEntries(Object.keys(a[0].shots).map(k=>[k,shot(k)])),
  transitions:transitions.map(t=>[round(t.hour),round(t.complete,1),t.programs])})
}
for(const before of photos[0].views.filter(s=>s.version==='after')){
 const after=photos[1].views.find(s=>s.version==='after'&&s.id===before.id)
 for(const key of ['cam','camDirection','camFov','hour','wet'])assert.deepEqual(after[key],before[key])
}
const [old,now]=stats
const items=[]
function item(name,a,b,unit,digits=2){
 items.push({name,old:a.toFixed(digits),now:b.toFixed(digits),unit,change:round((b/a-1)*100,1)})
}
item('首次切到黄昏',old.dusk,now.dusk,'ms',1)
for(const [id,label] of [['west','西街 · 白天'],['east','东街 · 白天'],['night','西街 · 夜晚'],['rain','西街 · 雨夜']]){
 item(label,old.shots[id].batch,now.shots[id].batch,'ms / 帧')
}
item('首屏可操作',old.load,now.load,'s')
item('浏览器私有内存',old.ram,now.ram,'GiB')
item('整卡显存增量',old.gpu,now.gpu,'MiB',0)
item('离线文件大小',old.file.bytes/2**20,now.file.bytes/2**20,'MiB')
assert.deepEqual(live.network,[]);assert.deepEqual(live.errors,[])
const tracks=[live.forward,live.reverse].map(r=>{
 assert.equal(r.tiles.length,10);assert.ok(r.rows.at(-1)[1]*r.dir>=150)
 const byDistance=[]
 for(let s=-150;s<150;s+=3){
  const rows=r.rows.filter(row=>row[1]>=s&&row[1]<s+3)
  assert.ok(rows.length)
  byDistance.push([s,Math.max(...rows.map(row=>row[0])),median(rows.map(row=>row[0]))])
 }
 return {fps:round(r.fps),p95:r.p95,p99:r.p99,ms:round(r.duration/1000),frames:r.frames,over50:r.over50,
  slow:r.worst[0],byDistance,counts:r.events.map(t=>[round(t.station,1),t.resident.length])}
})
const boundary=await read('perf/boundary.json')
assert.deepEqual(boundary.errors,[]);assert.deepEqual(boundary.network,[])
assert.equal(boundary.layers.conflicts,0)
assert.ok(boundary.layers.near>0&&boundary.layers.base>0)
assert.ok(live.tap.ms.length===10&&live.tap.programs===live.tap.endPrograms)
const restored=live.visits.find(v=>v.name==='restored')
assert.ok(restored.peak<10&&live.visits.find(v=>v.name==='off').resident.length===0)
const report={date:perf.date.slice(0,10),cpu:perf.cpu,gpu:perf.runs[0].gpu,browser:perf.browser,stats,items,tracks,
 keyMs:live.tap.ms[0],referenceDate:perf.referenceDate,layers:boundary.layers,
 deltaBytes:now.file.bytes-old.file.bytes,peak:restored.peak,visits:live.visits.map(v=>[v.name,v.built,v.released,v.resident.length])}
await writeFile(resolve(root,'measurements.js'),'window.report='+JSON.stringify(report,null,2)+'\n')
console.table(items)
console.log('Delta bytes',report.deltaBytes,'peak',restored.peak)
console.log(stats.map(r=>[r.first,r.programs,round(r.next,1),r.transitions]))
console.log(tracks.map(({byDistance,counts,...data})=>data))
