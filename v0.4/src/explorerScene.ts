import type {Pair} from './geometry'
import type {POI} from './explorerTypes'
import {sceneGeometry,buildingLinks,streetChanges,streetById,type StreetCorridor} from './streets'
import {reviewBuildings,reviewStreets} from './explorerReview'
import {inferredCrossings} from '../expansion/world/crossings'

export type SceneRoad={id:string,points:Pair[],width:number}
export type BuildingLink={id:string,path:Pair[],roadId:string}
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
const spansByStreet=new Map<string,typeof inferredCrossings>()
for(const span of inferredCrossings)for(const id of new Set(span.streets))add(spansByStreet,id,span)
export const crossingNotice='按连续道路推估跨水路面 · 桥型未核实'
export function crossingsFor(id:string){
  const spans=spansByStreet.get(id)
  if(!spans)return undefined
  return {spans,waterName:spans.some(s=>s.water===6967611)?'九十九溪':'',
    wetMeters:+spans.reduce((n,s)=>n+s.wetMeters,0).toFixed(3),notice:crossingNotice}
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
  const byBuilding=new Map<string,StreetCorridor>()
  for(const c of corridors)for(const b of c.buildings)byBuilding.set(b.id,c)
  const rows=new Map<string,POI>()
  for(const id of new Set([...reviewed,...links.keys()])){
    const {link,anchor}=building(id)
    if(!anchor)continue
    const c=byBuilding.get(id)
    const kind=c?'街景楼':id.includes('-lot:')?'底图楼':'独立轮廓'
    const suffix=id.includes(':')?id.split(':').at(-1):id.replace(/^osm-way-/,'').replace(/-p\d+-\w+$/,'').slice(-8)
    const desc=link?'楼前步道 '+polyLength(link.path).toFixed(1)+' 米 · '+link.roadId:'入口待核，暂不提供楼前步行或导航。'
    rows.set(id,{id:'building:'+id,name:(c?.name||kind)+' · '+suffix,category:kind,kind:'facade',town:c?.town??'',
      district:c?.district??'',x:anchor[0],z:anchor[1],door:link?.path[0]??anchor,description:desc})
  }
  return rows
}
function summary(){
  return {source:'sceneGeometry.json',ready:!!buildings.length&&!!roads.length,buildingParts:buildings.length,
    buildingIds:rings.size,roadParts:roads.length,roadIds:indexedRoads.size,linkCount:links.size,detourCount:detours.size,
    invalidBuildings:source.buildings.length-buildings.length,invalidRoads:source.roads.length-roads.length,
    invalidLinks:rawLinks.length-links.size,duplicateLinks,unmatchedLinks:[...links.keys()].filter(id=>!rings.has(id)),
    reviewedBuildings:reviewBuildings.length,reviewedStreets:reviewStreets.length,
    inferredSpans:inferredCrossings.length,crossingStreets:spansByStreet.size,
    unmatchedCrossingStreets:[...spansByStreet.keys()].filter(id=>!streetById(id)),
    missingGeometry:reviewBuildings.filter(id=>!rings.has(id)),missingLinks:reviewBuildings.filter(id=>!links.has(id))}
}
export const landmarkAnchors=new Map<string,Pair>()
export const sceneData={buildings,roads,rings,links,detours,indexedRoads,building,summary}

// Restrict the selection overlay to stretches supported by rendered pavement.
// Never restore a discarded survey line just because a street is selected.
const tiles=new Map<number,SceneRoad[]>()
const key=(x:number,z:number)=>Math.floor(x/128)*65536+Math.floor(z/128)
const long:SceneRoad[]=[]
for(const road of roads){
  const [l,t,r,b]=range(road.points),d=road.width/2+1
  if((r-l+2*d)*(b-t+2*d)>6e6){long.push(road);continue}
  for(let i=Math.floor((l-d)/128);i<=Math.floor((r+d)/128);i++)
    for(let j=Math.floor((t-d)/128);j<=Math.floor((b+d)/128);j++)addTile(i*65536+j,road)
}
function addTile(k:number,road:SceneRoad){
  const list=tiles.get(k)
  if(list)list.push(road)
  else tiles.set(k,[road])
}
function onSurface([x,z]:Pair){
  const covers=(r:SceneRoad)=>{
    const line=r.points,d=r.width/2
    const cap=/^(region|base|approach):/.test(r.id)?Math.min(.26*r.width,.475):0
    for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b
      const n=Math.hypot(dx,dz)
      if(n<.001)continue
      const along=((x-a)*dx+(z-b)*dz)/n
      if(along>=-cap&&along<=n+cap&&Math.abs((z-b)*dx-(x-a)*dz)<=d*n)return true
    }
    return false
  }
  return tiles.get(key(x,z))?.some(covers)||long.some(covers)
}
const painted=new Map<string,Pair[][]>()
export function streetPaint(id:string){
  const cached=painted.get(id)
  if(cached)return cached
  const c=streetById(id)
  if(!c)return []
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
  painted.set(id,segments)
  return segments
}
