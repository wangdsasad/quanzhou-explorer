import type {Bounds,Pair,Region} from '../geometry'
import {rideSamples} from './sampling'
import type {Movement} from './junctions'
import type {District,Goal} from './destinations'

export type Lane={
 kind:'car'|'walk'|'edge'
 points:Pair[]
 speed:number
 y?:number
 ys?:number[]
 park?:boolean
 road?:number
 goals?:Goal[]
 trip?:{key:string,rank:number,fast:boolean,from:District,to:District,endRoad:number,
  next:number[],sections:{road:number,side:number,slot:number,from:number,to:number}[]}
 slot?:number
 shared?:boolean
 foot?:'alley'|'sidewalk'
 head?:string
 tail?:string
 room?:number
 gates?:Movement[]
 footGates?:Movement[]
 spawnUntil?:number
 sourceSide?:number
}

const {hypot,sin,cos,min,max}=Math
const height=.013
const span=(a:Pair,b:Pair)=>hypot(a[0]-b[0],a[1]-b[1])
const mix=(a:Pair,b:Pair,t:number):Pair=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]

// Short quadratic fillets keep the centreline fixed beside the bollards and
// give the tight turns around the tower smooth tangents in both directions.
function curve(path:Pair[]){
 const out=[path[0]]
 for(let i=1;i<path.length-1;i++){
  const a=path[i-1],b=path[i],c=path[i+1],u=span(a,b),v=span(b,c)
  if(min(u,v)<.05)continue
  const turn=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(u*v)
  if(turn>.9994){out.push(b);continue}
  const radius=min(6,u*.46,v*.46),p=mix(b,a,radius/u),q=mix(b,c,radius/v)
  const steps=max(3,Math.ceil(radius*1.7))
  for(let j=0;j<=steps;j++){
   const t=j/steps
   out.push(mix(mix(p,b,t),mix(b,q,t),t))
  }
 }
 out.push(path.at(-1)!)
 return out
}

// Positive offsets are to the right in the X (east), Z (south) map.
// Inspect static props only at installation. Ease around bus shelters and
// tree beds on the carriageway side, leaving the through lane open.
function ribbon(path:Pair[],offset:number,inner=offset,walls?:Bounds){
 const samples=rideSamples(path,null,0)
 const at=(i:number,d:number):Pair=>{
  const p=samples[i]
  return [p.x-sin(p.a)*d,p.z+cos(p.a)*d]
 }
 const line=samples.map((_,i)=>at(i,offset))
 if(!walls||offset===inner)return line
 const steer=new Float32Array(line.length)
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],d=span(a,b)
  for(let j=0;j<=d;j+=.35){
   const x=a[0]+(b[0]-a[0])*j/d,z=a[1]+(b[1]-a[1])*j/d
   if(!walls.obstructed(x,z,0,.62))continue
   for(let k=i-2;k<=i+1;k++)if(k>=0&&k<line.length)steer[k]=1
   break
  }
 }
 return line.map((p,i)=>{
  const t=steer[i]||((steer[i-1]||steer[i+1]) ? .5 : 0)
  return t?mix(p,at(i,inner),t):p
 })
}

