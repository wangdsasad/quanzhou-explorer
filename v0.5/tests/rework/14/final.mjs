import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
const file=n=>new URL(n,import.meta.url)
const read=async n=>JSON.parse((await readFile(file(n+'.json'),'utf8')).replace(/^\uFEFF/,''))
const unzip=async n=>JSON.parse(gunzipSync(await readFile(file(n+'.json.gz'))))
const src='../../../src/',world='../../../expansion/world/',base='../../../验收/主路返工/基线/'
const links=await read(src+'roadRouterLinks'),layers=await read(world+'layers5'),doors=await read('../doors13')
const fixed=await read(base+'remaining'),results=await read('all'),audit=await read('audit')
const paths=await unzip('paths'),sea=await read('sea'),ferries=await read(src+'roadRouterFerries')
const grade=await read('grade'),ramp=await read('ramp')
assert.equal(grade.length,10)
const doorLayers=await read('doorLayers')
assert.equal(doorLayers.failed.length,0)
assert.equal(doorLayers.doors,37087)
assert(grade.every(v=>v.ok&&v.return.ok))
assert.equal(ramp.length,layers.length)
for(const [i,r] of ramp.entries()){
 assert.equal(r.id,layers[i].id)
 assert.equal(r.start,layers[i].start)
 assert.equal(r.end,layers[i].end)
 assert.equal(r.issues.length,0)
}
const exported=await read('../../flight/link-report'),built=await unzip('buildings')
const buildingLinks=[...await read(world+'buildingLinks'),...await read(src+'sceneLinks5')]
const index=rows=>new Map(rows.map(r=>[r.id,r]))
const byRoad=index(links),byDoor=index(buildingLinks),byExport=index(exported.groups.router)
const target=new Map([...fixed.map(v=>[v.id,v.entry]),...doors.map(v=>[v.id,v.path[0]])])
assert.equal(links.length,338)
assert.equal(byRoad.size,338)
assert.equal(byExport.size,byRoad.size)
assert.equal(exported.summary.runtimeBlocked,0)
assert.equal(exported.summary.mapGaps,0)
assert.equal(built.length,37087)
assert.equal(buildingLinks.length,built.length)
assert.deepEqual(new Set(built.filter(v=>v.ok).map(v=>v.id)),new Set(byDoor.keys()))
for(const door of doors)assert.deepEqual(byDoor.get(door.id).path,door.path)
for(const r of links){
 const out=byExport.get(r.id)
 assert(out&&out.blocked===0&&out.excluded===0,r.id)
 const length=r.points.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-r.points[i][0],z-r.points[i][1]),0)
 assert(Math.abs(out.length-length)<.0006,'3D export length mismatch '+r.id)
 const spans=layers.filter(l=>l.id===r.id)
 if(spans.length){
  assert.equal(out.layers,spans.length)
  const raised=spans.reduce((s,l)=>s+l.end-l.start,0)
  assert(Math.abs(out.raised-raised)<.001,'3D deck length mismatch '+r.id)
 }
 assert.equal(!!r.separated,layers.some(l=>l.id===r.id))
}
for(const l of layers)assert.deepEqual(l.points,byRoad.get(l.id).points,l.id)
const inputs={}
for(const n of [11,12,13,14]){
 const rows=await read('../links'+n)
 inputs[n]=rows.length
 for(const r of rows){
  const formal=byRoad.get(r.id)
  for(const key of ['points','width','streetIds','source'])assert.deepEqual(formal[key],r[key],r.id)
 }
}
assert.equal(results.length,262)
assert.deepEqual(new Set(results.map(r=>r.id)),new Set(target.keys()))
const start=[16.7,8.06],voyages=[]
for(const r of results){
 assert(r.ok,r.id)
 assert.deepEqual(r.to,target.get(r.id))
 assert.deepEqual(r.from,start)
 const trace=paths.find(p=>p.id===r.id&&p.from[0]===start[0]&&p.from[1]===start[1])
 assert(trace?.ok,r.id)
 assert.deepEqual(trace.path[0],start)
 assert.deepEqual((trace.ferries?.at(-1)?.after??trace.path).at(-1),r.to)
 if(r.ferries.length){
  assert(!r.walkOnly&&r.return.ok)
  assert.equal(r.ferries[0].reverse,false)
  assert.equal(r.return.ferries[0].reverse,true)
  voyages.push({id:r.id,via:r.ferries[0].id})
 }
}
assert.equal(voyages.length,5)
for(const f of ferries){
 const s=sea.find(v=>v.id===f.id)
 assert(s.samples>0&&s.blocked===0)
 assert.deepEqual(s.main,f.main)
 assert.deepEqual(s.island,f.island)
 assert.deepEqual(new Set(voyages.filter(v=>v.via===f.id).map(v=>v.id)),new Set(f.streetIds))
}
const transfer=await read('transfer')
assert(transfer.ok&&transfer.ferries.length===2)
for(const r of Object.values(audit))assert.equal(r.failed.length,0)
assert.equal(audit.network.passed,16012)
assert.equal(audit.network.previous,15752)
assert.equal(audit.network.returned,260)
const hashes={}
const manifest=await read('../../flight/export-sha256')
const expected={...manifest.inputs,...manifest.shared,...manifest.artifacts}
for(const name of ['src/roadRouter.ts','src/roadRouterData.ts','src/roadRouterGraph.ts','src/roadRouterLinks.json','src/roadRouterFerry.ts','src/roadRouterFerries.json','src/sceneLinks5.json','src/sceneLinksData.json','expansion/world/layers5.json','expansion/world/layers5.ts','expansion/world/buildingLinks.json','expansion/world/sceneGeometry.json']){
 hashes[name]=createHash('sha256').update(await readFile(file('../../../'+name))).digest('hex')
 if(expected[name])assert.equal(hashes[name],expected[name],name)
}
const report={origin:start,tests:results.length,mainlandStreets:fixed.length-voyages.length,doors:doors.map(r=>r.id),voyages,
 transferMetres:transfer.metres,sea,walkSamples:results.reduce((n,r)=>n+r.steps,0),inputs,
 totalLinks:links.length,layerLinks:links.filter(r=>r.separated).length,intervals:layers.length,
 adjacentRoadSamples:ramp.reduce((s,r)=>s+r.samples,0),gradeChecks:grade.length,doorLayers,
 export:exported.summary,audit,hashes}
await writeFile(file('final.json'),JSON.stringify(report,null,1)+'\n')
const linksByTarget=id=>links.slice(205).filter(l=>l.streetIds.includes(id)).map(l=>l.id).join(' / ')
const table=[['原 ID','区县','镇街','OSM way','入口 X','入口 Z','钟楼出发','总里程（米）','步行（米）','登船、航行及离船（米）','陆路采样点','回程单独复测','关联推估接线（非必经点）']]
for(const r of results){
 const source=fixed.find(v=>v.id===r.id),leg=r.ferries[0]
 const sea=r.ferries.reduce((s,v)=>s+v.metres,0)
 table.push([r.id,source?.district,source?.town,source?.wayId,...r.to,
  leg?'步行及游戏渡运 · '+ferries.find(f=>f.id===leg.id).name:'步行',
  r.metres.toFixed(2),(r.metres-sea).toFixed(2),sea.toFixed(2),r.steps,
  r.return?.ok?'通过':'未单测',source?linksByTarget(r.id):byDoor.get(r.id).roadId])
}
await writeFile(file('byId.csv'),'\uFEFF'+table.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
console.log('Verified',results.length,'routes,',audit.network.passed,'entries and',built.length,'building links')
