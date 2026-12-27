// Compare the same directed trips first, then measure all stops in batch 11.
import assert from 'node:assert/strict'
import {batch10Network,lines} from '../src/transit/routes.ts'
import {batch11Lines} from '../src/transit/batch11.ts'
import {trips} from '../src/transit/planner.ts'
import {villageStops} from '../src/transit/villageStops.ts'
import {boardingCounts} from './boarding-counts.mjs'

const previous=batch10Network
const current=lines.slice(0,previous.length+batch11Lines.length)
const names=routes=>[...new Set(routes.flatMap(r=>r.stops))]
const before=names(previous),after=names(current)
assert.deepEqual([previous.length,current.length,before.length,after.length],[194,201,804,807])
const original=new Set(before)
assert.deepEqual(after.filter(n=>!original.has(n)).sort(),['山西埔边','东田街中','东田美洋小学'].sort())
for(const [i,l] of previous.entries()){
 assert.equal(current[i].id,l.id)
 assert.deepEqual(current[i].stops.filter(n=>original.has(n)),l.stops,l.id)
}
const villages=['西坑村','格头村','雪峰村']
for(const line of batch11Lines){
 assert.ok(line.stops.includes('南安客运中心站'))
 if(line.service==='游戏快线')assert.ok(!line.stops.some(n=>villageStops.has(n)))
}
const at=new Map(after.map((n,i)=>[n,i]))
const old=boardingCounts(previous,at),now=boardingCounts(current,at)
const baseline=[],comparable=[],full=[],formerlyFour=[],reduction=[]
const count=(list,n)=>list[n]=(list[n]??0)+1
const total=list=>list.reduce((s,v)=>s+v,0)
const remaining=[]
for(const [from,i] of at){
 const a=old(i),b=now(i),local=[],prior=[]
 let better=0
 for(const [to,j] of at){
  if(i===j)continue
  const k=b[j]-1
  assert.ok(k>=0&&k<=3,from+' → '+to)
  count(local,k);count(full,k)
  if(!original.has(from)||!original.has(to))continue
  const was=a[j]-1
  assert.ok(was>=k,'Worse '+from+' → '+to)
  if(was>k)better++
  count(prior,was);count(baseline,was);count(comparable,k);count(reduction,was-k)
  if(was===4)count(formerlyFour,k)
 }
 if(local[3])remaining.push([from,local[3]])
 if(villages.includes(from)){
  assert.deepEqual(prior,[4,12,93,378,316])
  assert.equal(local.length,3)
  assert.equal(better,790)
  for(const to of after)if(to!==from){
   assert.equal(trips(from,to)[0].length,b[at.get(to)])
   assert.equal(trips(to,from)[0].length,b[at.get(to)])
  }
  console.log(from,'直达及换乘分布',prior,'→',local,'少换车的原有目的地',better)
 }
}
assert.deepEqual(baseline,[12114,84228,311332,224552,13386])
assert.equal(total(formerlyFour),13386)
assert.equal(total(full),807*806)
assert.ok(now(at.get('南安客运中心站')).every(n=>n>=0&&n<=2))
for(const [title,h] of [['第十批',baseline],['第十一批，同804站',comparable],['第十一批，含新增站',full]]){
 const mean=h.reduce((sum,n,i)=>sum+n*i,0)/total(h)
 console.log(title,total(h),h,'平均换乘',mean.toFixed(5))
}
console.log('原4次现分布',formerlyFour,'少换车',total(reduction)-reduction[0],'按减少次数',reduction)
console.log('仍需换乘3次的目的地数',remaining.sort((a,b)=>b[1]-a[1]).slice(0,5))
