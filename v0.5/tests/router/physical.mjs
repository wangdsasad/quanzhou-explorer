import {withScene} from './scene.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const read=async name=>JSON.parse(await readFile(new URL(name+'.json',import.meta.url),'utf8'))
await withScene(async({src,pass,region,load})=>{
 const {makeGraph,distance,mix,project}=await load('roadRouterGraph')
 const {points,edges,adj,nearby}=makeGraph(src)
 const active=new Uint8Array(edges.length),ids=new Int32Array(points.length).fill(-1),parts=[]
 const wet=region.terrain.inspect.waterAt
 console.log('Checking',points.length,edges.length)
 for(const [i,{a,b}] of edges.entries()){
  const p=points[a],q=points[b],n=Math.max(1,Math.ceil(distance(p,q)/2))
  let ok=true
  for(let k=0;k<=n;k++){
   const [x,z]=mix(p,q,k/n)
   if(!pass(x,z,.5)){ok=false;break}
  }
  active[i]=+ok
 }
 for(let i=0;i<points.length;i++)if(ids[i]===-1){
  const q=[i],g=parts.length;ids[i]=g
  for(const n of q)for(const k of adj[n]){
   if(!active[k])continue
   const j=edges[k].a+edges[k].b-n
   if(ids[j]!==-1)continue
   ids[j]=g;q.push(j)
  }
  parts.push(q)
 }
 const main=ids[nearby([16.7,8.06],10).find(r=>active[r.id]).edge.a]
 const segments=[]
 for(const [id,e] of edges.entries())if(active[id]&&!e.deck){
  const a=points[e.a],b=points[e.b]
  if(a[0]<5000||a[1]>-8000)continue
  segments.push([ids[e.a]===main?-1:ids[e.a],a,b])
 }
 await writeFile(new URL('land.tmp.json',import.meta.url),JSON.stringify(segments))
 console.log('main',parts[main].length,'largest',parts.map(p=>p.length).sort((a,b)=>b-a).slice(0,14))
 const rows=[]
 for(const name of ['poi','outside','faults','buildings','survey','ready-towns','ready-ui','towns','ui']){
  const group=await read(name).catch(()=>[])
  for(const r of group)if(r.target&&!r.walk.ok&&r.walk.reason?.includes('当前路网'))rows.push(r)
 }
 const groups=new Map()
 for(const r of rows){
  const p=r.roadTarget??r.target
  const n=nearby(p,150).find(r=>active[r.id])
  if(!n){console.log('isolated',r.id,p);continue}
  const g=ids[n.edge.a]
  console.log(r.town??r.id,r.id,g,parts[g].length,Math.round(n.d))
  if(g===main)continue
  if(!groups.has(g))groups.set(g,{g,targets:[],candidates:[]})
  groups.get(g).targets.push(r.id)
 }
 for(const {g,candidates} of groups.values()){
  const raw=[]
  for(const n of parts[g]){
   if(!adj[n].some(i=>active[i]&&!edges[i].deck))continue
   const a=points[n]
   if(wet(...a)||!pass(...a,.65))continue
   for(const e of nearby(a,390)){
    if(e.edge.deck||!active[e.id]||ids[e.edge.a]!==main||wet(...e.p)||!pass(...e.p,.65))continue
    raw.push({a,b:e.p,d:e.d})
    break
   }
  }
  for(const q of raw.sort((a,b)=>a.d-b.d)){
   if(candidates.some(r=>distance(r.a,q.a)<10))continue
   candidates.push(q)
   if(candidates.length===10)break
  }
  console.log('component',g,candidates[0])
 }
 await writeFile(new URL('latest.json',import.meta.url),JSON.stringify([...groups.values()],null,1))
})
