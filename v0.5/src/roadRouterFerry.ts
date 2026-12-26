import type {Pair} from './geometry'
import type {PathResult} from './explorerTypes'

export type FerryRoute={
 id:'shijing'|'nanpu',name:string,main:Pair,island:Pair,water:Pair[],points:Pair[],
 streetIds:string[],source:string,ring:Pair[]
}
export type FerryLeg={
 id:string,name:string,reverse:boolean,from:Pair,to:Pair,water:Pair[],after:Pair[],distance:number
}
export type Journey=PathResult&{ferries?:FerryLeg[]}
const data=import.meta.glob<Omit<FerryRoute,'points'>[]>('./roadRouterFerries.json',{eager:true,import:'default'})
export const ferryRoutes:FerryRoute[]=Object.values(data).flat().map(r=>({...r,points:r.water}))

// Use the continuous, untiled coastline. A single town may have both mainland
// and island addresses. A town name, proximity to a pier or an ID list cannot
// decide which side of the crossing the player currently occupies.
const zones=ferryRoutes.map(r=>{
 const xs=r.ring.map(p=>p[0]),zs=r.ring.map(p=>p[1])
 return {r,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)}
})
export function islandAt([x,z]:Pair){
 for(const {r,x0,x1,z0,z1} of zones){
  if(x<x0||x>x1||z<z0||z>z1)continue
  let inside=false
  for(let i=0,j=r.ring.length-1;i<r.ring.length;j=i++){
   const [a,b]=r.ring[i],[c,d]=r.ring[j]
   if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))inside=!inside
  }
  if(inside)return r
 }
}
type Walk=(a:Pair,b:Pair)=>PathResult
const length=(p:Pair[])=>p.slice(1).reduce((n,q,i)=>n+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0)
export function planJourney(route:Walk){
 let last:{from:Pair,to:Pair,shore?:FerryRoute,ferries:FerryLeg[],remaining:number}|undefined
 return (from:Pair,to:Pair):Journey=>{
  const a=islandAt(from),b=islandAt(to)
  if(a===b){last=undefined;return route(from,to)}
  // Replanning every metre on a return trip must not retrace the entire
  // mainland before the player has even boarded. Recompute on disembarkation.
  if(last&&a===last.shore&&to[0]===last.to[0]&&to[1]===last.to[1]){
   const moved=Math.hypot(from[0]-last.from[0],from[1]-last.from[1])
   if(moved>=1&&moved<=32){
    const first=route(from,last.ferries[0].from)
    if(!first.ok){last=undefined;return first}
    last.from=[...from]
    return {...first,distance:first.distance+last.remaining,ferries:last.ferries}
   }
  }
  last=undefined
  const ferries:FerryLeg[]=[]
  function leg(r:FerryRoute,reverse:boolean){
   const from=reverse?r.island:r.main,to=reverse?r.main:r.island
   const water=reverse?[...r.water].reverse():r.water.slice()
   ferries.push({id:r.id,name:r.name,reverse,from,to,water,after:[],distance:length([from,...water,to])})
  }
  if(a)leg(a,true)
  if(b)leg(b,false)
  // Keep the first (currently walked) segment in the walking router’s
  // incremental cache. Disembarking always triggers a new plan on land.
  let distance=0
  for(let i=ferries.length-1;i>=0;i--){
   const f=ferries[i],next=route(f.to,ferries[i+1]?.from??to)
   if(!next.ok)return next
   f.after=next.path
   distance+=f.distance+next.distance
  }
  const first=route(from,ferries[0].from)
  if(first.ok)last={from:[...from],to:[...to],shore:a,ferries,remaining:distance}
  return first.ok?{...first,ferries,distance:first.distance+distance}:first
 }
}

