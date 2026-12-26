import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const path=p=>new URL('../../../'+p,import.meta.url)
const read=async p=>JSON.parse((await readFile(path(p+'.json'),'utf8')).replace(/^\uFEFF/,''))
const hash=async p=>createHash('sha256').update(await readFile(path(p))).digest('hex')
const fixed=(await read('验收/主路返工/基线/remaining')).filter(r=>['最近候选穿水','渠段待核','渡槽下层待核'].includes(r.reason))
const roads=await read('src/roadRouterLinks'),served=roads.filter(r=>r.id.startsWith('network:rw12-'))
const layers=await read('expansion/world/layers5'),inventory=await read('expansion/world/sceneGeometry')
const local=await read('tests/rework/12/local'),ledger=await read('tests/rework/12/connections'),journeys=await read('tests/rework/12/journeys')
const evidence=(await read('tests/rework/12/evidence')).records
const self=layers.filter(r=>r.id.startsWith('network:rw12-'))
const mapped=inventory.roads.filter(r=>r.kind&&r.id.startsWith('network:rw'))
const sum=(a,k)=>a.reduce((s,r)=>s+r[k],0)
assert.equal(fixed.length,49);assert.equal(served.length,35)
assert.deepEqual(served.flatMap(r=>r.streetIds).sort(),fixed.map(r=>r.id).sort())
assert.equal(self.length,evidence.length)
assert.equal(mapped.length,layers.length)
let maxMapError=0,peakHeightError=0
for(const l of layers){
 const r=mapped.find(q=>q.id===l.id&&Math.abs(q.start-l.start)<1e-6&&q.kind===l.kind)
 assert.ok(r,l.id)
 assert.equal(l.deck.length,r.points.length)
 assert.equal(l.width,r.width)
 for(let k=0;k<l.deck.length;k++){
  maxMapError=Math.max(maxMapError,Math.hypot(l.deck[k][0]-r.points[k][0],l.deck[k][1]-r.points[k][1]))
  peakHeightError=Math.max(peakHeightError,Math.abs(l.heights[k]-r.heights[k]))
 }
 assert.deepEqual(roads.find(q=>q.id===l.id)?.points,l.points)
}
assert.ok(maxMapError<.002&&peakHeightError<.002)
for(const t of local.checks)assert.ok(t.ok&&t.back.ok,t.id)
for(const t of local.bridges)assert.ok(t.miss===0&&t.escaped===0,t.id)
for(const t of local.levels)assert.ok(t.ok,t.id)
for(const t of local.gate)assert.ok(t.ok,t.id)
for(const t of local.archTest)assert.ok(!t.ground&&!t.below&&t.upper&&!t.above)
assert.equal(inventory.buildings.filter(b=>b.id==='base-lot:1548').length,3)
assert.equal(await hash('expansion/world/arcade13.json'),await hash('tests/rework/13/arcade13.json'))
for(const [k,n] of Object.entries({crossings:49,network:205,buildings:37085})){
 assert.equal(local.retained[k].total,n);assert.equal(local.retained[k].faults.length,0)
}
const row=fixed.map(r=>{
 const s=served.find(t=>t.streetIds.includes(r.id)),l=ledger.find(t=>t.id===s.id),j=journeys.find(t=>t.id===r.id)
 assert.deepEqual(j.entry,r.entry);assert.ok(j.ok)
 assert.equal(r.branch,l.branch)
 const i=local.checks.find(t=>t.id===s.id)
 return {...j,origin:[16.7,8.06],reason:r.reason,link:s.id,source:s.source,kind:l.kind,fromComponent:l.g,toComponent:l.h,linkMeters:i.metres,profiles:self.filter(z=>z.id===s.id).map(z=>({start:z.start,end:z.end,rise:z.rise,kind:z.kind}))}
})
const summary={targets:row.length,clockPass:row.filter(t=>t.ok).length,towns:new Set(row.map(t=>t.town)).size,
 paths:served.length,localMeters:sum(local.checks,'metres'),localSamples:sum(local.checks,'samples'),
 clockSteps:sum(journeys.map(j=>j.walked),'samples'),ownLayers:self.length,allLayers:layers.length,
 verifiedAxis:evidence.filter(t=>t.sameMappedWay).length,meshRays:sum(local.bridges,'samples'),
 dryControls:sum(local.bridges,'outside'),maxMapError,peakHeightError,retained:local.retained}
const sources={}
for(const p of ['验收/主路返工/基线/remaining.json','expansion/world/layers5.json','expansion/world/layers5.ts','expansion/world/arcade13.json','src/county.ts','src/roadRouterLinks.json','expansion/world/sceneGeometry.json','tests/rework/links12.json','tests/rework/layers12.json'])sources[p]=await hash(p)
console.log(summary)
await writeFile(new URL('audit.json',import.meta.url),JSON.stringify({summary,sources,row},null,1)+'\n')
