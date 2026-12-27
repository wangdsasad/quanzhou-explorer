import {Bounds,type Region} from '../geometry'
import {westEntrance} from '../clockJunction'

// These low edges are intentionally absent from pedestrian and scooter Bounds.
// The road builder records them at the same stations as the actual kerb meshes,
// including the irregular openings where side streets join the carriageway.
type Edges={kerb:Bounds,median:Bounds}
const byWorld=new WeakMap<Bounds,Edges>()
export function roadEdges(walls:Bounds){
 let edges=byWorld.get(walls)
 if(!edges){
  edges={kerb:new Bounds(),median:new Bounds()}
  byWorld.set(walls,edges)
 }
 return edges
}

const {sin,cos,abs,min,max}=Math
const halfWidth=.89,halfLength=2.275
const front=1.385,rear=-1.285,track=.765

export function createContact(walls:Bounds,floor:(x:number,z:number)=>number|null,bounds:number[],data:Region){
 const {kerb,median}=roadEdges(walls)
 const west=new Bounds(),road=data.roads.find(r=>r.id==='166164157')
 if(road){
  const {crossing,point}=westEntrance(road)
  // Leave the entire zebra crossing and the pedestrian gate clear.
  west.add(...point(7.45,0),.18,road.w+4.8,crossing.angle,1)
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
 function test(x:number,z:number,a:number,pad=0){
  normal.x=normal.z=0
  const c=cos(a),s=sin(a),w=halfWidth+pad,l=halfLength+pad
  const dx=abs(c)*w+abs(s)*l,dz=abs(s)*w+abs(c)*l
  if(x-dx<minX||x+dx>maxX||z-dz<minZ||z+dz>maxZ)return '漫游边界'
  if(intersects(west,x,z,c,s,w,l))return '西街步行区，请停车步行'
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
  if(intersects(median,x,z,c,s,w,l))return '道路分隔带'
  // Bumpers can project slightly over a low kerb while parking. Tyres cannot.
  if(intersects(kerb,x+.05*s,z+.05*c,c,s,.85+pad,1.51+pad))return '人行道路缘'
  if(intersects(walls,x,z,c,s,w,l))return '墙体或路边设施'

  // The terrain provider also handles streamed building polygons, water,
  // bridge decks and hand-authored parapet cutouts. Check centre, tyres and
  // extremities so a safe centre cannot carry an unsupported axle over water.
  const y=floor(x,z)
  if(y===null||!Number.isFinite(y))return '前方无法通行'
  for(let side=-1;side<=1;side+=2){
   const end=floor(x+side*l*s,z+side*l*c)
   if(end===null||!(abs(end-y)<=.32))return '建筑或路面边缘'
   const tx=x+side*track*c,tz=z-side*track*s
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
