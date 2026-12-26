import {withRework} from '../14/shared.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file=k=>new URL(k+'.json',import.meta.url)
const read=async k=>JSON.parse((await readFile(file(k),'utf8')).replace(/^\uFEFF/,''))
const sha=async k=>createHash('sha256').update(await readFile(file(k))).digest('hex')
const save=async (k,v)=>writeFile(file(k),JSON.stringify(v,null,1))
const links=await read('../links11'),fixed=(await read('../../../验收/主路返工/基线/remaining')).filter(r=>r.reason==='最近候选穿越受限道路')
const official=await read('../../../src/roadRouterLinks')
const levels=await read('../../../expansion/world/layers5')
const live=official.filter(a=>a.id.startsWith('network:rw11-'))
assert.equal(live.length,55)
for(const a of links){const b=live.find(r=>r.id===a.id);assert.deepEqual(a.points,b.points);assert.deepEqual(a.streetIds,b.streetIds)}
const fingerprints=Object.fromEntries(await Promise.all(['../../../src/roadRouterLinks','../../../expansion/world/layers5','../../../验收/主路返工/基线/remaining'].map(async k=>[k,await sha(k)])))
await withRework(async({walk,router,origin,byId,pass,region,load})=>{
 const segments=new Map(),results=[],local=[]
 const layers=await load('../expansion/world/layers5')
 for(const link of live){
  const level=levels.find(r=>r.id===link.id)
  const forward=walk(link.points,.65,.2,0),reverse=walk([...link.points].reverse(),.65,.2,0)
  let top=0,largestStep=0,h=0,n=0
  for(let i=1;i<link.points.length;i++){
   const [x,z]=link.points[i-1],[u,v]=link.points[i],count=Math.ceil(Math.hypot(u-x,v-z)/.2)
   for(let j=0;j<=count;j++){
    const a=x+(u-x)*j/count,b=z+(v-z)*j/count
    const y=layers.layerFloor(a,b,h)??region.floor(a,b)
    if(region.terrain.inspect.waterAt(a,b)||!pass(a,b,.65)||y===null)throw Error('wet or obstructed '+link.id)
    largestStep=Math.max(largestStep,Math.abs(y-h));top=Math.max(top,y);h=y;n++
   }
  }
  const ok=forward.ok&&reverse.ok&&largestStep<=.54&&Math.abs(top-(level?5.8:0))<.001&&Math.abs(h)<.001
  if(!ok)console.log('local fault',link.id,forward,reverse,top,h)
  local.push({id:link.id,ok,forward,reverse,peakY:top,maxStep:largestStep,samples:n})
 }
 await save('livePhysical',local)
 console.log('local',local.length,local.filter(r=>r.ok).length)
 for(const r of fixed){
  assert.deepEqual(r.entry,byId.get(r.id).entry)
  const plan=router.route([16.7,8.06],r.entry)
  let ok=plan.ok,steps=0,metres=0,previous=0,fault
  if(ok){
   assert.deepEqual(plan.path[0],[16.7,8.06])
   assert.deepEqual(plan.path.at(-1),r.entry)
   for(let j=1;j<plan.path.length;j++){
    const p=plan.path[j-1],q=plan.path[j],key=[...p,...q,previous].join(',')
    let cert=segments.get(key)
    if(!cert){cert=walk([p,q],.31,.4,previous);segments.set(key,cert)}
    if(!cert.ok){ok=false;fault=cert;break}
    previous=cert.height;metres+=cert.metres;steps+=cert.steps-1
   }
  }
  if(!ok)console.log('failed',r.id,plan.reason,fault)
  results.push({id:r.id,branch:r.branch,entry:r.entry,link:links.find(a=>a.streetIds.includes(r.id)).id,ok,planned:plan.ok,reason:plan.reason,fault,metres,steps})
  if(results.length%25===0)console.log('verified',results.length)
 }
 const report={fingerprints,origin:[16.7,8.06],radius:.31,interval:.4,sharedDirectedSegments:segments.size,passed:results.filter(a=>a.ok).length,results}
 console.log('official',report.passed,'/',fixed.length)
 await save('liveRoutes',report)
 if(report.passed!==149||local.some(a=>!a.ok))process.exitCode=1
},{port:5191})
