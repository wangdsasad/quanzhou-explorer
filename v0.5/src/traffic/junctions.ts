import type {Pair} from '../geometry'
import type {Band} from './bands'
import {crossingSetback,shoulder} from '../roads/section'
import type {Lane} from './lanes'
import {locate,pose,type Path} from './routes'
import {rideSamples} from './sampling'
import {signalSites} from './urbanSignals'
import type {Destinations,District} from './destinations'

export type Run={id:number,points:Pair[],ends:Pair[],width:number,bands:Band[],score:number,direction:number,fast:boolean,
 rank?:number,link?:boolean}
export type Movement={zone:string,enter:number,leave:number,kind:'straight'|'right'|'left'|'crossing',
 points:Pair[],radius:number,priority:number,exit?:number,shear?:number,landings?:number,
 phase?:number,approach?:number,paired?:boolean,merge?:boolean,halfWidth?:number,oneWay?:boolean,side?:number}
type Node={key:string,x:number,z:number,pad:number,arms:Arm[],out:Edge[],incoming:Edge[],through:boolean,
 signal?:Arm,cluster?:boolean,dual?:boolean,merge?:boolean}
type Arm={node:Node,run:Run,dx:number,dz:number,before:number,after:number,pad?:number,
 origin?:Pair,outer?:boolean}
