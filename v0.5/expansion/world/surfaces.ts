import type {Pair} from '../../src/geometry'

type CoastEdge={a:Pair,b:Pair}
const gridStep=256
const gridKey=(x:number,z:number)=>x+','+z

/** A right-hand coastal strip must end at the opposite shore. Sweep each source
 * segment along its seaward normal; split where the blocking edge changes. Both
 * the water mesh and its collider consume exactly these trapezoids. */
export function coastalBands(lines:Pair[][],width=260,opposite:Pair[][]=[]){
 const grid=new Map<string,CoastEdge[]>(),edges:CoastEdge[]=[],rings:Pair[][]=[]
 function cells([x,z]:Pair,[u,v]:Pair,pad:number,visit:(key:string)=>void){
  for(let i=Math.floor((Math.min(x,u)-pad)/gridStep);i<=Math.floor((Math.max(x,u)+pad)/gridStep);i++)
   for(let j=Math.floor((Math.min(z,v)-pad)/gridStep);j<=Math.floor((Math.max(z,v)+pad)/gridStep);j++)visit(gridKey(i,j))
 }
 // Closed water polygons already represent the extension. Use those shores as
 // clipping edges of the old strips without generating a second water layer.
 function register(line:Pair[],emit:boolean){for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i]
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<.1)continue
  const edge={a,b}
  if(emit)edges.push(edge)
  cells(a,b,0,key=>{const bucket=grid.get(key)??[];bucket.push(edge);grid.set(key,bucket)})
 }}
 for(const line of lines)register(line,true)
 for(const line of opposite)register(line,false)
 for(const edge of edges){
  const {a,b}=edge,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),c=dx/length,s=dz/length
  const project=([x,z]:Pair):Pair=>[(x-a[0])*c+(z-a[1])*s,(z-a[1])*c-(x-a[0])*s]
  const point=(t:number,h:number):Pair=>[a[0]+c*t-s*h,a[1]+s*t+c*h]
  const near=new Set<CoastEdge>()
  cells(a,b,width,key=>{for(const other of grid.get(key)??[])near.add(other)})
  const cuts=[0,length],limits:{lo:number,hi:number,slope:number,offset:number}[]=[]
  for(let t=150;t<length;t+=150)cuts.push(t)
  for(const other of near){
   if(other===edge)continue
   const [u,v]=project(other.a),[x,z]=project(other.b)
   // From sea to land the opposite directed edge runs backward.
   if(x>=u-1e-7||x>=length||u<=0||Math.max(v,z)<=0||Math.min(v,z)>=width)continue
   const slope=(v-z)/(u-x),offset=v-slope*u
   let lo=Math.max(0,x),hi=Math.min(length,u)
   if(Math.abs(slope)>1e-9){
    const start=-offset/slope,end=(width-offset)/slope
    lo=Math.max(lo,Math.min(start,end));hi=Math.min(hi,Math.max(start,end))
   }
   if(hi-lo<1e-6)continue
   cuts.push(lo,hi);limits.push({lo,hi,slope,offset})
  }
  cuts.sort((a,b)=>a-b)
  for(let i=1;i<cuts.length;i++){
   const lo=cuts[i-1],hi=cuts[i],t=(lo+hi)/2
   if(hi-lo<1e-6)continue
   let top=width,slope=0
   for(const line of limits)if(t>line.lo&&t<line.hi){
    const h=line.offset+t*line.slope
    if(h>=0&&h<top){top=h;slope=line.slope}
   }
   const p=point(lo,0)
   rings.push([p,point(hi,0),point(hi,Math.max(0,top+slope*(hi-t))),point(lo,Math.max(0,top+slope*(lo-t))),p])
  }
 }
 return rings
}

type Axis={a:Pair,b:Pair,width:number}
function area(ring:Pair[]){
 let twice=0
 for(let i=0,j=ring.length-1;i<ring.length;j=i++)twice+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1]
 return Math.abs(twice)/2
}
function split(ring:Pair[],signed:(p:Pair)=>number){
 const inside:Pair[]=[],outside:Pair[]=[]
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[j],b=ring[i],u=signed(a),v=signed(b)
  if((u>0)!==(v>0)){
   const f=u/(u-v),p:Pair=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
   inside.push(p);outside.push(p)
  }
  ;(v>0?outside:inside).push(b)
 }
 return {inside,outside}
}
/** Trim ONLY coarse rectangular proxies crossed by an at-grade street.
 * Subtract bounded road strips, keeping convex pieces for render + collision.
 * Abandon ambiguous repairs if they would consume most of a building. */
export function trimProxy(box:Pair[],axes:Axis[]):Pair[][]|undefined{
 const original=area(box)
 let polygons=[box]
 for(const {a,b,width} of axes){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
  if(length<.1)continue
  const c=dx/length,s=dz/length,r=Math.max(1.15,width/2+.25)
  const along=([x,z]:Pair)=>(x-a[0])*c+(z-a[1])*s
  const lateral=([x,z]:Pair)=>(z-a[1])*c-(x-a[0])*s
  const planes:((p:Pair)=>number)[]=[p=>lateral(p)-r,p=>-lateral(p)-r,p=>along(p)-length-1,p=>-along(p)-1]
  polygons=polygons.flatMap(poly=>{
   let remaining=poly
   const kept:Pair[][]=[]
   for(const plane of planes){
    const {inside,outside}=split(remaining,plane)
    if(area(inside)<1e-5)return [poly]
    if(area(outside)>1)kept.push(outside)
    remaining=inside
   }
   return kept
  })
  if(polygons.length>40)return
 }
 const retained=polygons.reduce((sum,poly)=>sum+area(poly),0)
 if(retained>=original-.001||retained<Math.max(8,original*.45))return
 return polygons
}

// Project a street axis into the existing rectangular pavement. Merge coverage
// intervals first, then draw only the unpaved intervals between them.
type PavedLine={a:Pair,b:Pair,width:number,geoRoadId?:string}
export function pavementGaps(a:Pair,b:Pair,roads:Iterable<PavedLine>){
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),c=dx/length,s=dz/length
 const covered:Pair[]=[]
 for(const road of roads){
  if(road.geoRoadId)continue
  const [x,z]=road.a,u=road.b[0]-x,v=road.b[1]-z,n=Math.hypot(u,v)
  if(n<.1)continue
  const co=u/n,si=v/n,ax=a[0]-x,az=a[1]-z
  let lo=0,hi=length
  function intersect(p:number,q:number,min:number,max:number){
   if(Math.abs(q)<1e-9)return p>=min&&p<=max
   const l=(min-p)/q,h=(max-p)/q
   lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h))
   return hi>lo
  }
  if(!intersect(ax*co+az*si,c*co+s*si,-.05,n+.05))continue
  if(!intersect(az*co-ax*si,s*co-c*si,-road.width/2,road.width/2))continue
  covered.push([lo,hi])
 }
 covered.sort((a,b)=>a[0]-b[0])
 const result:Pair[]=[]
 let end=0
 for(const [lo,hi] of covered){
  if(lo>end+.08)result.push([end,lo])
  end=Math.max(end,hi)
 }
 if(length>end+.08)result.push([end,length])
 return result
}
