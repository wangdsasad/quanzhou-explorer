import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {json,local,changedInputs,fingerprints} from './sceneSource.mjs'

const report=await json('tests/flight/geometry-report.json')
const changed=await changedInputs(report.sources)
const artifacts=await fingerprints(['expansion/world/sceneGeometry.json','src/sceneLinksData.json','src/sceneLinks5.json'])
const shared=await fingerprints(['../v0.3/expansion/geo/base.json','../v0.3/src/geometry.ts','src/sceneLinks.ts','src/godFlight.ts','src/godFlightHud.ts','src/godFlightArea.ts','src/godFlight.css'])
assert.deepEqual(changed,[])
assert.ok(Object.values({...artifacts,...shared,...report.sources}).every(Boolean))
const base=await json('expansion/world/waterCrossings.json'),added=await json('tests/geo/crossings.json')
assert.equal(base.length,49)
assert.deepEqual(base.slice(32),added.map(row=>({...row,basis:'推估过水路面，结构未核'})))
assert.equal(report.crossings,base.length)
assert.equal(report.activeTowns,72)
assert.equal(report.verifiedTowns,72)
assert.equal(report.links.mapGaps,0)
assert.equal(report.links.unverified,0)
assert.equal(report.links.newLinks,36533)
assert.equal(report.links.legacyLinks,554)
assert.equal(report.sources['tests/rework/13/arcade13.json'],report.sources['expansion/world/arcade13.json'])
assert.deepEqual(report.links.router.rejected,[])
assert.equal(report.links.router.excluded,0)
assert.ok(report.towns.every(t=>!t.gaps.length&&!t.outside.length&&!t.skipped.length&&!t.blocked.length))
const manifest={artifacts,shared,inputs:report.sources}
if(process.argv.includes('--record'))await writeFile(local('tests/flight/export-sha256.json'),JSON.stringify(manifest,null,1)+'\n')
else assert.deepEqual(await json('tests/flight/export-sha256.json'),manifest)
console.log('Verified',Object.keys(report.sources).length,'export sources,',Object.keys(shared).length,'shared dependencies,',Object.keys(artifacts).length,'artifacts')
