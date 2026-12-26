import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
const json=async n=>JSON.parse(await readFile(new URL(n+'.json',import.meta.url),'utf8'))
const save=async(n,data)=>writeFile(new URL(n+'.json',import.meta.url),JSON.stringify(data,null,1)+'\n')
const islands=new Set((await json('coastline')).map(r=>r.id))
const water=await json('affectedWater')
const info=new Map((await json('isolation')).map(r=>[r.g,r]))
const group=new Map((await json('targetGroups')).flatMap(g=>g.targets.map(id=>[id,g.g])))
async function combine(base=''){
 const {gaps,eligible,corridors,q5}=await json(base+'connectivity')
 const tree=await json(base+'physicalPaths')
 assert.equal(tree.length,eligible)
 assert.equal(tree.filter(([id])=>id.startsWith('q5-')).length,q5)
 const known=new Map(tree),remaining=new Map(gaps.map(g=>[g.id,g]))
 const records=[...await json(base+'detached'),...await json(base+'residual')]
 assert.equal(records.length,remaining.size)
 const missing=[]
 for(const r of records){
  const g=remaining.get(r.id)
  assert(g&&!known.has(r.id),r.id)
  assert.deepEqual(r.target,g.entry,r.id)
  remaining.delete(r.id)
  if(r.walk.ok){known.set(r.id,r.walk.metres);continue}
  const branch=group.get(r.id),candidate=info.get(branch)
  const waterCut=water.find(s=>s.targets.includes(r.id))
  const reason=r.walk.at?'步行复测阻断':islands.has(r.id)?'闭合海岸线内的离岛':
   waterCut?.kind==='lake'?'独立湖面未接':waterCut?.kind==='ditch'?'渡槽下层待核':waterCut?.kind==='canal'?'渠段待核':
   candidate?.wet?'最近候选穿水':candidate?.restricted?'最近候选穿越受限道路':
   candidate?.d>100?'附近缺少已核实的短连接':'尚无通过实走的连续路线'
  missing.push({...g,reason,walk:r.walk,branch,nearestCandidate:candidate?.d})
 }
 assert.equal(remaining.size,0)
 assert.equal(known.size+missing.length,corridors)
 assert.equal(corridors,16012)
 assert.equal([...known.keys(),...missing.map(r=>r.id)].filter(id=>id.startsWith('q5-')).length,11033)
 const fresh=missing.filter(r=>r.id.startsWith('q5-')).length
 const reasons={}
 for(const r of missing)reasons[r.reason]=(reasons[r.reason]??0)+1
 const summary={all:corridors,passed:known.size,tree:tree.length,byRouter:known.size-tree.length,
  unknown:remaining.size,failed:missing.length,extended:{all:11033,passed:11033-fresh,failed:fresh},
  retained:{all:4979,passed:4979-missing.length+fresh,failed:missing.length-fresh},reasons}
 return {summary,known,missing}
}
const first=await combine('first/'),current=await combine()
const recovered=first.missing.filter(r=>current.known.has(r.id)).map(r=>r.id)
const regressed=current.missing.filter(r=>first.known.has(r.id)).map(r=>r.id)
const wet=water.map(g=>({...g,unreachable:g.targets.filter(id=>!current.known.has(id))}))
const coverage={first:first.summary,current:current.summary,recovered,regressed,wet}
await save('coverage',coverage)
await save('remaining',current.missing)
console.log(JSON.stringify(current.summary),'recovered',recovered.length,'regressed',regressed)
if(regressed.length)process.exitCode=1

