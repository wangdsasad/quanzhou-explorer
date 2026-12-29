// Raycast the uploaded mesh at the original coordinates, independently of
// the Python lattice. Exact reverse duplicates share a measurement, never
// a success inferred merely from another line on the same bridge.
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

function inspect(lines){
 const q=window.quanzhou,t=q.terrain
 return lines.map(row=>{
  const [[x0,z0],,[x1,z1]]=row.pts
  const points=row.after.map((model,j)=>{
   const x=x0+(x1-x0)*j/20,z=z0+(z1-z0)*j/20
   const expected=t.waterAt(x,z)-.016,hits=q.inspectGround(x,z)
   const wet=hits.filter(h=>h.flags.waterBody)
   const water=wet.sort((a,b)=>b.y-a.y)[0]
   const cover=hits.filter(h=>h.flags.groundCover||h.kind==='grass')
   const roads=hits.filter(h=>h.kind==='road'||h.link||h.flags.layerId)
   const error=water?Math.abs(water.y-expected):null
   return {x,z,water:water?.y??null,wetLayers:wet.length,model:model-.016,expected,error,terrain:t.at(x,z),floor:q.floorAt(x,z),
    roads:roads.map(h=>[h.kind,h.y,h.flags.layerId??null]),cover:cover.length,
    above:cover.filter(h=>h.y>expected-.001).map(h=>[h.kind,h.color,h.y])}
  })
  return {id:row.id,points}
 })
}

export async function inspectSections(page,source,out){
 const probes=JSON.parse(await readFile(source,'utf8'))
 assert.equal(probes.length,896,'Expected the complete original and dense review')
 assert.equal(new Set(probes.map(p=>p.id)).size,probes.length)
 assert.equal(probes.filter(p=>/^R\d+$/.test(p.id)).length,89)
 assert.equal(probes.filter(p=>/^N\d+$/.test(p.id)).length,28)
 const seen=new Map(),groups=new Map(),links=[]
 for(const p of probes){
  assert.ok(p.after.length===21&&p.before.length===21&&p.minBank>0,p.id)
  const values=[p.pts[0],p.pts[2]].map(pair=>pair.map(x=>x.toFixed(6)).join(','))
  const key=values.slice().sort().join('|')
  const old=seen.get(key)
  const reverse=old&&values[0]!==old.first
  if(old){
   assert.ok(p.before.every((v,i)=>Math.abs(v-old.line.before[reverse?20-i:i])<.00001))
   assert.ok(p.after.every((v,i)=>Math.abs(v-old.line.after[reverse?20-i:i])<.00001))
   links.push({id:p.id,measured:old.line.id,reverse})
   continue
  }
  seen.set(key,{line:p,first:values[0]})
  const cell=p.pts[1].map(v=>Math.floor(v/120)).join(',')
  if(!groups.has(cell))groups.set(cell,[])
  groups.get(cell).push(p)
 }
 assert.equal(seen.size,884)
 assert.equal(links.length,12)
 const results=[],failures=[],returns=[]
 let checked=0
 async function visit(group){
  const [x,z]=group[0].pts[1]
  assert.ok(await page.evaluate(([x,z])=>quanzhou.terrain.viewSite(x,z,82,54),[x,z]))
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
  return page.evaluate(inspect,group)
 }
 for(const group of groups.values()){
  const records=await visit(group)
  for(const [index,r] of records.entries()){
   const source=group[index]
   assert.equal(r.id,source.id)
   const data=r.points,ys=data.map(p=>p.water)
   const missing=data.filter(p=>p.water==null).length
   const spread=missing?null:Math.max(...ys)-Math.min(...ys)
   const occluded=data.filter(p=>p.above.length).length
   const meshError=Math.max(...data.map(p=>p.error??0))
   const fieldError=Math.max(...data.map(p=>Math.abs(p.expected-p.model)))
   const predicted=source.hits.filter(road=>road.kind==='明示桥梁')
   const deckStations=[...new Set(predicted.flatMap(road=>road.stations))]
   const gaps=deckStations.map(j=>{
    const deck=data[j]?.roads.filter(h=>h[0]==='road')
    return deck?.length?Math.min(...deck.map(h=>h[1]))-data[j].water:null
   })
   const summary={id:r.id,spread,missing,occluded,meshError,fieldError,
    deckStations,deckGaps:gaps,
    underRoad:data.filter(p=>p.roads.length).length,
    underCover:data.filter(p=>p.cover).length}
   if(data.length!==21||missing||occluded||!(spread<=1)||!(meshError<.002)||!(fieldError<.002)||
      gaps.some(g=>!(g>0)))failures.push(summary)
   results.push({...summary,points:data})
  }
  if(++checked%10===0)console.log('water mesh',checked,'/',groups.size,results.length,'lines',failures.length,'failures')
 }
 // Force eviction and re-entry across distant catchments. A freed metre mesh
 // must reappear on its original plane, with the same terrain-cover order.
 for(const id of ['R01','N01','R05','N02','R01']){
  const row=probes.find(p=>p.id===id)
  const [again]=await visit([row])
  const original=results.find(r=>r.id===id)
  assert.equal(again.points.length,21)
  const delta=again.points.map((p,i)=>Math.abs(p.water-original.points[i].water))
  const maxDelta=Math.max(...delta)
  returns.push({id,maxDelta,count:delta.length})
  if(!(maxDelta<.002)||again.points.some(p=>p.water==null||p.above.length||p.error>=.002))
   failures.push({id,returnVisit:true,maxDelta})
 }
 const gaps=results.flatMap(r=>r.deckGaps)
 assert.equal(gaps.length,25,'Missing marked bridge coverage')
 const summary={records:probes.length,measured:results.length,stationCount:results.length*21,duplicates:links.length,
  markedBridgeHits:gaps.length,minMarkedGap:Math.min(...gaps),
  maxSpread:Math.max(...results.map(p=>p.spread)),maxMeshError:Math.max(...results.map(p=>p.meshError)),
  maxFieldError:Math.max(...results.map(p=>p.fieldError)),missing:results.reduce((n,p)=>n+p.missing,0),
  occluded:results.reduce((n,p)=>n+p.occluded,0),roadHits:results.reduce((n,p)=>n+p.underRoad,0),
  covers:results.reduce((n,p)=>n+p.underCover,0)}
 console.log('section rays',summary,failures.slice(0,4))
 await writeFile(join(out,'新测线实景.json'),JSON.stringify({summary,failures,links,returns,results}))
 assert.equal(results.length+links.length,probes.length)
 assert.deepEqual(failures,[])
 return summary
}

