import {footageBuildings} from '../expansion/footage'
import type {Pair} from './geometry'
import type {POI} from './explorerTypes'
import {sceneGeometry,buildingLinks,streetChanges,streetById,type StreetCorridor} from './streets'
import {reviewBuildings,reviewStreets} from './explorerReview'
import {inferredCrossings} from '../expansion/world/crossings'

export type SceneRoad={id:string,points:Pair[],width:number,kind?:string,heights?:number[]}
export type BuildingLink={id:string,path:Pair[],roadId:string,streetId?:string,source?:string,inferred?:boolean}
// The integration module caches a single parse for the map, HUD, and QA.
const valid=(line:Pair[],n=2)=>Array.isArray(line)&&line.length>=n&&line.every(p=>p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]))
const source=sceneGeometry()
const rawLinks=buildingLinks
const buildings=source.buildings.filter(row=>valid(row.ring,3))
const roads=source.roads.filter(row=>valid(row.points)&&row.width>0)
const rings=new Map<string,Pair[][]>()
const indexedRoads=new Map<string,SceneRoad[]>()
function add<T>(index:Map<string,T[]>,id:string,row:T){
  const list=index.get(id)
  if(list)list.push(row)
  else index.set(id,[row])
}
// The inferred spans describe existing road slabs. They annotate the
// corresponding streets and are never drawn as a second bridge surface.
type Span=(typeof inferredCrossings)[number]
const spans=new Map(inferredCrossings.map(s=>[s.id,s]))
export const crossingNotice='按连续道路推估跨水路面 · 桥型未核实'
export const streamNotice='推估过水路面，结构未核'
const spansByStreet=new Map<string,Span[]>()
const streamSpans:Span[]=[],oldStreets=new Set<string>(),newStreets=new Set<string>()
export const isStreamSpan=(s:Span)=>s.id.startsWith('inferred5:')
for(const span of spans.values()){
  const stream=isStreamSpan(span)
  if(stream)streamSpans.push(span)
  for(const id of new Set(span.streets)){
    add(spansByStreet,id,span)
    if(stream)newStreets.add(id)
    else oldStreets.add(id)
  }
}
export function crossingsFor(id:string){
  const spans=spansByStreet.get(id)
  if(!spans)return undefined
  const stream=newStreets.has(id),legacy=oldStreets.has(id)
  return {spans,stream,legacy,waterName:spans.some(s=>s.water===6967611)?'九十九溪':stream?'窄溪':'',
    wetMeters:+spans.reduce((n,s)=>n+s.wetMeters,0).toFixed(3),
    notice:[legacy&&crossingNotice,stream&&streamNotice].filter(Boolean).join(' · ')}
}
export function crossingAnchor(span:Span):Pair{
  const line=span.points
  let d=polyLength(line)/2
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z,n=Math.hypot(dx,dz)
    if(n&&d<=n)return [x+dx*d/n,z+dz*d/n]
    d-=n
  }
  return line[0]
}
for(const b of buildings)add(rings,b.id,b.ring)
for(const r of roads)add(indexedRoads,r.id,r)
const links=new Map<string,BuildingLink>()
const duplicateLinks:string[]=[]
for(const l of rawLinks){
  if(links.has(l.id))duplicateLinks.push(l.id)
  if(valid(l.path))links.set(l.id,l)
}
const detours=new Map(streetChanges().filter(d=>!!d).map(d=>[d!.id,d!]))
export const reviewed=new Set(reviewBuildings)
export const reviewedStreets=new Set(reviewStreets)
// Retain the exact OSM source number in details and search, not on every map pin.
export const compactName=(s:string)=>s.includes('未命名')?s.replace(/\s*·?\s*(?:[a-f\d]{5,}|\d+)$/i,'').trim():s
export const buildingID=(p?:POI)=>p?.id.startsWith('building:')?p.id.slice(9):''
export function polyLength(path:Pair[]){
  let d=0
  for(let i=1;i<path.length;i++)d+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
  return d
}
export function inside(ring:Pair[],x:number,z:number){
  let yes=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [u,v]=ring[i],[a,b]=ring[j]
    if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)yes=!yes
  }
  return yes
}
export function range(points:Pair[]):[number,number,number,number]{
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const [x,z] of points){l=Math.min(l,x);t=Math.min(t,z);r=Math.max(r,x);b=Math.max(b,z)}
  return [l,t,r,b]
}
// Keep all fragments under the original ID. Choose an interior point even for
// concave outlines. The door comes only from the verified approach polyline.
function anchor(ring:Pair[]):Pair{
  const [l,t,r,b]=range(ring),x=(l+r)/2,z=(t+b)/2
  if(inside(ring,x,z))return [x,z]
  let best:Pair=ring[0],width=0
  for(let j=1;j<10;j++){
    const y=t+(b-t)*j/10,xs:number[]=[]
    for(let i=0,k=ring.length-1;i<ring.length;k=i++){
      const [u,v]=ring[i],[a,c]=ring[k]
      if((v>y)!==(c>y))xs.push(u+(a-u)*(y-v)/(c-v))
    }
    xs.sort((a,b)=>a-b)
    for(let i=1;i<xs.length;i+=2)if(xs[i]-xs[i-1]>width){width=xs[i]-xs[i-1];best=[(xs[i]+xs[i-1])/2,y]}
  }
  return best
}
function area(ring:Pair[]){
  let sum=0
  for(let i=0,j=ring.length-1;i<ring.length;j=i++)sum+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1]
  return Math.abs(sum)
}
const anchors=new Map<string,Pair>()
function building(id:string){
  const parts=rings.get(id)??[],link=links.get(id)
  if(parts.length&&!anchors.has(id)){
    const largest=parts.reduce((a,b)=>area(b)>area(a)?b:a)
    anchors.set(id,anchor(largest))
  }
  return {id,rings:parts,anchor:anchors.get(id),link:link??null,reviewed:reviewed.has(id),present:parts.length>0}
}
export function buildingDirectory(corridors:StreetCorridor[]){
  const evidenced=new Map(footageBuildings.map(b=>[b.buildingId,b.streetId]))
  const byBuilding=new Map<string,StreetCorridor>()
  for(const c of corridors)for(const b of c.buildings)if(reviewed.has(b.id)||links.has(b.id)&&!links.get(b.id)?.streetId)byBuilding.set(b.id,c)
  const rows=new Map<string,POI>()
  const has=(id:string)=>rings.has(id)&&(reviewed.has(id)||links.has(id)||evidenced.has(id))
  // Most buildings are never inspected. Hold only the current town's worth
  // of detailed cards, and resolve street metadata lazily from the link.
  function get(id:string){
    if(!has(id))return
    if(rows.has(id))return rows.get(id)
    const {link,anchor}=building(id)
    if(!anchor)return
    const c=byBuilding.get(id)??streetById(link?.streetId??evidenced.get(id)??'')
    const kind=c?'街景楼':id.includes('-lot:')?'底图楼':'独立轮廓'
    const suffix=id.includes(':')?id.split(':').at(-1):id.replace(/^osm-way-/,'').replace(/-p\d+-\w+$/,'').slice(-8)
    const model=id.startsWith('q5-')&&c?.buildings.find(b=>b.id===id)
    const desc=link?'楼前步道 '+polyLength(link.path).toFixed(1)+' 米'+(model?'。'+(model.basis==='footprint'?'按底图轮廓建模，层高、外观和门位为推估。':'楼体位置、外观和门位均为推估。'):link.inferred&&link.source?'。'+link.source:' · '+link.roadId):'入口待核，暂不提供楼前步行或导航。'
    const name=model&&c&&!evidenced.has(id)?compactName(c.name)+' · '+model.floors+' 层'+(model.kind==='retail'?'店面':'街景楼'):(c?.name||kind)+' · '+suffix
    rows.set(id,{id:'building:'+id,name,category:kind,kind:'facade',town:c?.town??'',
      district:c?.district??'',x:anchor[0],z:anchor[1],door:link?.path[0]??anchor,description:desc})
    if(rows.size>2048)rows.delete(rows.keys().next().value!)
    return rows.get(id)
  }
  return {get,has}
}
function summary(){
  return {source:'sceneGeometry.json',ready:!!buildings.length&&!!roads.length,buildingParts:buildings.length,
    buildingIds:rings.size,roadParts:roads.length,roadIds:indexedRoads.size,linkCount:links.size,detourCount:detours.size,
    invalidBuildings:source.buildings.length-buildings.length,invalidRoads:source.roads.length-roads.length,
    invalidLinks:rawLinks.length-links.size,duplicateLinks,unmatchedLinks:[...links.keys()].filter(id=>!rings.has(id)),
    reviewedBuildings:reviewBuildings.length,reviewedStreets:reviewStreets.length,
    inferredSpans:spans.size,crossingStreets:spansByStreet.size,
    inferredSpans5:streamSpans.length,crossingStreets5:newStreets.size,
    legacySpans:spans.size-streamSpans.length,legacyCrossingStreets:oldStreets.size,
    unmatchedCrossingStreets:[...spansByStreet.keys()].filter(id=>!streetById(id)),
    missingGeometry:reviewBuildings.filter(id=>!rings.has(id)),missingLinks:reviewBuildings.filter(id=>!links.has(id))}
}
export const landmarkAnchors=new Map<string,Pair>()
export const sceneData={buildings,roads,rings,links,spans,streamSpans,detours,indexedRoads,building,summary}

