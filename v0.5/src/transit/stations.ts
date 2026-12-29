import {relief,terrainY} from '../terrain/height'
import {fitPlatforms} from './platformGround'
import * as T from 'three'
import {Bounds,clamp,type Pair,type Region} from '../geometry'
import type {Area} from '../area'
import {buildingLinks,corridors} from '../streets'
import {buildStation,middle,width} from './stationModel'
import {stationScreen,type ScreenStyle} from './stationScreens'
import {villageStops} from './villageStops'
import {courtObstacles} from './villageCourt'
import {stationSites,type Site} from './stationSites'
import {linesAt} from './planner'

export type Platform={
 name:string
 x:number
 z:number
 y:number
 door:Pair
 angle:number
 heading:number
 shelter:boolean
 span:number
 directory:number // curb position of the separate directory, zero if absent
 node?:number
}
type Ground=(x:number,z:number)=>number|null

// Index only cells with station candidates. Scan the 100-town trees and
// entrance paths once at startup, then discard this construction index.
type Vicinity={points:Pair[];segments:[Pair,Pair][];trees:Area['trees']}
function indexApproaches(data:Region,area:Area){
 const cells=new Map<number,Vicinity>()
 const cell=(v:number)=>Math.floor(v/64)
 const key=([x,z]:Site)=>cell(x)*10000+cell(z)
 for(const sites of Object.values(stationSites))for(const site of sites){
  cells.set(key(site),{points:[],segments:[],trees:[]})
 }
 // A 38 m margin includes the maximum 27 m slide along the curb plus
 // the end of the canopy. Include segments that cross a cell edge.
 function add(a:Pair,b?:Pair,tree?:Area['trees'][number]){
  const [x,z]=a,[u,v]=b??a
  for(let i=cell(Math.min(x,u)-38);i<=cell(Math.max(x,u)+38);i++){
   for(let j=cell(Math.min(z,v)-38);j<=cell(Math.max(z,v)+38);j++){
    const bucket=cells.get(i*10000+j)
    if(!bucket)continue
    if(b)bucket.segments.push([a,b])
    else bucket.points.push(a)
    if(tree)bucket.trees.push(tree)
   }
  }
 }
 for(const point of data.trees)add(point)
 for(const t of area.trees)add([t[0],t[1]],undefined,t)
 for(const s of corridors)add(s.entry)
 for(const {path} of buildingLinks)for(let i=1;i<path.length;i++)add(path[i-1],path[i])
 return (site:Site)=>cells.get(key(site))!
}