type Track={path:Path,band:Band,run:Run}
type Edge=Track&{start:number,end:number,next:Join[],from?:Node,to?:Node,source?:District,target?:District}
type Join={to:Edge,move:Movement}
type Free=(x:number,z:number,r:number)=>boolean
const {hypot,min,max,abs,round,sin,cos}=Math
const distance=(a:Pair,b:Pair)=>hypot(b[0]-a[0],b[1]-a[1])
const clamp=(x:number,l:number,h:number)=>max(l,min(h,x))
function phase(n:Node,dx:number,dz:number){
 return n.signal?+(abs(n.signal.dx*dx+n.signal.dz*dz)<.7):undefined
}
const point=(p:Path,s:number):Pair=>{const q=pose();locate(p,s,q);return [q.x,q.z]}
function measure(points:Pair[]){
 const at=new Float32Array(points.length)
 let length=0
 for(let i=1;i<points.length;i++)at[i]=length+=distance(points[i-1],points[i])
 return {points,at,length}
}
function slice(p:Path,start:number,end:number){
 const result=[point(p,start)]
 for(let i=1;i<p.at.length-1;i++)if(p.at[i]>start+.04&&p.at[i]<end-.04)result.push(p.points[i])
 result.push(point(p,end))
 return result
}
function project(p:Path,x:number,z:number){
 let best=Infinity,s=0
 for(let j=1;j<p.points.length;j++){
  const a=p.points[j-1],b=p.points[j],dx=b[0]-a[0],dz=b[1]-a[1]
  const d=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1)
  const gap=(x-a[0]-dx*d)**2+(z-a[1]-dz*d)**2
  if(gap<best){best=gap;s=p.at[j-1]+d*(p.at[j]-p.at[j-1])}
 }
 return {s,gap:Math.sqrt(best)}
}
// Only intersect same-layer, uncut polylines. Merge centimetre-identical
// endpoints into a single junction; never snap to a nearby parallel road.
function topology(runs:Run[]){
 const nodes=new Map<string,Node>(),arms=new Map<Run,Arm[]>()
 const lines=runs.map(r=>{
  arms.set(r,[])
  const p=measure(r.points)
  return r.points.slice(1).map((b,i)=>{
   const a=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=hypot(dx,dz)
   return {x:a[0],z:a[1],dx,dz,len,run:r,at:p.at[i],total:p.length,
    l:min(a[0],b[0]),r:max(a[0],b[0]),lo:min(a[1],b[1]),hi:max(a[1],b[1])}
  })
 })
 function add(n:Node,s:typeof lines[number][number],f:number){
  if(n.arms.some(q=>q.run===s.run))return
  const before=s.at+f*s.len,after=s.total-before
  const a={node:n,run:s.run,before,after,dx:s.dx/s.len,dz:s.dz/s.len}
  n.arms.push(a);arms.get(s.run)!.push(a)
  n.pad=max(n.pad,s.run.width*.5+crossingSetback)
 }
 for(let i=0;i<runs.length;i++)for(let j=0;j<i;j++){
  const r=runs[i],s=runs[j]
  if(r.id===s.id)continue
  for(const a of lines[i])for(const b of lines[j]){
   if(a.l>b.r+.01||a.r<b.l-.01||a.lo>b.hi+.01||a.hi<b.lo-.01)continue
   const det=a.dx*b.dz-a.dz*b.dx,dx=b.x-a.x,dz=b.z-a.z
   let t=0,u=0
   if(abs(det)<.25*a.len*b.len){
    // Collinear end-to-end ways are continuations, not junctions.
    let match=false
    for(let aa=0;aa<=1&&!match;aa++)for(let bb=0;bb<=1;bb++){
     if((aa?a.total-a.at-a.len:a.at)>.05||(bb?b.total-b.at-b.len:b.at)>.05||
      (a.dx*b.dx+a.dz*b.dz)*(1-2*aa)*(1-2*bb)>0||
      hypot(dx+b.dx*bb-a.dx*aa,dz+b.dz*bb-a.dz*aa)>.025)continue
     t=aa;u=bb;match=true;break
    }
    if(!match)continue
   }else{
    t=(dx*b.dz-dz*b.dx)/det;u=(dx*a.dz-dz*a.dx)/det
    if(t<-.00001||t>1.00001||u<-.00001||u>1.00001)continue
   }
   const x=a.x+t*a.dx,z=a.z+t*a.dz,key=round(x*100)+','+round(z*100)
   // Never infer a ramp from an X/Y projection. Only a verified fast
   // chain and a shared surveyed endpoint can contribute a merge.
   if(r.fast||s.fast){
    const endpoint=(r:Run)=>r.ends.some(q=>hypot(x-q[0],z-q[1])<.025)
    if(!endpoint(r)||!endpoint(s)||(!r.fast||!s.fast)&&!r.link&&!s.link)continue
    if(abs(a.dx*b.dx+a.dz*b.dz)<.71*a.len*b.len)continue
   }
   let node=nodes.get(key)
   if(!node){node={key,x,z,pad:0,arms:[],out:[],incoming:[],through:false};nodes.set(key,node)}
   add(node,a,t);add(node,b,u)
  }
 }
 for(const n of nodes.values()){
  const roads=signalSites.get(n.key)
  if(roads&&roads.every(id=>n.arms.some(a=>a.run.id===id)))
   n.signal=n.arms.find(a=>a.run.id===roads[0])
  n.merge=n.arms.some(a=>a.run.fast)
 }
 // A signal at the intersection of two divided roads can have four
 // physical corners. If their stop envelopes touch, a queue at the
 // second corner would already be standing across the first one.
 for(const n of nodes.values()){
  if(!n.signal||n.merge||!n.arms.every(a=>a.run.direction))continue
  const axis=n.signal
  const group=new Set([n])
  for(const m of group)for(const a of m.arms)for(const b of arms.get(a.run)!){
   const peer=b.node
   if(group.has(peer)||peer.signal||peer.merge||hypot(n.x-peer.x,n.z-peer.z)>23||
    abs(a.before-b.before)>m.pad+peer.pad+1.5)continue
   if(peer.arms.every(c=>c.run.direction&&c.run.width>=5&&
    max(abs(c.dx*axis.dx+c.dz*axis.dz),abs(c.dx*axis.dz-c.dz*axis.dx))>.91))group.add(peer)
  }
  if(group.size===1)continue
  const members=new Map<Run,Arm[]>()
  for(const m of group){
   for(const a of m.arms){
    const list=members.get(a.run)??[]
    list.push(a);members.set(a.run,list)
   }
   if(m!==n)nodes.delete(m.key)
  }
  n.arms=[];n.cluster=true
  for(const [r,list] of members){
   list.sort((a,b)=>a.before-b.before)
   const a=list[0],b=list.at(-1)!,extra=(b.before-a.before)/2
   a.origin=[(a.node.x+b.node.x)/2,(a.node.z+b.node.z)/2]
   a.pad=extra+max(...list.map(q=>q.node.pad))
   a.before+=extra;a.after-=extra
   a.node=n;n.arms.push(a)
   arms.set(r,arms.get(r)!.filter(q=>q===a||!group.has(q.node)))
  }
  n.pad=max(...n.arms.map(a=>a.pad!))
 }
 // Collapse two crossings of one divided street into a single conflict
 // zone. Keep both physical centrelines and a separate stop on each arm.
 for(const [r,list] of arms){
  if(r.fast)continue
  list.sort((a,b)=>a.before-b.before)
  for(let i=1;i<list.length;i++){
   const a=list[i-1],b=list[i],n=a.node,m=b.node
   if(n===m||n.arms.length!==2||m.arms.length!==2||n.signal||m.signal||n.merge||m.merge)continue
   const left=n.arms.find(q=>q.run!==r)!,right=m.arms.find(q=>q.run!==r)!
   const dp=(left.dx*right.dx+left.dz*right.dz)*left.run.direction*right.run.direction
   const spacing=b.before-a.before,across=abs(a.dx*left.dz-a.dz*left.dx)
   const gap=spacing*across-(left.run.width+right.run.width)*.5
   if(dp>-.978||across<.85||gap<1.2||gap>7||min(a.before,b.after)<9||
      min(left.before,left.after,right.before,right.after)<7||
      ((m.x-n.x)*-left.dz+(m.z-n.z)*left.dx)*left.run.direction>0)continue
   left.origin=[n.x,n.z];right.origin=[m.x,m.z]
   left.outer=right.outer=true
   left.pad=right.pad=r.width/2/across+crossingSetback
   a.pad=spacing/2+max(left.run.width,right.run.width)*.5/across+crossingSetback
   n.dual=true;n.pad=max(n.pad,a.pad)
   n.x=(n.x+m.x)/2;n.z=(n.z+m.z)/2
   n.key=[n.key,m.key].sort().join('/')
   a.before+=spacing/2;a.after-=spacing/2
   right.node=n;n.arms.push(right);list.splice(i,1)
   nodes.delete(m.key)
  }
 }
 // If a pair of junction envelopes overlap, keep the better-supported
 // node. Do not make an artificial turn between two different junctions.
 const accepted=new Set<Node>()
 function compact(a:Arm){
  // At two staggered T junctions the through road can use the narrower
  // cross street's actual opening. Preserve enough storage for a whole car.
  const other=a.node.arms.find(b=>b!==a)
  if(!other||a.node.arms.length!==2||min(a.before,a.after)<a.node.pad||
    min(other.before,other.after)>.05)return a.node.pad
  const cross=abs(a.dx*other.dz-a.dz*other.dx)
  return cross<.94?a.node.pad:min(a.node.pad,other.run.width*.5/cross+crossingSetback)
 }
 for(const n of [...nodes.values()].sort((a,b)=>Number(!!b.signal)-Number(!!a.signal)||b.arms.length-a.arms.length||b.pad-a.pad||a.x-b.x||a.z-b.z)){
  n.through=n.arms.length===2&&!n.merge&&n.arms.every(a=>abs(a.dx*n.arms[0].dz-a.dz*n.arms[0].dx)<.25)
  if(n.through)n.pad=2.8
  const tighten:Arm[]=[]
  if(n.arms.some(a=>arms.get(a.run)!.some(b=>{
   if(!accepted.has(b.node))return false
   const distance=abs(a.before-b.before)
   if(distance>=n.pad+b.node.pad+2)return false
   if(distance<compact(a)+compact(b)+6.1)return true
   tighten.push(a,b)
   return false
  })))continue
  for(const a of tighten)a.pad=compact(a)
  accepted.add(n)
 }
 for(const [r,list] of arms)arms.set(r,list.filter(a=>accepted.has(a.node)))
 return {nodes:accepted,arms}
}

