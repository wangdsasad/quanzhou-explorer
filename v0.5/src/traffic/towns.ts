import type {Bounds,Pair} from '../geometry'
import type {Tags} from '../roads/section'
import {travelBands} from './bands'
import {connect,type Run} from './junctions'
import {destinations,type Frontage,type Stop} from './destinations'
import {expressRoads,signalDirections,surveyOffset} from './survey'
type Road=[number,number,number,Pair[]]
type Cuts=Map<number,Map<number,{start:number,end:number}[]>>
export type TownMap={
 roads:Road[],offset:number,cuts:Cuts,access?:Uint8Array,directions?:Int8Array
 tags?:(id:number)=>Tags|undefined
 corridors:readonly (Frontage&{points:Pair[],originalPoints?:Pair[]})[]
 stops?:readonly Stop[]
 floor:(x:number,z:number)=>number|null
}
const {abs,min,max,hypot,floor}=Math
const grid=256,reach=176
const key=(i:number,j:number)=>i*65536+j
const square=(x:number,z:number)=>key(floor(x/grid),floor(z/grid))

// Store only road numbers in the coarse index. No offscreen paths, actors,
// timers or copies of the county geometry. Long survey lines cross many tiles.
export function townLanes(map:TownMap,walls:Pick<Bounds,'obstructed'>){
 const {roads,access,cuts,offset,directions}=map
 const places=destinations(map.corridors??[],offset??0,map.stops)
 const cells=new Map<number,number[]>()
 for(let i=0;i<roads.length;i++){
  const [w,,bridge,p]=roads[i]
  if(w<1.05||bridge||(access?.[i]??0)&2||p.length<2)continue
  let last=Infinity
  for(let j=1;j<p.length;j++){
   const [x,z]=p[j-1],dx=p[j][0]-x,dz=p[j][1]-z
   const n=max(1,Math.ceil(max(abs(dx),abs(dz))/grid))
   for(let k=j===1?0:1;k<=n;k++){
    const id=square(x+dx*k/n,z+dz*k/n)
    if(id===last)continue
    last=id
    let ids=cells.get(id)
    if(!ids)cells.set(id,ids=[])
    if(ids[ids.length-1]!==i)ids.push(i)
   }
  }
 }
 const free=(x:number,z:number,r:number)=>!walls.obstructed(x,z,.018,r)&&map.floor(x,z)===0
 // Clip before smoothing. Never connect across a cut in the paved surface,
 // an overpass, or the far side of an offscreen bend.
 function collect(id:number,cx:number,cz:number,runs:Run[]){
  const [width,,,path]=roads[id],gaps=cuts.get(id)
  let points:Pair[]=[],length=0,near=Infinity
  function flush(){
   if(length>=3.2&&near<=reach){
    const score=near+max(0,7-width)*1.3+max(0,38-length)*.17
    const tags=map.tags?.(id),legacy=offset===surveyOffset?signalDirections.get(id):undefined
    const direction=legacy??directions?.[id]??tags?.direction??0
    const fast=/^(trunk|motorway)/.test(tags?.highway??'')
    const bands=travelBands(width,roads[id][1],access?.[id]??0,tags,direction,fast&&offset===surveyOffset&&expressRoads.has(id))
    if(bands.length)runs.push({id,points,ends:[path[0],path.at(-1)!],width,bands,score,direction,fast,link:tags?.highway?.endsWith('_link'),
     rank:fast?4:/^(primary|secondary)/.test(tags?.highway??'')||width>=10?3:width>=7.5?2:1})
   }
   points=[];length=0;near=Infinity
  }
  for(let j=1;j<path.length;j++){
   const [x,z]=path[j-1],[u,v]=path[j]
   if(min(x,u)>cx+reach||max(x,u)<cx-reach||min(z,v)>cz+reach||max(z,v)<cz-reach){
    if(points.length)flush()
    continue
   }
   const n=hypot(u-x,v-z)
   if(n<.1)continue
   const dx=(u-x)/n,dz=(v-z)/n,t=dx*(cx-x)+dz*(cz-z)
   const cross=dx*(cz-z)-dz*(cx-x)
   if(abs(cross)>reach){if(points.length)flush();continue}
   const span=Math.sqrt(reach*reach-cross*cross)
   function append(from:number,to:number){
    const a=max(from,t-span),b=min(to,t+span)
    if(b-a<.05)return
    const ax=x+a*dx,az=z+a*dz,last=points.at(-1)
    if(last&&hypot(last[0]-ax,last[1]-az)>.12)flush()
    if(!points.length)points.push([ax,az])
    points.push([x+b*dx,z+b*dz])
    length+=b-a;near=min(near,hypot(cross,max(0,a-t,t-b)))
   }
   let from=0
   const slices=gaps?.get(j-1)
   if(slices)for(const part of slices){
    append(from,part.start);flush();from=part.end
   }
   append(from,n)
  }
  flush()
 }

 return function* localRoads(x:number,z:number){
  const ids=new Set<number>(),runs:Run[]=[]
  // One tile of padding covers diagonal corner crossings between index samples.
  const d=reach+grid/2
  for(let i=floor((x-d)/grid);i<=floor((x+d)/grid);i++){
   for(let j=floor((z-d)/grid);j<=floor((z+d)/grid);j++){
    const list=cells.get(key(i,j))
    if(list)for(const id of list)ids.add(id)
   }
  }
  for(const id of ids)collect(id,x,z,runs)
  runs.sort((a,b)=>a.score-b.score||a.id-b.id)
  // Bound local pair tests even in dense old surveys. Keep a margin beyond
  // the 96 m active radius so that a turn can reach its outgoing road.
  return yield* connect(runs.filter((r,i)=>i<16&&(r.score<132||i<4)),free,places)
 }
}
