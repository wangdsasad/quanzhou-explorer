import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'

// One preloaded scene for all groups. Do not reset the router or replace assets
// between cases. On a streamed production world none of these caches are shared.
export async function audit({src,origin,pass,walk,router,graph,byId,region,load,save,read,check,roadLinks,buildingLinks}){
 const summaries={}
 const report=async(name,rows)=>{
  const failed=rows.filter(r=>!r.ok).map(r=>r.id)
  summaries[name]={checked:rows.length,passed:rows.length-failed.length,failed}
  console.log('audit',name,rows.length,'failed',failed.length,failed.slice(0,8))
  if(failed.length)process.exitCode=1
  await save(name,rows)
  await save('audit',summaries)
 }
 const {distance,mix}=await load('roadRouterGraph')
 const {rows}= (await load('explorerTowns')).placesByTown(src.corridors)
 const expected=await read('../../../验收/主路返工/基线/roadRouterTowns')
 const ui=[]
 for(const t of rows){
  const c=byId.get(t.entryId)
  assert.equal(t.entryId,expected[t.district+'/'+t.town])
  assert.deepEqual(c.entry,[t.x,t.z])
  ui.push(check(t.entryId,origin,c.entry))
 }
 assert.equal(ui.length,100)
 await report('ui',ui)
 const approaches=[],I=region.terrain.inspect
 const raw=await read('../../../验收/主路返工/基线/roadRouterLinks')
 assert.equal(raw.length,205)
 for(const [i,r] of roadLinks.entries()){
  if(i<205){
   assert.equal(raw[i].id,r.id)
   assert.deepEqual(raw[i].points[0],r.points[0])
   assert.deepEqual(raw[i].points.at(-1),r.points.at(-1))
   if(!r.id.endsWith('d0a1927b6e842540'))assert.deepEqual(raw[i],r)
  }
  const local=walk(r.points,.65,.1),reverse=walk([...r.points].reverse(),.65,.1)
  let wet=0
  if(!r.separated)for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],n=Math.ceil(distance(a,b)/.2)
   for(let j=0;j<=n;j++)if(I.waterAt(...mix(a,b,j/n)))wet++
  }
  approaches.push({id:r.id,ok:local.ok&&reverse.ok&&!wet,separated:!!r.separated,wet,local,reverse})
 }
 await report('links',approaches)
 const crossings=await read('../../../expansion/world/waterCrossings')
 assert.equal(crossings.length,49)
 await report('water',crossings.map(r=>({id:r.id,...walk(r.points,.65,.1)})))
 const buildings=[]
 for(const r of buildingLinks){
  const result=walk(r.path,.31,.2)
  buildings.push({id:r.id,...result})
 }
 const bad=buildings.filter(r=>!r.ok)
 summaries.buildings={checked:buildings.length,passed:buildings.length-bad.length,failed:bad.map(r=>r.id)}
 if(bad.length||buildingLinks.length!==37087)process.exitCode=1
 await writeFile(new URL('buildings.json.gz',import.meta.url),gzipSync(JSON.stringify(buildings),{level:3}))
 await save('audit',summaries)
 console.log('building links',buildingLinks.length,'blocked',bad.length)
 const old=await read('../../../验收/主路返工/基线/physicalPaths')
 const all=await read('../../../验收/主路返工/基线/remaining')
 const prior=new Set(all.map(r=>r.id))
 const {points,edges,adj,nearby}=graph
 const lengths=new Float64Array(points.length).fill(-1),heights=new Float64Array(points.length)
 const queue=[]
 let total=0
 for(const {edge,p,d} of nearby(origin,4)){
  const entry=walk([origin,p])
  if(edge.deck||!entry.ok)continue
  for(const n of [edge.a,edge.b]){
   if(lengths[n]>=0)continue
   const result=walk([p,points[n]],.31,.31,entry.height)
   if(!result.ok)continue
   lengths[n]=d+result.metres;heights[n]=result.height;queue.push(n)
  }
 }
 for(let k=0;k<queue.length;k++){
  const i=queue[k]
  for(const index of adj[i]){
   const e=edges[index],j=e.a+e.b-i
   if(lengths[j]>=0)continue
   const r=walk([points[i],points[j]],.31,.31,heights[i])
   total+=r.steps
   if(!r.ok)continue
   heights[j]=r.height;lengths[j]=lengths[i]+r.metres;queue.push(j)
  }
  if(k%50000===0)console.log('tree',k,total)
 }
 const verified=[],more=[]
 for(const r of src.corridors){
  const candidates=nearby(r.entry,4)
  let ok=false
  outer:for(const {edge,p,d} of candidates){
   if(!!edge.deck!==!!candidates[0].edge.deck)continue
   for(const n of [edge.a,edge.b]){
    if(lengths[n]<0)continue
    const landing=walk([points[n],p,r.entry],.31,.31,heights[n])
    if(!landing.ok)continue
    ok=true
    verified.push([r.id,Math.round(lengths[n]+landing.metres)])
    break outer
   }
  }
  if(!ok)more.push(check(r.id,origin,r.entry))
 }
 await save('physicalPaths',verified)
 await report('fallback',more)
 const success=new Set([...verified.map(r=>r[0]),...more.filter(r=>r.ok).map(r=>r.id)])
 const removed=old.filter(([id])=>!success.has(id))
 summaries.network={total:src.corridors.length,passed:success.size,tree:verified.length,vertices:points.length,edges:edges.length,steps:total,
  failed:src.corridors.filter(r=>!success.has(r.id)).map(r=>r.id),
  previous:src.corridors.filter(r=>!prior.has(r.id)&&success.has(r.id)).length,returned:all.filter(r=>success.has(r.id)).length,removed}
 await save('audit',summaries)
 assert.equal(success.size,16012)
 assert.equal(removed.length,0)
 console.log('network',summaries.network)
}
