import type {Pair} from './geometry'
import type {PathResult,Sources} from './explorerTypes'
import {distance,makeGraph,mix,project} from './roadRouterGraph'
import {buildingLinks} from './roadRouterData'
import {islandAt,planJourney} from './roadRouterFerry'
import {layerFloor,waterLayerFloor} from '../expansion/world/layers5'

type Probe=(x:number,z:number,clearance?:number)=>boolean
type Item={id:number,f:number}
class Queue{
 items:Item[]=[]
 push(id:number,f:number){
  const a=this.items
  let n=a.length
  while(n){
   const parent=(n-1)>>1
   if(a[parent].f<=f)break
   a[n]=a[parent];n=parent
  }
  a[n]={id,f}
 }
 pop(){
  const a=this.items,first=a[0],last=a.pop()!
  if(a.length){
   let n=0
   while(n*2+1<a.length){
    let k=n*2+1
    if(k+1<a.length&&a[k+1].f<a[k].f)k++
    if(a[k].f>=last.f)break
    a[n]=a[k];n=k
   }
   a[n]=last
  }
  return first.id
 }
}
function failure(reason:string):PathResult{return {ok:false,path:[],distance:0,reason}}
function success(path:Pair[]):PathResult{
 let d=0
 for(let i=1;i<path.length;i++)d+=distance(path[i-1],path[i])
 return {ok:true,path,distance:d}
}

// Probe the same surface used by movement. A projected point alone says nothing
// about whether a wall, railing or river separates it from the player.
function visible(a:Pair,b:Pair,pass:Probe,spacing=.24){
 // The museum gate has thin surface cutouts independent of the wall radius.
 if(spacing<1&&Math.abs(a[0]+530)<155&&Math.abs(a[1]+2520)<160)spacing=Math.min(spacing,.09)
 const n=Math.max(1,Math.ceil(distance(a,b)/spacing))
 // The game's probe accepts an optional wall radius. Pad interior samples
 // by half a step so a glancing corner cannot slip between adjacent samples.
 // A plain two-argument surface predicate remains supported.
 const clearance=.32+Math.min(.24,spacing/2)
 for(let i=1;i<n;i++){
  const t=i/n
  if(!pass(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,clearance))return false
 }
 return pass(...b)
}

// A small local search handles station forecourts, offset doors and obstructions
// on a road axis. A coarse step never skips the intermediate collision probes.
function around(start:Pair,end:Pair,pass:Probe,limit:number,step:number):Pair[]|undefined{
 const d=distance(start,end),w=1025,seed=(w*w-1)/2
 const point=(i:number):Pair=>[start[0]+(i%w-512)*step,start[1]+(Math.floor(i/w)-512)*step]
 const queue=new Queue(),cost=new Map([[seed,0]]),prev=new Map<number,number>(),done=new Set<number>()
 queue.push(seed,0)
 for(let k=0;k<limit&&queue.items.length;){
  const i=queue.pop()
  if(done.has(i))continue
  const a=point(i),g=cost.get(i)!,remain=distance(a,end)
  done.add(i);k++
  // Validate incoming transitions when popped, avoiding probes on the many
  // queue entries which are never needed for a short detour.
  if(i!==seed&&!visible(point(prev.get(i)!),a,pass))continue
  if(i!==seed&&remain<step*4&&visible(a,end,pass)){
   const raw=[end]
   for(let j=i;j!==seed;j=prev.get(j)!)raw.push(point(j))
   raw.push(start)
   const path=[start]
   for(let j=raw.length-1;j>0;){
    let next=Math.max(0,j-16)
    while(next<j-1&&!visible(raw[j],raw[next],pass))next++
    path.push(raw[next]);j=next
   }
   return path
  }
  for(const offset of [1,-1,w,-w,w+1,w-1,-w+1,-w-1]){
   const j=i+offset
   if(done.has(j)||j<0||j>=w*w||Math.abs(i%w-j%w)>1)continue
   const b=point(j),ng=g+distance(a,b),h=distance(b,end)
   if(ng>=(cost.get(j)??Infinity)||ng+h>d+Math.max(30,step*36))continue
   cost.set(j,ng);prev.set(j,i);queue.push(j,ng+1.35*h)
  }
 }
}

