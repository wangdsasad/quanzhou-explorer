// Preview only the actual inferred crossing slabs. Never inject a straight
// chord, a bridge tag or a water mask into the production scene.
import {loadScene,local,json} from './sceneSource.mjs'
import {traceSlabs,checkSpans} from './slabTrace.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const scene=await loadScene()
const groups=new Map(),roads=[]
for(const cell of scene.I.cells.values())for(const slab of cell.rd){
  if(!(slab[6]>=2))continue
  const id='base:'+(slab.roadId-scene.area.roads.length)
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(slab)
}
for(const [id,list] of groups)traceSlabs(list,(path,width,mode)=>{
  roads.push({id,points:path.map(p=>p.map(x=>Math.round(x*1000)/1000)),mode,width})
})
const spans=scene.world.inferredCrossings,verified=checkSpans(roads,spans)
const extra=spans.filter(s=>s.id.startsWith('inferred5:'))
const failures=[]
let samples=0
for(const s of spans){
  for(let i=1;i<s.points.length;i++){
    const [x,z]=s.points[i-1],[u,v]=s.points[i],n=Math.ceil(Math.hypot(x-u,z-v)/.1)
    for(let k=0;k<=n;k++){
      const a=x+(u-x)*k/n,b=z+(v-z)*k/n
      samples++
      if(scene.region.floor(a,b)===null||scene.walls.obstructed(a,b,0,.65))failures.push({id:s.id,a,b})
    }
  }
}
const cuts=await json('expansion/world/waterCuts5.json')
for(const cut of cuts)for(const c of cut.parts)for(const span of extra.filter(s=>s.roadId===cut.roadId))for(const p of span.parts){
  if(c.index===p.index)assert.ok(Math.min(c.end,p.end)-Math.max(c.start,p.start)<.00001,'Overlapping cut '+span.id)
}
const summary={verified:verified.length,added:extra.length,remainingCuts:cuts.reduce((n,r)=>n+r.parts.length,0),
  bends:extra.filter(s=>s.points.length>2).map(s=>s.id),maxError:Math.max(...verified.map(r=>r.maxError)),samples,failures:failures.length}
console.log(summary)
await writeFile(local('tests/flight/span-check.json'),JSON.stringify({summary,verified,failures},null,1)+'\n')
assert.equal(summary.added,17)
assert.equal(summary.verified,49)
assert.equal(failures.length,0)
