import type {Pair} from '../geometry'
import type {Lane} from './lanes'
import type {Movement} from './junctions'
import {locate,pose} from './routes'
import {signalRoads} from './survey'

// Gameplay placements only. Keep the surveyed catalogue reproducible.
// The first road defines the phase axis. All named arms must be present.
export const cityJunctions=[
 {name:'东街与南俊路',x:440.2,z:97.3,roads:[50,245,268]},
 {name:'西湖街与新华路',x:-982.5,z:-1313.4,roads:[0,111,687]},
 {name:'义全街与天后路',x:-42.23,z:1707.23,roads:[2533,2806]},
 {name:'迎津街与津坂路',x:784.84,z:1779.63,roads:[2364,2365]}
]
export const westJunction={name:'西街与新华路',x:-720.41,z:-124.62}
export const zoneOf=({x,z}:{x:number,z:number})=>Math.round(x*100)+','+Math.round(z*100)
export const signalSites=new Map(signalRoads)
for(const site of cityJunctions)signalSites.set(zoneOf(site),site.roads)

// West Street has hand-drawn continuous routes. Project the junction onto
// each real ribbon instead of replacing the historic quarter's routing.
export function westSignals(lanes:Lane[]){
 const {x,z}=westJunction,zone=zoneOf(westJunction),render:Lane[]=[]
 for(const lane of lanes){
  const points=lane.points
  let station=0,nearest=6**2,length=0
  const at=new Float32Array(points.length)
  for(let i=1;i<points.length;i++){
   const [u,v]=points[i-1],dx=points[i][0]-u,dz=points[i][1]-v,d=Math.hypot(dx,dz)
   if(d>.01&&Math.abs(u-x)<d+6&&Math.abs(v-z)<d+6){
    const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(d*d)))
    const dist=(u+t*dx-x)**2+(v+t*dz-z)**2
    if(dist<nearest){nearest=dist;station=length+t*d}
   }
   at[i]=length+=d
  }
  if(station<15||length-station<15)continue
  const path={...lane,at,length},p=pose()
  locate(path,station,p)
  const west=Math.abs(p.dx)>.8
  if(west!==(lane.kind==='walk'))continue
  const phase=west?1:0,approach=west?166164157:1194723519
  function gate(foot:boolean):Movement{
   const half=west?5:4,margin=foot?.52:3.5
   const enter=station-half-margin,leave=station+half+margin
   const reach=foot?half:half+margin,steps=Math.ceil(2*reach/.55)
   // Separate the two zebra strips from the slow riders in the centre.
   // Pedestrians take this offset only while crossing the junction.
   const offset=foot?(west?1.36:1.14):0
   const trace:Pair[]=[]
   for(let j=0;j<=steps;j++){
    locate(path,station-reach+2*reach*j/steps,p)
    trace.push([p.x-p.dz*offset,p.z+p.dx*offset])
   }
   return {zone,enter,leave,points:trace,kind:foot?'crossing':'straight',phase,approach,
    exit:foot&&west?1194723519:undefined,priority:foot?100:west?8:14,radius:foot?.56:lane.kind==='car'?.97:.41,
    halfWidth:west?4:5,side:foot?offset:Math.sqrt(nearest)}
  }
  lane.gates=[gate(false)]
  if(lane.kind==='car')render.push(lane)
  else{
   lane.footGates=[gate(true)]
   if(west)render.push({...lane,foot:'sidewalk',gates:lane.footGates})
  }
 }
 return render
}
