import {Bounds,type Pair,type Region} from '../../geometry'
import {westEntrance} from '../../clockJunction'
import type {CarSpec} from '../garage'
import {oldRoad,northbound,southbound,hillEast,hillWest,mainEast,mainWest,bayNorth,baySouth,arms} from '../../rideStreetLine'

const {sin,cos,abs,min,max}=Math

// Only the surveyed carriageways are open to cars. The general floor
// also includes the walkable scenery between streets and beyond this route.
function carriageways(data:Region){
 type Segment={x:number,z:number,u:number,v:number,inv:number,r2:number}
 const cells=new Map<number,Segment[]>()
 const cell=(p:number)=>Math.floor(p/32)
 function add(points:Pair[],r:number){
  for(let n=1;n<points.length;n++){
   const [x,z]=points[n-1],[a,b]=points[n],u=a-x,v=b-z
   const line={x,z,u,v,inv:1/(u*u+v*v||1),r2:r*r}
   for(let i=cell(min(x,a)-r);i<=cell(max(x,a)+r);i++)
    for(let j=cell(min(z,b)-r);j<=cell(max(z,b)+r);j++){
     const id=i*10000+j
     if(!cells.has(id))cells.set(id,[])
     cells.get(id)!.push(line)
    }
  }
 }
 for(const road of data.roads)if(road.k===1&&road.w>=6&&road.n!=='西街')add(road.p,road.w/2)
 add(oldRoad,6.5)
 for(const line of [northbound,southbound])add(line,3.5)
 for(const line of [hillEast,hillWest,...arms])add(line,4.7)
 for(const line of [mainEast,mainWest,bayNorth,baySouth])add(line,5.5)
 return (x:number,z:number)=>{
  if(x*x+z*z<14**2||(x-91.85)**2+(z+1076.4)**2<34**2)return true
  const nearby=cells.get(cell(x)*10000+cell(z))
  if(nearby)for(const l of nearby){
   const u=x-l.x,v=z-l.z,t=min(1,max(0,(u*l.u+v*l.v)*l.inv))
   if((u-t*l.u)**2+(v-t*l.v)**2<=l.r2)return true
  }
  return false
 }
}

