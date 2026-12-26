// Cross-check the fixed QA list and the router team's independently walked
// journeys against the shipped projections, strips and in-game mesh tests.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {json,local,fingerprints} from './sceneSource.mjs'

const baseline='验收/主路返工/基线/remaining.json',journeys='tests/rework/14/all.json'
const ids=await json(baseline),walks=new Map((await json(journeys)).map(r=>[r.id,r]))
const doors=await json('tests/rework/doors13.json')
const links=await json('src/roadRouterLinks.json'),boats=await json('src/roadRouterFerries.json')
const check=await json('tests/flight/scene-check.json'),real=check.rework
// The browser report captures the original vessel and door checks. Supersede
// its ramp measurements with the corrected profiles and the final mesh rays.
const corrected=await json('tests/flight/rampRegression.json')
const doorSweep=await json('tests/flight/rampDoors.json')
assert.deepEqual(await fingerprints(Object.keys(doorSweep.hashes)),doorSweep.hashes)
assert.equal(doorSweep.summary.links,37087)
assert.equal(doorSweep.summary.overlaps,0)
assert.equal(doorSweep.summary.failures,0)
assert.deepEqual(await fingerprints(Object.keys(corrected.stamp)),corrected.stamp)
const overlap=await json('tests/flight/rampOverlap.json')
assert.deepEqual(await fingerprints(Object.keys(overlap.hashes)),overlap.hashes)
assert.equal(overlap.summary.risks,0)
const mesh=await json('tests/flight/reworkMeshes.json')
const profiles=overlap.rows.map((r,i)=>{
  const latest=mesh.layers[i+mesh.fixtures.layers]
  assert.equal(r.id,latest.id);assert.equal(r.kind,latest.kind)
  const regression=corrected.rows.find(t=>t.id===r.id)
  const ok=regression?regression.lower.every(a=>a.peak===0)&&regression.upper.every(a=>a.peak===5.8&&a.maxStep<=.54):
    real.passages.some(t=>t.id===r.id&&t.start===r.start&&t.end===r.end&&t.ok)
  return {...r,ok,samples:latest.samples}
})
assert.ok(profiles.every(t=>t.ok))
const coverage=await json('tests/flight/routerCoverage.json')
assert.equal(ids.length,260);assert.equal(doors.length,2)
assert.equal(links.length,338);assert.equal(check.checkedStreets,16012)
assert.equal(check.landings,37087+links.length)
assert.equal(check.reverseLinks,links.length)
assert.equal(real.ok,true)
for(const k of ['streetGaps','pathFailures','rayFailures','changedInputs','errors'])assert.deepEqual(check[k],[],k)
assert.equal(coverage.summary.gaps,0)
assert.equal(coverage.summary.miss,0)
const records=[]
for(const row of [...ids,...doors]){
  const {id}=row,station=walks.get(id),point=row.entry??row.path[0]
  assert.deepEqual(station.from,[16.7,8.06]);assert.deepEqual(station.to,point,id)
  assert.ok(station.ok&&station.walks.every(s=>s.ok),id)
  const ferry=boats.find(f=>f.streetIds.includes(id))
  assert.deepEqual(station.ferries.map(f=>f.id),ferry?[ferry.id]:[],id)
  if(ferry){
    assert.ok(station.return.ok&&real.ferries.find(r=>r.id===ferry.id)?.ok,id)
    assert.ok(check.sailing.find(r=>r.id===ferry.id)?.ok,id)
  }
  const approach=links.filter(r=>r.id.startsWith('network:rw')&&r.streetIds.includes(id)).map(r=>{
    const ground=coverage.rows.find(c=>c.id===r.id)
    assert.ok(ground&&!ground.miss&&!ground.gaps,id)
    const decks=profiles.filter(p=>p.id===r.id)
    assert.equal(!!decks.length,!!r.separated,r.id)
    assert.ok(decks.every(d=>d.ok))
    return {id:r.id,samples:ground.samples,decks:decks.map(({kind,start,end,samples})=>({kind,start,end,samples}))}
  })
  if(row.entry)assert.ok(approach.length,id)
  else assert.ok(station.return.ok&&station.approach.ok&&real.doors.find(r=>r.id===id)?.ok,id)
  records.push({id,point,from:station.from,metres:station.metres,steps:station.steps,roadId:row.roadId,
    ferry:ferry?.id,approach,door:real.doors.find(d=>d.id===id)})
}
const summary={checked:records.length,land:ids.length-records.filter(r=>r.ferry).length,sea:records.filter(r=>r.ferry).length,
  doors:doors.length,passages:profiles.length,verifiedLinks:links.length}
const sources=await fingerprints([baseline,journeys,'tests/flight/export-sha256.json','tests/flight/routerCoverage.json','tests/flight/scene-check.json',
  'tests/flight/rampRegression.json','tests/flight/rampOverlap.json','tests/flight/reworkMeshes.json','tests/flight/rampDoors.json'])
await writeFile(local('tests/flight/reworkById.json'),JSON.stringify({summary,sources,records},null,1)+'\n')
console.log(summary)
