import {browser,read,save,table,digest,opt,root} from './浏览器.mjs'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {createHash} from 'node:crypto'
const origin=[16.7,8.06]
const base=await read('基线/街段.json')
const pinned=new Map(base.map(r=>[r.id,r.entry]))
const inputs=['src/roadRouterGraph.ts','src/roadRouterData.ts','src/roadRouterLinks.json','src/roadRouterAccess.json','expansion/world/sceneGeometry.json','public/region.json','public/west.json']
const fingerprint=async()=>Object.fromEntries(await Promise.all(inputs.map(async name=>[name,await digest(new URL(name,root))])))
const before=await fingerprint()
const server=await createServer({root:fileURLToPath(new URL('../',root)),configFile:false,appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,ws:false,watch:null,port:5277}})
async function build(){
 const load=n=>server.ssrLoadModule('/v0.5/src/'+n+'.ts')
 const {makeGraph}=await load('roadRouterGraph'),{mergeExpansionBase}=await load('expansion'),{corridors}=await load('streets')
 const old=await read('../../public/west.json'),area=mergeExpansionBase(await read('../../public/region.json'))
 const {points,edges,nearby}=makeGraph({area,old,corridors})
 const start=nearby(origin,4).filter(r=>!r.edge.deck).flatMap(r=>[r.edge.a,r.edge.b].map(n=>[n,r.p]))
 const targets=corridors.map(c=>{
  const near=nearby(c.entry,4)
  const options=near.filter(v=>!!v.edge.deck===!!near[0].edge.deck).flatMap(({edge,p})=>[edge.a,edge.b].map(n=>[n,p]))
  if(JSON.stringify(pinned.get(c.id))!==JSON.stringify(c.entry))throw Error('入口移动 '+c.id)
  return [c.id,c.entry,options]
 })
 return JSON.stringify({origin,points,edges:edges.map(e=>[e.a,e.b]),start,targets})
}
const data=await build().finally(()=>server.close())
const hash=createHash('sha256').update(data).digest('hex')
await browser('全城连通',5278,async({p,rep,check})=>{
 rep.graphHash=hash;rep.inputs=before
 // Only the adjacency and candidate projections come from the game source.
 // All edge tests, including endpoints, run in Chrome against the actual game.
 for(let i=0;i<data.length;i+=1900000)await p.evaluate(s=>{(window.__qaGraph??=[]).push(s)},data.slice(i,i+1900000))
 rep.graph=await p.evaluate(()=>{
  const q=window.quanzhou
  const {points,edges,targets,origin,start}=JSON.parse(window.__qaGraph.join(''))
  delete window.__qaGraph
  const seen=new Set(q.streetIds)
  for(const [id,entry] of targets)if(!seen.delete(id)||JSON.stringify(q.getStreet(id).entry)!==JSON.stringify(entry))throw Error('游戏与路网入口不符 '+id)
  if(seen.size)throw Error('缺少入口 '+seen.size)
  const adj=Array.from({length:points.length},()=>[])
  for(const [i,j] of edges){adj[i].push(j);adj[j].push(i)}
  const parent=new Int32Array(points.length).fill(-1),length=new Float64Array(points.length),level=new Float64Array(points.length),queue=[]
  let samples=0,invalid=0,good=0,ptr=0
  function prove(path,previous=0,saveNode=-1){
    let meters=0
    for(let k=1;k<path.length;k++){
      const [x,z]=path[k-1],[a,b]=path[k],d=Math.hypot(a-x,b-z),n=Math.max(1,Math.ceil(d/.30))
      meters+=d
      for(let i=k===1?0:1;i<=n;i++){
        const u=x+(a-x)*i/n,v=z+(b-z)*i/n
        const h=q.layerFloorAt?.(u,v,previous)??q.floorAt(u,v)
        samples++
        if(h===null||!Number.isFinite(h)||!q.isWalkable(u,v)||Math.abs(h-previous)>.54){invalid++;return -1}
        previous=h
      }
    }
    if(saveNode>=0)level[saveNode]=previous
    else if(Math.abs(previous-q.floorAt(...path.at(-1)))>.13){invalid++;return -1}
    good++;return meters
  }
  for(const [n,foot] of start){
   if(parent[n]!==-1)continue
   const d=prove([origin,foot,points[n]],q.floorAt(...origin),n)
   if(d<0)continue
   parent[n]=n;length[n]=d;queue.push(n)
  }
  const roots=queue.length
  window.__qaStep=(cap)=>{
    for(let i=0;i<cap&&ptr<queue.length;i++){
      const n=queue[ptr++]
      for(const m of adj[n]){
       if(parent[m]!==-1)continue
       const d=prove([points[n],points[m]],level[n],m)
       if(d<0)continue
       parent[m]=n;length[m]=length[n]+d;queue.push(m)
      }
    }
    return {ptr,total:queue.length,roots,samples,good,invalid}
  }
  window.__qaFinish=()=>{
    const lengths=[],gaps=[]
    for(const [id,entry,options] of targets){
     let hit=false
     for(const [n,foot] of options){
      if(parent[n]===-1)continue
      const d=prove([points[n],foot,entry],level[n])
      if(d<0)continue
      lengths.push([id,Math.round((length[n]+d)*100)/100]);hit=true;break
     }
     if(!hit)gaps.push({id,entry})
    }
    return {lengths,gaps,samples,good,invalid}
  }
  return {nodes:points.length,edges:edges.length,doors:targets.length,origin,roots}
 })
 check(rep.graph.roots>0&&rep.graph.doors===16012,'起点或入口数量异常')
 let progress
 do{
  progress=await p.evaluate(()=>window.__qaStep(6000))
  await save('连通进度',progress)
 }while(progress.ptr<progress.total)
 const r=await p.evaluate(()=>window.__qaFinish())
 rep.info={nodes:progress.ptr,verified:r.lengths.length,inspect:r.gaps.length,samples:r.samples,edges:r.good,excluded:r.invalid}
 rep.gaps=r.gaps;rep.lengths=r.lengths
 check(JSON.stringify(before)===JSON.stringify(await fingerprint()),'验收期间路网输入发生变化')
 check(r.lengths.length+r.gaps.length===16012,'覆盖不全')
 await table('路网逐边核验',[['街段','钟楼起算的可走路径长度米（非最短距离）'],...r.lengths])
})
