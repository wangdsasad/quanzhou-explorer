import {withRework} from '../14/shared.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const local=f=>new URL(f,import.meta.url)
const read=async f=>JSON.parse(await readFile(local(f),'utf8'))
const save=async (f,data)=>writeFile(local(f),JSON.stringify(data,null,1)+'\n')
const candidates=await read('draft13.json')
const doors=await read('../doors13.json')
const targets=(await read('../../../验收/主路返工/基线/remaining.json')).filter(r=>/附近缺少|尚无通过/.test(r.reason))
assert.equal(targets.length,57)
const production=process.argv.includes('--production')
const quick=process.argv.includes('--quick')
const stagedDeck=(await read('../layers13.json')).map(row=>{
 const [p,q]=row.points
 const at=d=>p.map((v,i)=>v+(q[i]-v)*d/row.end)
 return {...row,deck:[p,at(row.ramp),at(row.end-row.ramp),q],heights:[0,row.rise,row.rise,0]}
})
const liveDeck=await read('../../../expansion/world/layers5.json')
const add=production?[]:stagedDeck.filter(l=>!liveDeck.some(j=>l.id===j.id))
const transform=(s,id)=>{
 if(add.length&&id.endsWith('/expansion/world/layers5.ts')){
  assert(s.includes('JSON.parse(raw)'))
  return s.replace('JSON.parse(raw)','JSON.parse(raw).concat('+JSON.stringify(add)+')')
 }
}
const report={street:[],link:[],doors:[]}
report.stagedDeck=add.length
if(production){
 const published=(await read('../../../src/roadRouterLinks.json')).filter(l=>l.id.startsWith('network:rw13-'))
 assert.deepEqual(published,candidates)
 assert.deepEqual(await read('../links13.json'),candidates)
 assert.deepEqual(await read('../../../expansion/world/arcade13.json'),await read('arcade13.json'))
 assert.equal(liveDeck.filter(l=>l.id.startsWith('network:rw13-')).length,1)
}
report.production=production
report.hashes={}
for(const f of ['../links13.json','../layers13.json','../doors13.json','../../../src/roadRouterLinks.json','../../../expansion/world/arcade13.json','../../../expansion/world/layers5.json']){
 report.hashes[f]=createHash('sha256').update(await readFile(local(f))).digest('hex')
}
await withRework(async({router,walk,region,walls,origin,byId,pass})=>{
 assert.deepEqual(origin,[16.7,8.06])
 function traces(path,r=.65,step=.16){
  const a=walk(path,r,step)
  if(!a.ok)return a
  let wet=0,first
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(u-x,v-z)/step)
   for(let j=0;j<=n;j++){
    const p=[x+(u-x)*j/n,z+(v-z)*j/n]
    if(region.terrain.inspect.waterAt(...p)||region.floor(...p)!==0){wet++;first??=p}
   }
  }
  if(wet)return {...a,ok:false,wet,at:first,reason:'water or uneven floor'}
  return a
 }
 function trip(to,extra=[]){
  const journey=router.route(origin,to)
  if(!journey.ok)return {ok:false,reason:journey.reason}
  const path=[...journey.path,...extra]
  assert.deepEqual(path.at(0),origin)
  assert.deepEqual(path.at(-1),extra.at(-1)??to)
  const status=walk(path,.31,.31)
  return {...status,vertices:path.length,sha256:createHash('sha256').update(JSON.stringify(path)).digest('hex')}
 }
 for(const row of candidates){
  const check=row.separated?walk(row.points,.65,.08):traces(row.points,.65,.12)
  if(row.separated){
   const [a,b]=row.points
   let max=0,wet=0
   for(let k=0;k<=250;k++){
    const p=a.map((v,i)=>v+(b[i]-v)*k/250)
    const h=region.floor(...p)
    max=Math.max(max,h)
    if(region.terrain.inspect.waterAt(...p)){assert(h>0);wet++}
   }
   assert(wet>0&&Math.abs(max-.48)<1e-6)
   Object.assign(check,{wet,max})
  }
  report.link.push({id:row.id,...check})
  if(!check.ok)console.log('failed link',row.id,check)
 }
 for(const row of doors){
  const check=traces(row.path,.65,.05)
  const toRoad=trip(row.path.at(-1),row.path.slice(0,-1).reverse())
  const front=trip(row.path[0])
  const [x,z]=row.path[0]
  const overhead=walls.obstructed(x,z,3.2,.01)
  const returnTrip=router.route(row.path[0],origin)
  const reverse=walk(returnTrip.path)
  report.doors.push({id:row.id,check,toRoad,front,reverse,overhead})
  console.log(row.id,check,toRoad,front,overhead)
 }
 for(const r of targets){
  if(quick&&![25,119,143,264,591,595,590].includes(r.branch))continue
  const entry=byId.get(r.id).entry
  assert.deepEqual(entry,r.entry)
  const tripResult=trip(entry)
  const rev=router.route(entry,origin)
  const reverse=rev.ok?walk(rev.path,.31,.31):{ok:false,reason:rev.reason}
  const ok=tripResult.ok&&reverse.ok
  report.street.push({id:r.id,town:r.town,entry,branch:r.branch,trip:tripResult,reverse,ok})
  console.log(report.street.length,r.id,r.town,ok,ok?Math.round(tripResult.metres):tripResult.reason,reverse.ok)
  if(report.street.length%10===0)await save('partial13.json',report)
 }
 const summary={links:report.link.length,failedLinks:report.link.filter(r=>!r.ok).length,
  doors:report.doors.filter(d=>d.check.ok&&d.toRoad.ok&&d.front.ok&&d.reverse.ok&&d.overhead).length,
  targets:report.street.length,passed:report.street.filter(r=>r.ok).length}
 console.log(summary)
 await save(quick?'quick13.json':production?'formal13.json':'checked13.json',{summary,...report})
 if(process.argv.includes('--strict'))assert(summary.failedLinks===0&&summary.passed===57&&summary.doors===2)
},{port:5193,links:production?[]:candidates,transform})
