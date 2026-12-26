import {withRework} from './shared.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
const read=async n=>JSON.parse((await readFile(new URL(n+'.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''))
const save=(n,x)=>writeFile(new URL(n+'.json',import.meta.url),JSON.stringify(x,null,1)+'\n')
const baseline=await read('../../../验收/主路返工/基线/remaining')
const groups=process.argv.filter(r=>/^1[1-4]$/.test(r))
const full=process.argv.includes('--full')
const label=groups.length?'test'+groups.join('-'):full?'all':'current'
const ids=process.env.IDS?.split(',')
await withRework(async({origin,pass,walk,router,graph,byId,region,load,src})=>{
 const {ferryRoutes,islandAt}=await load('roadRouterFerry')
 const {distance,mix}=await load('roadRouterGraph')
 const {roadLinks,buildingLinks}=await load('roadRouterData')
 const joined=new Set(roadLinks.slice(205).flatMap(r=>r.streetIds))
 const I=region.terrain.inspect,wet=[],rows=[]
 console.log('graph',graph.points.length,graph.edges.length,'links',roadLinks.length,'targets',joined.size)
 for(const f of ferryRoutes){
  assert.equal(islandAt(f.main),undefined)
  assert.equal(islandAt(f.island)?.id,f.id)
  let samples=0,blocked=0,length=0,first
  for(let i=1;i<f.water.length;i++){
   const a=f.water[i-1],b=f.water[i],d=distance(a,b),n=Math.ceil(d/.2)
   length+=d
   for(let j=0;j<=n;j++){
    const p=mix(a,b,j/n)
    if(!I.waterAt(...p)||region.floor(...p)!==null||pass(...p)){blocked++;first??=p}
    samples++
   }
  }
  const row={id:f.id,length,samples,blocked,first,main:f.main,island:f.island}
  wet.push(row);console.log('sea',JSON.stringify(row))
 }
 await save('sea',wet)
 const cache=new Map(),traces=[]
 function inspect(path){
  if(!path?.length)return {ok:false,reason:'empty path'}
  let metres=0,steps=0,prior
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],key=[...a,...b,prior].join()
   let row=cache.get(key)
   if(!row){
    row=walk([a,b],.31,.31,prior)
    if(!row.ok)return {...row,edge:[a,b]}
    cache.set(key,row)
   }
   metres+=row.metres;steps+=row.steps;prior=row.height
  }
  return {ok:true,metres,steps}
 }
 function check(id,from,to){
  const start=performance.now(),result=router.journey(from,to),ms=Math.round(performance.now()-start)
  const record={id,from,to,ms,ok:result.ok,reason:result.reason,metres:result.distance,steps:0,walks:[],ferries:[]}
  if(full)traces.push({id,from,to,...result})
  if(!result.ok)return record
  let path=result.path,position=from,total=0
  function verify(end){
   assert.deepEqual(path[0],position,id)
   assert.deepEqual(path.at(-1),end,id)
   const w=inspect(path)
   record.walks.push(w)
   if(!w.ok){record.ok=false;record.reason=w.reason}
   total+=w.metres;record.steps+=w.steps
  }
  for(const leg of result.ferries??[]){
   verify(leg.from)
   const f=ferryRoutes.find(r=>r.id===leg.id)
   assert.deepEqual(leg.water,leg.reverse?[...f.water].reverse():f.water)
   assert.deepEqual(leg.from,leg.reverse?f.island:f.main)
   assert.deepEqual(leg.to,leg.reverse?f.main:f.island)
   record.ferries.push({id:leg.id,reverse:leg.reverse,metres:leg.distance})
   if(wet.find(r=>r.id===leg.id).blocked)record.ok=false
   total+=leg.distance;position=leg.to;path=leg.after
  }
  verify(to)
  if(record.ok)assert(Math.abs(total-result.distance)<1e-5)
  return record
 }
 if(full&&process.argv.includes('--audit')){
  const grade=[]
  const affected=['db571c290dd916d2','72f4f50727a29968','c6e255a1fd159963','ac389caf1ec6c598',
   'f700c79c52e08425','937bf96382c52b68','0154bd0dee77005f','df7cfec293f026e3','0b999a9a8550ab7a']
  for(const suffix of affected){
   const id='q5-c-'+suffix,c=byId.get(id)
   const r=check(id,origin,c.entry)
   r.return=check(id,c.entry,origin)
   r.ok&&=r.return.ok
   if(!r.ok)process.exitCode=1
   grade.push(r)
  }
  const door=buildingLinks.find(r=>r.id==='q5-i-292c048ddb71c742')
  const row=check(door.id,origin,door.path[0])
  row.return=check(door.id,door.path[0],origin)
  row.approach=walk(door.path,.31,.2)
  row.fromStreet=walk([...door.path].reverse(),.31,.2)
  row.ok&&=row.return.ok&&row.approach.ok&&row.fromStreet.ok
  if(!row.ok)process.exitCode=1
  grade.push(row)
  await save('grade',grade)
  await writeFile(new URL('grade-paths.json.gz',import.meta.url),gzipSync(JSON.stringify(traces.splice(0)),{level:3}))
 }
 const targets=baseline.filter(r=>ids?ids.some(t=>r.id.endsWith(t)):full||joined.has(r.id))
 const priority=r=>r.id.endsWith('603887f9e5752b93')?5:r.id.endsWith('00dafa4c3653ff9e')?4:islandAt(r.entry)?3:
   roadLinks.some(l=>l.separated&&l.id.startsWith('network:rw11-')&&l.streetIds.includes(r.id))?2:1
 targets.sort((a,b)=>priority(b)-priority(a))
 for(const r of targets){
  const c=byId.get(r.id)
  assert.deepEqual(c.entry,r.entry)
  const row=check(r.id,origin,c.entry)
  if(islandAt(c.entry)){
   row.return=check(r.id,c.entry,origin)
   row.walkOnly=router.route(origin,c.entry).ok
   row.ok&&=row.return.ok&&!row.walkOnly&&row.ferries.length===1
  }
  rows.push(row)
  if(!row.ok||row.ferries.length)console.log('result',JSON.stringify(row))
  if(rows.length%10===0||rows.length===5||full&&rows.length<=2){
   console.log('progress',rows.length,rows.filter(r=>r.ok).length)
   await save(label+'-partial',rows)
  }
 }
 const across=check('transfer',byId.get(ferryRoutes[0].streetIds[0]).entry,byId.get(ferryRoutes[1].streetIds[0]).entry)
 console.log('transfer',across.ok,across.ferries.length)
 await save('transfer',across)
 for(const door of await read('../doors13')){
  if(!full&&!buildingLinks.some(r=>r.id===door.id))continue
  const row=check(door.id,origin,door.path[0])
  row.return=check(door.id,door.path[0],origin)
  row.approach=walk(door.path)
  row.ok&&=row.return.ok&&row.approach.ok&&buildingLinks.some(r=>r.id===door.id)
  rows.push(row)
 }
 const failures=rows.filter(r=>!r.ok)
 await save(label,rows)
 if(full)await writeFile(new URL('paths.json.gz',import.meta.url),gzipSync(JSON.stringify(traces),{level:3}))
 console.log('tested',rows.length,'failed',failures.length,failures.map(r=>r.id).slice(0,15))
 if(failures.length||!across.ok)process.exitCode=1
 if(process.argv.includes('--audit')){
  const {audit}=await import('./audit.mjs')
  await audit({src,origin,pass,walk,router,graph,byId,region,load,save,read,check,roadLinks,buildingLinks})
 }
},{groups})

