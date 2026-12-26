import {withScene} from './scene.mjs'

// Counts are topological until explicitly tested with pass(). A connected
// centreline is only a candidate, never a guarantee that every metre is open.
await withScene(async({src,pass,load})=>{
 const {makeGraph}=await load('roadRouterGraph')
 const {adj,edges,nearby}=makeGraph(src)
 const component=new Int32Array(adj.length).fill(-1),sizes=[]
 for(let i=0;i<adj.length;i++){
  if(component[i]!==-1)continue
  const queue=[i]
  component[i]=sizes.length
  for(const j of queue)for(const id of adj[j]){
   const {a,b}=edges[id],k=a+b-j
   if(component[k]!==-1)continue
   component[k]=sizes.length;queue.push(k)
  }
  sizes.push(queue.length)
 }
 const largest=sizes.indexOf(Math.max(...sizes)),outside=[],blocked=[]
 for(const c of src.corridors){
  if(!pass(...c.entry))blocked.push(c.id)
  const roads=nearby(c.entry,Math.max(4,c.width*.75))
  if(!roads.some(({edge})=>component[edge.a]===largest)){
   const closest=nearby(c.entry,250).find(({edge})=>component[edge.a]===largest)
   outside.push({id:c.id,nearest:closest?Math.round(closest.d):null})
  }
 }
 console.log(JSON.stringify({area:src.area.roads.length,old:src.old.roads.length,corridors:src.corridors.length,
  vertices:adj.length,edges:edges.length,components:sizes.length,largest:sizes[largest],
  entriesAwayFromMainComponent:outside.length,entriesBlockedAtDeclaredPoint:blocked.length,
  blocked,outside},null,2))
})
