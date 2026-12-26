import {createServer} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {townSample} from './towns.mjs'
const base=new URL('../../',import.meta.url),root=fileURLToPath(new URL('../',base))
const json=async name=>JSON.parse(await readFile(new URL(name+'.json',base),'utf8'))
const vite=await createServer({root,configFile:false,appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null,port:5194,strictPort:true,ws:false}})
try{
 const load=name=>vite.ssrLoadModule('/v0.5/src/'+name+'.ts')
 const {makeGraph,distance}=await load('roadRouterGraph')
 const {corridors}=await load('streets'),{mergeExpansionBase}=await load('expansion')
 const area=mergeExpansionBase(await json('public/region'))
 const src={area,old:await json('public/west'),corridors}
 const start=performance.now(),{points,adj,edges,nearby}=makeGraph(src)
 console.log('graph ms',Math.round(performance.now()-start),'vertices',points.length,'edges',edges.length)
 const ids=new Int32Array(points.length).fill(-1),components=[]
 for(let i=0;i<points.length;i++)if(ids[i]===-1){
  const g=components.length,q=[i]
  ids[i]=g
  for(const n of q)for(const e of adj[n]){
   const j=edges[e].a+edges[e].b-n
   if(ids[j]!==-1)continue
   ids[j]=g;q.push(j)
  }
  components.push(q)
 }
 const main=ids[nearby([16.7,8.06],10)[0].edge.a]
 if(process.argv.includes('--segments')){
  const lines=edges.filter(e=>!e.deck).map(e=>[ids[e.a]===main?-1:ids[e.a],points[e.a],points[e.b]])
  await writeFile(new URL('segments.tmp.json',import.meta.url),JSON.stringify(lines))
 }
 const source=process.argv.includes('--all')?corridors.filter(r=>r.id.startsWith('q5-')).map(r=>({...r,door:r.entry})):await townSample(src,process.argv.includes('--survey'))
 const gaps=new Map(),missing=[],count=new Map()
 for(const {id,town,door,roadId,wayId} of source){
  const items=door&&nearby(door,180)
  const best=items?.[0]
  if(!best||best.d>5){missing.push({id,town,door,roadId,wayId,d:best?.d});continue}
  const g=ids[best.edge.a]
  if(g===main||items.some(c=>c.d<3&&ids[c.edge.a]===main)){
   count.set(town,1+(count.get(town)??0));continue
  }
  if(!gaps.has(g))gaps.set(g,{g,n:components[g].length,targets:[],candidates:[]})
  gaps.get(g).targets.push({id,town,door,roadId,wayId})
 }
 for(const {g,candidates} of gaps.values()){
  for(const n of components[g]){
   if(!adj[n].some(e=>!edges[e].deck))continue
   const a=points[n]
   const match=nearby(a,480).find(e=>!e.edge.deck&&ids[e.edge.a]===main)
   if(match)candidates.push({a,b:match.p,d:match.d})
  }
  candidates.sort((a,b)=>a.d-b.d);candidates.length=Math.min(candidates.length,10)
 }
 const report={streets:source.length,components:components.length,main:components[main].length,
  towns:Object.fromEntries(count),missing,gaps:[...gaps.values()]}
 console.log('towns',count.size,'of 72','missing axes',missing.length,'detached',gaps.size,'in main',Array.from(count.values()).reduce((s,x)=>s+x,0))
 for(const g of report.gaps.slice(0,40))console.log(g.g,g.n,g.targets.map(t=>t.town).slice(0,3),g.candidates[0]?.d.toFixed(1))
 await writeFile(new URL('topology'+(process.argv.includes('--survey')?'-survey':process.argv.includes('--all')?'-all':'')+'.json',import.meta.url),JSON.stringify(report,null,1)+'\n')
}finally{await vite.close()}
