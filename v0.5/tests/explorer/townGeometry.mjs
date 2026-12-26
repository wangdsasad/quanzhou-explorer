// Reconcile every retained incremental model against the shared runtime map. No browser or port.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('.',import.meta.url))
const server=await createServer({root:dir+'../..',configFile:false,server:{host:'127.0.0.1',port:5195,strictPort:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
try{
 const {corridors,streetById}=await server.ssrLoadModule('/src/streets.ts')
 const {placesByTown}=await server.ssrLoadModule('/src/explorerTowns.ts')
 const {buildingDirectory,sceneData,streetPaint,polyLength,inside,reviewed,pavementStats}=await server.ssrLoadModule('/src/explorerScene.ts')
 const places=placesByTown(corridors),directory=buildingDirectory(corridors)
 const verified=JSON.parse(await readFile(dir+'../../src/roadRouterTowns.json','utf8'))
 const start=performance.now(),stats=pavementStats(),ready=performance.now()
 let total=0,shown=0,ms=0
 const rows=[],missing=[],bad=[],discrepancies=[],islands=[],coverage=[]
 const same=(a,b)=>a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<.001
 assert.equal(reviewed.size,556)
 assert.equal(places.rows.length,100)
 assert.equal(corridors.filter(c=>!c.id.startsWith('q5-')).length,4979)
 for(const t of places.rows){
  const {district,town,key,entryId,stage,x,z}=t,entry=streetById(entryId)
  assert.equal(entry.district,district)
  assert.equal(entry.town,town)
  assert.ok(!entry.island&&same([x,z],entry.entry))
  if(verified[key])assert.equal(entryId,verified[key])
  else missing.push(key)
  const row={district,town,stage,entryId,verified:t.verified,streets:t.streets,buildings:t.buildings,linked:0,wetOrMissing:0}
  rows.push(row)
  const inTown=new Set(t.buildingIds)
  for(const id of t.streetIds){
   const c=streetById(id)
   if(c.island)islands.push(id)
   const tick=performance.now()
   const length=polyLength(c.points),paint=streetPaint(id).reduce((n,r)=>n+polyLength(r),0)
   total+=length;shown+=paint;ms+=performance.now()-tick
   if(!paint||Math.abs(length-paint)>.1){coverage.push({key,id,length,paint});row.wetOrMissing++}
   if(!stage)continue
   for(const b of c.buildings){
    const info=sceneData.building(b.id),p=directory.get(b.id),link=info.link
    if(!info.present||!link||!p||!inTown.has(b.id)){bad.push({id:b.id,key,street:id});continue}
    if(!info.rings.some(r=>inside(r,...info.anchor))||!same(p.door,b.door)||!same(link.path.at(-1),b.roadPoint)||
       !same([p.x,p.z],info.anchor)||p.district!==district||p.town!==town||link.roadId!==c.roadId||
       link.streetId!==id||!same(link.path[0],p.door))discrepancies.push({id:b.id,key,street:id})
    row.linked++
   }
  }
 }
 const perf={total,shown,ms,indexMs:ready-start,stats};console.log(perf)
 const summary={...sceneData.summary(),perf,streetCount:corridors.length,verified:rows.filter(t=>t.verified).length,
   newLinks:rows.reduce((s,r)=>s+r.linked,0),missing,bad,discrepancies,islands,coverage}
 await writeFile(dir+'geometry-report.json',JSON.stringify({summary,rows},null,2))
 console.log('IDs, anchors and entrances',summary.streetCount,summary.newLinks,summary.verified,'pending',missing,
  'absent',bad.length,'mismatched',discrepancies.length,'highlight gaps',coverage.length,'islands',islands.length)
 assert.deepEqual(summary.missingGeometry,[])
 assert.deepEqual(summary.unmatchedLinks,[])
 assert.deepEqual(bad,[])
 assert.deepEqual(discrepancies,[])
 assert.equal(summary.linkCount,summary.newLinks+554+['base-lot:1542','base-lot:1543'].filter(id=>sceneData.links.has(id)).length)
 assert.deepEqual(coverage,[])
 if(process.argv.includes('--strict'))assert.deepEqual(missing,[])
}finally{await server.close()}
