// Run from v0.5 with npm run check:express. Count ordered trips, excluding self.
// All stops on a service are mutually reachable with one boarding, including
// one-way loops (ride past the origin). Never merge gates or nearby stops.
import {boardingCounts} from './boarding-counts.mjs'
import {trips} from '../src/transit/planner.ts'
import {readFileSync} from 'node:fs'
import {stationSites} from '../src/transit/stationSites.ts'
import assert from 'node:assert/strict'
import {batch10Network as lines, matchesLine} from '../src/transit/routes.ts'
import {batch10Lines} from '../src/transit/batch10.ts'
import {villageStops} from '../src/transit/villageStops.ts'

const previous=lines.slice(0,176)
const current=lines.slice(0,176+batch10Lines.length)
assert.deepEqual(current.slice(previous.length),batch10Lines)
const names=services=>[...new Set(services.flatMap(l=>l.stops))]
const before=names(previous),after=names(current)
assert.equal(before.length,800)
assert.equal(after.length,804)
assert.equal(batch10Lines.length,18)
assert.equal(batch10Lines.filter(l=>matchesLine(l,'快线')).length,8)
assert.equal(batch10Lines.filter(l=>matchesLine(l,'客运')).length,5)
for(const line of batch10Lines){
 assert.ok(matchesLine(line,'跨区'))
 assert.deepEqual(line.towards,[line.stops.at(-1),line.stops[0]])
 for(const name of line.stops)assert.ok(!villageStops.has(name),line.id+' '+name)
}
const at=new Map(after.map((n,i)=>[n,i]))
const old=boardingCounts(previous,at),now=boardingCounts(current,at)
// For a geographic comparison use only areas with explicit district-level
// polygons. Omit a stop if even one of its platforms is outside or disputed.
const districts=JSON.parse(readFileSync('expansion/region5/base.json','utf8')).boundaries.filter(b=>b.district===b.name)
function inside([x,z],ring){
 let hit=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
 }
 return hit
}
const areas=before.map(name=>{
 const sites=stationSites[name]
 const labels=new Set()
 for(const [x,z,h,d] of sites){
  const curb=[x-Math.sin(h)*d,z+Math.cos(h)*d]
  const hits=districts.filter(a=>a.rings.some(r=>inside(curb,r)))
  if(hits.length!==1)return
  labels.add(hits[0].name)
 }
 if(labels.size===1)return [...labels][0]
})
const crossBefore=[],crossAfter=[],worstBefore=[0,0],remaining=Array(after.length).fill(0)
let better=0
const baseline=[],comparable=[],full=[],saved=[]
const record=(a,n)=>a[n]=(a[n]??0)+1
for(let i=0;i<after.length;i++){
 const a=old(i),b=now(i)
 for(let j=0;j<after.length;j++){
  if(i===j)continue
  assert.ok(b[j]>0,after[i]+' → '+after[j])
  record(full,b[j]-1)
  if(b[j]===5)remaining[i]++
  if(i>=before.length||j>=before.length)continue
  assert.ok(a[j]>=b[j],before[i]+' → '+before[j])
  record(baseline,a[j]-1)
  record(comparable,b[j]-1)
  record(saved,a[j]-b[j])
  if(a[j]===8)record(worstBefore,b[j]-1)
  if(areas[i]&&areas[j]&&areas[i]!==areas[j]){
   record(crossBefore,a[j]-1)
   record(crossAfter,b[j]-1)
   if(a[j]>b[j])better++
  }
 }
}
const count=a=>a.reduce((s,v)=>s+v,0)
function report(label,hist){
 const pairs=count(hist),total=hist.reduce((sum,n,i)=>sum+n*i,0)
 console.log(label,JSON.stringify({pairs,hist,total,mean:+(total/pairs).toFixed(5),max:hist.length-1,withinTwo:count(hist.slice(0,3))}))
}
console.log('各片区样本站数',...districts.map(d=>d.name+areas.filter(a=>a===d.name).length))
report('跨区样本，第九批',crossBefore)
report('跨区样本，第十批',crossAfter)
console.log('跨区样本换乘改善',better,'原7次换乘现分布',worstBefore)
console.log('仍需换4次的目的地数',after.map((n,i)=>[n,remaining[i]]).sort((a,b)=>b[1]-a[1]).slice(0,5))
report('第九批',baseline)
report('第十批，同一批起终站',comparable)
report('第十批，含新增站',full)
console.log('少换车',count(saved)-saved[0],'按减少次数分布',saved)
assert.deepEqual(baseline,[11282,61642,168518,197588,115384,63792,19860,1134])
assert.equal(count(crossBefore),156552)
assert.ok(better>=130000)
assert.ok(full.length<=5)
assert.ok(count(comparable.slice(0,3))>=390000)
assert.ok(count(saved)-saved[0]>=270000)
for(const [from,to] of [
 ['惠安动车站','罗东镇区'],['惠安动车站','霞峰村'],['石井客运站','泉港行政中心'],
 ['向阳乡政府','福厦高铁泉州南站'],['钟楼','崇武公交站'],['福厦铁路泉州站','崇武古城风景区'],
 ['关帝庙','福厦高铁泉州南站'],['梅山汽车站','向阳乡政府'],['福厦铁路泉州站','福厦高铁泉州东站']
]){
 const i=at.get(from),j=at.get(to)
 const plan=trips(from,to)[0]
 assert.ok(plan.length<=now(i)[j],from+' → '+to)
 console.log(from+' → '+to,old(i)[j]-1,'→',now(i)[j]-1)
}
