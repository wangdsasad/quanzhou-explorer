// node tools/summarize-bus.mjs <directory with browser.jsonl> [--gpu]
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

const out=process.argv[2]
const read=async file=>(await readFile(join(out,file),'utf8')).trim().split(/\r?\n/).map(line=>JSON.parse(line))
const rows=await read('browser.jsonl'),samples=rows.filter(r=>r.event==='sample')
const runs=rows.filter(r=>r.event==='run')
assert.equal(runs.length,1,'Use a new SHOTS directory for each sweep')
const run=runs[0]
const end=rows.at(-1)
assert.equal(end.event,'passed','Sweep did not finish')
assert.equal(end.completed,201)
assert.equal(end.starts,run.continuous?3:7)
assert.deepEqual(end.errors,[])
assert.deepEqual(rows.filter(r=>r.event==='begin'&&r.phase.startsWith('reload after ')).map(r=>Number(r.phase.split(' ').at(-1))),
 run.continuous?[0]:[0,48,96,144,192])
const rides=samples.filter(r=>r.phase.endsWith(' ride')),arrivals=samples.filter(r=>r.phase.endsWith(' arrived'))
for(const list of [rides,arrivals])assert.deepEqual(list.map(r=>parseInt(r.phase)),Array.from({length:201},(_,i)=>i+1))
for(const r of samples)assert.equal(r.lost,false)
assert.ok(samples.some(r=>r.phase==='mobile return')&&samples.some(r=>r.phase==='shortcut'))
const range=values=>({min:Math.min(...values),max:Math.max(...values)})
const resources=rows=>Object.fromEntries(Object.keys(rows[0].resources).map(key=>[key,range(rows.map(r=>r.resources[key].active))]))
const milestones=arrivals.filter(r=>[1,48,49,96,97,144,145,192,193,201].includes(parseInt(r.phase))).map(r=>({
 phase:r.phase,buffers:r.resources.Buffer.active,vao:r.resources.VertexArray.active,programs:r.resources.Program,
 textures:r.resources.Texture.active,heapMiB:Math.round(r.heap.usedSize/1048576),documents:r.dom.documents
}))
const report={run,end,renderer:rides[0].renderer,console:rows.filter(r=>r.event==='console').length,
 rides:rides.length,arrivals:arrivals.length,activeDuringRide:resources(rides),activeAtArrival:resources(arrivals),milestones}
if(process.argv.includes('--gpu')){
 const gpu=await read('gpu.jsonl')
 const readings=gpu.filter(r=>r.adapters.length)
 assert.ok(readings.length>0,'No GPU counter readings')
 const total=(row,field)=>Math.round(row.adapters.reduce((s,a)=>s+a[field],0)/1048576)
 report.gpu={records:gpu.length,withAdapter:readings.length,processes:[...new Set(readings.map(r=>r.gpuPid))],
  dedicatedMiB:range(readings.map(r=>total(r,'DedicatedUsage'))),sharedMiB:range(readings.map(r=>total(r,'SharedUsage')))}
}
console.log(JSON.stringify(report,null,2))
