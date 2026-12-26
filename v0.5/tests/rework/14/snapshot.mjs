import assert from 'node:assert/strict'
import {writeFile,readFile} from 'node:fs/promises'
import {withRework} from './shared.mjs'
import {gzipSync} from 'node:zlib'
const baseline=JSON.parse(await readFile(new URL('../../../验收/主路返工/基线/remaining.json',import.meta.url),'utf8'))
await withRework(async({src,pass,load,region,doors,graph,byId})=>{
 const {makeGraph,distance,mix}=await load('roadRouterGraph')
 const {roadAccess,FORBIDDEN,SEPARATE}=await load('roadRouterData')
 const {points,edges,nearby,adj}=graph
 const active=new Uint8Array(edges.length),labels=new Int32Array(points.length).fill(-1),parts=[]
 const start=performance.now()
 const water=region.terrain.inspect.waterAt
 for(const [id,{a,b}] of edges.entries()){
  const p=points[a],q=points[b],n=Math.max(1,Math.ceil(distance(p,q)/.48))
  let ok=pass(...p)&&pass(...q)
  for(let j=1;ok&&j<n;j++)ok=pass(...mix(p,q,j/n),.56)
  active[id]=+ok
  if(id%50000===0)console.log(id,Math.round((performance.now()-start)/1000),'s')
 }
 for(let i=0;i<points.length;i++)if(labels[i]===-1){
  const q=[i],g=parts.length;labels[i]=g
  for(const n of q)for(const k of adj[n]){
   if(!active[k])continue
   const j=edges[k].a+edges[k].b-n
   if(labels[j]!==-1)continue
   labels[j]=g;q.push(j)
  }
  parts.push(q)
 }
 const main=labels[nearby(doors[0][1],4).find(c=>active[c.id]).edge.a]
 const targets=baseline.map(({id})=>{
  const {entry}=byId.get(id)
  const best=nearby(entry,5).find(c=>active[c.id])
  if(!best)throw Error('No active edge '+id)
  const g=labels[best.edge.a]
  return {id,entry,g:g===main?-1:g}
 })
 const failures=new Set(targets.map(r=>r.g))
 const pieces=[]
 for(const [id,{a,b,deck}] of edges.entries())if(!deck&&active[id]){
  const g=labels[a]
  if(g!==main&&!failures.has(g)&&parts[g].length<4)continue
  pieces.push([g===main?-1:g,points[a],points[b]])
 }
 const policy=roadAccess(src.area.roads.length)
 const denied=src.area.roads.filter((r,i)=>(policy[i]&FORBIDDEN)&&!(policy[i]&SEPARATE)&&!r[2])
 console.log('main',parts[main].length,'targets',targets.length,'groups',failures.size,'denied',denied.length)
 await writeFile(new URL('current.json.gz',import.meta.url),gzipSync(JSON.stringify({pieces,denied,targets})))
 await writeFile(new URL('targets.json',import.meta.url),JSON.stringify(targets,null,1))
},{router:false})
