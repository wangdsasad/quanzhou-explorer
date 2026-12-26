// Generated walks start beside an actual exterior wall. The same clearance
// callback is used for direct walks, grid edges and the final serialised path.
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const interpolate=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const length=path=>path.slice(1).reduce((d,p,i)=>d+dist(p,path[i]),0)
const snap=p=>p.map(v=>+v.toFixed(5))
const project=(p,l)=>Math.max(0,Math.min(1,((p[0]-l.a[0])*l.dx+(p[1]-l.a[1])*l.dz)/l.len**2))
const corner=(i,j)=>i*65536+j
const eps=.00002

export function exteriorWalls(parts){
 const walls=[]
 for(const [part,points] of parts.entries()){
  const ring=dist(points[0],points.at(-1))<.0001?points.slice(0,-1):points
  let area=0
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
   area+=x*v-z*u
  }
  if(Math.abs(area)<.01)continue
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=dist(a,b)
   if(len<.8)continue
   const k=Math.sign(area)/len
   walls.push({part,index:i,a,b,len,dx,dz,nx:dz*k,nz:-dx*k})
  }
 }
 return walls
}

// Some county footprints were cut into multiple pieces. Shared seams and
// concave returns are not usable entrances, even if the probe beyond is clear.
function inRing(p,ring){
 let inside=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [x,z]=ring[j],[u,v]=ring[i]
  if((z>p[1])!==(v>p[1])&&p[0]<x+(u-x)*(p[1]-z)/(v-z))inside=!inside
 }
 return inside
}

export function candidateDoors(parts,edges,height,dense=false){
 const options=[]
 for(const e of edges){
  const n=Math.min(220,Math.max(3,Math.ceil(e.len/(dense?.55:3.5))))
  const fractions=new Set([.5,.2,.8,...Array.from({length:n},(_,i)=>(i+.5)/n)])
  for(const f of fractions){
   if(Math.min(f,1-f)*e.len<.38)continue
   const anchor=interpolate(e.a,e.b,f)
   for(const gap of dense?[.82,1.2]:[1.2]){
    const p=snap([anchor[0]+e.nx*gap,anchor[1]+e.nz*gap])
    if(height(p)===null)continue
    const outside=d=>[anchor[0]+e.nx*d,anchor[1]+e.nz*d]
    if(!inRing(outside(-.03),parts[e.part])||parts.some(r=>inRing(outside(.03),r)||inRing(p,r)))continue
    // Ensure the space immediately in front of the facade is not occluded.
    if(height(outside(.69))===null||gap>1&&height(outside(.94))===null)continue
    options.push({p,anchor:snap(anchor),part:e.part,edge:e.index,t:f,gap})
   }
  }
 }
 return options
}

class Queue{
 heap=[]
 push(v){
  const h=this.heap
  let i=h.length
  while(i){
   const j=(i-1)>>1
   if(v.f>=h[j].f)break
   h[i]=h[j];i=j
  }
  h[i]=v
 }
 pop(){
  const h=this.heap,first=h[0],v=h.pop()
  if(h.length){
   let i=0
   while(2*i+1<h.length){
    let j=2*i+1
    if(j+1<h.length&&h[j+1].f<h[j].f)j++
    if(h[j].f>=v.f)break
    h[i]=h[j];i=j
   }
   h[i]=v
  }
  return first
 }
}

