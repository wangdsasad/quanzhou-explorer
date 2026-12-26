import {writeFile,readFile} from 'node:fs/promises'
import {withScene} from './scene.mjs'
import assert from 'node:assert/strict'

assert(process.argv.includes('--preload'))
const save=async (n,data)=>writeFile(new URL((process.argv.includes('--staged')?'stage-':'')+n+'.json',import.meta.url),JSON.stringify(data)+'\n')
const top=JSON.parse(await readFile(new URL('topology-all.json',import.meta.url),'utf8'))
const detached=new Set([...top.gaps.flatMap(g=>g.targets),...top.missing].map(r=>r.id))
await withScene(async({src,pass,region,doors,load})=>{
 const {makeGraph,distance,mix}=await load('roadRouterGraph')
 const {points,edges,adj,nearby}=makeGraph(src)
 const origin=doors[0][1],time=performance.now()
 let samples=0
 // Certify directed edges of a single tree. No line smoothing, no relocation,
 // no straight-line fallback between components, no use of editor-only roads.
 function clear(a,b){
  const n=Math.max(1,Math.ceil(distance(a,b)/.31))
  let prev
  for(let i=0;i<=n;i++){
   const p=i===0?a:i===n?b:mix(a,b,i/n)
   samples++
   if(!pass(...p))return false
   const h=region.floor(...p)
   if(h===null||prev!==undefined&&Math.abs(h-prev)>.54)return false
   prev=h
  }
  return true
 }
 const chain=new Int32Array(points.length).fill(-1)
 const length=new Float64Array(points.length),queue=[]
 for(const {edge,p,d} of nearby(origin,4)){
  if(edge.deck||!clear(origin,p))continue
  for(const n of [edge.a,edge.b]){
   if(chain[n]>=0||!clear(p,points[n]))continue
   chain[n]=n
   length[n]=d+distance(p,points[n])
   queue.push(n)
  }
 }
 assert(queue.length)
 const roots=queue.length
 for(let k=0;k<queue.length;k++){
  const i=queue[k]
  for(const e of adj[i]){
   const j=edges[e].a+edges[e].b-i
   if(chain[j]>=0||!clear(points[i],points[j]))continue
   length[j]=length[i]+distance(points[i],points[j]);chain[j]=i;queue.push(j)
  }
  if(k%25000===0)console.log(k,queue.length,samples,Math.round((performance.now()-time)/1000))
 }
 const open=[],gaps=[],blocked=[]
 for(const c of src.corridors){
  if(!pass(...c.entry))blocked.push(c.id)
  const candidates=nearby(c.entry,4)
  let ok=false
  outer:for(const {edge,p,d} of candidates){
   if(!!edge.deck!==!!candidates[0].edge.deck)continue
   for(const n of [edge.a,edge.b]){
    if(chain[n]<0||!clear(points[n],p)||!clear(p,c.entry))continue
    open.push([c.id,Math.round(length[n]+distance(points[n],p)+d)])
    ok=true;break outer
   }
  }
  if(ok)continue
  const best=nearby(c.entry,500).find(({edge})=>!edge.deck&&(chain[edge.a]>=0||chain[edge.b]>=0))
  gaps.push({id:c.id,town:c.town,district:c.district,wayId:c.wayId,entry:c.entry,detached:detached.has(c.id),nearest:best?+best.d.toFixed(2):null})
 }
 const result={origin,area:src.area.roads.length,old:src.old.roads.length,corridors:src.corridors.length,
  vertices:points.length,edges:edges.length,tree:queue.length,roots,samples,blocked,
  eligible:open.length,q5:open.filter(([id])=>id.startsWith('q5-')).length,
  remaining:gaps.length,remainingAttached:gaps.filter(g=>g.id.startsWith('q5-')&&!g.detached).length}
 console.log(result)
 await save('connectivity',{...result,gaps})
 await save('physicalPaths',open)
})