export function createRoadRouter(src:Sources,passable:Probe,options:{staticTerrain?:boolean,graph?:ReturnType<typeof makeGraph>,level?:()=>number}={}){
 const {points,adj,edges,nearby}=options.graph??makeGraph(src)
 // A doorway is a terminal, not a through street. Keep its whole surveyed
 // approach in order, including the intermediate turns around building corners.
 const doors=new Map<string,Pair[]>()
 if(src.area.sites.length)for(const {path} of buildingLinks){
  if(path.length>1)doors.set(path[0].join(','),path)
 }
 const vertexCount=points.length,edgeCount=edges.length
 // Only static worlds may retain full-resolution checks. Temporary joins and
 // local patches always use the current collision probe. A new scene gets a new
 // router (and therefore no inherited results).
 const verified=options.staticTerrain?new Uint8Array(edgeCount):undefined
 const costs=new Float64Array(vertexCount+128),previous=new Int32Array(costs.length)
 const seen=new Uint32Array(costs.length),closed=new Uint32Array(costs.length)
 let epoch=0
 function add(p:Pair){adj.push([]);return points.push(p)-1}
 function link(a:number,b:number,factor:number,passage?:string){
  adj[a].push(edges.length);adj[b].push(edges.length)
  edges.push({a,b,cost:factor*distance(points[a],points[b])})
  if(passage)edges[edges.length-1].passage=passage
 }
 function anchors(p:Pair,departure:boolean){
  const height=waterLayerFloor(...p)??(departure?options.level?.():undefined)??0
  const current=layerFloor(...p,height)
  const upper=current!==undefined&&current>.54
  const eligible=(c:ReturnType<typeof nearby>[number])=>{
   if(!c.edge.passage)return !upper
   const y=layerFloor(...c.p)??0
   // The nearest 2D projection can be several metres above a lower road.
   return (y<=.54&&!upper)||(c.d<=2.5&&current!==undefined&&Math.abs(y-current)<=.54)
  }
  let candidates=nearby(p,32).filter(eligible)
  let closest=candidates.find(c=>passable(...c.p))
  if(!closest){
   candidates=nearby(p,280).filter(eligible)
   closest=candidates.find(c=>passable(...c.p))
  }
  if(!closest)return []
  const reach=closest.d
  const radius=reach+Math.min(90,Math.max(4,reach*.65))
  // On a stacked crossing a projection onto the other level can be just a
  // few centimetres away. Start on one level and change only at abutments.
  const deck=!!closest.edge.deck
  return candidates.filter(c=>!!c.edge.deck===deck&&c.d>=reach&&c.d<=radius).slice(0,18)
 }
 function search(start:number,end:number,blocked:Set<number>){
  // Most neighbourhood queries visit a tiny fraction of the full regional
  // graph. Do not clear every remote vertex for each retry.
  if(++epoch>0xffffffff){seen.fill(0);closed.fill(0);epoch=1}
  const queue=new Queue()
  seen[start]=epoch;costs[start]=0;queue.push(start,0)
  while(queue.items.length){
   const i=queue.pop()
   if(closed[i]===epoch)continue
   closed[i]=epoch
   if(i===end){
    const path:number[]=[]
    for(let j=i;j!==start;){
     const e=previous[j]
     path.push(e);j=edges[e].a+edges[e].b-j
    }
    return path.reverse()
   }
   for(const id of adj[i]){
    const e=edges[id],j=e.a+e.b-i,g=costs[i]+e.cost
    if(closed[j]===epoch||seen[j]===epoch&&g>=costs[j]||blocked.has(id))continue
    seen[j]=epoch;costs[j]=g;previous[j]=id
    queue.push(j,g+distance(points[j],points[end]))
   }
  }
 }

 function solve(from:Pair,to:Pair):PathResult{
  if(![...from,...to].every(Number.isFinite))return failure('坐标无效')
  if(!passable(...from))return failure('起点无法通行，请移到路面后重试')
  if(!passable(...to))return failure('终点无法通行，请改选入口或附近道路')
  if(distance(from,to)<8&&visible(from,to,passable))return success([from,to])
  const start=add(from),end=add(to)
  // Temporary vertices put the real endpoints on the interiors of graph edges.
  // Preserve both approaches and, for points on the same edge, the direct subarc.
  const first=new Map<number,number>()
  for(const node of [start,end]){
   for(const {edge,p,id} of anchors(points[node],node===start)){
    const q=add(p)
    link(node,q,1.85,edge.passage);link(q,edge.a,1,edge.passage);link(q,edge.b,1,edge.passage)
    if(node===start)first.set(id,q)
    else if(first.has(id))link(first.get(id)!,q,1,edge.passage)
   }
   if(!adj[node].length)return failure('附近没有可接入的道路')
  }

  // Lazy A*: validate only the proposed path. Within this query, keep tested
  // edges while rerouting around a failed span. Never cache stale floor data.
  const checked=new Set<number>(),blocked=new Set<number>(),nodes=new Set<number>(),sampled=new Set<number>()
  const patches=new Map<number,Pair[]>()
  // A mapped landing can be on a tiny remnant of pavement with its two
  // junctions blocked by scenery. Only after the first search is exhausted,
  // look for another reachable ground-level approach to the same coordinate.
  // Never jump from an underpass to the deck above it.
  function approach(node:number){
   const p=points[node],targets:Pair[]=[]
   const local=nearby(p,3)
   if(local[0]?.edge.deck)return
   for(const {p:q,d,id,edge} of nearby(p,82)){
    if(d<.5||edge.deck||blocked.has(id)||targets.some(t=>distance(q,t)<3))continue
    const {a,b}=edge
    if(node===end?closed[a]!==epoch&&closed[b]!==epoch:closed[a]===epoch||closed[b]===epoch)continue
    if(!passable(...q))continue
    const options=[a,b].filter(i=>passable(...points[i]))
    if(!options.length)continue
    const j=add(q)
    link(node,j,2.4)
    for(const k of options)link(k,j,1)
    targets.push(q)
    if(targets.length>=12)break
   }
  }
  let localBudget=3500
  let expanded=false
  for(let attempt=0;attempt<48;attempt++){
   const route=search(start,end,blocked)
   if(!route&&!expanded&&src.area.sites.length){
    expanded=true
    approach(end);approach(start)
    localBudget=8000
    continue
   }
   if(!route)break
   let retry=false
   // First reject impassable junctions. Most false connections from different
   // map vintages can be detected before walking the intervening kilometres.
   for(const id of route){
    const {a,b}=edges[id]
    for(const n of [a,b]){
     if(nodes.has(n))continue
     nodes.add(n)
     if(!passable(...points[n])){
      for(const k of adj[n])blocked.add(k)
      retry=true
     }
    }
   }
   if(retry)continue
   // On long trips check isolated samples first so a single unusable span
   // does not require a full scan of the kilometres leading to that span.
   for(let phase=route.length>60?0:1;phase<2&&!retry;phase++)for(const id of route){
    if(checked.has(id)||verified?.[id])continue
    const {a,b}=edges[id],p=points[a],q=points[b]
    if(!phase){
     if(sampled.has(id))continue
     sampled.add(id)
     if(visible(p,q,passable,4))continue
    }
    checked.add(id)
    const door=a===start||a===end,d=distance(p,q)
    // Fine probes on short turns, approach walks and in the detailed old city
    // and museum grounds. Long straight sections stay below a player's diameter.
    const detailed=door||d<18||Math.abs(p[0])<900&&p[1]>-3000&&p[1]<2300
    if(!visible(p,q,passable,detailed?.32:.48)){
     const budget=Math.min(localBudget,door?(expanded?1800:900):240)
     let patch:Pair[]|undefined
     if(budget>0&&!edges[id].passage){
      const step=door?Math.min(expanded?1.5:4,Math.max(.85,d/26)):Math.min(2,Math.max(.8,d/30))
      patch=around(p,q,passable,budget,step)
      if(!patch)localBudget-=budget
     }
     if(patch)patches.set(id,patch)
     else{
      blocked.add(id);retry=true
      if(phase)break
     }
    }else if(verified&&id<edgeCount)verified[id]=1
   }
   if(retry)continue
   const path=[from]
   let node=start
   for(const id of route){
    const {a,b}=edges[id],patch=patches.get(id)
    if(patch)for(let k=1;k<patch.length-1;k++)path.push(patch[node===a?k:patch.length-1-k])
    node=a+b-node
    if(distance(path.at(-1)!,points[node])>1e-7)path.push(points[node])
   }
   path[path.length-1]=to
   return success(path)
  }
  return failure('当前路网未找到可通行路线，请改选附近道路')
 }
 // As the player advances, reuse the verified tail only when still on the
 // same journey. Recheck the join and upcoming metres for streamed scenery.
 let last:Pair[]=[]
 function advance(from:Pair,to:Pair){
  if(last.length<2||distance(last.at(-1)!,to)>0||distance(from,last[0])>32||
     distance(from,last[0])<1||!passable(...from)||!passable(...to))return
  let best=3,p:Pair|undefined,next=0
  for(let i=1,s=0;i<last.length&&s<48;i++){
   const a=last[i-1],b=last[i],q=mix(a,b,project(from,a,b)),d=distance(q,from)
   if(d<best){best=d;p=q;next=i}
   s+=distance(a,b)
  }
  if(!p)return
  const path=[from]
  if(best>.01&&distance(p,last[next])>.01)path.push(p)
  for(let i=next;i<last.length;i++)if(distance(path.at(-1)!,last[i])>1e-7)path.push(last[i])
  for(let i=1,s=0;i<path.length&&s<48;i++){
   if(!visible(path[i-1],path[i],passable))return
   s+=distance(path[i-1],path[i])
  }
  return success(path)
 }
 function viaDoors(from:Pair,to:Pair):PathResult{
  const first=doors.get(from.join(',')),last=doors.get(to.join(','))
  if(!first&&!last||distance(from,to)<.01)return solve(from,to)
  for(const link of [first,last])if(link){
   if(!passable(...link[0]))return failure('楼前入口受阻')
   for(let i=1;i<link.length;i++)if(!visible(link[i-1],link[i],passable,.18))return failure('楼前步道暂时无法通行')
  }
  const middle=solve(first?.at(-1)??from,last?.at(-1)??to)
  if(!middle.ok)return middle
  return success([...(first?.slice(0,-1)??[]),...middle.path,...(last?.slice(0,-1).reverse()??[])])
 }
 function route(from:Pair,to:Pair){
  try{
   if(islandAt(from)!==islandAt(to))return failure('两岸之间没有步行通路，请在码头换乘游戏渡船')
   const result=advance(from,to)??viaDoors(from,to)
   last=result.path
   return result
  }
  finally{
   while(edges.length>edgeCount){
    const {a,b}=edges.pop()!
    adj[a].pop();adj[b].pop()
   }
   points.length=adj.length=vertexCount
  }
 }
 return {route,journey:planJourney(route)}
}
