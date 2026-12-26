import type {Pair} from '../../src/geometry'
import type {Corridor,GeoStreet} from './streets'

export type Detour={id:string,points:Pair[],reason:string,entry?:Pair,originalPoints?:Pair[]}
const valid=(v:unknown):v is Pair=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)
const distance=(a:Pair,b:Pair)=>Math.hypot(b[0]-a[0],b[1]-a[1])
function nearest(p:Pair,points:Pair[]){
 let gap=Infinity,heading=0,entry=p
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
  if(!dx&&!dz)continue
  const t=Math.max(0,Math.min(1,((p[0]-x)*dx+(p[1]-z)*dz)/(dx*dx+dz*dz)))
  const q:Pair=[x+t*dx,z+t*dz],d=distance(p,q)
  if(d<gap){gap=d;heading=Math.atan2(dx,dz);entry=q}
 }
 return {gap,heading,entry}
}
// The archived trace remains available for provenance and scene deduplication.
// No building or source records change when a walking alignment is substituted.
export function applyDetours(corridors:Corridor[],streets:GeoStreet[],patches:Detour[],errors:string[]){
 const byId=new Map(corridors.map(c=>[c.id,c])),roads=new Map(streets.map(r=>[r.roadId,r]))
 const changed=new Set<string>()
 // A junction can move only as one group, with every incident corridor
 // retaining the very same new position. This includes both ends of a loop.
 const ends=new Map<string,{id:string,side:0|1}[]>()
 for(const c of corridors)for(const side of [0,1] as const){
  const point=c.points?.at(side?-1:0)
  if(!point)continue
  const key=point.join(','),list=ends.get(key)??[]
  list.push({id:c.id,side});ends.set(key,list)
 }
 // Two unshared ends have a source junction with a public road just
 // inland. These are deliberately narrow exceptions. The incoming trace
 // and the receiving road must both still reach the new terminal.
 const terminals=new Map<string,{old:Pair,point:Pair,way:number,line:Pair[]}>([
  ['jn-r2-road-ec19fbbe6d508d5b',{old:[-288.46,13403.68],point:[-292.4,13402.26],way:360908457,line:[[-292.4,13402.26],[-233.91,13273.27]]}],
  ['js-r2-241af86f9d3126',{old:[-13674.46,11324.48],point:[-13677.852,11323.618],way:1019292127,line:[[-13695.27,11316.02],[-13674.46,11324.48]]}]
 ])
 function connected(a:Pair,b:Pair,c:Corridor){
  if(distance(a,b)<.001)return true
  const links=ends.get(a.join(','))??[]
  const joint=terminals.get(c.id)
  if(links.length===1&&joint&&distance(a,joint.old)<.001&&distance(b,joint.point)<.001)
   return nearest(b,c.points).gap<.01&&nearest(b,joint.line).gap<.5
  return new Set(links.map(l=>l.id)).size>1&&links.every(({id,side})=>{
   const updated=patches.find(r=>r?.id===id)?.points?.at(side?-1:0)
   return valid(updated)&&distance(updated,b)<.001
  })
 }
 for(const patch of patches){
  const c=byId.get(patch?.id),r=c&&roads.get(c.roadId)
  const invalid=(msg:string)=>errors.push('detour '+patch?.id+': '+msg)
  if(!c||!r||r.town!==c.town){invalid('unmatched corridor or geo street');continue}
  if(changed.has(c.id)){invalid('duplicate correction');continue}
  const {points,entry,reason}=patch
  if(!Array.isArray(points)||points.length<2||!points.every(valid)||!reason?.trim()||entry!==undefined&&!valid(entry)){
   invalid('missing geometry or reason');continue
  }
  const old=c.points
  if(old.length!==r.points.length||old.some((p,i)=>distance(p,r.points[i])>.03)||
   (patch.originalPoints&&JSON.stringify(old)!==JSON.stringify(patch.originalPoints))){
   invalid('source trace mismatch');continue
  }
  if(!connected(old[0],points[0],c)||!connected(old.at(-1)!,points.at(-1)!,c)){
   invalid('disconnected endpoints');continue
  }
  const landing=nearest(entry??c.entry,points)
  if(!Number.isFinite(landing.gap)||entry&&landing.gap>Math.max(1,c.width/2)){
   invalid('invalid projected entry');continue
  }
  changed.add(c.id)
  c.originalPoints=old;c.originalEntry=c.entry;c.originalHeading=c.heading
  r.originalPoints=r.points
  c.points=r.points=points
  c.detourReason=r.detourReason=reason
  c.entry=entry??(landing.gap<=.1?c.entry:landing.entry)
  if(entry||landing.gap>.1)c.heading=landing.heading
 }
 return changed
}