export function createContact(walls:Bounds,floor:(x:number,z:number)=>number|null,bounds:number[],data:Region,vehicle:()=>CarSpec){
 const paved=carriageways(data)
 const west=new Bounds(),road=data.roads.find(r=>r.id==='166164157')
 const entrance=road&&westEntrance(road)
 const westLimit=7.45,westHint='西街步行区，请停车步行'
 if(entrance){
  const {crossing,point}=entrance
  // Leave the entire zebra crossing and the pedestrian gate clear.
  west.add(...point(westLimit,0),.18,2*crossing.half+4.8,crossing.angle,1)
 }
 // The front tyres can leave the paved apron before the bumper reaches
 // the zebra crossing. Explain that stop without changing the road mask.
 function roadHint(x:number,z:number){
  if(entrance){
   const {angle,half}=entrance.crossing,[ox,oz]=entrance.point(0,0)
   const u=x-ox,v=z-oz,along=u*cos(angle)+v*sin(angle)
   if(along>=0&&along<=westLimit&&abs(v*cos(angle)-u*sin(angle))<=half)return westHint
  }
  return '请沿机动车道行驶'
 }
 const normal={x:0,z:0}
 const [minX,minZ,maxX,maxZ]=bounds
 function ground(x:number,z:number){return floor(x,z)??0}

 // Car right/left axis (c,-s), forward axis (s,c). Bounds use the opposite
 // angular convention. Test all four separating axes and use the shallowest
 // overlap for sliding. No shared world position is modified by a probe.
 function intersects(index:Bounds,x:number,z:number,c:number,s:number,w:number,l:number){
  const dx=abs(c)*w+abs(s)*l,dz=abs(s)*w+abs(c)*l
  const endX=Math.floor((x+dx)/12),endZ=Math.floor((z+dz)/12)
  for(let i=Math.floor((x-dx)/12);i<=endX;i++)for(let j=Math.floor((z-dz)/12);j<=endZ;j++){
   const blocks=index.cells.get(i*10000+j)
   if(!blocks)continue
   for(const b of blocks){
    const u=x-b.x,v=z-b.z
    const parallel=abs(c*b.c-s*b.s),cross=abs(s*b.c+c*b.s)
    const bu=u*b.c+v*b.s,du=b.u+w*parallel+l*cross-abs(bu)
    if(du<=0)continue
    const bv=v*b.c-u*b.s,dv=b.v+w*cross+l*parallel-abs(bv)
    if(dv<=0)continue
    const side=u*c-v*s,dw=w+b.u*parallel+b.v*cross-abs(side)
    if(dw<=0)continue
    const along=u*s+v*c,dl=l+b.u*cross+b.v*parallel-abs(along)
    if(dl<=0)continue
    const depth=min(du,dv,dw,dl)
    if(depth===du){normal.x=bu<0?-b.c:b.c;normal.z=bu<0?-b.s:b.s}
    else if(depth===dv){normal.x=bv<0?b.s:-b.s;normal.z=bv<0?-b.c:b.c}
    else if(depth===dw){normal.x=side<0?-c:c;normal.z=side<0?s:-s}
    else{normal.x=along<0?-s:s;normal.z=along<0?-c:c}
    return true
   }
  }
  return false
 }
 function test(x:number,z:number,a:number,pad=0,spec=vehicle()){
  const {track,front,rear,halfLength,halfWidth}=spec
  normal.x=normal.z=0
  const c=cos(a),s=sin(a),w=halfWidth+pad,l=halfLength+pad
  const dx=abs(c)*w+abs(s)*l,dz=abs(s)*w+abs(c)*l
  if(x-dx<minX||x+dx>maxX||z-dz<minZ||z+dz>maxZ)return '漫游边界'
  if(intersects(west,x,z,c,s,w,l))return westHint
  // Distance from the roundabout centre to the nearest point on the car.
  const rx=x-91.85,rz=z+1076.4
  if(abs(rx)<22+pad&&abs(rz)<22+pad){
   const u=rx*c-rz*s,v=rx*s+rz*c
   const mx=u-min(w,max(-w,u)),mz=v-min(l,max(-l,v))
   const d2=mx*mx+mz*mz
   if(d2<18.74**2){
    const d=Math.sqrt(d2)||1
    normal.x=(mx*c+mz*s)/d;normal.z=(mz*c-mx*s)/d
    return '环岛中央绿地'
   }
  }
  if(intersects(walls,x,z,c,s,w,l))return '墙体或路边设施'
  if(!paved(x,z))return roadHint(x,z)

  // The terrain provider also handles streamed building polygons, water,
  // bridge decks and hand-authored parapet cutouts. Check centre, tyres and
  // extremities so a safe centre cannot carry an unsupported axle over water.
  const y=floor(x,z)
  if(y===null||!Number.isFinite(y))return '前方无法通行'
  for(let side=-1;side<=1;side+=2){
   const end=floor(x+side*l*s,z+side*l*c)
   if(end===null||!(abs(end-y)<=.32))return '建筑或路面边缘'
   const tx=x+side*track*c,tz=z-side*track*s
   if(!paved(tx+front*s,tz+front*c))return roadHint(tx+front*s,tz+front*c)
   if(!paved(tx+rear*s,tz+rear*c))return roadHint(tx+rear*s,tz+rear*c)
   const f=floor(tx+front*s,tz+front*c),b=floor(tx+rear*s,tz+rear*c)
   if(f===null||b===null||!(abs(f-y)<=.22&&abs(b-y)<=.22))return '路面落差或水边'
   const bx=x+side*w*c,bz=z-side*w*s
   for(let i=-1;i<=1;i++){
    const h=floor(bx+l*i*s,bz+l*i*c)
    if(h===null||!(abs(h-y)<=.32))return '建筑或路面边缘'
   }
  }
  return ''
 }
 return {test,ground,normal}
}
