// One movement gate for a staged main game and the identical shipping file.
// Merge raw frame times (not percentiles) for each route and mode.
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=resolve('验收/百镇补密P1.6')
const [name,...tags]=process.argv.slice(2)
const file=resolve(name==='正式'?'..':resolve(process.env.QZ_INFILL_STAGE||root,name),'网上泉州·百镇漫游.html')
const sha256=createHash('sha256').update(await readFile(file)).digest('hex')
const checks=[],boots=[]
for(const tag of tags.length?tags:['']){
 const data=JSON.parse(await readFile(resolve(root,name+tag+'-步行.json'),'utf8'))
 assert.equal(data.sha256,sha256)
 assert.deepEqual(data.errors,[])
 assert.ok(data.ms>=10000&&data.checks.length===4*data.rounds)
 for(const item of data.checks){
  assert.ok(item.dist>14&&!item.before.god&&!item.after.god)
  if(item.off)assert.equal(item.before.density.added,undefined)
  else assert.ok(item.before.density.added>0)
  checks.push(item)
 }
 boots.push(...data.runs)
}
function stats(samples){
 const frames=samples.flatMap(v=>v.frames).sort((a,b)=>a-b)
 const pct=f=>frames[Math.ceil(f*frames.length)-1]
 return {runs:samples.length,dist:+samples.reduce((v,x)=>v+x.dist,0).toFixed(2),frames:frames.length,median:pct(.5),
  p95:pct(.95),p99:pct(.99),max:frames.at(-1),over50:frames.filter(t=>t>50).length,
  longRuns:samples.filter(v=>v.long>0).length,draws:samples.map(v=>v.draw),tris:samples.map(v=>v.tris)}
}
const rows=['池店-楼后','金龙-楼后'].map(key=>{
 const [off,on]=[true,false].map(flag=>stats(checks.filter(v=>v.key===key&&v.off===flag)))
 const delta=+(100*(on.p95/off.p95-1)).toFixed(2)
 const ok=on.runs>=2&&on.runs===off.runs&&on.p95<=off.p95*1.1&&on.longRuns<2&&on.over50<=1
 return {key,off,on,delta,ok}
})
const passed=rows.every(r=>r.ok)
await writeFile(resolve(root,name+(tags.join('')||'')+'-步行判定.json'),JSON.stringify({sha256,boots,rows,passed},null,1))
for(const {key,off,on,delta,ok} of rows)console.log(key,off.p95,on.p95,delta+'%',on.p99,on.max,on.over50,ok?'pass':'fail')
assert.ok(passed,'Walking regression. Reproduce before publishing.')