function approaches({points,segments}:Vicinity){
 return (u:number,v:number,r:number)=>{
  for(const [a,b] of points)if((u-a)**2+(v-b)**2<r*r)return true
  for(const [[a,b],[c,d]] of segments){
   const dx=c-a,dz=d-b,t=clamp(((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz||1),0,1)
   if((u-a-t*dx)**2+(v-b-t*dz)**2<r*r)return true
  }
  return false
 }
}

function locate(name:string,site:Site,walls:Bounds,floor:Ground,near:Vicinity):Platform|undefined{
 const [ox,oz,heading,offset,node]=site,c=Math.cos(heading),s=Math.sin(heading)
 const reserved=approaches(near),trees=near.trees
 const compact=linesAt(name).every(l=>l.loop)
 let fallback:Platform|undefined
 // Local +u follows traffic, +v points towards the pavement. Search along the
 // curb first. Both the waiting point and its connection to the road must work.
 for(const shift of [0,2,-2,4,-4,6,-6,9,-9,12,-12,16,-16,21,-21,27,-27]){
  if(fallback&&Math.abs(shift)>12)break
  for(const delta of [0,.75,-.6,1.5,-1.1,2.3]){
   const edge=offset+delta
   if(edge<2.8)continue
   const x=ox+c*shift-s*edge,z=oz+s*shift+c*edge,y=floor(x,z)
   if(y===null||!Number.isFinite(y)||walls.obstructed(x,z,0,.9)||reserved(x,z,1.65))continue
   const at=(u:number,v:number):Pair=>[x+c*u-s*v,z+s*u+c*v]
   function clear(u:number,v:number,r:number){
    const [a,b]=at(u,v),h=floor(a,b)
    return h!==null&&Math.abs(h-y!)<.09&&!walls.obstructed(a,b,0,r)
   }
   if(![-.84,0,.84].every(u=>clear(u,.38,.25)&&clear(u,-.48,.25)))continue
   const du=1.9,dv=-.38
   if(!clear(du,dv,.85)||!clear(du-.65,dv,.38)||!clear(du+.65,dv,.38)||
      !clear(du,dv-.65,.38)||!clear(du,dv+.65,.38))continue
   let connected=true
   for(let j=0,n=Math.ceil(edge/.24);j<=n;j++){
    if(!clear(du,dv-(edge+dv)*j/n,.46)){connected=false;break}
   }
   if(!connected)continue
   const door=at(du,dv)
   // Grow the canopy along the curb only
   // where the back wall, front approach and nearby paths all stay clear.
   const room=(u:number)=>clear(u,.47,.7)&&clear(u,-.9,.48)&&!reserved(...at(u,.1),1.25)
   let span=0
   if(!compact&&[-1,-1.8,-2.6,-3.4].every(room)){
    span=4.08
    for(const u of [-3.9,-4.4,-4.9]){
     if(!room(u))break
     span=.68-u
    }
   }
   const shelter=!!span
   const directory=shelter?[3.94,3.5].find(center=>[center-.72,center,center+.72].every(u=>
    clear(u,0,.52)&&clear(u,-.7,.38)&&!reserved(...at(u,0),1.14)))??0:0
   const angle=-heading+(shelter?.21:-.19)
   const candidate={name,x,z,y,angle,door,heading,shelter,span,directory,node}
   // Keep the original shelter where possible. If a broad tree crown would
   // cross the active screen, try another equally usable site along this curb.
   if(fallback&&(!shelter||!directory||delta<0))continue
   if(!shelter||!trees.some(([a,b,h])=>{
    const u=(a-x)*c+(b-z)*s-middle(span),v=(b-z)*c-(a-x)*s
    return Math.hypot(Math.max(0,Math.abs(u)-1.15),v)<Math.min(3.35,h*.46)
   }))return candidate
   fallback??=candidate
  }
 }
 return fallback
}

function installBounds({x,z,y,heading,span,directory}:Platform,walls:Bounds){
 const c=Math.cos(heading),s=Math.sin(heading)
 const at=(u:number,v:number):Pair=>[x+c*u-s*v,z+s*u+c*v]
 if(!span){walls.add(x,z,2.06,.26,heading,y+2.86);return}
 walls.add(...at(middle(span),.14),width(span)+.1,.29,heading,y+2.8)
 walls.add(...at(middle(span),-.23),width(span)-.1,.59,heading,y+.78)
 for(const u of [.68,.68-span])walls.add(...at(u,.14),.423,.53,heading,y+3.34)
 if(directory)walls.add(...at(directory,0),1.53,.26,heading,y+2.69)
}

export function createStations(scene:T.Scene,walls:Bounds,floor:Ground,data:Region,area:Area){
 const platforms:Platform[]=[]
 type Display=ReturnType<typeof stationScreen>&{key:string,users:number}
 const roots=new Map<Platform,{group:T.Group,displays:Display[]}>()
 const panels=new Map<string,Display>()
 const vicinity=indexApproaches(data,area)
 for(const [name,sites] of Object.entries(stationSites)){
  for(const site of sites){
   const stop=locate(name,site,walls,floor,vicinity(site))
   if(stop){
    installBounds(stop,walls)
    if(villageStops.has(name))for(const [x,z,w,d,h] of courtObstacles)
     walls.add(stop.x+x,stop.z+z,w,d,0,stop.y+h)
    platforms.push(stop)
   }
  }
 }
 if(relief)fitPlatforms(platforms,relief)
 // A pair of opposite stops can share each display, even when the models
 // themselves are independently streamed in and out of the scene.
 function acquire(name:string,kind:ScreenStyle){
  const key=kind+name
  let display=panels.get(key)
  if(!display){
   display={...stationScreen(name,kind),key,users:0}
   panels.set(key,display)
  }
  display.users++
  return display
 }
 function update(x:number,z:number,hour:number,time:number){
  for(const stop of platforms){
   const dist=(x-stop.x)**2+(z-stop.z)**2
   let root=roots.get(stop)
   if(!root&&dist<255**2){
    const displays=[acquire(stop.name,stop.shelter?'wide':'compact')]
    if(stop.directory)displays.push(acquire(stop.name,'directory'))
    const group=buildStation(stop,displays[0].material,displays[1]?.material)
    group.position.y+=terrainY(stop.x,stop.z)
    root={group,displays}
    roots.set(stop,root);scene.add(group)
    for(const display of displays)display.refresh(hour,time)
   }else if(root&&dist>340**2){
    // Leave a buffer at the draw boundary to avoid churn when walking there.
    scene.remove(root.group);roots.delete(stop)
    for(const mesh of root.group.children)(mesh as T.Mesh).geometry.dispose()
    for(const display of root.displays)if(--display.users===0){
     display.material.map!.dispose();display.material.dispose()
     display.g.canvas.width=display.g.canvas.height=0
     panels.delete(display.key)
    }
   }else if(root){
    root.group.visible=dist<255**2
    if(dist<36**2)for(const display of root.displays)display.refresh(hour,time)
   }
  }
 }
 // Only the glass faces are actionable, including on the back of the shelter.
 function onDisplay(stop:Platform,ray:T.Raycaster){
  const root=roots.get(stop)
  if(!root?.group.visible)return false
  return ray.intersectObjects(root.group.children,false).some(({object})=>
   root.displays.some(d=>d.material===(object as T.Mesh).material))
 }
 // Reserve the whole turnaround, including the gate and nearby houses.
 const clearings=platforms.map(({x,z,name})=>villageStops.has(name)?
  {x:x+5,z:z+7,radius:41}:{x,z,radius:10})
 return {platforms,update,onDisplay,clearings}
}
