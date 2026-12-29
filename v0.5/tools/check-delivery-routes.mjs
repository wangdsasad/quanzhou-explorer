// Node 24. Run the dispatch rules alone, then --map to probe every door pair.
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {dispatch,quote,scenicStops,pathLink,destinations} from '../src/delivery/dispatch.ts'
import {withGame} from './detail-test-host.mjs'

const shop=(key,n,district='鲤城区')=>({point:{name:key,door:[n,0],district},key,upstairs:false,dish:'烧肉粽'})
const stops=scenicStops(Object.keys(destinations).map((id,i)=>({id,district:'丰泽区',door:[40,25*i]})))
const fake=[shop('隔墙',1),shop('已封路',2),shop('另一县',0,'晋江市'),shop('走桥',7),shop('店旁',3),shop('跨江',4)]
const route=(a,b)=>b[0]===2?{ok:false}:b[0]===4?{...pathLink([a,b]),ferries:[1]}:
 b[0]===1?pathLink([a,[1,60],b]):pathLink([a,b])
const best=dispatch(fake,stops,[0,0],undefined,route,0)
assert.deepEqual(best.map(o=>o.store.key),['店旁','走桥','隔墙'])
assert.equal(best[2].pickupM,120)
assert.equal(dispatch(fake,stops,[0,0],'隔墙',route,0)[0].pickupM,0)
assert.equal(dispatch([fake[1]],stops,[0,0],undefined,route,0).length,0)
assert.equal(dispatch(fake,[],[0,0],undefined,route,0).length,0)
const seen=new Set()
for(let i=0;i<stops.length;i++){
 const page=dispatch([fake[4],shop('较远',1200)],stops,[0,0],undefined,route,i)
 assert.equal(new Set(page.map(o=>o.stop.id)).size,3)
 assert.ok(page.every(o=>o.store.key==='店旁'))
 seen.add(page[0].stop.id)
}
assert.equal(seen.size,23)
assert.equal(quote(0,45).coins,80)
assert.equal(quote(200,800).coins,400)
assert.equal(quote(200,800,true).seconds,155)
assert.equal(quote(200,1800).coins,730)
assert.throws(()=>quote(0,Number.NaN))
assert.throws(()=>quote(-50,20))
console.log('Nearby by routed metres, detours, coverage, isolated shops, failed paths and prices passed')
if(process.argv.includes('--map')){
 const dir=resolve('验收/丰鲤外卖')
 await mkdir(dir,{recursive:true})
 await withGame(async p=>{
  const points=await p.evaluate(()=>window.quanzhou.pois.map(({id,district,name,door})=>({id,district,name,door})))
  const stores=points.filter(t=>t.id.startsWith('shop:')),goals=scenicStops(points)
  assert.equal(stores.length,20)
  assert.equal(goals.length,23)
  const result=[]
  for(const s of stores){
   const paths=await p.evaluate(({origin,goals})=>goals.map(t=>{
    const q=window.quanzhou,r=q.routeBetween(origin,t.door)
    const walk=r.ok&&!r.ferries?.length&&q.inspectPath(r.path,.23).ok
    return walk?Math.round(r.distance):null
   }),{origin:s.door,goals})
   result.push({shop:s.name,district:s.district,metres:paths})
   console.log(s.name,paths.filter(Boolean).length,'/',goals.length)
  }
  const report={description:'按门店与景点入口的可通行路网距离，单位米。仅检验路线和静态碰撞。',stops:goals.map(t=>t.name),results:result}
  await writeFile(resolve(dir,'routes.json'),JSON.stringify(report,null,2)+'\n')
  assert.ok(result.every(r=>r.metres.every(n=>n!==null&&n>=15)),'有路线不可通行或过短，详见 routes.json')
 },{hash:'shop:lanshi'})
}