// Test the whole moving footprint at short intervals, including both ends
// of a vehicle on a bend. A blocked sample splits the path, never jumps it.
function* trackLines(run:Run,free:Free,runs:Run[]){
 const samples=rideSamples(run.points,null,0),tracks:Track[]=[]
 for(const band of run.bands){
  const {kind,sign,offset}=band,r=kind==='car'?.97:kind==='edge'?.41:.31
  if(kind==='edge'&&band.shared){
   // The wider car has already tested this exact centreline against
   // solid objects, water and cut surfaces. Share its immutable geometry.
   const existing=tracks.filter(t=>t.band.kind==='car'&&t.band.sign===sign&&t.band.offset===offset)
   if(existing.length){
    for(const t of existing)tracks.push({run,band,path:{...t.path,kind:'edge',speed:band.speed,slot:0,shared:true}})
    continue
   }
  }
  const foot=kind==='foot',walk=foot&&!band.alley
  let trace:Pair[]=[]
  function finish(){
   if(trace.length>1){
    if(sign<0)trace.reverse()
    const geo=measure(trace)
    if(geo.length>=(foot?3.2:kind==='car'?7:5)){
     const path:Path={...geo,kind:foot?'walk':kind==='car'?'car':'edge',speed:band.speed,
      y:walk?.078:.018,road:run.id,slot:band.slot,sourceSide:sign,shared:band.shared,
      ...(foot?{foot:band.alley?'alley' as const:'sidewalk' as const,room:band.room}:{})}
     tracks.push({path,band,run})
    }
   }
   trace=[]
  }
  const peers=walk&&run.direction===-sign?runs.filter(b=>b!==run&&b.direction&&b.width>=6):[]
  for(const sample of samples){
   const dx=cos(sample.a),dz=sin(sample.a)
   const x=sample.x-dz*offset,z=sample.z+dx*offset
   const mid=foot?band.room/2*sign:0
   if(!free(x-dz*mid,z+dx*mid,r)){finish();continue}
   // A separately drawn carriageway has no pavement in its shared median.
   let inner=false
   for(const peer of peers){
    for(let j=1;j<peer.points.length;j++){
     const [a,b]=peer.points[j-1],u=peer.points[j][0]-a,v=peer.points[j][1]-b,len=hypot(u,v)
     if((u*dx+v*dz)*run.direction*peer.direction>-.975*len)continue
     const t=((x-a)*u+(z-b)*v)/len
     if(t<-.6||t>len+.6)continue
     const side=((a-x)*(-dz)+(b-z)*dx)*sign
     if(side>0&&abs((x-a)*v-(z-b)*u)/len<peer.width*.5+6.3){inner=true;break}
    }
    if(inner)break
   }
   if(inner){finish();continue}
   const last=trace.at(-1)
   if(last){
    const size=distance(last,[x,z])
    if(size<.07)continue
    const parts=Math.ceil(size/1.38)
    for(let k=1;k<parts;k++)if(!free(last[0]+(x-last[0])*k/parts,last[1]+(z-last[1])*k/parts,r)){
     finish();break
    }
   }
   trace.push([x,z])
  }
  finish()
  yield
 }
 return tracks
}

