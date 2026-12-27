// node tools/build-bus-paths.mjs [--preview | --check]
// Generates schematic linework only. The walk/ride collision graph is unaffected.
import {readFileSync,writeFileSync} from 'node:fs'
import {lines,routeStops} from '../src/transit/routes.ts'
import {stationSites} from '../src/transit/stationSites.ts'
import {manualSegments,schematicOnly} from '../src/transit/shape.ts'

const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const midpoint=(a,b)=>mix(a,b,.5)
function station(name){
 const sites=stationSites[name]
 return sites?.length?midpoint(sites[0],sites.at(-1)):null
}
function projection(p,a,b){
 const x=b[0]-a[0],z=b[1]-a[1]
 return mix(a,b,Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1))))
}

// Douglas-Peucker in world metres. Always keep at least one intermediate
// point on straight runs for the approach direction at the next platform.
function simplify(path){
 const a=path[0],b=path.at(-1)
 const eps=Math.min(5,Math.max(1.6,dist(a,b)/1200))
 const out=[]
 function section(i,j){
  let max=eps,at=-1
  for(let k=i+1;k<j;k++){
   const d=dist(path[k],projection(path[k],path[i],path[j]))
   if(d>max){max=d;at=k}
  }
  if(at===-1)return
  section(i,at);out.push(path[at]);section(at,j)
 }
 section(0,path.length-1)
 const points=out.filter(p=>dist(p,a)>3&&dist(p,b)>3)
 return (points.length?points:[midpoint(a,b)]).map(p=>p.map(Math.round))
}

// sceneGeometry already includes both sets of projected base roads and the
// renderer's open-water cuts. Never add the uncut base or ferry/walk links.
const {roads}=read('../expansion/world/sceneGeometry.json')
const legacy=read('../src/roadRouterAccess.json')
const banned=new Set(legacy.ban),raised=new Set(legacy.raised)
const offset=legacy.end-legacy.start
const metadata=read('../expansion/region5/roadMeta.json')
function roadInfo(id){
 if(!id.startsWith('base:'))return {}
 const i=Number(id.slice(5))
 if(i<offset)return {skip:banned.has(i+legacy.start),deck:raised.has(i+legacy.start)}
 const m=metadata[i-offset]
 if(m?.baseIndex!==i)throw Error('Missing road metadata for '+id)
 return {
  skip:/^(motorway|footway|path|pedestrian|steps|cycleway|track|bridleway)/.test(m.highway)||['no','private','permit'].includes(m.access),
  deck:m.bridge||m.tunnel||Number(m.layer)!==0,
  main:/^(primary|secondary|trunk)$/.test(m.highway)
 }
}
// The two sides of a short cut are often closer than the junction tolerance.
// Keep them on their original road, but never snap to or board at a cut tip.
const key=(x,z)=>x*2000000+z
const vertex=([x,z])=>key(Math.round(x*10),Math.round(z*10))
const cutTips=new Map()
// Reviewed cuts at 省新 (183), 山腰 (E5) and on both sides of G324
// near 涂岭 (K16 / 泉港6路). The latter would otherwise detour west by 6 km.
// 省新园内村路口 10576 同一路面有 3.47 米窄沟，只在公交示意图连接。
const streamWays=new Map([[367896814,'unclassified'],[151897855,'secondary'],[293754436,'secondary'],
 [219501677,'trunk'],[785862655,'trunk']])
