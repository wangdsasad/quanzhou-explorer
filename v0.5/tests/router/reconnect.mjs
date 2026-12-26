import assert from 'node:assert/strict'
import {writeFile,readFile} from 'node:fs/promises'
import {withScene} from './scene.mjs'
assert(process.argv.includes('--preload'))
const read=async n=>JSON.parse(await readFile(new URL(n+'.json',import.meta.url),'utf8'))
const save=async(n,data)=>writeFile(new URL(n+'.json',import.meta.url),JSON.stringify(data)+'\n')
await withScene(async({src,pass,load,region,doors})=>{
 const {makeGraph,distance,mix}=await load('roadRouterGraph')
 const {roadAccess,FORBIDDEN,SEPARATE}=await load('roadRouterData')
 const {points,edges,nearby,adj}=makeGraph(src)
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
 const failures=new Map(),isolated=[]
 const common=src.corridors.filter(c=>c.id.startsWith('q5-'))
 for(const c of common){
  const items=nearby(c.entry,5).filter(c=>active[c.id])
  if(items.some(item=>labels[item.edge.a]===main))continue
  if(!items.length){isolated.push(c.id);continue}
  const id=labels[items[0].edge.a]
  if(!failures.has(id))failures.set(id,{g:id,n:parts[id].length,targets:[],towns:[]})
  const g=failures.get(id)
  g.targets.push(c.id)
  if(!g.towns.includes(c.town))g.towns.push(c.town)
 }
 const pieces=[]
 for(const [id,{a,b,deck}] of edges.entries())if(!deck&&active[id]){
  const g=labels[a]
  if(g!==main&&!failures.has(g)&&parts[g].length<4)continue
  pieces.push([g===main?-1:g,points[a],points[b]])
 }
 const policy=roadAccess(src.area.roads.length)
 const denied=src.area.roads.filter((r,i)=>(policy[i]&FORBIDDEN)&&!(policy[i]&SEPARATE)&&!r[2])
 const rejected=common.length-[...failures.values()].reduce((n,r)=>n+r.targets.length,0)-isolated.length
 console.log('main',parts[main].length,'on',rejected,'other',failures.size,'isolated',isolated.length,'denied',denied.length)
 await save('branches',{main,rejected,isolated,groups:[...failures.values()]})
 await save('surfaces.tmp',{pieces,denied})
})
