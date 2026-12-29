import type {Pair} from '../geometry'
import {locate,pose,type Path} from './routes'
import type {Lane} from './lanes'

export type PlaceKind='home'|'shop'|'work'|'station'
export type Goal={kind:PlaceKind,s:number,id:string}
type Front={id:string,kind:PlaceKind,x:number,z:number,door?:Pair,road?:number}
export type District={home:number,shop:number,work:number,station:number}
export type Frontage={baseIndex?:number,buildings?:readonly {
 id:string,kind:string,x:number,z:number,roadPoint?:Pair,door?:Pair
}[]}
export type Stop={x:number,z:number,door:Pair}
const {abs,min,max,floor}=Math
const cell=80,key=(i:number,j:number)=>i*65536+j
const neutral=():District=>({home:0,shop:0,work:0,station:0})
export function classify(kind:string):PlaceKind|undefined{
 if(/shop|retail|commercial|mixed-use|restaurant|cafe|supermarket|商住|商铺|店面|商业|市场|餐饮|零售|超市/.test(kind))return 'shop'
 if(/office|industrial|warehouse|school|hospital|university|clinic|工厂|厂房|学校|高校|办公|医疗|医院|作坊/.test(kind))return 'work'
 if(/apartment|residential|house|dormitory|detached|住宅|民居|宿舍/.test(kind))return 'home'
}

// A small spatial index shared by pedestrians and vehicle demand. Never
// register doorway geometry as an extra road or simulate the tenants.
export function destinations(corridors:readonly Frontage[],offset:number,stops:readonly Stop[]=[]){
 const cells=new Map<number,Front[]>()
 function add(site:Front){
  const k=key(floor(site.x/cell),floor(site.z/cell))
  let a=cells.get(k)
  if(!a)cells.set(k,a=[])
  a.push(site)
 }
 for(const c of corridors)for(const b of c.buildings??[]){
  const kind=classify(b.kind)
  if(!kind)continue
  const [x,z]=b.roadPoint??[b.x,b.z]
  add({id:b.id,kind,x,z,door:b.door??[b.x,b.z],road:c.baseIndex===undefined?undefined:offset+c.baseIndex})
 }
 for(const [i,p] of stops.entries())add({id:'station/'+i,kind:'station',x:p.x,z:p.z,door:p.door})
 function near(x:number,z:number,d:number,visit:(q:Front,r:number)=>void){
  for(let i=floor((x-d)/cell);i<=floor((x+d)/cell);i++)
   for(let j=floor((z-d)/cell);j<=floor((z+d)/cell);j++){
    const a=cells.get(key(i,j))
    if(a)for(const q of a){
     const r=(q.x-x)**2+(q.z-z)**2
     if(r<=d*d)visit(q,r)
    }
   }
 }
 function district(x:number,z:number){
  const m=neutral()
  near(x,z,89,(q,r)=>{m[q.kind]+=1-.8*r/(89*89)})
  return m
 }
 // Project doors onto an actual walkable span on their own side. Use the
 // same pavement, stop short of the door, never route across a forecourt.
 function attach(path:Path,lane:Lane){
  const goals:Goal[]=[],p=pose()
  for(let s=0;s<path.length;s+=34){
   const e=min(path.length,s+34)
   locate(path,(s+e)/2,p)
   near(p.x,p.z,31,q=>{
    if(q.road!==undefined&&q.road!==path.road||goals.length>=22)return
    const station=q.kind==='station'
    const distance=station?6.8:q.road===undefined?13:15
    let best=distance*distance,at=-1
    for(let j=1;j<path.points.length;j++){
     if(path.at[j]<s||path.at[j-1]>e)continue
     const [x,z]=path.points[j-1],dx=path.points[j][0]-x,dz=path.points[j][1]-z
     const f=max(0,min(1,((q.x-x)*dx+(q.z-z)*dz)/(dx*dx+dz*dz||1)))
     const d=(q.x-x-dx*f)**2+(q.z-z-dz*f)**2
     if(d>=best)continue
     if(!station&&q.door&&path.foot!=='alley'&&(q.door[1]-z)*dx-(q.door[0]-x)*dz<0)continue
     best=d;at=path.at[j-1]+(path.at[j]-path.at[j-1])*f
    }
    if(at<s||at>=e||at<2||at>path.length-2)return
    // Stand alongside the doorway, outside both the opening and crossing.
    at+=at<path.length/2?1.28:-1.28
    if(lane.gates?.some(g=>at>g.enter-2.2&&at<g.leave+2.2)||goals.some(b=>b.id===q.id||abs(b.s-at)<1.8))return
    goals.push({kind:q.kind,s:at,id:q.id})
   })
  }
  if(goals.length)lane.goals=goals
 }
 return {district,attach}
}
export type Destinations=ReturnType<typeof destinations>
export function period(h:number){
 return h<5||h>=23?'night':h>=6.5&&h<9?'morning':h>=11&&h<13.5?'lunch':
  h>=17&&h<19.5?'evening':h>=19.5&&h<21?'dinner':'day'
}
export function interest(m:District,k:PlaceKind){
 return k==='station'?min(1,m.station):min(1,m[k]/(2+.55*(m.home+m.shop+m.work)))
}
export function attraction(k:PlaceKind,h:number){
 const time=period(h)
 switch(k){
  case 'shop':return time==='lunch'||time==='dinner'?4:time==='evening'?2.4:time==='night'?.25:1.1
  case 'work':return time==='morning'?3:time==='night'?.12:.77
  case 'station':return time==='morning'||time==='evening'?3.2:time==='night'?.12:1
  default:return time==='evening'||time==='night'?3:time==='morning'?.48:1
 }
}
