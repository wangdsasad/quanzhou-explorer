import {xinhuaPoint} from '../infillRoads'
import type {Pair} from '../geometry'
import type {Path} from '../traffic/routes'
import type {Walks} from './paths'

// Feed the paved centres into the regular crowd solver. It retains the
// district budget, resident avoidance, terrain following and night cutoff.
export function courtyardWalks(base:(x:number,z:number)=>Walks,active:()=>boolean){
 const routes:Path[]=[
  [[132.7,10.2],[132.7,29],[134.4,33],[138,35.7],[149,36.6],[166,35],[188,35.25],[198.7,33.5],[202,30],[202,10.2]],
  [[151,36],[159,44],[163,51],[164,57],[161,64],[153,71],[151,76.5],[152,82],[156,86],[166,88],[179,87]],
  [[166,35],[166,42],[170,51],[175,57],[183,61],[191,62],[199.5,66],[199,73],[193,81]]
 ].map(row=>{
  const at=new Float32Array(row.length)
  const points=row.map(([s,t],i):Pair=>{
   if(i)at[i]=at[i-1]+Math.hypot(s-row[i-1][0],t-row[i-1][1])
   const {x,z}=xinhuaPoint(s,t)
   return [x,z]
  })
  return {kind:'walk',points,at,length:at[at.length-1],y:.052,speed:1}
 })
 return (x:number,z:number)=>{
  const paths=base(x,z)
  if(active())for(const path of routes){
   if(!path.points.some(([u,v])=>(x-u)**2+(z-v)**2<58**2))continue
   paths.push({path,kind:'alley',start:0,end:path.length,offset:.17,room:.78,maxPeople:path===routes[0]?2:1})
  }
  return paths
 }
}