for(const file of ['waterCuts','waterCuts5'])for(const {roadId,wayId,width,parts} of read('../expansion/world/'+file+'.json')){
 const meta=metadata[Number(roadId.slice(5))-offset]
 for(const {a,b,start,end} of parts){
  // A mapped arterial may be clipped at a narrow stream. Only its own
  // opposing ends may be joined on this diagram, with a detour penalty.
  // These inferred spans give no physical walking or driving permissions.
  const small=streamWays.has(wayId)&&meta?.wayId===wayId&&streamWays.get(wayId)===meta.highway&&end-start<=Math.min(width,6)
  const tip={roadId,small,gap:end-start}
  for(const d of [start,end])cutTips.set(vertex(mix(a,b,d/dist(a,b))),tip)
 }
}
const points=[],adj=[],nodes=new Map(),grid=new Map()
const inferred=new Map()
function node(p,roadId,interior=false){
 const k=vertex(p)
 if(!interior&&nodes.has(k))return nodes.get(k)
 const id=points.length
 points.push(p);adj.push([])
 if(interior)return id
 const tip=cutTips.get(k)
 if(tip){
  if(tip.small&&tip.roadId===roadId){
   if(tip.first==null)tip.first=id
   else if(Math.abs(dist(points[tip.first],p)-tip.gap)<.01){
    connect(tip.first,id,1200+tip.gap)
    inferred.set(points[tip.first],tip)
    inferred.set(p,tip)
   }
  }
  return id
 }
 nodes.set(k,id)
 const cell=key(Math.floor(p[0]/64),Math.floor(p[1]/64))
 if(!grid.has(cell))grid.set(cell,[])
 grid.get(cell).push(id)
 return id
}
function nearby(p,r,visit){
 for(let x=Math.floor((p[0]-r)/64);x<=Math.floor((p[0]+r)/64);x++)
  for(let z=Math.floor((p[1]-r)/64);z<=Math.floor((p[1]+r)/64);z++)
   for(const i of grid.get(key(x,z))??[]){
    const d=dist(p,points[i])
    if(d<=r)visit(i,d)
   }
}
function connect(a,b,cost){
 if(a===b)return
 adj[a].push([b,cost]);adj[b].push([a,cost])
}
for(const {id,points:line,width} of roads){
 if(width<3.5||/^(walk|approach|pavement):/.test(id)||id==='west:166164157')continue
 const {skip,deck,main}=roadInfo(id)
 if(skip)continue
 const weight=main||width>=9?1:width>=7?1.09:width>=5?1.26:1.85
 let a=node(line[0],id)
 for(let j=1;j<line.length;j++){
  const n=Math.ceil(dist(line[j-1],line[j])/28)
  for(let k=1;k<=n;k++){
   // Turns onto or off a bridge/tunnel are possible at the ends only.
   const b=node(mix(line[j-1],line[j],k/n),id,deck&&(k<n||j<line.length-1))
   connect(a,b,dist(points[a],points[b])*weight)
   a=b
  }
 }
}
for(const i of nodes.values())nearby(points[i],16,(j,d)=>{
 if(i>j&&!adj[i].some(([n])=>n===j))connect(i,j,15+3*d)
})

// X308, 螺阳 → 涂寨: three dry breaks in the mapped county road through
// town boundaries. Use the surveyed X308 endpoints (ways 895713217 and
// 895713214) only; a broad snapping radius here would also bridge canals.
const x308=id=>{
 const road=roads.find(r=>r.id==='base:'+id)
 if(metadata[id-offset]?.ref!=='X308'||!road)throw Error('Review X308 at '+id)
 return road.points
}
for(const [from,to] of [[14086,14080],[14080,14081],[14081,14082]]){
 const a=x308(from)[0],b=x308(to).at(-1),d=dist(a,b)
 const u=nodes.get(vertex(a)),v=nodes.get(vertex(b))
 if(u==null||v==null||d>185)throw Error('Review X308 seam '+from+'–'+to)
 connect(u,v,2*d+75)
}

// Match the origin and destination to nearby road vertices, allowing for
// opposite carriageways. A* favours continuous arterial roads over alleys.
function route(a,b,radius=55){
 const queue=[],cost=new Float64Array(points.length).fill(Infinity)
 const previous=new Int32Array(points.length).fill(-1),goals=new Map()
 function push(i,g,prev){
  if(g>=cost[i])return
  previous[i]=prev;cost[i]=g
  const f=g+dist(points[i],b)
  let n=queue.length
  while(n&&queue[(n-1)>>1].f>f){queue[n]=queue[(n-1)>>1];n=(n-1)>>1}
  queue[n]={i,g,f}
 }
 function pop(){
  const head=queue[0],tail=queue.pop()
  if(!queue.length)return head
  let n=0
  while(2*n+1<queue.length){
   let child=2*n+1
   if(child+1<queue.length&&queue[child+1].f<queue[child].f)child++
   if(queue[child].f>=tail.f)break
   queue[n]=queue[child];n=child
  }
  queue[n]=tail
  return head
 }
 nearby(a,radius,(i,d)=>push(i,d*3,-1))
 nearby(b,radius,(i,d)=>goals.set(i,d*3))
 let end=-1,best=Infinity
 while(queue.length&&goals.size){
  const {i,g,f}=pop()
  if(f>=best)break
  if(g!==cost[i])continue
  if(goals.has(i)&&g+goals.get(i)<best){best=g+goals.get(i);end=i}
  for(const [j,d] of adj[i])push(j,g+d,i)
 }
 if(end<0)return
 const path=[b]
 for(let i=end;i>=0;i=previous[i])path.push(points[i])
 return path.concat([a]).reverse()
}

