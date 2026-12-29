import type {Bounds,Pair} from '../geometry'
import {rideOpening,rideSamples} from './sampling'
import {oldRoad,northbound,southbound,hillEast,hillWest,mainEast,mainWest,bayNorth,baySouth} from '../rideStreetLine'
import type {Lane} from './lanes'

const {sin,cos,hypot}=Math
type Trace=ReturnType<typeof rideSamples>
type Track={points:Pair[],ys:number[],bypass?:Pair[]}

function smooth(path:Pair[]){
 const points=path.slice()
 // Short corner cuts at openings and changes of carriageway width.
 for(let pass=0;pass<2;pass++){
  let a=points[0]
  for(let j=1;j<points.length-1;j++){
   const b=points[j],c=points[j+1]
   points[j]=[(a[0]+2*b[0]+c[0])*.25,(a[1]+2*b[1]+c[1])*.25]
   a=b
  }
 }
 return points
}

// Near bus shelters and bollards the clear section of footway can disappear.
// Test the actual smoothed path once on load; extend a bypass only when the
// transition itself would catch a pole. Restrict each rescan to changed spans.
function clearPath({points,ys,bypass}:Track,walls:Bounds){
 let path=smooth(points)
 if(!bypass)return path
 let spans=[[1,path.length-1]]
 for(let pass=0;pass<8&&spans.length;pass++){
  const next:number[][]=[]
  for(const [first,last] of spans)for(let j=first;j<=last;j++){
   const [x,z]=path[j-1],[u,v]=path[j]
   for(let i=0;i<5;i++){
    const t=(i+.5)/5
    if(!walls.obstructed(x+(u-x)*t,z+(v-z)*t,0,.52))continue
    let changed=false
    for(let k=j-2;k<=j+1;k++)if(k>0&&bypass[k]&&bypass[k]!==points[k]){
     points[k]=bypass[k];ys[k]=.05;changed=true
    }
    if(changed){
     const previous=next.at(-1),end=Math.min(path.length-1,j+5)
     if(previous&&previous[1]>=j-5)previous[1]=end
     else next.push([Math.max(1,j-5),end])
    }
    break
   }
  }
  if(next.length)path=smooth(points)
  spans=next
 }
 return path
}

// 在有铺装、有中央隔离带数据的路线上生成双向车道。复用街景的断面，
// 反向车道也随双幅路间距变化，不能用固定宽度向另一侧平移。
export function outerLanes(walls:Bounds):Lane[]{
 const roads=[
  rideSamples(oldRoad,null,6.5),rideSamples(northbound,southbound,3.5),
  rideSamples(hillEast,hillWest,4.7),rideSamples(mainEast,mainWest,5.5),
  rideSamples(bayNorth,baySouth,5.5)
 ]
 const result:Lane[]=[]
 for(const side of [1,-1])for(const kind of ['car','edge','walk'] as const){
  const car=kind==='car',walk=kind==='walk'
  const track=():Track=>({points:[],ys:[],bypass:walk?[]:undefined})
  const main=track(),bay=track()
  function trace(track:Track,path:Trace,id:number){
   const verge=id<2?1.7:2.02
   for(const s of path){
    const opening=walk&&(rideOpening(s,1.84)||id===1&&path.at(-1)!.d-s.d<4||id===2&&s.d<4)
    const width=s.half-s.median
    // The first row of trees and lamps is 0.74–0.98 m outside the kerb.
    // In the breaks in the sidewalk, move along the outer edge of the asphalt.
    const carOffset=id===0?2.15:s.median+width*(id<3?.30:.5)
    const offset=car?carOffset:s.half+(walk?(opening?-.43:verge):-1.58)
    const x=s.x-side*sin(s.a)*offset,z=s.z+side*cos(s.a)*offset
    const last=track.points.at(-1)
    if(last&&hypot(last[0]-x,last[1]-z)<1.1)continue
    if(track.bypass&&!opening){
     const d=side*(s.half-.43)
     track.bypass[track.points.length]=[s.x-sin(s.a)*d,s.z+cos(s.a)*d]
    }
    track.points.push([x,z])
    track.ys.push(walk&&!opening&&(id!==0||s.d>12)?.116:.042+id*.0024)
   }
  }
  // Chaotianmen has four channelised approach arms and a 19 m central island.
  // Build both sides from south to north, reversing the west side only once.
  trace(main,roads[0],0)
  trace(main,roads[1],1)
  function via(x:number,z:number){
   main.points.push([x,z]);main.ys.push(.055)
  }
  const drift=car?0:walk?2.25:1.08
  if(side>0){
   via(100.67+drift,-1033)
   via(103.73+drift,-1041.5)
  }else{
   via(82.61-drift,-1038.26)
   via(77.25-drift*.84,-1049.3)
  }
  const radius=car?26.1:walk?32.2:29.8
  for(let j=0;j<=18;j++){
   const a=.78+drift*.03-j/18*(1.82+drift*.037)
   via(91.85+side*radius*cos(a),-1076.4+radius*sin(a))
  }
  via((side>0?99.76:83.6)+side*drift,-1115)
  trace(main,roads[2],2)
  trace(main,roads[3],3)
  trace(bay,roads[4],4)
  for(const road of [main,bay]){
   const points=clearPath(road,walls),ys=road.ys
   if(side<0){points.reverse();ys.reverse()}
   result.push({kind,points,ys,speed:car?9.5:walk?3.7:5.2})
  }
 }
 return result
}