// East Street is mapped as two one-way roads. Their intermediate points
// through the circular junction differ from the pedestrian crossing lines.
export function oldTownLanes(data:Region,north:Lane[]=[],walls?:Bounds):Lane[]{
 const roads=new Map(data.roads.map(r=>[r.id,r.p]))
 const street=(...ids:string[])=>ids.flatMap((id,i)=>roads.get(id)!.slice(i?1:0))
 // End at the last full-width section before the block at the map seam.
 const south=street('294706463').slice(1,-1)
 const eastOut=street('1568580743').slice(12)
 const eastIn=street('548159188').slice(0,4).reverse()
 const west=street('166164157','904695157').slice(1)
 const result:Lane[]=[]
 const seam:Pair=[4.38,-17.2]
 const unused=new Set(north)
 function add(kind:Lane['kind'],speed:number,path:Pair[],northEnd?:'start'|'end'){
  const start=northEnd==='start'
  const far=northEnd&&north.find(l=>l.kind===kind&&span(l.points[start?l.points.length-1:0],seam)<10)
  // Do not repeat a vertex at the height change into Zhongshan North Road.
  if(far){
   const joint=start?far.points.at(-1)!:far.points[0]
   const local=curve(start?[joint,...path]:[...path,joint])
   if(start)local.shift();else local.pop()
   const flat=local.map(()=>height),raised=far.ys??far.points.map(()=>far.y??height)
   result.push({kind,speed:far.speed,points:start?[...far.points,...local]:[...local,...far.points],
    ys:start?[...raised,...flat]:[...flat,...raised]})
   unused.delete(far)
  }else result.push({kind,speed,points:curve(path),y:height,park:kind==='walk'})
 }
 // Three non-intersecting motor routes. No car ever turns into West Street.
 add('car',7.5,[[1.1,-13],[-.3,-9.1],[-3.8,-4.4],[-4.9,-.3],[-4.65,4.8],
   [-5.1,11.1],...ribbon(south,2.1)],'start')
 add('car',7.5,[...ribbon(eastIn,0).reverse(),[18.2,4.1],[10.7,.54],[7.1,-3.5],
   [5.75,-8.1],[5.85,-13.7]],'end')
 add('car',7.5,[...ribbon(south,-2.1).reverse(),[-1.9,16.25],[.57,11.2],
   [6.2,9.35],[14.29,9.77],...ribbon(eastOut,0)])
 add('edge',4.7,[[-2.3,-13.8],[-4.8,-8.8],[-7.75,-3.3],[-8.1,2.4],
   [-8.18,10.3],[-11.32,26.85],...ribbon(south,5.1)],'start')
 add('edge',4.7,[...ribbon(eastIn,-2.25).reverse(),[20.8,1.8],[14.2,-2.6],
   [10,-6.5],[9.4,-10.7],[9.2,-13.95]],'end')
 add('edge',4.7,[...ribbon(south,-5.1).reverse(),[.51,18.4],[2.8,13.9],
   [6.77,12.1],[13.34,11.8],...ribbon(eastOut,2.22)])

 // The walking street has a narrow break in the row of stone balls.
 // Keep scooters in that break, between the two streams of pedestrians.
 add('walk',3.35,[[-4.98,-14.3],[-7.72,-9.5],[-11.97,-4.27],[-16,-1.64],
   ...ribbon(west,.69)],'start')
 add('walk',3.35,[...ribbon(west,-.69).reverse(),[-17,-.12],[-13.55,1.4],
   [-9.65,5.68],[-9.64,10.5],[-12.39,18.9],[-13.04,27.72],[-14.43,30.22],
   ...ribbon(south,7.48,6.49,walls).slice(1)])
 add('walk',3.65,[...ribbon(eastIn,-5.13,-3.55,walls).reverse(),[23.7,-.55],
   [19.4,-5.16],[13.87,-10.74],[12.87,-13.17]],'end')
 add('walk',3.65,[...ribbon(south,-7.44,-6.45,walls).reverse(),[2.84,20.48],[5.1,16.93],
   [10.3,15.91],[16.45,15.84],...ribbon(eastOut,4.86,3.48,walls)])

 // Xinhua Road crosses the pedestrian axis near Kaiyuan Temple. The
 // footway along these narrow blocks is interrupted by shop fronts.
 const xinhua=street('72233668','1194723519','1194723508','1194723520','1188017021','1188017020')
 xinhua.push(...street('470674203').reverse().slice(1))
 const xinmen=street('72233706','176115653')
 for(const side of [-1,1]){
  const directed=(p:Pair[])=>side>0?p:p.reverse()
  add('car',8.35,directed(ribbon(xinhua,side*1.68)))
  add('edge',4.65,directed(ribbon(xinhua,side*3.65,side*3.27,walls)))
  const way=side>0?street('1582797701'):xinmen
  add('car',7.25,ribbon(way,.4))
  add('edge',4.4,ribbon(way,3.42))
 }
 return [...result,...unused]
}
