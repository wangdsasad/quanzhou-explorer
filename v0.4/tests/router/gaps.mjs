import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile} from 'node:fs/promises'
const base=new URL('../../',import.meta.url)
const json=async file=>JSON.parse(await readFile(new URL(file,base),'utf8'))
const root=fileURLToPath(new URL('../',base))
const server=await createServer({root,configFile:false,appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:[]},server:{port:5194,strictPort:true,middlewareMode:true,hmr:false,ws:false}})
try{
 const load=name=>server.ssrLoadModule('/v0.4/src/'+name+'.ts')
 const {makeGraph}=await load('roadRouterGraph')
 const {corridors}=await load('streets'),{mergeExpansionBase}=await load('expansion')
 const src={corridors,area:mergeExpansionBase(await json('public/region.json')),old:await json('public/west.json')}
 const attrs=new Map((await json('expansion/geo/street_attributes.json')).map(a=>[a.roadId,a]))
 const included=new Set(corridors.map(c=>c.roadId))
 const more=(await json('expansion/geo/streets.json')).filter(c=>{
  const a=attrs.get(c.roadId)
  return !included.has(c.roadId)&&a&&!a.bridge&&!a.tunnel&&!Number(a.layer)&&!['no','private'].includes(a.access)&&!['expressway-or-ramp','grade-separated-road-see-structure-tags'].includes(a.walkRole)
 })
 const baseline=(await json('验收/通行返工/基线/connectivity.json')).outside
 for(const mode of ['existing','extra']){
  const {adj,edges,points,nearby}=makeGraph({...src,corridors:mode==='existing'?corridors:[...corridors,...more]},[])
  const ids=new Int32Array(adj.length).fill(-1),groups=[]
  for(let i=0;i<adj.length;i++)if(ids[i]<0){
   const q=[i]
   ids[i]=groups.length
   for(const n of q)for(const k of adj[n]){
    const j=edges[k].a+edges[k].b-n
    if(ids[j]>=0)continue
    ids[j]=groups.length;q.push(j)
   }
   groups.push(q)
  }
  const main=ids[nearby([16.7,8.06],5)[0].edge.a]
  const gaps=new Map()
  for(const {id} of baseline){
   const c=corridors.find(c=>c.id===id)
   const g=ids[nearby(c.entry,30)[0].edge.a]
   if(g===main)continue
   if(!gaps.has(g)){
    const candidates=[]
    for(const index of groups[g]){
     const p=points[index]
     const m=nearby(p,550).find(e=>ids[e.edge.a]===main)
     if(m)candidates.push({a:p,b:m.p,d:m.d})
    }
    candidates.sort((a,b)=>a.d-b.d)
    gaps.set(g,{ids:[],nodes:groups[g].length,candidates})
   }
   gaps.get(g).ids.push(id)
  }
  console.log(mode,groups.length,groups[main].length,points.length)
  for(const {ids,nodes,candidates} of gaps.values()){
   const m=candidates[0]
   console.log(ids.map(id=>id.slice(-6)).join(' '),nodes,m?.d.toFixed(2),m?.a.map(Math.round),m?.b.map(Math.round))
  }
  if(process.argv.includes('--save'))await writeFile(new URL('./gaps-'+mode+'.json',import.meta.url),JSON.stringify([...gaps.values()],null,1))
 }
}finally{await server.close()}
