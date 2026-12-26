import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
const json=async name=>JSON.parse((await readFile(new URL(name+'.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''))
const summary={}
const all={}
for(const [group,count] of Object.entries({outside:38,faults:90,poi:135,links:205,buildings:556,ui:100,towns:216,extra:72,water:17})){
 const rows=all[group]=await json(group)
 assert.equal(rows.length,count,group+' is incomplete')
 assert.equal(new Set(rows.map(r=>r.id)).size,count)
 const failed=rows.filter(r=>!r.walk.ok||r.access&&!r.access.ok||r.reverse&&!r.reverse.ok||r.link&&!r.link.ok)
 const sum=field=>rows.reduce((n,r)=>n+(field(r)??0),0)
 const p=summary[group]={count,passed:count-failed.length,failed:failed.map(r=>r.id),metres:Math.round(sum(r=>r.walk.metres)),steps:sum(r=>r.walk.steps)}
 if(['ui','towns','extra'].includes(group)){
  assert(rows.every(r=>r.clearEntry&&r.current.blocked===0&&r.entry.join()===r.target.join()))
  p.townsCovered=new Set(rows.filter(r=>r.walk.ok).map(r=>r.district+'/'+r.town)).size
 }
 if(group==='faults'||group==='outside'){
  p.baseline=sum(r=>r.baselineFaults)
  p.originalBlocked=sum(r=>r.original.blocked)
  p.currentBlocked=sum(r=>r.current.blocked)
  p.detours=rows.filter(r=>r.changed).map(r=>r.id)
  p.movedForRouting=rows.filter(r=>r.entry.join()!==r.target.join()).map(r=>r.id)
  assert.equal(p.currentBlocked,0)
  if(group==='faults')assert.equal(p.baseline,1193)
 }
}
const links=new Map((await json('../../expansion/world/buildingLinks')).map(r=>[r.id,r]))
for(const row of all.buildings){
 const entry=links.get(row.id)
 if(!entry){assert(!row.walk.ok&&!row.access);continue}
 assert.deepEqual(row.target,entry.path[0],row.id)
 assert.deepEqual(row.roadTarget,entry.path.at(-1),row.id)
 assert.equal(row.roadId,entry.roadId)
 const len=entry.path.slice(1).reduce((n,[x,z],i)=>n+Math.hypot(x-entry.path[i][0],z-entry.path[i][1]),0)
 assert(Math.abs(len-row.access.metres)<1e-5,row.id+' approach changed or blocked')
}
summary.buildings.withApproaches=all.buildings.filter(r=>r.access?.ok).length
const repairs=await json('../../src/roadRouterLinks')
const surfaces=(await json('../flight/link-report')).groups.router
assert.equal(repairs.length,all.links.length)
for(const row of all.links){
 const r=repairs.find(r=>r.id===row.id),mesh=surfaces.find(r=>r.id===row.id)
 assert.deepEqual(row.target,r.points[0])
 assert.deepEqual(row.reverseTarget,r.points.at(-1))
 assert(mesh&&!mesh.blocked&&!mesh.rejected&&!mesh.excluded&&Math.abs(mesh.length-row.link.metres)<.002,row.id+' ground export')
}
summary.links.bothEnds=all.links.filter(r=>r.walk.ok&&r.reverse.ok).length
summary.links.pavementMetres=+all.links.reduce((n,r)=>n+r.link.metres,0).toFixed(2)
summary.links.inferredGround=repairs.filter(r=>r.source.includes('待核')||r.source.includes('未核实')).length
summary.links.addedDry=repairs.filter(r=>r.id.startsWith('network:q5-path-')).length
const preferred=await json('../../src/roadRouterTowns')
for(const r of all.ui)assert.equal(r.id,preferred[r.district+'/'+r.town])
const groups=new Map()
for(const r of [...all.towns,...all.extra]){
 const k=r.district+'/'+r.town
 if(!groups.has(k))groups.set(k,[])
 groups.get(k).push(r)
}
assert.equal(groups.size,72)
for(const [k,rows] of groups){
 assert.equal(new Set(rows.map(r=>r.wayId)).size,4,k)
 assert(rows.filter(r=>r.walk.ok).length>=2,k)
}
summary.samples={count:288,passed:summary.towns.passed+summary.extra.passed,
 minReachablePerTown:Math.min(...[...groups.values()].map(rows=>rows.filter(r=>r.walk.ok).length))}
summary.network=(await json('coverage')).current
const {vertices,edges,samples,tree}=await json('connectivity')
summary.tree={vertices,edges,samples,tree}
console.log(JSON.stringify(summary,null,1))
await writeFile(new URL('./report.json',import.meta.url),JSON.stringify(summary,null,1)+'\n')
if(Object.values(summary).some(g=>g.failed?.length)||summary.network.failed)process.exitCode=1