// A pedestrian stays on the same physical sidewalk through a T junction.
// Only an arm that actually reaches that side can introduce a crossing.
function walkway(t:Track,arms:Arm[],out:Lane[],free:Free){
 const {band,path,run}=t
 let start=0,end=path.length
 let head:string|undefined,tail:string|undefined
 const gates:Movement[]=[],cuts:[number,number][]=[]
 for(const a of arms){
  const n=a.node,{s,gap}=project(path,a.origin?.[0]??n.x,a.origin?.[1]??n.z)
  if(gap>run.width/2+1.1||n.through)continue
  const from=(band.sign===1?a.before:a.after),to=band.sign===1?a.after:a.before
  const pad=a.pad??n.pad
  if(from<pad||to<pad){
   const mouth=Math.max(...n.arms.filter(b=>b!==a).map(b=>b.run.width/2))+.8
   if(from<pad&&s+mouth>start){start=s+mouth;head=n.key}
   if(to<pad&&s-mouth<end){end=s-mouth;tail=n.key}
   continue
  }
  const pair=n.dual&&!a.outer,begin=gates.length
  let low=Infinity,high=-Infinity
  for(const b of n.arms){
   if(a===b)continue
   const cross=(a.dx*b.dz-a.dz*b.dx)*band.sign
   if(abs(cross)<.25||(cross>0?b.after:b.before)<run.width/2+.35)continue
   const shift=band.alley?0:run.width/2+shoulderCentre
   const centre=(pair||n.cluster)&&b.origin?project(path,...b.origin).s:s
   const d=centre+shift*(a.dx*b.dx+a.dz*b.dz)/cross*band.sign
   const reach=b.run.width*.5/abs(cross),lo=d-reach-.52,hi=d+reach+.52
   low=min(low,lo);high=max(high,hi)
   const p=pose();locate(path,clamp(d,0,path.length),p)
   const x=p.x-p.dz*band.room/2,z=p.z+p.dx*band.room/2
   const width=b.run.width,paint=width>=4&&width<=14&&!band.alley
   let valid=lo>1.25&&hi<path.length-1.25&&abs(cross)>.76&&width<=14&&
    !b.run.fast&&(!b.run.direction||width<6.4||pair||!!n.signal)&&!band.alley
   if(valid)for(let v=-reach-1;v<=reach+1;v+=.55){
    if(!free(x+p.dx*v,z+p.dz*v,.36)){valid=false;break}
   }
   if(!valid){cuts.push([lo,hi]);continue}
   if(!pair&&!n.cluster&&gates.some(g=>g.zone===n.key))continue
   const points:Pair[]=[]
   for(let i=0,steps=Math.ceil(2*reach/.7);i<=steps;i++){
    const v=(i/steps*2-1)*reach
    points.push([x+p.dx*v,z+p.dz*v])
   }
   const shear=(a.dx*b.dx+a.dz*b.dz)*band.sign/cross
   let landings=0
   if(paint&&abs(shear)<.42)for(const side of [-1,1]){
    let ok=true
    for(const [along,away] of [[.6,0],[1.48,0],[2.83,0],[.74,1.22],[.74,2.34],[.74,3.18]]){
     const k=(reach+along)*side+shear*away
     if(!free(x+p.dx*k-p.dz*away,z+p.dz*k+p.dx*away,.55)){ok=false;break}
    }
    if(ok)landings|=side<0?1:2
   }
   gates.push({zone:n.key,enter:lo,leave:hi,kind:'crossing',points,radius:.56,priority:100,
    exit:paint?b.run.id:undefined,shear,landings,phase:phase(n,a.dx,a.dz),paired:n.dual})
  }
  if(n.cluster){
   // With a single signal window the two halves are crossed in one
   // movement. There is no intermediate wait on a narrow divider.
   const spans=gates.slice(begin).sort((a,b)=>a.enter-b.enter)
   if(spans.length>=2){
    const first=spans[0],last=spans.at(-1)!
    gates.length=begin
    const length=last.leave-first.enter,p=pose()
    let valid=length<=24.5
    const points:Pair[]=[]
    for(let i=0,steps=Math.ceil(length/.5);i<=steps&&valid;i++){
     locate(path,first.enter+.52+(length-1.04)*i/steps,p)
     const x=p.x-p.dz*band.room*.5,z=p.z+p.dx*band.room*.5
     valid=free(x,z,.36)
     points.push([x,z])
    }
    if(valid)gates.push({...first,leave:last.leave,points,landings:((first.landings??0)&1)|((last.landings??0)&2)})
    else cuts.push([low,high])
   }
  }else if(pair){
   const spans=gates.slice(begin).sort((a,b)=>a.enter-b.enter)
   const island=spans.length===2&&spans[1].enter-spans[0].leave>=2.75
   const q=pose()
   if(island)locate(path,(spans[0].leave+spans[1].enter)/2,q)
   if(!island||!free(q.x-q.dz*band.room*.5,q.z+q.dx*band.room*.5,.86)){
    gates.length=begin
    if(low<high)cuts.push([low,high])
   }else{
    // No two lamp bases or large corner pads on the narrow safety island.
    spans[0].landings=(spans[0].landings??0)&1
    spans[1].landings=(spans[1].landings??0)&2
   }
  }
 }
 function segment(l:number,h:number){
  if(h-l<3.2)return
  const pieces=gates.filter(g=>g.enter>=l&&g.leave<=h).map(g=>({...g,enter:g.enter-l,leave:g.leave-l})).sort((a,b)=>a.enter-b.enter)
  out.push({...path,points:slice(path,l,h),gates:pieces,head:l===start?head:undefined,tail:h===end?tail:undefined})
 }
 for(const [lo,hi] of cuts.sort((a,b)=>a[0]-b[0])){
  segment(start,min(lo,end));if(hi>start){start=hi;head=undefined}
 }
 segment(start,end)
}
const shoulderCentre=(shoulder.footMin+shoulder.footMax)*.5
function divide(t:Track,arms:Arm[],edges:Edge[]){
 const {path,run,band}=t
 let start=0,from:Node|undefined
 const visits=arms.map(a=>({a,...project(path,a.origin?.[0]??a.node.x,a.origin?.[1]??a.node.z)})).sort((u,v)=>u.s-v.s)
 function emit(end:number,to?:Node){
  if(end-start<1)return
  const e:Edge={...t,start,end,next:[],from,to}
  edges.push(e);from?.out.push(e);to?.incoming.push(e)
 }
 for(const {a,s,gap} of visits){
  const n=a.node
  if(gap>run.width/2+.28)continue
  const pad=a.pad??n.pad
  const atStart=(band.sign===1?a.before:a.after)<pad
  const atEnd=(band.sign===1?a.after:a.before)<pad
  if(!atStart&&s-pad>=start+1)emit(s-pad,n)
  start=atEnd?path.length:min(path.length,s+pad)
  from=n
 }
 emit(path.length)
}
function connection(e:Edge,o:Edge,node:Node,free:Free):Join|undefined{
 if(e.band.kind!==o.band.kind||e.run===o.run&&e.band.sign!==o.band.sign)return
 const p=pose(),q=pose()
 locate(e.path,e.end,p);locate(o.path,o.start,q)
 const dot=p.dx*q.dx+p.dz*q.dz,cross=p.dx*q.dz-p.dz*q.dx
 if(dot<-.48)return
 const kind=dot>.84?'straight':cross>0?'right':'left'
 const motor=e.band.kind==='car'
 // Keep the whole vehicle and its exit clearance beyond the conflict
 // zone. Short stubs also occur when a local window slices a real road.
 if(o.end-o.start<(motor?5.4:2.85))return
 if(node.merge&&(!motor||dot<.79||!e.run.fast&&!o.run.fast))return
 if(node.merge&&[e.run,o.run].some(r=>!r.ends.some(q=>hypot(q[0]-node.x,q[1]-node.z)<.025)))return
 if(node.dual&&e.run!==o.run&&kind==='straight')return
 if(e.run===o.run&&(kind!=='straight'||o.band.slot!==e.band.slot))return
 if(node.through&&kind!=='straight')return
 if(motor){
  if(kind==='straight'&&o.band.slot!==min(e.band.slot,o.band.count-1))return
  if(kind==='right'&&(e.band.slot!==e.band.count-1||o.band.slot!==o.band.count-1))return
  if(kind==='left'&&(e.band.slot||o.band.slot))return
 }
 // No inferred left across a physical divider or a dual carriageway.
 if(kind==='left'&&(node.dual||node.arms.some(a=>a.run.width>=9.5||a.run.direction)))return
 if(kind!=='straight'&&node.arms.some(a=>a.run.direction&&a.run.width>=9.5)&&
  (e.run.direction&&e.band.slot!==e.band.count-1||o.run.direction&&o.band.slot!==o.band.count-1))return
 const dx=q.x-p.x,dz=q.z-p.z,n=hypot(dx,dz)
 if(n<2.2)return
 const leg1=kind==='straight'?n/3:(dx*q.dz-dz*q.dx)/cross
 const leg2=kind==='straight'?n/3:(p.dx*dz-p.dz*dx)/cross
 // The two tangent legs need not have equal length on an asymmetric T.
 // A single fillet radius keeps the short inside corner on the asphalt.
 const inset=kind==='straight'?0:.448*Math.min(leg1,leg2,motor?3.65:1.2)
 const f=leg1-inset,g=leg2-inset
 if(min(f,g)<(motor?1.52:.75)||max(f,g)>node.pad*1.55)return
 const radius=motor?.97:.41,steps=Math.ceil(n/.75)+2
 const from=node.arms.find(a=>a.run===e.run)?.origin,into=node.arms.find(a=>a.run===o.run)?.origin
 const points:Pair[]=[]
 for(let i=0;i<=steps;i++){
  const u=i/steps,v=1-u
  const x=p.x+dx*u*u*(3-2*u)+3*u*v*(v*f*p.dx-u*g*q.dx)
  const z=p.z+dz*u*u*(3-2*u)+3*u*v*(v*f*p.dz-u*g*q.dz)
  if(!free(x,z,radius))return
  // The vehicle's swept centre must stay in the union of the two roads.
  const lateral=Math.min(abs((x-(from?.[0]??node.x))*p.dz-(z-(from?.[1]??node.z))*p.dx)-e.run.width/2,
   abs((x-(into?.[0]??node.x))*q.dz-(z-(into?.[1]??node.z))*q.dx)-o.run.width/2)
  if(lateral>-.1)return
  points.push([x,z])
 }
 const priority=e.run.width+(kind==='straight'?4:kind==='right'?1:0)+(e.run.fast&&!e.run.link?6:0)
 return {to:o,move:{zone:node.key,enter:0,leave:measure(points).length,kind,points,radius,priority,exit:o.run.id,
  phase:phase(node,p.dx,p.dz),approach:e.run.id,paired:node.dual,merge:node.merge,
  halfWidth:e.run.width*.5,oneWay:!!e.run.direction,side:e.band.offset*e.band.sign}}
}
// Materialise only nearby, traversable journeys. Keep spawn spans on the
// first approach, never on a turn, a crossing or an appended outgoing arm.
function journey(first:Edge,join:Join|undefined,out:Lane[],places:Destinations,second=0){
 let e=first
 const points=slice(e.path,e.start,e.end),gates:Movement[]=[]
 const initial=e.end-e.start
 const sections=[{road:e.run.id,side:e.band.sign,slot:e.band.slot,from:0,to:initial}]
 let target=e
 let length=initial
 for(let step=0;join&&step<10&&length<360;step++){
  const {move,to}=join
  const enter=length
  length+=move.leave
  if(!e.to!.through)gates.push({...move,enter,leave:length})
  points.push(...move.points.slice(1),...slice(to.path,to.start,to.end).slice(1))
  sections.push({road:to.run.id,side:to.band.sign,slot:to.band.slot,from:length,to:length+to.end-to.start})
  length+=to.end-to.start
  e=to
  if(step<3)target=e
  if(e===first)break
  join=e.next[step===0?second:0]
 }
 // A vehicle must not be generated heading into an unresolved junction.
 if(e.to&&length<230||length<(first.band.kind==='car'?21:12))return
 const {run,band}=first
 const key=[run.id,band.kind,band.sign,band.slot,first.to?.key??'end',first.from?.key??'start'].join(':')
 const from=first.source??=places.district(...point(first.path,max(first.start,first.end-55)))
 const to=target.target??=places.district(...point(target.path,min(target.end,target.start+65)))
 out.push({...first.path,points,gates,spawnUntil:initial,trip:{key,rank:run.rank??1,fast:run.fast,from,to,
  endRoad:target.run.id,next:gates.slice(0,3).map(g=>g.exit!),sections}})
}
export function* connect(runs:Run[],free:Free,places:Destinations){
 const {arms,nodes}=topology(runs),out:Lane[]=[],edges:Edge[]=[]
 for(const run of runs){
  const tracks=yield* trackLines(run,free,runs)
  for(const t of tracks){
   if(t.band.kind==='foot')walkway(t,arms.get(run)!,out,free)
   else divide(t,arms.get(run)!,edges)
  }
  yield
 }
 for(const lane of out)if(lane.foot){
  places.attach({...lane,...measure(lane.points)},lane)
  yield
 }
 for(const n of nodes){
  for(const incoming of n.incoming){
   for(const outgoing of n.out){
    const j=connection(incoming,outgoing,n,free)
    if(j)incoming.next.push(j)
   }
   incoming.next.sort((a,b)=>b.move.priority-a.move.priority||b.to.end-b.to.start-(a.to.end-a.to.start))
   yield
  }
 }
 for(const e of edges){
  if(e.end-e.start<6)continue
  // One approach owns one arrival clock even when it can branch. Bound
  // alternatives rather than expanding a tree of complete city routes.
  journey(e,e.next[0],out,places)
  if(e.end-e.start>=16){
   for(let i=1;i<min(3,e.next.length);i++)journey(e,e.next[i],out,places)
   if(e.next.length<=1&&e.next[0]?.to.next.length>1)journey(e,e.next[0],out,places,1)
  }
  if(out.length%12===0)yield
 }
 return out
}