// Restrict the selection overlay to stretches supported by rendered pavement.
// Never restore a discarded survey line just because a street is selected.
// Pack the actual pavement segments, not whole roads. A long road can cross
// hundreds of tiles, but a query needs only the segments in its own tile.
// Each cell stores offsets into shared Float64 values in a flat Int32 array.
const cellSize=64
const tile=(x:number,z:number)=>Math.floor(x/cellSize)*65536+Math.floor(z/cellSize)
function pavement(){
  const values=new Float64Array(roads.reduce((n,r)=>n+r.points.length-1,0)*7)
  const cells=new Map<number,number>()
  let end=0
  for(const {id,points,width} of roads){
    const cap=/^(region|base|approach):/.test(id)?Math.min(.26*width,.475):0
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],dx=points[j][0]-x,dz=points[j][1]-z,n=Math.hypot(dx,dz)
      if(n<.001)continue
      values[end++]=x;values[end++]=z;values[end++]=dx;values[end++]=dz
      values[end++]=n;values[end++]=width/2;values[end++]=cap
    }
  }
  // Two passes avoid allocating a JS object/array for each segment or tile.
  // Subdividing only the index bounds keeps diagonal roads cheap. Intersection
  // tests below always use the original endpoints and original cap.
  function index(assign?:(k:number,i:number)=>void){
    for(let i=0;i<end;i+=7){
      const x=values[i],z=values[i+1],dx=values[i+2],dz=values[i+3],pad=values[i+5]+1
      const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/(cellSize*2)))
      let a=x,b=z
      for(let step=1;step<=steps;step++){
        const u=x+dx*step/steps,v=z+dz*step/steps
        const l=Math.floor((Math.min(a,u)-pad)/cellSize),r=Math.floor((Math.max(a,u)+pad)/cellSize)
        const t=Math.floor((Math.min(b,v)-pad)/cellSize),f=Math.floor((Math.max(b,v)+pad)/cellSize)
        for(let m=l;m<=r;m++)for(let j=t;j<=f;j++){
          const key=m*65536+j
          if(assign)assign(key,i)
          else cells.set(key,(cells.get(key)??0)+1)
        }
        a=u;b=v
      }
    }
  }
  index()
  let size=0
  for(const [key,n] of cells){size+=n;cells.set(key,size);size++}
  const offsets=new Int32Array(size).fill(-1)
  index((key,i)=>{const slot=cells.get(key)!-1;cells.set(key,slot);offsets[slot]=i})
  let last=NaN,start=-1
  function covers([x,z]:Pair){
    const k=tile(x,z)
    if(k!==last){last=k;start=cells.get(k)??-1}
    if(start<0)return false
    for(let j=start;offsets[j]!==-1;j++){
      const i=offsets[j],a=values[i],b=values[i+1],dx=values[i+2],dz=values[i+3]
      const n=values[i+4],d=values[i+5],cap=values[i+6],along=((x-a)*dx+(z-b)*dz)/n
      if(along>=-cap&&along<=n+cap&&Math.abs((z-b)*dx-(x-a)*dz)<=d*n)return true
    }
    return false
  }
  return {covers,segments:end/7,cells:cells.size,packedBytes:values.byteLength+offsets.byteLength}
}
let pavementIndex:ReturnType<typeof pavement>|undefined
export function pavementStats(){
  const {segments,cells,packedBytes}=pavementIndex??=pavement()
  return {segments,cells,packedBytes}
}
// Report real coverage separately from the annotation. A metadata record
// never turns into a road or certifies walkability on its own.
export function crossingCoverage(span:Span){
  const {covers}=pavementIndex??=pavement()
  let samples=0,uncovered=0
  for(let i=1;i<span.points.length;i++){
    const [x,z]=span.points[i-1],dx=span.points[i][0]-x,dz=span.points[i][1]-z
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)*4))
    for(let j=i===1?0:1;j<=n;j++){
      samples++
      if(!covers([x+dx*j/n,z+dz*j/n]))uncovered++
    }
  }
  return {samples,uncovered}
}
const painted=new Map<string,Pair[][]>()
export function streetPaint(id:string){
  const c=streetById(id)
  return c?pavementPaint(c):[]
}
// A connection may partly reuse existing slabs. Clip its selection overlay
// against the same exported surfaces as the street, including grade changes.
export function pavementPaint(c:{id:string,points:Pair[]}){
  const cached=painted.get(c.id)
  if(cached)return cached
  const onSurface=(pavementIndex??=pavement()).covers
  const segments:Pair[][]=[]
  let current:Pair[]=[]
  for(let i=1;i<c.points.length;i++){
    const [x,z]=c.points[i-1],dx=c.points[i][0]-x,dz=c.points[i][1]-z
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)))
    for(let j=i===1?0:1;j<=n;j++){
      const p:Pair=[x+dx*j/n,z+dz*j/n]
      if(onSurface(p))current.push(p)
      else{if(current.length>1)segments.push(current);current=[]}
    }
  }
  if(current.length>1)segments.push(current)
  if(painted.size>=256)painted.delete(painted.keys().next().value!)
  painted.set(c.id,segments)
  return segments
}