const preview=process.argv.includes('--preview')
const pair=(a,b)=>[a,b].sort().join('>')
const done=new Set(manualSegments.map(([a,b])=>pair(a,b)))
// A new stop may split an older hand-traced route. Keep those bends and
// bridge choices when the added stations actually lie on the original trace.
const guides=new Map()
for(const [a,b,via] of manualSegments){
 const path=[station(a),...via,station(b)]
 if(!path[0]||!path.at(-1))continue
 for(const {stops} of lines){
  const start=stops.indexOf(a),end=stops.indexOf(b)
  if(start===-1||end===-1||Math.abs(end-start)<2)continue
  const order=stops.slice(Math.min(start,end),Math.max(start,end)+1)
  if(start>end)order.reverse()
  let prev=0
  for(let i=1;i<order.length;i++){
   const p=station(order[i])
   let at=-1,gap=65
   if(p)for(let j=1;j<path.length;j++){
    const q=projection(p,path[j-1],path[j]),d=dist(q,p)
    if(d>=gap)continue
    gap=d;at=j-1+dist(path[j-1],q)/(dist(path[j-1],path[j])||1)
   }
   if(prev>=0&&at>prev){
    const u=order[i-1],v=order[i]
    const part=path.slice(Math.floor(prev)+1,Math.ceil(at))
    if(part.length){
     guides.set(u+'>'+v,part)
     guides.set(v+'>'+u,part.slice().reverse())
    }
   }
   prev=at
  }
 }
}
const extra=[],missing=new Set()
for(const line of lines){
 const stops=routeStops(line)
 for(let i=1;i<stops.length;i++){
  const u=stops[i-1],v=stops[i],id=pair(u,v)
  if(done.has(id))continue
  done.add(id)
  const a=station(u),b=station(v)
  if(!a)missing.add(u)
  if(!b)missing.add(v)
  if(!a||!b)continue
  const guide=guides.get(u+'>'+v)
  const path=schematicOnly(u,v)?[a,midpoint(a,b),b]:guide?[a,...guide,b]:route(a,b)
  if(!path){missing.add(id);continue}
  const d=path.slice(1).reduce((s,q,j)=>s+dist(path[j],q),0)
  const gap=Math.max(dist(a,path[1]),dist(b,path.at(-2)))
  const spans=[...new Set(path.map(p=>inferred.get(p)).filter(Boolean))]
  if(preview||spans.length||d>2*dist(a,b))
   console.log(id,Math.round(d)+'m',Math.round(d/dist(a,b)*100)+'%',guide?'manual':Math.round(gap)+'m access',
    ...spans.map(t=>t.roadId+'~'+t.gap.toFixed(1)+'m'))
  extra.push([u,v,simplify(path)])
 }
}
console.log('Road vertices',points.length,'generated segments',extra.length)
if(missing.size){
 console.warn('Missing stations or connections:',[...missing].join(', '))
 process.exitCode=1
}else if(!preview){
 const body=extra.map(row=>' '+JSON.stringify(row)).join(',\n')
 const file=new URL('../src/transit/extraPaths.ts',import.meta.url)
 const output="// tools/build-bus-paths.mjs 自动生成。© OpenStreetMap contributors · ODbL 1.0\n"+
  "import type {Pair} from '../geometry'\n"+
  "export const extraPaths:[string,string,Pair[]][]=[\n"+body+"\n]\n"
 if(process.argv.includes('--check')){
  if(readFileSync(file,'utf8').replaceAll('\r\n','\n')!==output)throw Error('Run node tools/build-bus-paths.mjs to refresh bus paths')
 }else writeFileSync(file,output)
}
