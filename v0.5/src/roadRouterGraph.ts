import type {Pair,V} from './geometry'
import type {Sources} from './explorerTypes'
import {villageStops} from './transit/villageStops.ts'
import {museumWay} from './ridePath'
import {retiredRoads,roadLinks,separated,sceneGeometry,roadAccess,mappedCuts,SEPARATE,FORBIDDEN,type RoadLink} from './roadRouterData'

export const distance=(a:Pair,b:Pair)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export const mix=(a:Pair,b:Pair,t:number):Pair=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
export function project(p:Pair,a:Pair,b:Pair){
 const dx=b[0]-a[0],dz=b[1]-a[1]
 return Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)))
}
type Segment={a:number,b:number,bridge:boolean,road:number,width:number,weight:number,cuts?:number[],stamp:number}
export type Edge={a:number,b:number,cost:number,deck?:boolean,passage?:string}
type Near={id:number,edge:Edge,p:Pair,d:number}
const cell=96
const key=(i:number,j:number)=>i*65536+j
const world=([x,z,a]:V,points:Pair[]):Pair[]=>points.map(([u,v])=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)])

// Retain only the compact adjacency list and a local edge index after construction.
// A segment is split at geometric intersections, including unsampled T junctions.
export function makeGraph({area,old,corridors}:Sources,links:RoadLink[]=roadLinks){
 const retired=retiredRoads(corridors)
 const flags=roadAccess(area.roads.length)
 const cuts=mappedCuts(area.roads)
 const points:Pair[]=[],adj:number[][]=[],edges:Edge[]=[]
 const nodes=new Map<number,number>(),grid=new Map<number,number[]>(),lines:Segment[]=[]
 const tips:{node:number,road:number,width:number}[]=[]
 const abutments=new Set<number>()
 // Split at a centimetre, with enough signed Z range for the outer towns.
 const station=([x,z]:Pair)=>Math.round(x*100)*33554432+Math.round(z*100)
 const spans=new Map<number,Set<number>>()
 function sharedSpan(a:Pair,b:Pair){
  const u=station(a),v=station(b)
  return spans.get(Math.min(u,v))?.has(Math.max(u,v))
 }
 // Two surveyed spans may share a branch at a bend of the longer deck.
 // Only a surveyed end can introduce this junction, never a computed cut.
 for(const [index,[,,bridge,p]] of area.roads.entries())if((bridge||flags[index]&SEPARATE)&&p.length){
  if(flags[index]&FORBIDDEN)continue
  abutments.add(station(p[0]));abutments.add(station(p[p.length-1]))
  for(let i=1;i<p.length;i++){
   const u=station(p[i-1]),v=station(p[i]),k=Math.min(u,v)
   const ends=spans.get(k)??new Set<number>()
   ends.add(Math.max(u,v));spans.set(k,ends)
  }
 }
 function vertex(p:Pair,deck=false){
  // Match source rounding within a centimetre. Reuse the stored world coordinate.
  const k=station(p)+(deck?2**52:0)
  let i=nodes.get(k)
  if(i===undefined){i=points.length;nodes.set(k,i);points.push(p);adj.push([])}
  return i
 }
 function cells(a:Pair,b:Pair,r:number,visit:(k:number)=>void){
  const x0=Math.floor((Math.min(a[0],b[0])-r)/cell),x1=Math.floor((Math.max(a[0],b[0])+r)/cell)
  const z0=Math.floor((Math.min(a[1],b[1])-r)/cell),z1=Math.floor((Math.max(a[1],b[1])+r)/cell)
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++)visit(key(i,j))
 }
 function insert(k:number,index:number){
  const rows=grid.get(k)
  if(rows)rows.push(index)
  else grid.set(k,[index])
 }
 function cut(s:Segment,i:number){
  if(i!==s.a&&i!==s.b)(s.cuts??=[]).push(i)
 }
 function intersect(s:Segment,t:Segment){
  if(s.bridge||t.bridge||s.a===t.a||s.a===t.b||s.b===t.a||s.b===t.b)return
  const a=points[s.a],b=points[s.b],c=points[t.a],d=points[t.b]
  const dx=b[0]-a[0],dz=b[1]-a[1],ux=d[0]-c[0],uz=d[1]-c[1],det=dx*uz-dz*ux
  if(Math.abs(det)<1e-7)return
  const x=c[0]-a[0],z=c[1]-a[1],u=(x*uz-z*ux)/det,v=(x*dz-z*dx)/det
  if(u<0||u>1||v<0||v>1)return
  const crossing=vertex(mix(a,b,u))
  cut(s,crossing);cut(t,crossing)
 }
 let serial=0,stamp=0
 const passages=new Map<number,string>()
 const existing=new Map<number,Segment>()
 function line(p:Pair[],width:number,bridge=false,weight=1,corrected=false,firstTip=true,lastTip=true,passage?:string){
  if(p.length<2)return
  const road=++serial
  if(passage)passages.set(road,passage)
  let a=vertex(p[0])
  if(firstTip&&(bridge||!sharedSpan(p[0],p[1])))tips.push({node:a,road,width})
  for(let i=1;i<p.length;i++){
   // A corrected walk can copy several original bridge segments in either
   // direction. Only the indexed deck may carry those segments. Adding another
   // copy at street level would create false turns onto the road underneath.
   if(!bridge&&sharedSpan(p[i-1],p[i])){a=vertex(p[i]);continue}
   const n=Math.ceil(distance(p[i-1],p[i])/cell)
   for(let j=1;j<=n;j++){
    const point=j===n?p[i]:mix(p[i-1],p[i],j/n)
    // Structure interiors must not share vertices with ground traffic or a
    // coincident bend on another deck. Only their two landings use the grid.
    const interior=!!passage&&(j<n||i<p.length-1)
    const b=interior?points.length:vertex(point,bridge&&(j<n||i<p.length-1&&!abutments.has(station(p[i]))))
    if(interior){points.push(point);adj.push([])}
    if(a===b)continue
    if(!corrected&&retired(points[a],points[b])){a=b;continue}
    const k=Math.min(a,b)*16777216+Math.max(a,b),prev=existing.get(k)
    if(prev){prev.weight=Math.min(prev.weight,weight);a=b;continue}
    const s:Segment={a,b,road,width,weight,bridge,stamp:0}
    existing.set(k,s)
    stamp++
    cells(points[a],points[b],0,key=>{
     for(const id of grid.get(key)??[]){
      const other=lines[id]
      if(other.stamp===stamp)continue
      other.stamp=stamp
      intersect(s,other)
     }
     insert(key,lines.length)
    })
    lines.push(s)
    a=b
   }
  }
  if(lastTip&&(bridge||!sharedSpan(p[p.length-2],p[p.length-1])))tips.push({node:a,road,width})
 }
 for(const [index,[w,,bridge,p]] of area.roads.entries()){
  if(flags[index]&FORBIDDEN)continue
  const mask=cuts?.get(index),deck=!!bridge||!!(flags[index]&SEPARATE)
  if(!mask){line(p,w,deck);continue}
  // The county renderer cuts open water out of a road by station. Do not
  // reconnect the two newly exposed ends with the junction snapping pass.
  let part=[p[0]],first=true
  for(let j=1;j<p.length;j++){
   const a=p[j-1],b=p[j],len=distance(a,b)
   if(!part.length&&len>.04)part.push(mix(a,b,.04/len))
   let end=0
   for(const span of mask.get(j-1)??[]){
    if(span.mode>=0)continue
    const before=span.start-.04
    if(before>end)part.push(mix(a,b,before/len))
    line(part,w,deck,1,false,first,false)
    first=false;end=Math.max(end,span.end+.04)
    part=end<len?[mix(a,b,end/len)]:[]
   }
   if(end<len||!len)part.push(b)
  }
  line(part,w,deck,1,false,first,true)
 }
 for(const r of old.roads)line(r.p,r.w)
 for(const c of corridors)line(c.points,c.width,separated(c),1,!!c.originalPoints)
 if(area.sites.length)for(const {path} of villageStops.values())line(path,2.8)
 if(area.sites.length)for(const c of links)line(c.points,c.width,!!c.separated,1.18,false,true,true,c.separated?c.id:undefined)
 if(area.sites.length)for(const r of sceneGeometry().roads){
  if(r.id.startsWith('approach:'))line(r.points,r.width,true)
  else if(r.id.startsWith('walk:')&&!r.id.startsWith('walk:luoyang'))line(r.points,r.width)
  else if(r.id.startsWith('pavement:'))line(r.points,r.width)
 }
 if(area.sites[0]){
  line(museumWay(area.sites[0]).route.points,5,false,.94)
  // Clock tower bypass and the two walkways drawn in the monastery courtyard.
  line([[24,8.4],[15,6.9],[6,5.1],[1,4.3],[-3,3.24],[-6,1.82],[-12,-1.8]],5)
  line([[-563,-87],[-562,-147],[-565,-197]],4)
  line([[-664,-148],[-562,-147],[-481,-147]],4)
 }
 // The Luoyang model's deck bends away from the simplified OSM chord.
 // Keep bridge interiors separate from roads crossing below the span.
 if(area.sites[3])line(world(area.sites[3],[[0,-365.77],[-8.53,-222.41],[-8.98,-214.31],
  [-12.98,-133.83],[-16.03,98.41],[-15.29,145.2],[-8.97,159.89],[-5.87,197.15],[0,365.77]]),4.5,true)

 function link(a:number,b:number,weight:number,deck=false,passage?:string){
  if(a===b)return
  const cost=distance(points[a],points[b])*weight
  for(const id of adj[a]){
   const edge=edges[id]
   if(edge.a===b||edge.b===b){edge.cost=Math.min(cost,edge.cost);return}
  }
  const id=edges.length
  adj[a].push(id);adj[b].push(id)
  edges.push({a,b,cost,deck})
  if(passage)edges[id].passage=passage
 }
 // Reconcile small gaps at road ends, but never snap to the middle of a bridge.
 // These joins are just candidates and receive the same collision tests as roads.
 for(const {node,road,width} of tips){
  const token=++stamp
  const p=points[node],r=Math.min(12,Math.max(4,width/2+6))
  const matches=new Map<number,{s:Segment,foot:Pair,d:number}>()
  cells(p,p,r,k=>{
   for(const i of grid.get(k)??[]){
    const s=lines[i]
    if(s.stamp===token||s.road===road||s.a===node||s.b===node||s.bridge)continue
    s.stamp=token
    const a=points[s.a],b=points[s.b],t=project(p,a,b)
    const foot=mix(a,b,t),d=distance(p,foot)
    if(d<=Math.max(3,Math.min(r,(width+s.width)*.5+.4))&&d<(matches.get(s.road)?.d??Infinity))
     matches.set(s.road,{s,foot,d})
   }
  })
  for(const {s,foot} of [...matches.values()].sort((a,b)=>a.d-b.d).slice(0,3)){
   const id=vertex(foot)
   cut(s,id);link(node,id,1.35)
  }
 }
 grid.clear()
 for(const s of lines){
  let a=s.a
  if(s.cuts){
   const p=points[a]
   s.cuts.sort((i,j)=>distance(p,points[i])-distance(p,points[j]))
   for(const b of s.cuts){link(a,b,s.weight,s.bridge);a=b}
  }
  link(a,s.b,s.weight,s.bridge,passages.get(s.road))
 }
 nodes.clear();existing.clear();spans.clear();lines.length=tips.length=0
 edges.forEach(({a,b},i)=>cells(points[a],points[b],0,k=>insert(k,i)))
 function nearby(p:Pair,r:number){
  const seen=new Set<number>(),out:Near[]=[]
  cells(p,p,r,k=>{
   for(const id of grid.get(k)??[]){
    if(seen.has(id))continue
    seen.add(id)
    const edge=edges[id],a=points[edge.a],b=points[edge.b]
    const q=mix(a,b,project(p,a,b)),d=distance(p,q)
    if(d<=r)out.push({id,edge,p:q,d})
   }
  })
  return out.sort((a,b)=>a.d-b.d)
 }
 return {points,edges,adj,nearby}
}
