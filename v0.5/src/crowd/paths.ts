import type {Bounds,Pair,Region} from '../geometry'
import {locate,pose,roadIndex,type Path} from '../../../v0.4/src/traffic/routes'
import type {Place,Walk} from './types'

type Street={district:string,town:string,name:string,width:number,buildings?:unknown[]}
type Platform={x:number,z:number,heading:number,y:number,door:Pair}
export type WalkMap={
 streets:(x:number,z:number)=>ReturnType<ReturnType<typeof roadIndex>>
 platforms:readonly Platform[]
 alleys:Region['roads']
 floor:(x:number,z:number)=>number|null
 streetAt?:(x:number,z:number,range:number)=>{street:Street}|undefined
}
export type Walks=Walk[]&{place:Place,floor:WalkMap['floor']}
const {abs,sin,cos,min,max}=Math

function district(x:number,z:number,street:Street|undefined,hasPavement:boolean,stop:boolean):Place{
 if(x*x+z*z<62*62||x<0&&x> -730&&abs(z-x*.166)<36)return 'scenic'
 const old=x> -840&&x<250&&z> -550&&z<520
 const central=old||x> -300&&x<330&&z<0&&z> -2590||
  !!street&&/^(丰泽区|鲤城区)$/.test(street.district)
 if(central){
  if(old&&abs(z-x*.21)<76||stop||street&&(street.buildings?.length??0)>=6)return 'shops'
  return 'city'
 }
 if(stop||street&&(street.width>=8||(street.buildings?.length??0)>=4))return 'centre'
 return street||hasPavement?'town':'country'
}

// A station is a short waiting strip facing the kerb. Keep the door and
// timetable clear. A crossing is traversed only after testing the traffic gap.
function shortPath(x:number,z:number,dx:number,dz:number,y:number):Path{
 const length=2*Math.hypot(dx,dz)
 return {kind:'walk',points:[[x-dx,z-dz],[x+dx,z+dz]],length,at:new Float32Array([0,length]),speed:1,y}
}
const crossing=shortPath(17,6.55,-sin(.23)*6.85,cos(.23)*6.85,.022)

export function footpaths(map:WalkMap,walls:Pick<Bounds,'obstructed'>){
 // The historic quarter also has foot alleys too narrow for vehicle routes.
 const alleys=roadIndex(map.alleys.filter(r=>r.w>=2&&r.w<=4&&r.p.length>1)
  .map(r=>({kind:'walk',points:r.p,y:.015,speed:1})))
 const p=pose(),q=pose()
 return (x:number,z:number):Walks=>{
  const {walk,edge,car}=map.streets(x,z)
  const paths:Walk[]=[]
  // Vehicle paths already carry cumulative distances and heights. Copy only
  // the local interval, never the geometry or the index's mutable span list.
  const seen=new Map<Path,Walk>()
  const lanes=alleys(x,z,75).walk
  for(const spans of [walk,edge,lanes])for(const span of spans){
   const {path,start,end}=span
   if((span.x-x)**2+(span.z-z)**2>102*102)continue
   const verge=path.kind==='edge'
   if(spans===lanes&&walk.some(w=>(span.x-w.x)**2+(span.z-w.z)**2<28*28))continue
   if(verge&&walk.some(w=>(span.x-w.x)**2+(span.z-w.z)**2<14*14))continue
   const existing=seen.get(path)
   if(existing){existing.start=min(existing.start,start);existing.end=max(existing.end,end);continue}
   const west=span.x< -16&&span.x> -717&&abs(span.z-span.x*.166)<20
   const broad=west||!!path.ys||path.park
   const entry:Walk={path,start,end,kind:verge?'verge':'sidewalk',
    offset:verge?1.14:broad?1.04:.72,room:verge?1.62:broad?1.83:.84}
   if(spans===lanes){entry.kind='alley';entry.offset=.48;entry.room=.85}
   seen.set(path,entry);paths.push(entry)
  }
  // A pair of separately mapped carriageways can have a narrow grassy
  // median. Skip the strip when a parallel motor lane runs on either side.
  for(let i=paths.length-1;i>=0;i--){
   const r=paths[i]
   if(r.path.ys||r.path.park||r.kind==='alley')continue
   locate(r.path,(r.start+r.end)*.5,p)
   let left=false,right=false
   for(const s of car){
    const u=s.x-p.x,v=s.z-p.z
    if(abs(u)>16||abs(v)>16||abs(u*p.dx+v*p.dz)>10)continue
    const separation=v*p.dx-u*p.dz-r.offset
    if(abs(separation)>8.5)continue
    locate(s.path,(s.start+s.end)*.5,q)
    if(abs(q.dx*p.dx+q.dz*p.dz)<.97)continue
    if(separation>0)right=true
    else left=true
   }
   if(left&&right)paths.splice(i,1)
  }
  if((x-17)**2+(z-6.55)**2<60*60)
   paths.push({kind:'crossing',path:crossing,start:0,end:crossing.length,offset:0,room:.33})
  let stop=false
  for(const p of map.platforms){
   if((p.x-x)**2+(p.z-z)**2>68*68)continue
   const c=cos(p.heading),s=sin(p.heading),u=p.x-1.55*c+s*.9,v=p.z-1.55*s-c*.9
   if(walls.obstructed(u,v,p.y,.32)||(u-p.door[0])**2+(v-p.door[1])**2<1.6**2)continue
   const path=shortPath(u,v,c*.64,s*.64,p.y+.018)
   paths.push({kind:'stop',path,start:0,end:path.length,offset:0,room:0})
   stop=true
  }
  const place=district(x,z,map.streetAt?.(x,z,54)?.street,!!walk.length,stop)
  return Object.assign(paths,{place,floor:map.floor})
 }
}