export function wallSearch({height,path,nearby,visible}){
 function roadsFor(doors,reach){
  const lines=new Set()
  for(const {p} of doors.filter((_,i)=>i%8===0))for(const line of nearby(p,reach)){
   if(line.bridge)continue
   lines.add(line)
  }
  const choices=[]
  for(const line of lines){
   let best=Infinity
   for(const {p} of doors)best=Math.min(best,dist(p,interpolate(line.a,line.b,project(p,line))))
   if(best<=reach)choices.push({line,d:best})
  }
  choices.sort((a,b)=>a.d-b.d)
  return choices
 }
 function target(p,line,shift=0){
  const t=project(p,line)+shift/line.len
  if(t<0||t>1)return
  const q=snap(interpolate(line.a,line.b,t)),d=dist(p,q)
  if(d<.3||height(q)===null||!visible(q,line))return
  // A target must continue along the rendered road for at least 1.5 m.
  for(const dir of [1,-1]){
   const u=t+dir*1.5/line.len
   if(u<0||u>1)continue
   const next=interpolate(line.a,line.b,u)
   if(!path([q,next])&&visible(next,line))return {q,line,d,t}
  }
 }
 function ordered(doors,roads){
  const out=[]
  for(const door of doors){
   let d=Infinity,line
   for(const r of roads){
    if(r.d>d)break
    const q=interpolate(r.line.a,r.line.b,project(door.p,r.line)),gap=dist(door.p,q)
    if(gap<d){line=r.line;d=gap}
   }
   if(line)out.push({door,d,line})
  }
  return out.sort((a,b)=>a.d-b.d)
 }
 function direct(order,roads){
  const options=[]
  for(const {door,d} of order){
   if(d>order[0].d+50)break
   for(const {line,d:lower} of roads.slice(0,12)){
    if(lower>d+17)break
    const delta=dist(door.p,interpolate(line.a,line.b,project(door.p,line)))
    if(delta<=d+17)options.push({door,line,d:delta})
   }
  }
  options.sort((a,b)=>a.d-b.d)
  const checked=new Set()
  let attempts=0
  for(const {door,line} of options){
   const hit=target(door.p,line)
   if(!hit)continue
   const code=door.p.join()+':'+hit.q.join()
   if(checked.has(code))continue
   checked.add(code)
   if(!path([door.p,hit.q]))return {door,hit,route:[door.p,hit.q]}
   if(++attempts>=24)break
  }
 }
 function search(order,roads,step,budget,wide=false){
  const starts=order.map(v=>v.door),origin=starts[0].p,targets=[],seen=new Set()
  for(const {line} of roads.slice(0,wide?120:60)){
   const start=starts.reduce((best,v)=>{
    const d=dist(v.p,interpolate(line.a,line.b,project(v.p,line)))
    return d<best.d?{d,p:v.p}:best
   },{d:Infinity})
   for(const shift of wide?[0,12,-12,32,-32,60,-60,100,-100]:[0,3,-3,8,-8,16,-16,32,-32,60,-60]){
    const hit=target(start.p,line,shift)
    if(!hit)continue
    const tag=hit.q.map(v=>Math.round(v*.6)).join()
    if(seen.has(tag))continue
    seen.add(tag);targets.push(hit)
   }
   if(targets.length>(wide?220:65))break
  }
  if(!targets.length)return
  const q=new Queue(),visited=new Set(),best=new Map(),points=new Map()
  function push(node){
   let min=Infinity,goal
   for(const hit of targets){
    const dx=hit.q[0]-node.p[0],dz=hit.q[1]-node.p[1],s=dx*dx+dz*dz
    if(s<min){goal=hit;min=s}
   }
   const h=Math.sqrt(min)
   if(h+node.g>order[0].d+(wide?550:Math.max(95,step*110)))return
   node.h=h;node.f=node.g+1.24*h;node.goal=goal
   q.push(node)
  }
  for(const door of starts)push({p:door.p,g:0,door})
  let n=0
  while(q.heap.length&&n<budget){
   const v=q.pop()
   if(v.id!==undefined){
    if(visited.has(v.id)||best.get(v.id)!==v.g)continue
    visited.add(v.id)
   }
   n++
   if(v.h<9||n%60===1){
    const goals=wide&&n%60===1?targets.filter(t=>dist(v.p,t.q)<Math.max(v.h+40,60)).slice(0,12):[]
    for(const goal of [v.goal,...goals]){
    const {q:end}=goal
    if(!path([v.p,end])){
     const rev=[end]
     for(let u=v;u;u=u.prev)rev.push(u.p)
     const route=[v.door.p]
     for(let j=rev.length-1;j>0;){
      let i=0
      while(i<j-1&&path([rev[j],rev[i]]))i++
      if(dist(route.at(-1),rev[i])>eps)route.push(rev[i])
      j=i
     }
     if(dist(v.door.p,end)>=.3&&!path(route))return {door:v.door,hit:goal,route,n}
    }
    }
   }
   const x=Math.round((v.p[0]-origin[0])/step),z=Math.round((v.p[1]-origin[1])/step)
   for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
    const id=corner(i,j)
    if(visited.has(id))continue
    let p=points.get(id)
    if(!p){p=snap([origin[0]+i*step,origin[1]+j*step]);points.set(id,p)}
    const g=v.g+dist(v.p,p)
    if((best.get(id)??Infinity)<=g+1e-6)continue
    if(height(p)===null){visited.add(id);continue}
    if(path([v.p,p]))continue
    best.set(id,g);push({id,p,g,prev:v,door:v.door})
   }
  }
 }
 function replay(parts,edges,link){
  if(!link?.path||link.path.length<2||path(link.path))return
  const p=link.path[0],q=link.path.at(-1)
  if(dist(p,q)<.3)return
  const line=[...nearby(q,2)].find(r=>r.id===link.roadId&&!r.bridge&&dist(q,interpolate(r.a,r.b,project(q,r)))<.00002)
  if(!line)return
  const hit=target(p,line,(project(q,line)-project(p,line))*line.len)
  if(!hit||dist(hit.q,q)>.00002)return
  for(const edge of edges){
   if(dist(p,interpolate(edge.a,edge.b,project(p,edge)))>1.20002)continue
   const door=candidateDoors(parts,[edge],height).find(d=>dist(d.p,p)<eps)??
    candidateDoors(parts,[edge],height,true).find(d=>dist(d.p,p)<eps)
   if(door)return {door,edge,hit:{...hit,q},route:link.path,meters:length(link.path),replayed:true}
  }
 }
 return function connect(parts,link){
  const edges=exteriorWalls(parts)
  const prior=replay(parts,edges,link)
  if(prior)return prior
  let doors=candidateDoors(parts,edges,height)
  let candidates=doors.length,attempted=0,best
  for(const [step,budget,wide] of [[2,3200],[3.5,5200,true],[1,5600],[.5,12800]]){
   if(step===1){
    doors=candidateDoors(parts,edges,height,true)
    candidates=doors.length
   }
   if(!doors.length)continue
   let roads=[]
   for(const r of wide?[525,800,1000]:[45,110,250,550,1000]){
    roads=roadsFor(doors,r)
    if(roads.length&&roads[0].d+30<r)break
   }
   if(!roads.length)continue
   attempted=roads.length
   const order=ordered(doors,roads)
   best=order[0]
   const solution=direct(order,roads)??search(order,roads,step,budget,wide)
   if(solution){
    const {door,route}=solution
    return {...solution,edge:edges.find(e=>e.part===door.part&&e.index===door.edge),candidates,attempted,meters:length(route)}
   }
  }
  return {candidates,attempted,best,reason:!edges.length?'无可用外墙':!candidates?'外墙全周无连续入口净空':!attempted?'千米内无核实路面':'候选外墙与路面间未找到连续通路'}
 }
}
