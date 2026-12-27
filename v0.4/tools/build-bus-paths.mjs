// node tools/build-bus-paths.mjs [--preview]
// Generates schematic linework only. The walk/ride collision graph is unaffected.
import {readFileSync,writeFileSync} from 'node:fs'
import {lines,routeStops} from '../src/transit/routes.ts'
import {stationSites} from '../src/transit/stationSites.ts'
import {manualSegments} from '../src/transit/shape.ts'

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

// Use the same clipped, projected road centre lines as the game. Connect the
// two versions of a junction locally, with a surcharge for crossing a gap.
const points=[],adj=[],nodes=new Map(),grid=new Map()
const key=(x,z)=>x*1000000+z
function node(p){
 const k=key(Math.round(p[0]*10),Math.round(p[1]*10))
 if(nodes.has(k))return nodes.get(k)
 const id=points.length
 nodes.set(k,id);points.push(p);adj.push([])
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
const {roads}=read('../expansion/world/sceneGeometry.json')
for(const {id,points:line,width} of [...roads,...read('../src/roadRouterLinks.json')]){
 if(width<3.5||/^(walk|approach|pavement):/.test(id)||id==='west:166164157')continue
 const weight=width>=9?1:width>=7?1.09:width>=5?1.26:1.85
 let a=node(line[0])
 for(let j=1;j<line.length;j++){
  const n=Math.ceil(dist(line[j-1],line[j])/28)
  for(let k=1;k<=n;k++){
   const b=node(mix(line[j-1],line[j],k/n))
   connect(a,b,dist(points[a],points[b])*weight)
   a=b
  }
 }
}
for(const [i,p] of points.entries())nearby(p,16,(j,d)=>{
 if(i>j&&!adj[i].some(([n])=>n===j))connect(i,j,15+3*d)
})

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
  const path=guide?[a,...guide,b]:route(a,b)??route(a,b,190)??route(a,b,600)
  if(!path){missing.add(id);continue}
  const d=path.slice(1).reduce((s,q,j)=>s+dist(path[j],q),0)
  const gap=Math.max(dist(a,path[1]),dist(b,path.at(-2)))
  if(preview||!guide&&gap>70||d>2*dist(a,b))
   console.log(id,Math.round(d)+'m',Math.round(d/dist(a,b)*100)+'%',guide?'manual':Math.round(gap)+'m access')
  extra.push([u,v,simplify(path)])
 }
}
console.log('Road vertices',points.length,'generated segments',extra.length)
if(missing.size){
 console.warn('Missing stations or connections:',[...missing].join(', '))
 if(!preview)process.exitCode=1
}else if(!preview){
 const body=extra.map(row=>' '+JSON.stringify(row)).join(',\n')
 writeFileSync(new URL('../src/transit/extraPaths.ts',import.meta.url),
  "// tools/build-bus-paths.mjs 自动生成。© OpenStreetMap contributors · ODbL 1.0\n"+
  "import type {Pair} from '../geometry'\n"+
  "export const extraPaths:[string,string,Pair[]][]=[\n"+body+"\n]\n")
}
