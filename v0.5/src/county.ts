import type {TreeSite,TreeBatch} from './treeSites'
import {granite,vergeIndex} from '../expansion/world/verge5'
import {inXinhua,roadsInCell} from './infillRoads'
import {roadTags} from './roads/catalog'
import {section} from './roads/section'
import {openings,type Deck} from './roads/layout'
import {markings} from './roads/markings'
import {districtFor} from './districtPlan'
import {districtFacade,frontage as districtFrontage} from '../expansion/world/frontage5'
import {footageBuildings,footageForBuilding} from '../expansion/footage'
import retainedLots from './footageLots.json'
import {hallHeight,marketTop} from './footageProfiles'
import {prepareFootage,recordFootage,type SurveyFacade} from './footageFacade'
import {roadSlices} from '../expansion/world/crossings'
import {waterLayerFloor} from '../expansion/world/layers5'
import {entranceParts} from '../expansion/world/entranceFootprints'
import arcade13 from '../expansion/world/arcade13.json'
import {landmarkForFootprint} from './landmarkFootprints'
import {shopCourts,foodAt,inEastBay} from './foodSites'
import {openEastBay} from './foodArcade'
import {coastalBands,trimProxy,pavementGaps} from '../expansion/world/surfaces'
import * as T from 'three'
import {Pen,Bounds,type Pair,type V,type House,PI,sin,cos,hypot,abs,atan2,random,surface} from './geometry'
import {ShopPicker,districtChoices,mixSeed,type Shop} from './shopPlan'
import {shopWindow} from './storefront'
import {upperWindow,windowType} from './streetscape/facade'
import {foliage} from '../../v0.3/src/foliage'
import {inKaiyuan,kaiyuan} from './clockreal/kaiyuanArea'
import {northFront} from '../../v0.3/src/rideNorth'
import {oldFront} from '../../v0.3/src/rideOld'
import * as reserveRoutes from '../../v0.3/src/rideSurvey'
import type {Corridor,GeoFootprint,GeoStreet,StreetBuilding} from '../expansion/world/streets'

declare const __QZ_STREET_PLACEMENTS__:string

export type Area={
 terrainEnabled?:boolean,
 terrainCampus?:{id:string,lot:number[],ring:Pair[]}|null,
 sites:V[], water:Pair[][][], parks:Pair[][][], lots:House[], trees:V[],
 roads:[number,number,number,Pair[]][]
}
export type Level=0|1|2
export type GroupId='fz'|'lc'|'jn'|'js'
export type WorldPlace={
 id:string,name:string,district:string,town:string,lon:number,lat:number,yaw:number,
 door:Pair,radius:number,summary:string,style:Record<string,unknown>,sources:Record<string,unknown>[],
 x:number,z:number
}
export type ModelSet={
 build:(id:string,lod:Level)=>T.Group
 blocked:(id:string,u:number,v:number)=>boolean
 surface?:(id:string,u:number,v:number)=>number|null|undefined
}
export type BankSegment={a:Pair,b:Pair,width?:number,cap?:boolean}
export type CountyOptions={
 reservedLots?:House[]
 oppositeShores?:Pair[][]
 newLand?:{name:string,rings:Pair[][]}[]
 baseRoadOffset?:number
 baseLotOffset?:number
 bounds?:[number,number,number,number]
 places?:WorldPlace[]
 models?:Partial<Record<GroupId,ModelSet>>
 bankSegments?:BankSegment[]
 shorelines?:Pair[][]
 boundaries?:{name:string,rings:Pair[][]}[]
 infill?:boolean
 corridors?:Corridor[]
 geoStreets?:GeoStreet[]
 footprints?:GeoFootprint[]
}
export type StreamStats={cells:number,visited:number,active:number,built:number,unloaded:number,models:number,infillBuildings:number,infillTrees:number,infillSidewalks:number,streetBuildings:number,streetWalks:number,footprintBuildings:number}

const CELL=192
const PLACE_CELL=512
const FOOTPRINT_CELL=64
// All spatial grids use integral cell coordinates. A 16-bit signed pair
// covers this region even for the 12 m infill grid. Keep fractional road
// endpoints and out-of-range coordinates exact, without masked wraparound.
type CellKey=number|string
const keyOf=(i:number,j:number):CellKey=>
 i>=-32768&&i<=32767&&j>=-32768&&j<=32767&&Number.isInteger(i)&&Number.isInteger(j)
 ?i*65536+j:`${i},${j}`

/** Convert a world point to a place/model's local x,z plane. */
export function local(p:V,x:number,z:number):Pair{
 const [ox,oz,a]=p,c=cos(a),s=sin(a)
 return [(x-ox)*c-(z-oz)*s,(x-ox)*s+(z-oz)*c]
}
export function worldPoint(p:V,x:number,y:number,z:number){
 const [ox,oz,a]=p,c=cos(a),s=sin(a)
 return new T.Vector3(ox+x*c+z*s,y,oz-x*s+z*c)
}

export function pointInRing(loop:Pair[],x:number,z:number){
 let inside=false
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const [u,v]=loop[i],[a,b]=loop[j]
  if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside
 }
 return inside
}

type ProtectedRoadSegment={a:Pair,b:Pair,clearance:number}
const reserveGrid=new Map<string,ProtectedRoadSegment[]>(),RESERVE_CELL=64
const reservePaths:[Pair[],number][]=[
 [reserveRoutes.zhongshan,10],[reserveRoutes.beimen,8],[reserveRoutes.beimenBack,8],
 [reserveRoutes.quanshan,10],[reserveRoutes.quanshanBack,10],
 [reserveRoutes.puming.filter(p=>p[1]>-1900),12],[reserveRoutes.pumingBack.filter(p=>p[1]>-1900),12],
 [reserveRoutes.beiqing.slice(1),12],[reserveRoutes.beiqingBack.filter(p=>p[0]<310),12]
]
for(const [path,clearance] of reservePaths)for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],segment={a,b,clearance}
 for(let x=Math.floor((Math.min(a[0],b[0])-clearance)/RESERVE_CELL);x<=Math.floor((Math.max(a[0],b[0])+clearance)/RESERVE_CELL);x++)
  for(let z=Math.floor((Math.min(a[1],b[1])-clearance)/RESERVE_CELL);z<=Math.floor((Math.max(a[1],b[1])+clearance)/RESERVE_CELL);z++){
   const key=`${x},${z}`,rows=reserveGrid.get(key)??[];rows.push(segment);reserveGrid.set(key,rows)
  }
}
function indexedRideReserve(x:number,z:number,w:number,d:number){
 const radius=(w+d)*.5
 if(z-radius> -17||z+radius< -2439||x-radius>310||x+radius< -466)return false
 if(hypot(x-91.85,z+1076.4)<43+radius)return true
 if(x>=-228-radius&&x<=-191+radius&&z>=-2385-radius&&z<=-2346+radius)return true
 const reach=12+radius*.82,segments=new Set<ProtectedRoadSegment>()
 for(let i=Math.floor((x-reach)/RESERVE_CELL);i<=Math.floor((x+reach)/RESERVE_CELL);i++)
  for(let j=Math.floor((z-reach)/RESERVE_CELL);j<=Math.floor((z+reach)/RESERVE_CELL);j++)
   for(const segment of reserveGrid.get(`${i},${j}`)??[])segments.add(segment)
 for(const segment of segments){
  const dx=segment.b[0]-segment.a[0],dz=segment.b[1]-segment.a[1],length=dx*dx+dz*dz
  const t=length?Math.max(0,Math.min(1,((x-segment.a[0])*dx+(z-segment.a[1])*dz)/length)):0
  const ex=x-(segment.a[0]+dx*t),ez=z-(segment.a[1]+dz*t),limit=segment.clearance+radius*.82
  if(ex*ex+ez*ez<limit*limit)return true
 }
 return false
}

/** The tower approaches and four crossing corners belong to the hand-built old-town scene. */
export function protectedClockTowerIntersection(x:number,z:number,w=0,d=0){
 return hypot(x,z)<=34+hypot(w,d)/2
}

/** Keep general infill out of the hand-built old-town and ride corridors. */
export function protectedForInfill(x:number,z:number,w:number,d:number){
 return protectedClockTowerIntersection(x,z,w,d)||oldFront(x,z,w,d)||northFront(x,z,w,d)||indexedRideReserve(x,z,w,d)
}

/** A place owns its reference-radius footprint, so generated parcels and trees yield to it. */
export function overlapsPlace(x:number,z:number,w:number,d:number,a:number,p:Pick<WorldPlace,'x'|'z'|'yaw'|'radius'>){
 const [u,v]=local([p.x,p.z,p.yaw],x,z),c=cos(a-p.yaw),s=sin(a-p.yaw)
 const lu=u*c+v*s,lv=-u*s+v*c
 const dx=Math.max(0,abs(lu)-w/2),dz=Math.max(0,abs(lv)-d/2)
 return dx*dx+dz*dz<=Math.max(2.5,p.radius*.72)**2
}

/** River banks must come from traced shore segments. Polygon-closing chords are never inferred. */
export function trustedBanks(segments:BankSegment[]|undefined){
 return (segments??[]).filter(s=>s.a.every(Number.isFinite)&&s.b.every(Number.isFinite)&&hypot(s.b[0]-s.a[0],s.b[1]-s.a[1])>.1)
}

/** Enforce the shared y=0 footprint even when a detail mesh slightly dips below its origin. */
export function groundModel(model:T.Group){
 model.updateMatrixWorld(true)
 if(model.userData.preserveGroundY===true){
  model.position.y=0
  model.updateMatrixWorld(true)
  return model
 }
 const box=new T.Box3().setFromObject(model)
 if(Number.isFinite(box.min.y))model.position.y-=box.min.y
 model.updateMatrixWorld(true)
 return model
}

const flat=new T.PlaneGeometry()
function sheet(rings:Pair[][],mat:T.Material,h:number){
 if(!rings.length||rings[0].length<3)return undefined
 const points=(ring:Pair[])=>ring.map(([x,z])=>new T.Vector2(x,-z))
 const shape=new T.Shape(points(rings[0]))
 shape.holes=rings.slice(1).filter(r=>r.length>=3).map(r=>new T.Path(points(r)))
 const mesh=new T.Mesh(new T.ShapeGeometry(shape),mat)
 mesh.rotation.x=-PI/2;mesh.position.y=h;mesh.receiveShadow=true
 return mesh
}
function facadeMaterial(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const c=canvas.getContext('2d')!,r=random(293)
 c.fillStyle='#fff';c.fillRect(0,0,256,256)
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=i*64,y=j*64
  c.fillStyle='#d1c7b9';c.fillRect(x,y,64,3)
  c.fillStyle='#918679';c.fillRect(x+9,y+14,44,37)
  c.fillStyle=r()>.5?'#576f7d':'#788e93';c.fillRect(x+11,y+17,40,32)
  c.fillStyle='#dae2de';c.fillRect(x+30,y+16,2,34);c.fillRect(x+10,y+25,42,1)
  c.fillStyle='#d6d7cf';c.fillRect(x+7,y+50,48,4)
 }
 const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map:tex,vertexColors:true})
 mat.userData.leaves=true
 mat.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=abs(normal.y)>.5?vec2(.01):vec2(dot(position.xz,vec2(-normal.z,normal.x))/12.,position.y/12.8);')
 }
 return mat
}
function textureWater(isRiver:boolean){
 const mat=new T.MeshPhongMaterial({color:isRiver?0x849383:0x5b9787,specular:0x89978c,shininess:22})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 surfacePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n surfacePoint=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 surfacePoint;\n'+s.fragmentShader.replace('#include <color_fragment>',[
   '#include <color_fragment>','vec3 look=normalize(cameraPosition-surfacePoint);','vec2 w=surfacePoint.xz;',
   'float b=sin(w.y*2.63+sin(w.x*.84)*3.3)+sin(w.x*1.17+w.y*4.2)+sin(w.y*.36-w.x*.84+sin(w.y*1.1));',
   'float f=1.-smoothstep(280.,730.,length(cameraPosition-surfacePoint));',
   'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.74,.8),.62*pow(1.-max(0.,look.y),3.));',
   'diffuseColor.rgb+=f*(.006*b+.068*pow(max(0.,b/3.),12.));'
  ].join('\n'))
 }
 return mat
}
type RoadCell=[number,number,number,number,number,number,number,roadId?:number,from?:number]
type InfillLot={house:House,kind:'modern'|'minnan'|'residential'|'industrial'}
type WalkCell=[number,number,number,number,number,number]
type StreetWalk=[number,number,number,number,number,number,boolean?]
type CorridorWalkLine={id:string,roadId:string,a:Pair,b:Pair,width:number}
type Cell={i:number,j:number,x:number,z:number,lots:House[],trees:V[],rd:RoadCell[],places:WorldPlace[],streetBuildings:StreetBuilding[],pendingFronts?:[number,Corridor][],streetWalks:StreetWalk[],walkCandidates:CorridorWalkLine[],footprintCandidates:GeoFootprint[],footprintBuildings:GeoFootprint[],infillLots:InfillLot[],infillTrees:V[],infillWalks:WalkCell[],infillGenerated:boolean,mode:number,obj?:T.Group,infillObj?:T.Group}
type InfillBlock={kind:'building',box:Box,h:number}|{kind:'tree',x:number,z:number,r:number,h:number}
type BridgeSpan=[number,number,number,number,number,number,number]
type BoundaryEdge={a:Pair,b:Pair,minX:number,maxX:number,minZ:number,maxZ:number}
type WaterRingIndex={byZ:Map<number,BoundaryEdge[]>,longEdges:BoundaryEdge[]}
type WaterField={rings:Pair[][],x1:number,x2:number,z1:number,z2:number,ringIndexes:WaterRingIndex[],edgeGrid:Map<CellKey,BoundaryEdge[]>,longEdges:BoundaryEdge[]}
type RoadLine={a:Pair,b:Pair,width:number,k:number,bridge:number,roadId:number,from:number,to:number,step:number,phase:number,geoRoadId?:string}
type Box={x:number,z:number,w:number,d:number,a:number}
const groupOf=(id:string):GroupId|null=>{
 const p=id.split('-',1)[0]
 return p==='fz'||p==='lc'||p==='jn'||p==='js'?p:null
}

function extents(data:Area,extra?:[number,number,number,number]):[number,number,number,number]{
 let x1=extra?.[0]??Infinity,z1=extra?.[1]??Infinity,x2=extra?.[2]??-Infinity,z2=extra?.[3]??-Infinity
 const add=(x:number,z:number)=>{if(!Number.isFinite(x)||!Number.isFinite(z))return;x1=Math.min(x1,x);z1=Math.min(z1,z);x2=Math.max(x2,x);z2=Math.max(z2,z)}
 for(const [, , ,line] of data.roads)for(const [x,z] of line)add(x,z)
 for(const body of data.water)for(const ring of body)for(const [x,z] of ring)add(x,z)
 for(const body of data.parks)for(const ring of body)for(const [x,z] of ring)add(x,z)
 for(const [x,z,w,d] of data.lots){const r=hypot(w,d)*.5;add(x-r,z-r);add(x+r,z+r)}
 for(const [x,z] of data.trees)add(x,z)
 if(!Number.isFinite(x1))return [-4500,-8300,15800,4550]
 const pad=650
 return [x1-pad,z1-pad,x2+pad,z2+pad]
}

function roadSpans(roads:Area['roads'],original:number){
 const bridges:BridgeSpan[]=[]
 for(const [index,[w,,bridge,line]] of roads.entries()){
  if(!bridge)continue
  for(let j=1;j<line.length;j++){
   const [x,z]=line[j-1],[u,v]=line[j],length=hypot(u-x,v-z)
   if(length<.1)continue
   const a=atan2(v-z,u-x)
   bridges.push([x,z,cos(a),sin(a),length,index<original?w/2+.45:w/2-.18,index<original?1.2:.08])
  }
 }
 return bridges
}

const WATER_EDGE_CELL=128
function waterFields(water:Pair[][][]):WaterField[]{
 const out:WaterField[]=[]
 for(const rings of water){
  const outer=rings[0]
  if(!outer||outer.length<3)continue
  let x1=Infinity,z1=Infinity,x2=-Infinity,z2=-Infinity
  for(const [x,z] of outer){x1=Math.min(x1,x);z1=Math.min(z1,z);x2=Math.max(x2,x);z2=Math.max(z2,z)}
  const ringIndexes:WaterRingIndex[]=[],edgeGrid=new Map<CellKey,BoundaryEdge[]>(),longEdges:BoundaryEdge[]=[]
  for(const ring of rings){
   const byZ=new Map<number,BoundaryEdge[]>(),ringLongEdges:BoundaryEdge[]=[]
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],edge:BoundaryEdge={a,b,minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minZ:Math.min(a[1],b[1]),maxZ:Math.max(a[1],b[1])}
    const z1=Math.floor(edge.minZ/WATER_EDGE_CELL),z2=Math.floor(edge.maxZ/WATER_EDGE_CELL)
    if(z2-z1>64)ringLongEdges.push(edge)
    else for(let j=z1;j<=z2;j++){const list=byZ.get(j)??[];list.push(edge);byZ.set(j,list)}
    const x1=Math.floor(edge.minX/WATER_EDGE_CELL),x2=Math.floor(edge.maxX/WATER_EDGE_CELL),j1=Math.floor(edge.minZ/WATER_EDGE_CELL),j2=Math.floor(edge.maxZ/WATER_EDGE_CELL)
    if((x2-x1+1)*(j2-j1+1)>64)longEdges.push(edge)
    else for(let x=x1;x<=x2;x++)for(let j=j1;j<=j2;j++){const key=keyOf(x,j),list=edgeGrid.get(key)??[];list.push(edge);edgeGrid.set(key,list)}
   }
   ringIndexes.push({byZ,longEdges:ringLongEdges})
  }
  out.push({rings,x1,x2,z1,z2,ringIndexes,edgeGrid,longEdges})
 }
 return out
}
function indexedPointInRing(index:WaterRingIndex,x:number,z:number){
 let inside=false
 const cross=(edge:BoundaryEdge)=>{
  if((edge.a[1]>z)!==(edge.b[1]>z)&&x<(edge.b[0]-edge.a[0])*(z-edge.a[1])/(edge.b[1]-edge.a[1])+edge.a[0])inside=!inside
 }
 for(const edge of index.byZ.get(Math.floor(z/WATER_EDGE_CELL))??[])cross(edge)
 for(const edge of index.longEdges)if(edge.minZ<=z&&edge.maxZ>=z)cross(edge)
 return inside
}
function isWater(f:WaterField[],x:number,z:number){
 for(const body of f){
  if(x<body.x1||x>body.x2||z<body.z1||z>body.z2||!indexedPointInRing(body.ringIndexes[0],x,z))continue
  if(!body.ringIndexes.slice(1).some(index=>indexedPointInRing(index,x,z)))return true
 }
 return false
}
function onBridge(spans:BridgeSpan[],x:number,z:number){
 for(const [u,v,c,s,n,w,cap] of spans){
  const d=(x-u)*c+(z-v)*s
  if(d>=-cap&&d<=n+cap&&abs((z-v)*c-(x-u)*s)<w)return true
 }
 return false
}
function boxCorners(box:Box):Pair[]{
 const c=cos(box.a),s=sin(box.a),out:Pair[]=[]
 for(const [u,v] of [[-box.w/2,-box.d/2],[box.w/2,-box.d/2],[box.w/2,box.d/2],[-box.w/2,box.d/2]])
  out.push([box.x+u*c-v*s,box.z+u*s+v*c])
 return out
}
function boxesOverlap(a:Box,b:Box,pad=0){
 const dx=b.x-a.x,dz=b.z-a.z
 for(const angle of [a.a,b.a]){
  const c=cos(angle),s=sin(angle),u=abs(dx*c+dz*s),v=abs(dz*c-dx*s)
  const ra=a.w/2*abs(cos(a.a-angle))+a.d/2*abs(sin(a.a-angle))
  const rb=b.w/2*abs(cos(b.a-angle))+b.d/2*abs(sin(b.a-angle))
  if(u>ra+rb+pad)return false
  const ru=a.w/2*abs(sin(a.a-angle))+a.d/2*abs(cos(a.a-angle))
  const rv=b.w/2*abs(sin(b.a-angle))+b.d/2*abs(cos(b.a-angle))
  if(v>ru+rv+pad)return false
 }
 return true
}
function segmentDistance(a:Pair,b:Pair,c:Pair,d:Pair){
 const cross=(p:Pair,q:Pair,r:Pair)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
 const orient=[cross(a,b,c),cross(a,b,d),cross(c,d,a),cross(c,d,b)]
 const on=(p:Pair,q:Pair,r:Pair)=>Math.abs(cross(p,q,r))<1e-8&&r[0]>=Math.min(p[0],q[0])-1e-8&&r[0]<=Math.max(p[0],q[0])+1e-8&&r[1]>=Math.min(p[1],q[1])-1e-8&&r[1]<=Math.max(p[1],q[1])+1e-8
 if((orient[0]<0&&orient[1]>0||orient[0]>0&&orient[1]<0)&&(orient[2]<0&&orient[3]>0||orient[2]>0&&orient[3]<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b))return 0
 const pointDistance=(p:Pair,u:Pair,v:Pair)=>{
  const dx=v[0]-u[0],dz=v[1]-u[1],length=dx*dx+dz*dz,t=length?Math.max(0,Math.min(1,((p[0]-u[0])*dx+(p[1]-u[1])*dz)/length)):0
  return hypot(p[0]-u[0]-dx*t,p[1]-u[1]-dz*t)
 }
 return Math.min(pointDistance(a,c,d),pointDistance(b,c,d),pointDistance(c,a,b),pointDistance(d,a,b))
}
function segmentHitsBox(a:Pair,b:Pair,box:Box,pad=0){
 const c=cos(box.a),s=sin(box.a),hw=box.w/2+pad,hd=box.d/2+pad
 const toLocal=(p:Pair):Pair=>{
  const dx=p[0]-box.x,dz=p[1]-box.z
  return [dx*c+dz*s,dz*c-dx*s]
 }
 const p=toLocal(a),q=toLocal(b)
 const inside=(v:Pair)=>abs(v[0])<=hw&&abs(v[1])<=hd
 if(inside(p)||inside(q))return true
 const edges:[Pair,Pair][]=[[[ -hw,-hd],[hw,-hd]],[[hw,-hd],[hw,hd]],[[hw,hd],[-hw,hd]],[[-hw,hd],[-hw,-hd]]]
 const cross=(r:Pair,t:Pair,u:Pair,v:Pair)=>{
  const orient=(m:Pair,n:Pair,o:Pair)=>(n[0]-m[0])*(o[1]-m[1])-(n[1]-m[1])*(o[0]-m[0])
  const a1=orient(r,t,u),a2=orient(r,t,v),b1=orient(u,v,r),b2=orient(u,v,t)
  return a1*a2<=0&&b1*b2<=0
 }
 return edges.some(([u,v])=>cross(p,q,u,v))
}
function ringIntersectsBox(ring:Pair[],box:Box){
 if(ring.length<3)return false
 if(boxCorners(box).some(p=>pointInRing(ring,p[0],p[1])))return true
 const c=cos(box.a),s=sin(box.a)
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],dx=a[0]-box.x,dz=a[1]-box.z
  if(abs(dx*c+dz*s)<=box.w/2&&abs(dz*c-dx*s)<=box.d/2)return true
  if(segmentHitsBox(a,b,box))return true
 }
 return false
}
function polygonRingsOverlap(a:Pair[],b:Pair[]){
 if(a.length<3||b.length<3)return false
 let ax1=Infinity,az1=Infinity,ax2=-Infinity,az2=-Infinity,bx1=Infinity,bz1=Infinity,bx2=-Infinity,bz2=-Infinity
 for(const [x,z] of a){ax1=Math.min(ax1,x);az1=Math.min(az1,z);ax2=Math.max(ax2,x);az2=Math.max(az2,z)}
 for(const [x,z] of b){bx1=Math.min(bx1,x);bz1=Math.min(bz1,z);bx2=Math.max(bx2,x);bz2=Math.max(bz2,z)}
 if(ax2<bx1||bx2<ax1||az2<bz1||bz2<az1)return false
 if(pointInRing(a,b[0][0],b[0][1])||pointInRing(b,a[0][0],a[0][1]))return true
 const orient=(p:Pair,q:Pair,r:Pair)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
 const onSegment=(p:Pair,q:Pair,r:Pair)=>Math.abs(orient(p,q,r))<1e-8&&r[0]>=Math.min(p[0],q[0])-1e-8&&r[0]<=Math.max(p[0],q[0])+1e-8&&r[1]>=Math.min(p[1],q[1])-1e-8&&r[1]<=Math.max(p[1],q[1])+1e-8
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
  const p=a[i],q=a[(i+1)%a.length],r=b[j],s=b[(j+1)%b.length],o1=orient(p,q,r),o2=orient(p,q,s),o3=orient(r,s,p),o4=orient(r,s,q)
  if((o1>0&&o2<0||o1<0&&o2>0)&&(o3>0&&o4<0||o3<0&&o4>0)||onSegment(p,q,r)||onSegment(p,q,s)||onSegment(r,s,p)||onSegment(r,s,q))return true
 }
 return false
}
function polygonIntersectsBox(field:WaterField,box:Box){
 const {rings,ringIndexes}=field,outer=rings[0]
 if(!outer||outer.length<3)return false
 const corners=boxCorners(box),inside=(p:Pair)=>indexedPointInRing(ringIndexes[0],p[0],p[1])&&!ringIndexes.slice(1).some(r=>indexedPointInRing(r,p[0],p[1]))
 if(inside([box.x,box.z])||corners.some(inside))return true
 const reach=hypot(box.w,box.d)/2
 for(let i=Math.floor((box.x-reach)/WATER_EDGE_CELL);i<=Math.floor((box.x+reach)/WATER_EDGE_CELL);i++)
  for(let j=Math.floor((box.z-reach)/WATER_EDGE_CELL);j<=Math.floor((box.z+reach)/WATER_EDGE_CELL);j++)
   for(const edge of field.edgeGrid.get(keyOf(i,j))??[])if(segmentHitsBox(edge.a,edge.b,box))return true
 for(const edge of field.longEdges)if(edge.maxX>=box.x-reach&&edge.minX<=box.x+reach&&edge.maxZ>=box.z-reach&&edge.minZ<=box.z+reach&&segmentHitsBox(edge.a,edge.b,box))return true
 return false
}
function disposeGeometry(root:T.Object3D){
 root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
}

/** Build the legacy-area surface plus offline expansion features. */
export function county(scene:T.Scene,walls:Bounds,data:Area,options:CountyOptions={}){
 const countyStarted=performance.now(),initPhases:Record<string,number>={};let initPhaseStarted=countyStarted,lastStreamMs=0
 function markInit(name:string){const now=performance.now();initPhases[name]=+(now-initPhaseStarted).toFixed(1);initPhaseStarted=now}
 const group=new T.Group()
 group.name='泉州 · 百镇漫游'
 scene.add(group)
 const mainWater=data.water[0]?.[0]
 const lawn=surface(new T.MeshLambertMaterial({color:0x99a77b}))
 const districtLand=options.boundaries?.filter(b=>['丰泽区','鲤城区','晋江市'].includes(b.name))??[]
 // alignWorld hides these flat, original ground sheets when relief is
 // enabled. The water polygons, park meshes and all masks are independent.
 if(!data.terrainEnabled){
  const legacyRing:Pair[]=[[-4500,-8300],[15800,-8300],[15800,4550],[-4500,4550],[-4500,-8300]]
  const legacyLand=sheet(mainWater?.length?[legacyRing,mainWater]:[legacyRing],lawn,-.073)
  if(districtLand.length){
   if(legacyLand)group.add(legacyLand)
   // The full base bounds include long coastal and river extents. Ground only the
   // submitted district components rather than stretching a rectangle to those bounds.
   for(const district of [...districtLand,...options.newLand??[]])for(const ring of district.rings){
    const mesh=sheet([ring],lawn,-.070)
    if(mesh)group.add(mesh)
   }
  }else{
   const [x1,z1,x2,z2]=extents(data,options.bounds),landRing:Pair[]=[[x1,z1],[x2,z1],[x2,z2],[x1,z2],[x1,z1]]
   const land=sheet(mainWater?.length?[landRing,mainWater]:[landRing],lawn,-.073)
   if(land)group.add(land)
  }
 }
 const water=textureWater(false),tide=textureWater(true)
 data.water.forEach((body,i)=>{
  const mesh=sheet(body,i===0?tide:water,districtLand.length?-.016:i===0?-1.4:-.016)
  if(mesh){
   mesh.userData.waterBody=true
   group.add(mesh)
  }
 })
 const green=surface(new T.MeshLambertMaterial({color:0x8cab65}))
 for(const rings of data.parks){const mesh=sheet(rings,green,-.048);if(mesh)group.add(mesh)}

 // OSM natural=coastline paths give a checked edge but not a safe open-sea extent.
 // Show only a narrow water-side band at those traced paths. The district rings cap
 // the land sheet, so the local world no longer draws a bounding-box lawn to the sea.
 const shorelineFields:WaterField[]=[],shorePositions:number[]=[],shoreIndices:number[]=[]
 for(const ring of coastalBands(options.shorelines??[],260,options.oppositeShores)){
  const field=waterFields([[ring]])[0]
  if(field)shorelineFields.push(field)
  const start=shorePositions.length/3
  for(let i=0;i<4;i++)shorePositions.push(ring[i][0],-.014,ring[i][1])
  shoreIndices.push(start,start+2,start+1,start,start+3,start+2)
 }
 if(shorePositions.length){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(shorePositions,3));geometry.setIndex(shoreIndices);geometry.computeVertexNormals()
  const band=new T.Mesh(geometry,water);band.name='OSM coastline · narrow nearshore band';band.receiveShadow=true;group.add(band)
 }

 const rawWaterFields=waterFields(data.water),fields=[...rawWaterFields,...shorelineFields]
 const fieldGrid=(rows:WaterField[])=>{
  const grid=new Map<CellKey,WaterField[]>(),size=512
  for(const field of rows){
   const i1=Math.floor(field.x1/size),i2=Math.floor(field.x2/size),j1=Math.floor(field.z1/size),j2=Math.floor(field.z2/size)
   for(let i=i1;i<=i2;i++)for(let j=j1;j<=j2;j++){
    const key=keyOf(i,j),list=grid.get(key)??[]
    list.push(field);grid.set(key,list)
   }
  }
  return {grid,size}
 }
 const waterIndex=fieldGrid(fields),parkIndex=fieldGrid(waterFields(data.parks))
 function indexedFields(index:ReturnType<typeof fieldGrid>,box:Box){
  const r=hypot(box.w,box.d)/2+1,found=new Set<WaterField>()
  for(let i=Math.floor((box.x-r)/index.size);i<=Math.floor((box.x+r)/index.size);i++)
   for(let j=Math.floor((box.z-r)/index.size);j<=Math.floor((box.z+r)/index.size);j++)
    for(const field of index.grid.get(keyOf(i,j))??[])found.add(field)
  return found
 }
 function waterAt(x:number,z:number){
  const candidates=waterIndex.grid.get(keyOf(Math.floor(x/waterIndex.size),Math.floor(z/waterIndex.size)))??[]
  return isWater(candidates,x,z)
 }
 function featureIntersects(index:ReturnType<typeof fieldGrid>,box:Box){
  for(const field of indexedFields(index,box)){
   if(field.x2<box.x-hypot(box.w,box.d)||field.x1>box.x+hypot(box.w,box.d)||field.z2<box.z-hypot(box.w,box.d)||field.z1>box.z+hypot(box.w,box.d))continue
   if(polygonIntersectsBox(field,box))return true
  }
  return false
 }

 // Only explicit traced bank segments are rendered. Closed polygon rings are not shorelines.
 const bank=new Pen()
 const bankSegments=trustedBanks(options.bankSegments)
 for(const segment of bankSegments){
  const [x,z]=segment.a,[u,v]=segment.b,n=hypot(u-x,v-z)
  if(n>1100)continue
  const width=segment.width??1.4
  bank.at((x+u)/2,(z+v)/2,atan2(v-z,u-x))
  bank.box(0,-.81,0,n+.3,1.59,width,0x877d6a)
  bank.box(0,-.04,0,n+.32,.22,width+.24,0xb5ab91)
 }
 const bankGroup=bank.finish();if(options.bankSegments?.length)group.add(bankGroup)
 markInit('surfaceAndWaterIndex')

 const cells=new Map<CellKey,Cell>()
 // Split only surveyed addresses with a published replacement from the
 // batched street. Geometry, floor masks and footage remain as the fallback.
 const separate:ReadonlyMap<string,string>=scene.userData.heritageStreets??new Map<string,string>()
 const surveys=new Map<string,SurveyFacade>()
 function cell(x:number,z:number){
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL),key=keyOf(i,j)
  const cached=cells.get(key)
  if(cached)return cached
  const created:Cell={i,j,x:i*CELL+CELL/2,z:j*CELL+CELL/2,mode:-1,lots:[],trees:[],rd:[],places:[],streetBuildings:[],streetWalks:[],walkCandidates:[],footprintCandidates:[],footprintBuildings:[],infillLots:[],infillTrees:[],infillWalks:[],infillGenerated:false}
  cells.set(key,created)
  return created
 }
 const placeList=options.places??[]
 const placeGrid=new Map<CellKey,WorldPlace[]>()
 for(const place of placeList){
  const reach=place.radius+12
  for(let i=Math.floor((place.x-reach)/PLACE_CELL);i<=Math.floor((place.x+reach)/PLACE_CELL);i++)
   for(let j=Math.floor((place.z-reach)/PLACE_CELL);j<=Math.floor((place.z+reach)/PLACE_CELL);j++){
    const key=keyOf(i,j)
    if(!placeGrid.has(key))placeGrid.set(key,[])
    placeGrid.get(key)!.push(place)
   }
 }
 function nearbyPlaces(x:number,z:number,r=0){
  const found=new Set<WorldPlace>()
  for(let i=Math.floor((x-r)/PLACE_CELL);i<=Math.floor((x+r)/PLACE_CELL);i++)
   for(let j=Math.floor((z-r)/PLACE_CELL);j<=Math.floor((z+r)/PLACE_CELL);j++)
    for(const place of placeGrid.get(keyOf(i,j))??[])found.add(place)
  return found
 }
 const geoFootprints=options.footprints??[]
 const footprintById=new Map(geoFootprints.map(f=>[f.buildingId,f]))
 const footprintGrid=new Map<CellKey,GeoFootprint[]>()
 function indexFootprints(added:boolean){
  for(const footprint of geoFootprints){
   if(footprint.buildingId.startsWith("q5-")!==added)continue
   if(!Number.isFinite(footprint.x)||!Number.isFinite(footprint.z))continue
   const reach=hypot(footprint.w,footprint.d)/2+4
   for(let i=Math.floor((footprint.x-reach)/FOOTPRINT_CELL);i<=Math.floor((footprint.x+reach)/FOOTPRINT_CELL);i++)
    for(let j=Math.floor((footprint.z-reach)/FOOTPRINT_CELL);j<=Math.floor((footprint.z+reach)/FOOTPRINT_CELL);j++){
     const key=keyOf(i,j),list=footprintGrid.get(key)??[];list.push(footprint);footprintGrid.set(key,list)
    }
  }
 }
 indexFootprints(false)
 function nearbyFootprints(x:number,z:number,r=0){
  const found=new Set<GeoFootprint>()
  for(let i=Math.floor((x-r)/FOOTPRINT_CELL);i<=Math.floor((x+r)/FOOTPRINT_CELL);i++)
   for(let j=Math.floor((z-r)/FOOTPRINT_CELL);j<=Math.floor((z+r)/FOOTPRINT_CELL);j++)for(const f of footprintGrid.get(keyOf(i,j))??[])found.add(f)
  return found
 }
 function matchesFootprint(house:House,footprint:GeoFootprint){
  const [x,z,w,d,yaw]=house,center=hypot(x-footprint.x,z-footprint.z)
  if(center>2.5)return false
  const sameSourceScale=Math.abs(w-footprint.w)<=Math.max(1.5,footprint.w*.1)&&Math.abs(d-footprint.d)<=Math.max(1.5,footprint.d*.1)
  // Legacy lot bearings may be coarse or rotated independently from the later
  // footprint. A near-identical centre and dimensions still identify one building.
  if(center<.75&&sameSourceScale)return true
  const same=Math.abs(w-footprint.w)<=Math.max(2,footprint.w*.2)&&Math.abs(d-footprint.d)<=Math.max(2,footprint.d*.2)
  const swapped=Math.abs(w-footprint.d)<=Math.max(2,footprint.d*.2)&&Math.abs(d-footprint.w)<=Math.max(2,footprint.w*.2)
  // Legacy lot yaw uses Pen's negative-Y convention, while GeoFootprint yaw is
  // specified as a positive Three.js Y rotation.
  const angle=.5*Math.abs(Math.atan2(Math.sin(2*(-yaw-footprint.yaw)),Math.cos(2*(-yaw-footprint.yaw))))
  const swappedAngle=Math.abs(PI/2-angle)
  return same&&angle<.55||swapped&&swappedAngle<.55
 }
 const renderLots:House[]=data.lots.filter(house=>![...nearbyFootprints(house[0],house[1],hypot(house[2],house[3]))].some(f=>matchesFootprint(house,f)))
 markInit('sourceSpatialIndexAndDedup')
 // These limits match the hand-authored floor domains in views.regionWorld.
 // Three yaw is opposite to the plan angle used by boxesOverlap.
 const sitePlots:Box[]=[]
 for(const [i,halfWidth,back,front] of [[0,78,-91,210],[1,76,-66,179],[2,20,-48,48],[3,8,-366,366]]){
  const p=data.sites?.[i]
  if(!p)continue
  const center=worldPoint(p,0,0,(back+front)/2)
  sitePlots.push({x:center.x,z:center.z,w:halfWidth*2,d:front-back,a:-p[2]})
 }
 function ownedByPlace(x:number,z:number,w:number,d:number,a:number){
  const reach=hypot(w,d)/2+3
  for(const plot of sitePlots){
   const radius=reach+(plot.w+plot.d)/2
   if(abs(plot.x-x)<=radius&&abs(plot.z-z)<=radius&&boxesOverlap(plot,{x,z,w,d,a},.4))return true
  }
  for(const place of nearbyPlaces(x,z,reach))if(overlapsPlace(x,z,w,d,a,place))return true
  return false
 }
 const filmedLots=new Map<House,string>()
 // Model replacements may also refer to parcels that have no street footage.
 // Keep these separate from the survey index so the original collision rings
 // and camera measurements stay independent of the loaded landmark.
 const landmarkLots=new Map<House,string>()
 for(const [id,slot] of separate){
  const match=/^(region|base)-lot:(\d+)$/.exec(id)
  if(!match||match[1]==='base'&&options.baseLotOffset===undefined)continue
  const lot=data.lots[Number(match[2])+(match[1]==='base'?options.baseLotOffset!:0)]
  if(lot)landmarkLots.set(lot,slot)
 }
 type Correction={id:string,parts:Pair[][],fronts:{part:number,edge:number}[]}
 const actualLots=new Map<House,Correction>(),additionalFronts=new Map<string,SurveyFacade[]>()
 if(options.baseLotOffset!==undefined)for(const correction of retainedLots as unknown as Correction[]){
  const lot=data.lots[options.baseLotOffset+Number(correction.id.slice(9))]
  if(lot)actualLots.set(lot,correction)
 }
 // The pack validates the original lot, shore, nearby streets and approach.
 // Use the same source polygon for the visible envelope and solid walls.
 const campus=data.terrainCampus
 let campusLot:House|undefined
 if(campus&&options.baseLotOffset!==undefined){
  const lot=data.lots[options.baseLotOffset+Number(campus.id.slice(9))]
  if(lot&&campus.lot.every((v,i)=>lot[i]===v)){
   campusLot=lot
   actualLots.set(lot,{id:campus.id,parts:[campus.ring],fronts:[]})
  }
 }
 for(const row of footageBuildings){
  const found=/^(region|base)-lot:(\d+)$/.exec(row.buildingId)
  if(!found||found[1]==='base'&&options.baseLotOffset===undefined)continue
  const index=Number(found[2])+(found[1]==='base'?options.baseLotOffset!:0)
  const lot=data.lots[index]
  if(lot)filmedLots.set(lot,row.buildingId)
 }
 for(const lot of renderLots){
  const [x,z,w,d,a]=lot
  if(protectedForInfill(x,z,w,d)||ownedByPlace(x,z,w,d,a))continue
  cell(x,z).lots.push(lot)
 }
 for(const tree of data.trees){
  const [x,z]=tree
  if(protectedForInfill(x,z,0,0)||ownedByPlace(x,z,0,0,0)||foodAt(x,z,7.5,.28))continue
  cell(x,z).trees.push(tree)
 }
 markInit('baseLotsAndTrees')
 const roads=data.roads.slice()
 const alleys=new Set<number>(),pavedAlleys=new WeakSet<RoadCell>()
 for(const c of options.corridors??[]){
  if(!c.id.startsWith('q5-')||!Number.isInteger(c.baseIndex)||Number(c.baseIndex)<0||c.bridge||c.tunnel)continue
  if(c.width<=4.5&&/^(residential|living_street|footway|pedestrian|service)$/.test(String(c.highway)))
   alleys.add((options.baseRoadOffset??0)+Number(c.baseIndex))
 }
 // Continue an existing span only over a short bank seam, along the exact
 // shared road node. There must be dry land less than six metres ahead.
 const approaches:Area['roads']=[]
 const continuations=new Map<CellKey,{a:Pair,b:Pair,w:number}[]>()
 for(const [w,,bridge,line] of roads)if(!bridge&&line.length>1){
  for(const [a,b] of [[line[0],line[1]],[line.at(-1)!,line.at(-2)!]]){
   const key=keyOf(...a),list=continuations.get(key)??[]
   list.push({a,b,w});continuations.set(key,list)
  }
 }
 for(const [w,k,bridge,line] of roads)if(bridge&&line.length>1){
  for(const [a,prev] of [[line[0],line[1]],[line.at(-1)!,line.at(-2)!]]){
   if(!waterAt(...a))continue
   const links=continuations.get(keyOf(...a))??[]
   if(links.length!==1)continue
   const {b,w:roadWidth}=links[0],dx=b[0]-a[0],dz=b[1]-a[1],n=hypot(dx,dz)
   if(n<1.5||protectedForInfill(...a,0,0)||ownedByPlace(...a,w,w,0))continue
   const c=dx/n,s=dz/n,u=a[0]-prev[0],v=a[1]-prev[1]
   if(c*u+s*v<.93*hypot(u,v))continue
   const point=(d:number):Pair=>[a[0]+c*d,a[1]+s*d]
   let d=0
   while(d<=Math.min(6,n)&&waterAt(...point(d)))d+=.25
   if(d<=1.25||d+.5>Math.min(6,n)||waterAt(...point(d+.5)))continue
   approaches.push([Math.min(w,roadWidth),k,1,[a,point(d+.25)]])
  }
 }
 roads.push(...approaches)
 const sections=roads.map(([width,k],i)=>section(width,k,roadTags(i)))
 const raised=(i:number)=>sections[i]?.separated
 markInit('roadApproaches')
 const bridges=roadSpans(roads,data.roads.length)
 const slices=options.baseRoadOffset===undefined?undefined:roadSlices(roads,options.baseRoadOffset,!!options.newLand?.length)
 // Split existing pavement at surveyed stations. Keep dry pieces with
 // their original IDs, never paint a second road over the first.
 function pave(roadId:number,route:number,x:number,z:number,a:number,n:number,w:number,k:number,b:number){
  if(n<.001)return
  const count=Math.ceil(n/90),c=cos(a),s=sin(a)
  if(b>=2)bridges.push([x,z,c,s,n,w/2-(b===3?.32:.12),.00001])
  for(let q=0;q<count;q++){
   const f=(q+.5)/count,cx=x+n*c*f,cz=z+n*s*f
   cell(cx,cz).rd.push([cx,cz,a,n/count,w,k,b,roadId,route+q*n/count])
   if(!b&&w<=4.5&&alleys.has(roadId))pavedAlleys.add(cell(cx,cz).rd.at(-1)!)
  }
 }
 const roadGrid=new Map<CellKey,RoadLine[]>(),ROAD_CELL=64
 function indexRoad(line:RoadLine){
  const pad=line.width/2+1
  for(let i=Math.floor((Math.min(line.a[0],line.b[0])-pad)/ROAD_CELL);i<=Math.floor((Math.max(line.a[0],line.b[0])+pad)/ROAD_CELL);i++)
   for(let j=Math.floor((Math.min(line.a[1],line.b[1])-pad)/ROAD_CELL);j<=Math.floor((Math.max(line.a[1],line.b[1])+pad)/ROAD_CELL);j++){
    const key=keyOf(i,j),rows=roadGrid.get(key)
    if(rows)rows.push(line)
    else roadGrid.set(key,[line])
   }
 }
 for(let roadId=0;roadId<roads.length;roadId++){
  const [w,k,b,points]=roads[roadId],step=44+((roadId*13)%17),phase=((roadId*7919)%1000)/1000*step
  let route=0
  for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[u,v]=points[j],a=atan2(v-z,u-x),n=hypot(u-x,v-z)
   if(n<.1)continue
   const pieces=Math.ceil(n/80)
   for(let q=0;q<pieces;q++){
    const f0=q/pieces,f1=(q+1)/pieces
    indexRoad({a:[x+(u-x)*f0,z+(v-z)*f0],b:[x+(u-x)*f1,z+(v-z)*f1],width:w,k,bridge:b,roadId,from:route+n*f0,to:route+n*f1,step,phase})
   }
   const parts=slices?.get(roadId)?.get(j-1)
   if(!parts)pave(roadId,route,x,z,a,n,w,k,b)
   else{
    let from=0
    for(const {start,end,mode} of parts){
     if(start<from-.00001)throw new Error('Overlapping surface intervals '+roadId)
     pave(roadId,route+from,x+cos(a)*from,z+sin(a)*from,a,start-from,w,k,b)
     if(mode>0)pave(roadId,route+start,x+cos(a)*start,z+sin(a)*start,a,end-start,w,k,mode)
     from=end
    }
    pave(roadId,route+from,x+cos(a)*from,z+sin(a)*from,a,n-from,w,k,b)
   }
   route+=n
  }
 }
 markInit('roadGrid')
const corridorRowsByRoadId=new Map<string,Corridor[]>()
for(const corridor of options.corridors??[]){const rows=corridorRowsByRoadId.get(corridor.roadId)??[];rows.push(corridor);corridorRowsByRoadId.set(corridor.roadId,rows)}
function geoStreetIsSurface(roadId:string){
 const rows=corridorRowsByRoadId.get(roadId)??[]
 if(!rows.length)return true
 return rows.some(row=>{
  const meta=row as Record<string,unknown>,layer=Number(meta.layer??0),bridge=meta.bridge===true||meta.bridge===1||meta.bridge==='yes'
  const tunnel=!['','false','no','0'].includes(String(meta.tunnel??'').trim().toLowerCase()),role=String(meta.walkRole??'')
  return !bridge&&!tunnel&&(!Number.isFinite(layer)||layer<=0)&&role!=='expressway-or-ramp'&&role!=='grade-separated-road-see-structure-tags'
 })
}
let geoRoadSerial=0
// A walking detour may use several other roads. Preserve original street
// reservations and entrances, without applying the old width to a footpath.
 function indexSurveyRoads(added:boolean){
  for(const raw of options.geoStreets??[]){
   if(raw.roadId.startsWith("q5-")!==added)continue
   const road=raw.originalPoints?{...raw,points:raw.originalPoints}:raw
   if(!road||!Array.isArray(road.points)||road.points.length<2||!Number.isFinite(road.width)||road.width<.5||!geoStreetIsSurface(road.roadId))continue
   for(let i=1;i<road.points.length;i++){
    const a=road.points[i-1],b=road.points[i],length=hypot(b[0]-a[0],b[1]-a[1])
    if(length<.1)continue
    const pieces=Math.max(1,Math.ceil(length/80))
    for(let part=0;part<pieces;part++){
     const f0=part/pieces,f1=(part+1)/pieces
     indexRoad({a:[a[0]+(b[0]-a[0])*f0,a[1]+(b[1]-a[1])*f0],b:[a[0]+(b[0]-a[0])*f1,a[1]+(b[1]-a[1])*f1],
      width:road.width,k:2,bridge:0,roadId:-(++geoRoadSerial),from:0,to:0,step:1,phase:0,geoRoadId:road.roadId})
    }
   }
  }
 }
 indexSurveyRoads(false)
 markInit('roadSpatialIndex')
 const coverageGrid=new Map<CellKey,WorldPlace[]>()
 for(const place of placeList){
  const reach=Math.min(420,Math.max(180,place.radius+180))
  for(let i=Math.floor((place.x-reach)/PLACE_CELL);i<=Math.floor((place.x+reach)/PLACE_CELL);i++)
   for(let j=Math.floor((place.z-reach)/PLACE_CELL);j<=Math.floor((place.z+reach)/PLACE_CELL);j++){
    const key=keyOf(i,j),list=coverageGrid.get(key)??[]
    list.push(place);coverageGrid.set(key,list)
   }
 }
 function coveragePlace(x:number,z:number){
  let nearest:WorldPlace|undefined,nearestD=Infinity
  for(const place of coverageGrid.get(keyOf(Math.floor(x/PLACE_CELL),Math.floor(z/PLACE_CELL)))??[]){
   const d=hypot(x-place.x,z-place.z),reach=Math.min(420,Math.max(180,place.radius+180))
   if(d<=reach&&d<nearestD){nearest=place;nearestD=d}
  }
  return nearest
 }
 for(const p of placeList){
  cell(p.x,p.z).places.push(p)
  if(p.id==='js-neikeng-station'){
   // expansion/js/models.ts station() centres the 42 × 8 hall at local +1 Z.
   const survey=prepareFootage({id:p.id,x:p.x+sin(p.yaw),z:p.z+cos(p.yaw),yaw:p.yaw,w:42,d:8,h:10.52})
   if(survey)surveys.set(p.id,survey)
  }
 }

 const facade=facadeMaterial()
 const palette=[0xf1e7d5,0xe5d4b9,0xeee2d0,0xbba795,0xd4c5b4,0xd5b1a0,0xf3ecdf,0xd1d3cc]
 const leaves=[0x709847,0x648a41,0x558444,0x88ad4c,0x6c994f,0x417b49,0x9da550]
 const {near:crown,far:shrub}=foliage()
 const roofs=[0xa45a43,0xc17b5b,0xa45946,0x8c6453,0x858782,0xb2a28c]
 markInit('facadeSetup')
 const colorHex=(value:string,fallback:number)=>/^#[0-9a-f]{6}$/i.test(value)?Number.parseInt(value.slice(1),16):fallback
 const facadeSignMaterials=new Map<string,T.MeshBasicMaterial>()
 const groundShops=new Map<StreetBuilding,Shop[]>()
 const picker=new ShopPicker(districtChoices)
 function planGroundFloor(b:StreetBuilding){
  // Only fill generic commercial rectangles. The surveyed frontage, custom
  // profiles and mapped polygons have their own orientation and evidence.
  if(b.id.startsWith('q5-')||b.basis!=='inferred'||b.footprintId||b.observedFacade||b.facadeProfile||b.sourceIds?.length||
    !/mixed-use|commercial|shopfront|商住|店面/.test(b.kind)||b.w<3.4||b.h/b.floors<2.8)return
  const seed=Math.imul(Math.round(b.x*100),31)+Math.round(b.z*100)
  const count=Math.max(1,Math.round(b.w/4.62))
  const residential=/mixed-use-house|住宅与店面/.test(b.kind)
  const bays=Array.from({length:count},(_,j)=>{
   const pos=worldPoint([b.x,b.z,b.yaw],b.w*((j+.5)/count-.5),0,b.d/2)
   const home=residential&&mixSeed(seed+j)%3===0
   return picker.pick(pos.x,pos.z,seed+j,home?-1:undefined)
  })
  groundShops.set(b,bays)
 }
 function streetShops(p:Pen,shops:Shop[],w:number,front:number,floorH:number,detail:boolean){
  const span=w/shops.length,top=Math.min(3.72,floorH-.12)
  for(const [i,{sign,tile,finish}] of shops.entries()){
   const x=span*(i+.5-shops.length/2),h=sign<0?top-.13:top*.76
   const trim=[0x664734,0x48504e,0x897e71][finish]
   p.box(x,.06+h/2,front-.014,span-.12,h+.04,.089,trim)
   shopWindow(p,tile,x,.06+h/2,front+.043,span-.23,h)
   if(sign>=0){
    const board=top-h-.1
    p.box(x,top-board/2,front+.036,span-.095,board,.144,trim)
    p.sign(x,top-board/2,front+.118,Math.min(span-.24,board*5.4),board-.063,sign)
   }
   if(detail){
    p.box(x,.048,front+.047,span-.146,.096,.186,0xb2a394)
    for(const side of [-1,1])p.box(x+side*(span/2-.087),h/2+.059,front+.053,.089,h+.037,.132,trim)
   }
  }
 }
 const signPlane=new T.PlaneGeometry(1,1),timberDisk=new T.CircleGeometry(1,18),timberRing=new T.TorusGeometry(1,.16,6,18)
 const exhibitDisk=new T.CylinderGeometry(1,1,1,24,1,false)
 function observedSignMaterial(text:string,color:string){
  const key=`${text}|${color}`,cached=facadeSignMaterials.get(key)
  if(cached)return cached
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=144
  const ctx=canvas.getContext('2d')
  if(!ctx)throw new Error('Canvas 2D context is unavailable for observed facade signs')
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle=color;ctx.shadowColor='#6b3217';ctx.shadowBlur=5
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 88px "Noto Serif CJK SC", "Microsoft YaHei", serif'
  const glyphs=Array.from(text).reverse()
  glyphs.forEach((glyph,index)=>ctx.fillText(glyph,canvas.width*(index+.5)/glyphs.length,canvas.height*.5))
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.02,depthWrite:false,side:T.DoubleSide})
  facadeSignMaterials.set(key,material);return material
 }
function extrudedFootprint(p:Pen,footprint:Pick<GeoFootprint,'x'|'z'|'yaw'|'ring'>,h:number,color:number,baseY=0){
  const points=footprint.ring.map(([x,z])=>local([footprint.x,footprint.z,footprint.yaw],x,z))
  if(points.length<3)return
  const shape=new T.Shape();shape.moveTo(points[0][0],-points[0][1])
  for(let i=1;i<points.length;i++)shape.lineTo(points[i][0],-points[i][1])
  shape.closePath()
  const geometry=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,steps:1,curveSegments:1})
  geometry.rotateX(-PI/2);p.at(footprint.x,footprint.z,-footprint.yaw)
  p.primitive(geometry,0,baseY,0,1,1,1,color);geometry.dispose()
 }
 function footprintRoof(p:Pen,footprint:GeoFootprint,h:number,color:number){
  const points=footprint.ring.map(([x,z])=>local([footprint.x,footprint.z,footprint.yaw],x,z))
  if(points.length<3)return
  if(hypot(points[0][0]-points.at(-1)![0],points[0][1]-points.at(-1)![1])<.01)points.pop()
  if(points.length<3)return
  const shape=new T.Shape();shape.moveTo(points[0][0],-points[0][1])
  for(let i=1;i<points.length;i++)shape.lineTo(points[i][0],-points[i][1])
  shape.closePath()
  const geometry=new T.ExtrudeGeometry(shape,{depth:.2,bevelEnabled:false,steps:1,curveSegments:1})
  geometry.rotateX(-PI/2);p.at(footprint.x,footprint.z,-footprint.yaw)
  p.primitive(geometry,0,h,0,1,1,1,color);geometry.dispose()
 }
 type FootprintEdge={index:number,x:number,z:number,length:number,angle:number,nx:number,nz:number,tx:number,tz:number}
 function footprintEdges(footprint:GeoFootprint):FootprintEdge[]{
  const ring=footprint.ring.length>2&&hypot(footprint.ring[0][0]-footprint.ring.at(-1)![0],footprint.ring[0][1]-footprint.ring.at(-1)![1])<.01
   ?footprint.ring.slice(0,-1):footprint.ring
  if(ring.length<3)return []
  const out:FootprintEdge[]=[]
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],length=hypot(dx,dz)
   if(length<.75)continue
   const mx=(a[0]+b[0])*.5,mz=(a[1]+b[1])*.5,leftX=-dz/length,leftZ=dx/length
   const leftInside=pointInRing(ring,mx+leftX*.22,mz+leftZ*.22),nx=leftInside?dz/length:leftX,nz=leftInside?-dx/length:leftZ
   const angle=Math.atan2(-dz,dx)+(leftInside?PI:0)
   out.push({index:i,x:mx,z:mz,length,angle,nx,nz,tx:Math.cos(angle),tz:-Math.sin(angle)})
  }
  return out
 }
 function footprintFrontageEdge(footprint:GeoFootprint,roadIds:string[],roadsById:Map<string,GeoStreet>):FootprintEdge|undefined{
  const edges=footprintEdges(footprint)
  if(!edges.length)return undefined
  const wanted=roadIds.map(id=>roadsById.get(id)).filter((road):road is GeoStreet=>!!road&&Array.isArray(road.points)&&road.points.length>1)
  const nearby=wanted.length?[]:[...nearbyRoadLines(footprint.x,footprint.z,hypot(footprint.w,footprint.d)/2+30)]
  let best:FootprintEdge|undefined,bestDistance=Infinity
  for(const edge of edges){
   const left=footprint.ring[edge.index],next=footprint.ring[(edge.index+1)%footprint.ring.length],lineRows:[Pair,Pair][]=[]
   if(wanted.length){
    for(const road of wanted)for(let i=1;i<road.points.length;i++)lineRows.push([road.points[i-1],road.points[i]])
   }else for(const line of nearby)lineRows.push([line.a,line.b])
   for(const [a,b] of lineRows){
    const distance=segmentDistance(a,b,left,next)
    if(distance<bestDistance){bestDistance=distance;best=edge}
   }
  }
  return best
 }
 function drawExactFootprintFacade(p:Pen,b:StreetBuilding,footprint:GeoFootprint,lod:Level,roadsById:Map<string,GeoStreet>){
  const survey=surveys.get(b.id)
  const edges=footprintEdges(footprint),roadIds=Array.isArray((b as Record<string,unknown>).frontageRoadIds)?(b as Record<string,unknown>).frontageRoadIds as string[]:[]
  const main=footprintFrontageEdge(footprint,roadIds,roadsById),h=Math.max(2,b.h),floors=Math.max(1,Math.min(100,Math.round(b.floors))),floorH=h/floors
  const group=String(b.group??''),glass=group==='fz'?0x718c91:0x56777c,trim=group==='lc'?0x914e3e:group==='fz'?0x727d7d:group==='js'?0x526e77:0x8b6654
  const observed=b.observedFacade,observedSignW=observed?Math.min(4.15,Math.max(3.2,Math.min(2.25,Math.max(1.5,b.w*.06))*1.72)):0
  let faceX=0
  if(observed&&main){
   const offset=Number.isFinite(observed.frontageOffsetX)?observed.frontageOffsetX!:0,target=worldPoint([footprint.x,footprint.z,footprint.yaw],offset,0,footprint.d/2)
   faceX=Math.max(-main.length/2+observedSignW/2+.62,Math.min(main.length/2-observedSignW/2-.62,(target.x-main.x)*main.tx+(target.z-main.z)*main.tz))
  }
  const drawEdges=lod===0?edges:edges.filter(edge=>edge===main||edge.length>=8)
  for(const edge of drawEdges){
   if(edge.length<3.8)continue
   const verified=survey?.face.edge===edge.index?survey:undefined
   if(survey?.profile==='market'&&edge.index===0)continue
   if(survey?.profile==='tower'&&edge.index===2)continue
   if(verified&&!verified.partial&&!['generic','station','bank','swim','taihe','quanxin','tongyuan2022'].includes(verified.profile))continue
   p.at(edge.x+edge.nx*.018,edge.z+edge.nz*.018,-edge.angle)
   const usable=Math.max(0,edge.length-.55),nominalSpacing=Math.max(2.9,Math.min(5.2,b.w/Math.max(1,b.bays))),count=Math.max(1,Math.floor(usable/nominalSpacing)),spacing=usable/count
   const windowW=Math.min(1.4,spacing*.58),windowH=Math.min(1.65,floorH*.48),drawFloors=Math.min(floors,lod===0?20:9)
   for(let floor=0;floor<drawFloors;floor++){
    if(verified?.profile==='station'&&floor===drawFloors-1)continue
    if(verified?.profile==='taihe'&&floor===0)continue
    if(verified?.profile==='quanxin'&&floor!==0)continue
    if(verified?.profile==='tongyuan2022'&&floor!==0)continue
    if(verified&&!observed&&!verified.row.span&&!verified.partial&&(floor===0?verified.ground:verified.upper))continue
    const y=floor*floorH+floorH*.53
    if(floor>0)p.box(0,floor*floorH,.015,usable,.065,.055,group==='lc'?0xc9ac83:0xb8b5aa)
    for(let bay=0;bay<count;bay++){
     const x=-usable/2+spacing*(bay+.5),observedOpening=observed&&edge===main&&floor===0&&Math.abs(x-faceX)<=observedSignW/2+windowW/2+.3
     if(observedOpening)continue
     if(verified?.partial&&(floor===0&&verified.profile!=='eastSill'||floor===1&&['eastArcade','eastSill'].includes(verified.profile))){
      const [a,b]=verified.partial
      if(x+windowW/2>(a-.5)*edge.length&&x-windowW/2<(b-.5)*edge.length)continue
     }
     p.box(x,y,.065,windowW,windowH,.065,glass)
     p.box(x,y-windowH*.57,.09,windowW+.12,.075,.09,trim)
     if(lod===0){
      for(const side of [-1,1])p.box(x+side*windowW*.48,y,.094,.055,windowH*.94,.055,0xe4ded0)
      p.box(x,y+windowH*.5,.092,windowW+.1,.06,.06,0xe4ded0)
     }
    }
   }
  }
  if(!observed||!main||lod===2)return
  p.at(main.x+main.nx*.018,main.z+main.nz*.018,-main.angle)
  const doorW=Math.min(2.25,Math.max(1.5,b.w*.06)),floorHLocal=floorH,doorH=Math.min(2.65,floorHLocal*.76),signW=observedSignW,signH=.72,signY=Math.min(floorHLocal-.18,doorH+.46)
  const gateway=survey&&main.index===survey.face.edge&&b.id==='lc-bld-osm-way-1315123272-p01-lc'?survey:undefined
  const frontZ=.13,fascia=colorHex(observed.fasciaColor,0x241710),board=gateway?.color('trim',0xa42a24)??colorHex(observed.sign.boardColor,0xa42a24),wood=colorHex(observed.roundTimberOrnaments.color,0x4a2d1e)
  if(gateway){
   const view=gateway.gateway(faceX,doorH*.72)
   recordFootage(gateway.row,['doorColor','trim'],gateway.face,view,lod)
   for(const side of [-1,1]){
    const u=faceX+side*(doorW/2+.071)
    p.box(u,doorH/2,frontZ+.119,.146,doorH,.061,gateway.color('doorColor',wood))
    p.box(u,.234,frontZ+.139,.192,.468,.089,0x92877b)
    p.box(u,doorH-.138,frontZ+.124,.207,.136,.092,gateway.color('doorColor',wood))
   }
  }
  const ornaments=Math.max(0,Math.min(4,Math.round(observed.roundTimberOrnaments.count)))
  p.box(faceX,doorH/2,frontZ-.035,doorW,doorH,.1,0x211711)
  const plankCount=Math.max(3,Math.min(7,Math.round(doorW/.42)))
  for(let i=0;i<plankCount;i++){
   const x=-doorW/2+doorW*(i+.5)/plankCount
   p.box(faceX+x,doorH*.5,frontZ+.026,doorW/plankCount*.82,doorH*.92,.018,i%2?gateway?.color('doorColor',0x39251b)??0x39251b:0x2d1c15)
   if(lod===0)for(let grain=0;grain<2;grain++)p.box(faceX+x+(grain?1:-1)*doorW/plankCount*.2,doorH*.5,frontZ+.038,.018,doorH*.78,.008,grain?0x472d20:0x251711)
  }
  for(const side of [-1,1])p.box(faceX+side*(doorW/2+.075),doorH/2,frontZ+.037,.15,doorH+.1,.13,fascia)
  p.box(faceX,doorH+.035,frontZ+.037,doorW+.3,.15,.13,fascia)
  const beamY=signY-signH/2-.08
  p.box(faceX,beamY,frontZ+.023,signW+.68,.16,.17,fascia)
  p.box(faceX,signY,frontZ+.02,signW+.22,signH+.18,.09,fascia)
  p.box(faceX,signY,frontZ+.075,signW,signH,.035,board)
  p.primitive(signPlane,faceX,signY,frontZ+.097,signW*.92,signH*.84,.01,0xffffff,0,0,0,observedSignMaterial(observed.sign.text,observed.sign.textColor))
  p.box(faceX,signY+signH/2+.12,frontZ+.01,signW+.62,.12,.4,0x1c120d)
  for(let i=0;i<ornaments;i++){
   const side=i%2===0?-1:1,ringSize=.28,ringX=faceX+side*(signW/2+.34)
   p.primitive(timberDisk,ringX,beamY,frontZ+.12,ringSize,ringSize,.012,wood)
   p.primitive(timberRing,ringX,beamY,frontZ+.145,ringSize*.88,ringSize*.88,.045,0x765034)
  }
 }
 function roundedFrontRightPrism(p:Pen,origin:{x:number,z:number,yaw:number},w:number,d:number,h:number,r:number,color:number,baseY=0){
  const radius=Math.max(.2,Math.min(r,w*.45,d*.45)),cx=w/2-radius,cz=d/2-radius,shape=new T.Shape()
  shape.moveTo(-w/2,d/2);shape.lineTo(w/2,d/2);shape.lineTo(w/2,-cz)
  for(let i=1;i<=16;i++){
   const angle=PI/2*i/16,x=cx+radius*Math.cos(angle),z=cz+radius*Math.sin(angle)
   shape.lineTo(x,-z)
  }
  shape.lineTo(-w/2,-d/2);shape.closePath()
  const geometry=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,steps:1,curveSegments:1})
  geometry.rotateX(-PI/2);p.at(origin.x,origin.z,-origin.yaw);p.primitive(geometry,0,baseY,0,1,1,1,color);geometry.dispose()
 }
 function detailedStreetBuilding(p:Pen,b:StreetBuilding,lod:Level,exact?:GeoFootprint,roadsById=new Map<string,GeoStreet>()){
  const w=Math.max(2,b.w),d=Math.max(2,b.d),h=Math.max(2,b.h),floors=Math.max(1,Math.min(100,Math.round(b.floors))),bays=Math.max(1,Math.min(120,Math.round(b.bays)))
  const survey=surveys.get(b.id),body=survey&&!survey.row.span&&!survey.partial?survey:undefined
  const oldWall=colorHex(String(b.wall??''),0xd7c8b6),oldRoof=colorHex(String(b.roof??''),0xa55d47)
  const design=!survey&&!exact&&b.basis==='inferred'&&!b.observedFacade&&!b.facadeProfile&&!b.sourceIds?.length?
   districtFor(b.id,b.x,b.z):undefined
  const wall=design?.wall??(b.id.startsWith('fz-r2-b-')?oldWall:body?.color('wall',oldWall)??oldWall)
  const roof=design?.roof??body?.color('roof',oldRoof)??oldRoof,style=String(b.style??'').toLowerCase(),kind=String(b.kind??'').toLowerCase()
  if(b.id.startsWith('q5-')&&Array.isArray(b.door)){
   if(exact){extrudedFootprint(p,exact,h,wall);footprintRoof(p,exact,h,roof)}
   districtFacade(p,b,lod,exact,wall,roof,survey,design)
   return
  }
  const group=String(b.group??''),profile=b.facadeProfile,customFacade=!!profile,curvedCulture=profile==='js-dongpu-cultural'&&!exact
  const cornerRadius=curvedCulture?Math.min(2.4,w*.12,d*.24):0
  const trim=design?.trim??(group==='lc'?0x914e3e:group==='fz'?0x727d7d:group==='js'?0x526e77:0x8b6654)
  const glass=group==='fz'?0x718c91:0x56777c,industrial=/industrial|factory|warehouse|factory|工业|厂房|仓储|织造/.test(`${kind} ${style}`)
  const arcade=b.roofType==='minnan'||/arcade|veranda|廊|骑楼|檐廊|柱廊/.test(style)
  const balconies=/balcony|阳台/.test(style)||(/residential|apartment|住区/.test(kind)&&group==='fz')
  p.at(b.x,b.z,-b.yaw)
  if(exact){
   // The two-storey main volume retains the whole original ring. Its higher
   // terrace covers the right wing only and stays inside the old maximum height.
   const terraced=body?.profile==='westStand'&&lod!==2
   const top=terraced?.574:body?.profile==='market'?marketTop(body.face.width-.14):
    body?.profile==='east'||body?.profile==='wing'||body?.profile==='mingshan'?h*.714:body?.profile==='opera'?h*.729:h
   extrudedFootprint(p,exact,top,wall)
   if(terraced)return
   if(lod===2||body?.row.params.roof||body?.row.params.roofType)footprintRoof(p,exact,top,body?.profile==='schoolGym'?wall:roof)
   if(lod===2)return
   drawExactFootprintFacade(p,top===h?b:{...b,h:top,floors:2},exact,lod,roadsById)
   return
  }
  else if(curvedCulture)roundedFrontRightPrism(p,b,w,d,h,cornerRadius,wall)
  else p.box(0,h/2,0,w,h,d,wall)
  if(lod===2){
   if(b.roofType==='flat'){
    if(curvedCulture)roundedFrontRightPrism(p,b,w+.28,d+.28,.24,cornerRadius+.14,roof,h)
    else p.box(0,h+.12,0,w+.28,.24,d+.28,roof)
   }
   else{
    const rise=Math.min(2.6,d*.2),pitch=Math.atan2(rise,d/2)
    p.box(0,h+rise/2,d*.25,w+.42,.15,d*.52,roof,pitch)
    p.box(0,h+rise/2,-d*.25,w+.42,.15,d*.52,roof,-pitch)
    p.box(0,h+rise,0,w+.42,.12,.2,trim)
   }
   return
  }
  const floorH=h/floors,front=d/2+.045,drawFloors=Math.min(floors,lod===0?20:9),drawBays=Math.min(bays,lod===0?24:12),bayW=w/drawBays,windowW=Math.min(1.45,bayW*.48),detail=lod===0
  const observed=b.observedFacade,observedDoorW=observed?Math.min(2.25,Math.max(1.5,w*.06)):0,observedDoorH=observed?Math.min(2.65,floorH*.76):0
  const observedSignW=observed?Math.min(4.15,Math.max(3.2,observedDoorW*1.72)):0,observedSignH=.72
  const observedSignY=observed?Math.min(floorH-.18,observedDoorH+.46):0
  const observedFaceX=observed&&Number.isFinite(observed.frontageOffsetX)?Math.max(-w/2+observedSignW/2+.62,Math.min(w/2-observedSignW/2-.62,observed.frontageOffsetX!)):0
  const shops=groundShops.get(b)
  // Only the inferred, unprofiled rectangles accepted by planGroundFloor.
  // Exact footprints, documented facades and their door positions stay intact.
  const roomSeed=shops?Math.imul(Math.round(b.x*100),31)+Math.round(b.z*100):0
  const roomTile=shops?windowType(arcade?'timber':'shop',roomSeed):0
  for(let floor=0;floor<drawFloors;floor++){
   if(floor===0&&shops){streetShops(p,shops,w,front,floorH,detail);continue}
   if(body?.face.edge===2&&!customFacade&&!observed&&(floor===0?body.ground:body.upper))continue
   const y=floor*floorH+floorH*.53
   for(let bay=0;bay<drawBays;bay++){
    const x=-w/2+w*(bay+.5)/drawBays
    const entryOpening=!!observed&&floor===0&&Math.abs(x-observedFaceX)<=observedSignW/2+windowW/2+.18
    if(customFacade){
     // Evidence-scoped facade profiles replace the generic repeated windows below.
    }else if(industrial&&floor===0&&!entryOpening){
     if(bay===Math.floor(bays/2)||bays<4){
      const gateW=Math.min(bayW*.84,Math.max(1.6,w*.28)),gateH=Math.min(floorH*.79,3.7)
      p.box(x,gateH*.5+.08,front,gateW,gateH,.08,0x687272)
      if(detail)for(let j=-Math.floor(gateW/2)+.3;j<gateW/2;j+=.38)p.box(x+j,gateH*.5+.08,front+.045,.045,gateH*.86,.025,0xa1a59f)
     }
    }else if(!entryOpening){
     const winH=Math.min(1.8,floorH*.5),winY=y
     if(shops&&floor>0&&windowW>.71){
      upperWindow(p,x,winY,d/2,windowW,winH,roomTile,group==='lc'?0xdac7ab:0xdddcd2,
       roomSeed+floor*41+bay,detail&&floor<6)
     }else{
      p.box(x,winY,front,windowW,winH,.075,glass)
      p.box(x,winY-winH*.57,front+.018,windowW+.13,.095,.11,trim)
      if(detail){
       p.box(x-windowW*.28,winY,front+.045,.055,winH*.92,.035,0xe4ded0)
       p.box(x+windowW*.28,winY,front+.045,.055,winH*.92,.035,0xe4ded0)
      }
     }
     if(detail&&floor>0&&balconies){
       p.box(x,y-floorH*.26,front+.32,Math.min(windowW+.4,bayW*.88),.1,.76,trim)
       for(let rail=-1;rail<=1;rail++)p.box(x+rail*windowW*.23,y-floorH*.12,front+.69,.045,.3,.045,0xd8d4c7)
     }
    }
   }
   if(detail&&floor===0&&arcade&&!customFacade){
     const count=Math.max(2,drawBays+1)
    for(let i=0;i<count;i++){
     const x=-w/2+w*i/(count-1)
     p.box(x,Math.min(1.8,floorH*.82)/2+.03,front+.2,.22,Math.min(1.8,floorH*.82),.25,trim)
    }
   }
   if(detail&&floor===0&&!industrial&&floorH>2.2&&!observed&&!customFacade){
    const doorW=Math.min(1.3,bayW*.58)
    p.box(-w*.12,floorH*.36,front,doorW,floorH*.68,.08,trim)
    p.box(w*.19,floorH*.38,front+.045,Math.min(w*.24,2.1),floorH*.68,.09,glass)
   }
  }
  if(floors>1&&!customFacade)for(let floor=1;floor<floors;floor++)p.box(0,floor*floorH,front-.015,w,.075,.1,group==='lc'?0xc9ac83:0xb8b5aa)
  if(!shops&&!observed&&!customFacade&&(/shop|retail|commercial|商|店|街面/.test(`${kind} ${style}`)||group==='lc'||group==='fz')){
   const signY=Math.min(floorH*.89,Math.max(2.15,floorH*.82))
   p.box(0,signY,front+.03,Math.max(1,w*.78),.46,.11,group==='lc'?0x704b40:group==='fz'?0x455d66:0x856348)
   if(detail)for(let i=0;i<Math.min(8,bays*2);i++)p.box(-w*.32+i*w*.64/Math.max(1,Math.min(7,bays*2-1)),signY,front+.095,.16,.12,.035,0xd7c393)
  }
  if(b.roofType==='flat'){
   if(curvedCulture)roundedFrontRightPrism(p,b,w+.28,d+.28,.24,cornerRadius+.14,roof,h)
   else p.box(0,h+.12,0,w+.28,.24,d+.28,roof)
  }
  else{
   const rise=Math.min(b.roofType==='minnan'?3.1:2.5,d*(b.roofType==='minnan'?.24:.19)),pitch=Math.atan2(rise,d/2)
   p.box(0,h+rise/2,d*.25,w+.48,.18,d*.52,roof,pitch)
   p.box(0,h+rise/2,-d*.25,w+.48,.18,d*.52,roof,-pitch)
   p.box(0,h+rise,0,w+.5,.15,.23,group==='lc'?0x7c3f35:trim)
   if(detail&&b.roofType==='minnan'){
    for(const z of [-d*.38,d*.38])p.box(0,h+.14,z,w+.62,.18,.2,0x9a5540)
    for(const x of [-w*.46,w*.46])p.box(x,h+rise*.45,0,.16,rise*.94,d+.18,0x8c4938)
   }
  }
  if(customFacade&&lod<2){
   const frame=0xe5d8c3,brightGlass=0x86c1ca,deepGlass=0x377995,mortar=0x783a32
   const windowUnit=(x:number,y:number,ww:number,wh:number,glassColor=brightGlass)=>{
    p.box(x,y,front+.115,ww,wh,.12,glassColor)
    p.box(x,y-wh/2,front+.19,ww+.18,.11,.13,frame)
    p.box(x,y+wh/2,front+.19,ww+.18,.11,.13,frame)
    p.box(x-ww/2, y,front+.19,.10,wh,.13,frame)
    p.box(x+ww/2, y,front+.19,.10,wh,.13,frame)
    p.box(x,y,front+.205,.055,wh,.10,frame)
   }
   if(profile==='js-longxi-school'){
    const band=0x782b36,cream=0xe9d9b0,schoolGlass=0x367fa2,bandWidth=Math.min(2.7,w*.16)
    for(let floor=0;floor<floors;floor++){
     const y=floor*floorH+floorH*.52,windowH=Math.min(1.38,floorH*.48)
     p.box(0,floor*floorH+.15,front+.035,w,.27,.11,band)
     for(let bay=0;bay<drawBays;bay++){
      const x=-w/2+w*(bay+.5)/drawBays
      if(bay%2===1)p.box(x,h*.52,front+.035,Math.max(.35,bayW*.7),h*.88,.05,0xe4d9b7)
      p.box(x,h*.52,front+.04,.13,h*.91,.07,cream)
      if(abs(x)<bandWidth/2+bayW*.35)continue
      if(floor===0&&bay===0){
       const doorW=Math.min(1.25,bayW*.58),doorH=Math.min(2.35,floorH*.78)
       p.box(x,doorH/2,front+.14,doorW,doorH,.12,0x375c70)
       p.box(x-doorW/2-.06,doorH/2,front+.22,.12,doorH+.12,.16,cream)
       p.box(x+doorW/2+.06,doorH/2,front+.22,.12,doorH+.12,.16,cream)
       continue
      }
      windowUnit(x,y,Math.min(1.48,bayW*.55),windowH,0x8db9c2)
     }
    }
    p.box(0,h-.17,front+.06,w,.31,.14,band)
    p.box(0,h*.51,front+.18,bandWidth,h*.82,.15,schoolGlass)
    for(let floor=0;floor<floors;floor++)p.box(0,floor*floorH+floorH*.52,front+.27,bandWidth*.9,.10,.1,cream)
    // Shallow covered school corridor with columns and a continuous front rail.
    const canopyY=Math.min(floorH*.73,2.55),walkDepth=1.18
    p.box(0,canopyY,front+walkDepth*.48,w*.78,.18,walkDepth,cream)
    p.box(0,canopyY-.72,front+walkDepth,.08,.11,.13,schoolGlass)
    for(let i=0;i<=6;i++){
     const x=-w*.36+w*.72*i/6
     p.box(x,canopyY*.5,front+walkDepth*.78,.12,canopyY,.14,cream)
    }
   }else if(profile==='js-dongpu-cultural'){
    const radius=cornerRadius,cx=w/2-radius,cz=d/2-radius,segments=6
    // Blue glazing follows the cut-back curved wall in visible, framed segments.
    for(let i=0;i<segments;i++){
     const angle=(i+.5)*PI/(2*segments),outer=radius+.075,x=cx+outer*Math.cos(angle),z=cz+outer*Math.sin(angle),ry=PI/2-angle
     const panelW=radius*PI/(2*segments)*.82,panelH=h*.78,panelY=h*.52
     p.box(x,panelY,z,panelW,panelH,.13,deepGlass,0,ry)
     p.box(x,panelY-panelH/2,z+.015,panelW+.06,.095,.16,frame,0,ry)
     p.box(x,panelY+panelH/2,z+.015,panelW+.06,.095,.16,frame,0,ry)
     p.box(x,panelY,z+.02,.075,panelH,.17,frame,0,ry)
    }
    for(let i=0;i<=segments;i++){
     const angle=i*PI/(2*segments),outer=radius+.075,x=cx+outer*Math.cos(angle),z=cz+outer*Math.sin(angle),ry=PI/2-angle
     p.box(x,h*.52,z,.065,h*.83,.18,frame,0,ry)
    }
    for(let floor=0;floor<floors;floor++){
     const y=floor*floorH+floorH*.52
     for(const x of [-w*.15,w*.11])windowUnit(x,y,Math.min(1.25,w*.08),Math.min(1.35,floorH*.47),0x91b9bd)
    }
    const doorX=-w*.37,doorW=Math.min(1.35,w*.14),doorH=Math.min(2.35,floorH*.78)
    p.box(doorX,doorH/2,front+.15,doorW,doorH,.13,0x4e3929)
    p.box(doorX-doorW/2-.06,doorH/2,front+.22,.12,doorH+.12,.16,frame)
    p.box(doorX+doorW/2+.06,doorH/2,front+.22,.12,doorH+.12,.16,frame)
    // Blank circular exhibit boards echo the source frame without inventing lettering.
    const exhibitCount=w<12?2:3,discRadius=Math.min(.63,w/(exhibitCount*4))
    for(let i=0;i<exhibitCount;i++){
     const x=(i-(exhibitCount-1)/2)*discRadius*2.55
     p.box(x,.83,front+.78,.075,1.55,.09,0x6b6257)
     p.primitive(exhibitDisk,x,1.95,front+.78,discRadius,.09,discRadius,0xe8dfc9,PI/2)
     p.primitive(exhibitDisk,x,1.95,front+.836,discRadius*.82,.035,discRadius*.82,0xb7a98b,PI/2)
    }
   }else if(profile==='js-dongpu-minnan-house'){
    const doorBay=Math.max(0,Math.floor(drawBays*.23)),doorX=-w/2+w*(doorBay+.5)/drawBays
    for(let floor=0;floor<floors;floor++){
     const y=floor*floorH+floorH*.53,windowH=Math.min(1.15,floorH*.43)
     for(let bay=0;bay<drawBays;bay++){
      const x=-w/2+w*(bay+.5)/drawBays
      if(floor===0&&bay===doorBay){
       const doorW=Math.min(1.15,bayW*.66),doorH=Math.min(2.1,floorH*.76)
       p.box(x,doorH/2,front+.15,doorW,doorH,.12,0x48291e)
       p.box(x-doorW/2-.055,doorH/2,front+.22,.11,doorH+.12,.16,0xb99b72)
       p.box(x+doorW/2+.055,doorH/2,front+.22,.11,doorH+.12,.16,0xb99b72)
      }else windowUnit(x,y,Math.min(1.2,bayW*.52),windowH,0x6e9dad)
     }
    }
    // Tile courses and narrow seams follow each side of the existing Minnan roof.
    const rise=Math.min(3.1,d*.24),pitch=Math.atan2(rise,d/2),tile=0x713f32
    for(const side of [-1,1]){
     for(let row=1;row<=5;row++){
      const z=side*d*(.25+(row-3)*.075),y=h+rise/2-(abs(z)-d*.25)*Math.tan(pitch)
      p.box(0,y+.115,z,w*.98,.045,.05,tile,pitch*side)
     }
     for(let col=-2;col<=2;col++)p.box(col*w*.17,h+rise*.51,side*d*.25,.035,.05,d*.48,tile,pitch*side)
    }
   }else if(profile==='js-fulin-overseas-house'){
    const mortar=0x824036,white=0xe5d9ca,fulinGlass=0x537b83
    // Staggered fine joints stay on the masonry and are covered by the window frames.
    const seamRows=Math.max(5,Math.floor(h/.38))
    for(let row=1;row<seamRows;row++){
     const y=h*row/seamRows
     p.box(0,y,front+.045,w*.96,.026,.04,mortar)
     const offset=row%2?.42:0
     for(let x=-w/2+offset+.08;x<w/2-.06;x+=.84)p.box(x,y+h/seamRows*.5,front+.047,.025,h/seamRows*.86,.04,mortar)
    }
    for(let floor=0;floor<2;floor++){
     const y=floor*floorH+floorH*.53
     for(let bay=0;bay<drawBays;bay++){
      const x=-w/2+w*(bay+.5)/drawBays
      if(floor===0&&bay===0){
       const doorW=Math.min(1.05,bayW*.56),doorH=Math.min(2.15,floorH*.78)
       p.box(x,doorH/2,front+.15,doorW,doorH,.12,0x482b22)
       p.box(x-doorW/2-.05,doorH/2,front+.21,.10,doorH+.1,.14,white)
       p.box(x+doorW/2+.05,doorH/2,front+.21,.10,doorH+.1,.14,white)
      }else{
       const ww=Math.min(1.4,bayW*.52),wh=Math.min(1.3,floorH*.48)
       p.box(x,y,front+.13,ww,wh,.10,fulinGlass)
       p.box(x,y-wh/2,front+.20,ww+.18,.09,.11,white);p.box(x,y+wh/2,front+.20,ww+.18,.09,.11,white)
       p.box(x-ww/2,y,front+.20,.09,wh,.11,white);p.box(x+ww/2,y,front+.20,.09,wh,.11,white)
       p.box(x,y,front+.22,.045,wh,.08,white)
       if(floor===1){
        const balconyY=y-wh*.5
        p.box(x,balconyY,front+.39,ww+.32,.09,.62,white)
        p.box(x,balconyY+.31,front+.69,ww+.3,.065,.07,white)
        for(const railX of [-.42,0,.42])p.box(x+railX*Math.min(ww,1.4),balconyY+.16,front+.69,.045,.28,.06,white)
       }
      }
     }
    }
    // Openwork green parapet reads as a roof ornament and adds no third floor.
    const green=colorHex(String(b.roof??''),0x4f8b67),baseY=h+.38,parapetH=.75,panelCount=Math.max(2,Math.ceil(w/(detail?1.0:1.5))),panelWidth=w/panelCount
    p.box(0,baseY,front,w+.08,.11,.13,green)
    p.box(0,baseY+parapetH,front,w+.08,.12,.13,green)
    for(let i=0;i<=panelCount;i++){
     const x=-w/2+panelWidth*i
     p.box(x,baseY+parapetH*.5,front,.07,parapetH,.12,green)
     if(i<panelCount){
      const panelCenter=x+panelWidth*.5,braceLength=Math.hypot(panelWidth,parapetH),braceAngle=Math.atan2(parapetH,panelWidth)
      p.box(panelCenter,baseY+parapetH*.5,front,braceLength,.045,.11,green,0,0,braceAngle)
      p.box(panelCenter,baseY+parapetH*.5,front,braceLength,.045,.11,green,0,0,-braceAngle)
     }
    }
   }else if(profile==='fz-tongyuan-night-market'){
    const fascia=0x332b25,lightbox=0xf2e4c6,warm=0xffcf7a,windowW=Math.max(1,w*.36),shopY=Math.min(1.65,floorH*.5)
    const styleSeed=Array.from(b.id).reduce((sum,ch)=>(sum*33+ch.charCodeAt(0))>>>0,5381)
    // Open, bright display glazing and a separate recessed entrance replace the generic door/window pair.
    const doorX=-w*.27,doorW=Math.min(1.18,w*.25),showX=w*.22
    p.box(doorX,shopY*.62,front+.11,doorW,shopY*1.24,.12,0x342820)
    p.box(doorX-doorW/2-.045,shopY*.62,front+.19,.09,shopY*1.3,.14,0xe2d5be)
    p.box(doorX+doorW/2+.045,shopY*.62,front+.19,.09,shopY*1.3,.14,0xe2d5be)
    p.box(showX,shopY*.62,front+.10,windowW,shopY*1.18,.10,0x90cbd0)
    p.box(showX,shopY*.2,front+.24,windowW*.88,.15,.22,warm)
    p.box(showX,shopY*.42,front+.27,windowW*.72,.12,.18,0xe5b65e)
    p.box(showX-windowW/2,shopY*.62,front+.18,.10,shopY*1.24,.13,0xe7d9bf)
    p.box(showX+windowW/2,shopY*.62,front+.18,.10,shopY*1.24,.13,0xe7d9bf)
    for(let floor=1;floor<drawFloors;floor++){
     const y=floor*floorH+floorH*.53
     for(let bay=0;bay<drawBays;bay++){
      const x=-w/2+w*(bay+.5)/drawBays
      windowUnit(x,y,Math.min(1.35,bayW*.5),Math.min(1.3,floorH*.46),(styleSeed+bay)%2?0x718c91:0x82999a)
     }
    }
    const fasciaY=Math.min(floorH-.24,shopY+.82)
    p.box(0,fasciaY,front+.16,w*.94,.48,.18,fascia)
    const panelCount=1+styleSeed%3,panelGap=.16,totalPanelWidth=w*.78,panelWidth=(totalPanelWidth-panelGap*(panelCount-1))/panelCount
    for(let i=0;i<panelCount;i++){
     const x=-totalPanelWidth/2+panelWidth/2+i*(panelWidth+panelGap),panelColor=(styleSeed+i)%3===0?0xe5dcc9:lightbox
     p.box(x,fasciaY,front+.265,panelWidth,.22,.04,panelColor)
     if((styleSeed+i)%2===0){
      const lineWidth=panelWidth*(.46+((styleSeed+i)%4)*.09)
      p.box(x,fasciaY,front+.292,lineWidth,.035,.025,warm)
     }
    }
   }
  }
  if(observed&&lod<2){
   const doorW=observedDoorW,doorH=observedDoorH,frontZ=front+.075,signW=observedSignW,signH=observedSignH,signY=observedSignY,faceX=observedFaceX
   const fascia=colorHex(observed.fasciaColor,0x241710),board=colorHex(observed.sign.boardColor,0xa42a24)
   const wood=colorHex(observed.roundTimberOrnaments.color,0x4a2d1e),ornaments=Math.max(0,Math.min(4,Math.round(observed.roundTimberOrnaments.count)))
   // The footage is a close-up with no scale reference. Door, plaque and ornaments
   // are schematic local details. The building outline and height remain footprint estimates.
   p.box(faceX,doorH/2,frontZ,doorW,doorH,.10,0x211711)
   const plankCount=Math.max(3,Math.min(7,Math.round(doorW/.42)))
   for(let i=0;i<plankCount;i++){
    const x=-doorW/2+doorW*(i+.5)/plankCount
    p.box(faceX+x,doorH*.5,frontZ+.061,doorW/plankCount*.82,doorH*.92,.018,i%2?0x39251b:0x2d1c15)
    if(detail)for(let grain=0;grain<2;grain++){
     const grainX=faceX+x+(grain?1:-1)*doorW/plankCount*.2
     p.box(grainX,doorH*.5,frontZ+.073,.018,doorH*.78,.008,grain?0x472d20:0x251711)
    }
   }
   for(const side of [-1,1])p.box(faceX+side*(doorW/2+.075),doorH/2,frontZ+.072,.15,doorH+.1,.13,fascia)
   p.box(faceX,doorH+.035,frontZ+.072,doorW+.3,.15,.13,fascia)
   const beamY=signY-signH/2-.08
   p.box(faceX,beamY,frontZ+.058,signW+.68,.16,.17,fascia)
   p.box(faceX,signY,frontZ+.055,signW+.22,signH+.18,.09,fascia)
   p.box(faceX,signY,frontZ+.11,signW,signH,.035,board)
   p.primitive(signPlane,faceX,signY,frontZ+.132,signW*.92,signH*.84,.01,0xffffff,0,0,0,observedSignMaterial(observed.sign.text,observed.sign.textColor))
   p.box(faceX,signY+signH/2+.12,frontZ+.045,signW+.62,.12,.4,0x1c120d)
   for(let i=0;i<ornaments;i++){
    const side=i%2===0?-1:1,ringSize=.28,ringX=faceX+side*(signW/2+.34)
    p.primitive(timberDisk,ringX,beamY,frontZ+.155,ringSize,ringSize,.012,wood)
    p.primitive(timberRing,ringX,beamY,frontZ+.18,ringSize*.88,ringSize*.88,.045,0x765034)
   }
  }
 }
 function build(c:Cell,lod:Level){
  const p=new Pen(),r=random(c.x*1951+c.z*1181)
  const decks:Deck[]=[]
  for(const row of c.rd){
   const [x,z,a,n,w,k,b,roadId=-1,from=0]=row
   const spec=sections[roadId]??section(w,k)
   const axis={x,z,c:cos(a),s:sin(a),length:n,half:w/2,roadId,from}
   // Record the source quad when it is stamped, before either terrain
   // subdivision or material swaps. Granite uses a separate textured batch.
   function surface(top:number,tint:number,span:number,custom=false){
    const detail=lod===0&&k>=0&&!b&&!spec.walk&&!protectedForInfill(x,z,n,w)
    const open=detail&&(w>=6.4||spec.lamps)?openings(axis,nearbyRoadLines(x,z,n*.5+w*.5+3),raised):[[from,from+n] as Pair]
    const deck:Deck={...axis,top,section:spec,open,vertex:custom?-1:p.vertexCount()}
    if(custom)granite(p,span,w,top,0xeadfca)
    else p.primitive(flat,0,top,0,span,w,1,tint,-PI/2)
    if(import.meta.env.VITE_REAL_WORLD==='on'){
     if(!detail)deck.open=[]
     decks.push(deck)
    }
    if(detail)markings(p,deck)
    else if(k===2&&lod===0&&b>=2){
     p.primitive(flat,0,top+.004,0,n,.122,1,0xf0d391,-PI/2)
    }else if(k===2&&lod===0&&(b||!spec.walk)){
     if(!spec.direction)p.primitive(flat,0,top+.012,0,n,.122,1,0xf0d391,-PI/2)
     for(const s of [-1,1])p.primitive(flat,0,top+.012,s*w*.44,n,.106,1,0xf5f0e5,-PI/2)
    }
   }
   if(k===-1){
    // Fill only gaps left by the original street surface, below the existing
    // road markings and above the grass. A surface never grants permission to walk.
    p.at(x,z,a)
    surface(.0005,w<=2.5?0xd4c9b2:w<7?0xa7a398:0x7e8485,n)
    continue
   }
   if(b>=2){
    // Continuity inferred from a single in-use way. No extra lanes,
    // extensions or changes to the underlying water surface.
    p.at(x,z,a)
    const top=.064
    p.box(0,top-.037,0,n,.074,w,0x898a80)
    surface(top+.001,k===0?0xc7bda8:0x929697,n)
    for(const side of [-1,1]){
     const edge=side*(w/2-.085)
     p.box(0,top+.035,edge,n,.07,.17,0xc2b9a5)
     if(b===3&&lod<2){
      p.box(0,.94,edge,n,.085,.09,0xaaa99e)
      p.box(0,.53,edge,n,.055,.055,0x8b8c85)
      for(let i=-n/2+.2;i<n/2;i+=2.6)p.box(i,.51,edge,.12,.89,.12,0x999b93)
     }
    }
    continue
   }
   const top=b?.079:.002+k*.006
   p.at(x,z,a)
   if(b)p.box(0,top-.26,0,n+.23,.5,w+.26,0xa59c8a)
   surface(top,spec.tint,n+Math.min(w*.52,.95),lod<2&&spec.kind===2&&pavedAlleys.has(row))
   if(b&&lod<2)for(const s of [-1,1]){
    p.box(0,top+.81,s*w*.48,n+.11,.13,.17,0xd1c3a3)
    p.box(0,top+.25,s*w*.48,n+.11,.41,.24,0xad9e85)
    if(lod===0)for(let i=-n/2;i<n/2;i+=2.9)p.box(i,top+.59,s*w*.48,.24,1.18,.24,0xccc1ac)
   }
  }
  const details:T.Group[]=[]
  const lotBatch=p
  function addOriginal(pen:Pen,slot:string){
   const original=pen.finish()
   original.userData.heritagePart=slot
   details.push(original)
  }
  for(const lot of c.lots){
   const id=filmedLots.get(lot),survey=id?surveys.get(id):undefined
   const slot=landmarkLots.get(lot)
   const p=slot?new Pen():lotBatch
   const [x,z,w,d,a,h]=lot
   p.at(x,z,a)
   const inferred=palette[Math.floor(r()*palette.length)],baseRoof=roofs[Math.floor(r()*roofs.length)]
   const col=survey?.profile.startsWith('hall')?survey.color('wall',inferred):inferred
   const roof=survey&&!survey.row.span?survey.color('roof',baseRoof):baseRoof
   if(survey){
    addSurvey(survey.row.buildingId,col,{upper:true,ground:true,roof:true})
    for(const extra of additionalFronts.get(survey.row.buildingId)??[])
     addSurvey(survey.row.buildingId,col,{upper:true,ground:true,roof:true},extra)
   }
   const parts=trimmedLots.get(lot)
   if(parts){
    for(const ring of parts){
     const part={x,z,yaw:-a,ring}
     const crown=survey?.profile==='southStand'&&lod!==2?.388:survey?.profile==='eastPavilion'&&lod!==2?h-.666:survey?hallHeight(survey.profile,h):h
     extrudedFootprint(p,part,lot===passageLot?arcade13.ceiling:crown,lot===campusLot?0xe2d1b6:col)
     if(lot===campusLot&&lod<2){
      // Preserve the mapped wings and inner corners at all streaming levels.
      // The window rhythm is decorative, independent of the collision ring.
      for(let k=0;k<ring.length;k++){
       const [u,v]=ring[k],[s,t]=ring[(k+1)%ring.length],len=hypot(s-u,t-v)
       if(len<2.4)continue
       p.at((s+u)/2,(t+v)/2,atan2(t-v,s-u))
       p.box(0,crown-.33,0,len,.32,.36,0xa85c45)
       const n=Math.max(1,Math.floor(len/3.8))
       for(let level=0;level<3;level++){
        const y=(level+.58)*crown/3
        if(lod===1)p.box(0,y,0,len-.8,1.36,.12,0x627579)
        else for(let j=0;j<n;j++){
         const x=len*((j+.5)/n-.5),width=Math.min(len/n-.8,2.45)
         p.box(x,y,0,width,1.65,.16,0x48626a)
         p.box(x,y-.85,0,width+.19,.14,.36,0xffecd4)
         p.box(x,y,0,.09,1.66,.21,0xe6decd)
        }
       }
      }
     }
     if(lot!==passageLot)extrudedFootprint(p,part,.22,survey?.profile.startsWith('hall')?0xb8b5b1:roof,crown)
    }
    if(slot)addOriginal(p,slot)
    continue
   }
   p.box(0,h*.5-.06,0,w,h+.13,d,col,0,0,0,facade)
   if(lod===2){
    p.box(0,h+.16,0,w+.25,.32,d+.25,roof)
   }else if(h<16&&w<43&&d<39){
    const t=.27
    for(const sign of [-1,1])p.box(0,h+d*.064,sign*d*.25,w+.92,.28,d*.528+.48,roof,t*sign)
    if(lod===0)p.box(0,h+d*.135,0,w+1.04,.26,.4,0xe5c3a3)
   }else{
    p.box(0,h+.18,0,w+.42,.47,d+.42,survey?.row.params.roof?roof:0xbdb4aa)
    if(lod===0){
     p.box(w*.16,h+1.24,0,w*.29,2.18,d*.45,col)
     p.box(0,1.3,0,w+.24,2.67,d+.24,0xa39988)
     for(let i=4.2;i<h;i+=3.2)p.box(0,i,0,w+.32,.14,d+.32,col)
    }
   }
   if(slot)addOriginal(p,slot)
  }
  const continuous=p
  const nursery:TreeBatch|undefined=lod===0?scene.userData.treeBatch:undefined
  const sites:TreeSite[]=[]
  for(const [x,z,h] of c.trees){
   // Isolate only the trial trees. Retain their normal fallback at distance
   // and when realism is off, consuming the same RNG sequence in every LOD.
   const p=kaiyuan&&lod<2&&inKaiyuan(x,z,11)?new Pen():continuous
   const k=Math.floor(r()*leaves.length),s=h*(.46+r()*.21)
   p.at(x,z,r()*PI)
   if(nursery&&p===continuous){
    sites.push({x,z,h,source:'map'})
    p.shade(0,0,s*1.68,s*1.49,.025)
    continue
   }
   const n=lod===0?5:lod===1?3:1
   for(let j=0;j<n;j++){
    const tilt=(j%2?-1:1)*(j===2?1.21:.31+j*.117)
    p.primitive(flat,0,h*.632,0,s*2,h*.84,1,leaves[k],tilt,j*PI/n,0,lod===0?crown:shrub)
   }
   if(lod<2)p.cyl(0,h*.28,0,h*.021,h*.039,h*.61,0x705640,5)
   if(lod===0){
    p.line([0,h*.29,0],[s*.47,h*.58,s*.22],h*.02,0x695443,4,.49)
    p.line([0,h*.29,0],[-s*.47,h*.58,s*.22],h*.02,0x695443,4,.49)
    p.primitive(flat,s*.51,h*.52,s*.15,s*1.14,h*.49,1,leaves[(k+1)%7],-.5,.35,0,crown)
    p.shade(0,0,s*2.4,s*2.3,.025)
   }
   if(p!==continuous){
    const tree=p.finish()
    tree.userData.kaiyuanTree=[x,z,h]
    details.push(tree)
   }
  }
  const decor=verges.draw(p,c,lod,crown,shrub,!!nursery)
  if(nursery&&decor)for(const t of decor)if(!t.light&&t.scale>0)sites.push({
   x:t.x,z:t.z,h:t.scale*(4.5+t.seed%129*.01),source:'verge',axis:t.a,coast:t.coast,base:.034
  })
  for(const [x,z,a,length,,side,regional] of c.streetWalks){
   // x,z already include the signed normal offset used by walkReason.
   p.at(x,z,a)
   if(regional&&lod<2)granite(p,length+.16,1.38,.002,0xe1d6bf)
   else p.box(0,-.007,0,length+.16,.018,1.38,0xb6ad9a)
   p.box(0,.003,-side*.63,length+.16,.04,.12,0x8c8577)
  }
  function addSurvey(id:string,wall:number,options:Parameters<SurveyFacade['overlay']>[4],extra?:SurveyFacade){
   const survey=extra??surveys.get(id)
   if(!survey||lod===2)return
   const q=new Pen()
   survey.overlay(q,lod,wall,0xd8cdb8,options)
   const model=q.finish()
   if(!model.children.length)return
   model.name='实拍立面 · '+id
   model.userData.footageId=id
   if(separate.has(id))model.userData.heritagePart=separate.get(id)
   details.push(model)
  }
  if(c.pendingFronts){
   for(const [slot,street] of c.pendingFronts)c.streetBuildings[slot]=withFrontage(c.streetBuildings[slot],street)
   c.pendingFronts=undefined
  }
  for(const building of c.streetBuildings){
   const exact=building.footprintId?footprintById.get(building.footprintId):undefined
   const slot=separate.get(building.id)
   const batch=slot?new Pen():p
   detailedStreetBuilding(batch,building,lod,exact,geoRoadById)
   if(slot){
    const original=batch.finish()
    original.userData.heritagePart=slot
    details.push(original)
   }
   const survey=surveys.get(building.id)
   if(!survey||building.observedFacade)continue
   const f=building.id.startsWith('q5-')&&Array.isArray(building.door)?districtFrontage(building,exact).main:undefined
   const portal=f&&hypot(f.x-survey.face.x,f.z-survey.face.z)<.03?f.center:undefined
   addSurvey(building.id,colorHex(building.wall,0xd7c8b6),{upper:!building.facadeProfile,
    ground:!building.facadeProfile&&!groundShops.has(building),roof:true,door:portal,reserve:1.32})
  }
  for(const footprint of c.footprintBuildings){
   const survey=surveys.get(footprint.buildingId),body=survey&&!survey.row.span?survey:undefined
   const h=Math.max(2,Math.min(500,footprint.h)),wall=body?.color('wall',0xcac5bc)??0xcac5bc,roof=body?.color('roof',0x837b71)??0x837b71
   const slot=separate.get(footprint.buildingId)
   const batch=slot?new Pen():p
   batch.at(footprint.x,footprint.z,-footprint.yaw)
   extrudedFootprint(batch,footprint,h,wall)
   footprintRoof(batch,footprint,h,roof)
   if(slot){
    const original=batch.finish()
    original.userData.heritagePart=slot
    details.push(original)
   }
   if(survey)addSurvey(footprint.buildingId,wall,{upper:true,ground:true,roof:true})
  }
  const result=p.finish()
  if(sites.length&&nursery){
   nursery(result,sites)
   result.userData.plantedVerge=true
  }
  if(decks.length)result.userData.roadDecks=decks
  if(details.length)result.add(...details)
  if(c.streetBuildings.some(b=>b.id==='lc-bld-osm-way-1509435149-p01-lc'))openEastBay(result)
  if(decor?.length)result.userData.roadside=decor
  result.userData.streetBuildings=c.streetBuildings.map(b=>({id:b.id,basis:b.basis,sourceIds:b.sourceIds,footprintId:b.footprintId??null,
   facadeProfile:b.facadeProfile??null,facadeStyleScope:b.facadeStyleScope??null,observedFacade:b.observedFacade?{...b.observedFacade,sourceIds:[...b.observedFacade.sourceIds]}:null}))
  result.userData.geoFootprints=c.footprintBuildings.map(f=>({buildingId:f.buildingId,source:f.source,basis:'footprint'}))
  let modelCount=0
  for(const place of c.places){
   const provider=groupOf(place.id),builder=provider&&options.models?.[provider]
   if(!builder)continue
   const model=builder.build(place.id,lod)
   model.position.set(place.x,0,place.z);model.rotation.y=place.yaw
   if(builder.surface?.(place.id,place.door[0],place.door[1])!==undefined)model.userData.preserveGroundY=true
   groundModel(model)
   const photographed=surveys.get(place.id)
   if(photographed){
    const q=new Pen()
    photographed.overlay(q,lod,0xaba7a0,0xd7dadd,{upper:true,ground:true,roof:true})
    const detail=q.finish()
    detail.position.y=model.position.y
    detail.userData.footageId=place.id
    const slot=separate.get(place.id)
    if(slot)detail.userData.heritagePart=slot
    result.add(detail)
   }
   model.name=`${place.name} · ${['近','中','远'][lod]}`
   model.userData.placeId=place.id
   model.updateMatrixWorld(true)
   result.add(model);modelCount++
  }
  return {group:result,modelCount}
 }

 function buildInfill(c:Cell,lod:Level){
  const p=new Pen(),r=random(c.x*31+c.z*19+73)
  for(const [x,z,a,n] of c.infillWalks){
   p.at(x,z,a)
   p.primitive(flat,0,.002,0,n,1.35,1,0xa79f8f,-PI/2)
  }
  const faceColors={modern:[0xe4ded2,0xd7d6d1,0xece3d4],minnan:[0xe4d5bf,0xe9dfd0,0xcab9a4],residential:[0xd8d1c6,0xe5dccb,0xcbbda9],industrial:[0xc9cbc7,0xd4d4cf,0xb9bebc]}
  const roofColors={modern:[0x848884,0x969b98,0x777d7a],minnan:[0xa65e49,0xc17b5b,0x975947],residential:[0x9a6d56,0xa77b5f,0x8d6453],industrial:[0x777e7d,0x8b9290,0x686f70]}
  for(const item of c.infillLots){
   const [x,z,w,d,a,h]=item.house,kind=item.kind
   const color=faceColors[kind][Math.floor(r()*faceColors[kind].length)],roof=roofColors[kind][Math.floor(r()*roofColors[kind].length)]
   p.at(x,z,a)
   p.box(0,h*.5-.06,0,w,h+.13,d,color,0,0,0,facade)
   if(kind==='minnan'&&lod<2){
    const tilt=.27
    for(const side of [-1,1])p.box(0,h+d*.066,side*d*.24,w+.64,.28,d*.51+.32,roof,tilt*side)
    if(lod===0)p.box(0,h+d*.137,0,w+.75,.22,.34,0xe4c49e)
   }else{
    p.box(0,h+.16,0,w+.25,.32,d+.25,roof)
    if(kind==='industrial'&&lod===0){
     for(let ix=-w/2+2;ix<w/2-1;ix+=4.2)p.box(ix,2.5,d/2+.035,1.45,1.25,.08,0x899b9a)
     p.box(0,h+.42,0,w*.48,.16,d*.38,0xe5e2d8)
    }else if(kind==='modern'&&lod===0){
     for(let ix=-w/2+1.7;ix<w/2-1;ix+=3.8)p.box(ix,h*.52,d/2+.035,1.1,1.5,.08,0x8c9b9a)
    }
   }
  }
  const leaves=[0x709847,0x648a41,0x558444,0x88ad4c,0x6c994f]
  const nursery:TreeBatch|undefined=lod===0?scene.userData.treeBatch:undefined
  const sites:TreeSite[]=[]
  for(const [x,z,h] of c.infillTrees){
   const crownSize=h*(.46+r()*.16),color=leaves[Math.floor(r()*leaves.length)]
   p.at(x,z,r()*PI)
   if(nursery){sites.push({x,z,h,source:'infill'});continue}
   const count=lod===0?4:lod===1?2:1
   for(let i=0;i<count;i++)p.primitive(flat,0,h*.64,0,crownSize*2,h*.82,1,color,(i%2?-.34:.34)+i*.08,i*PI/count,0,lod===0?crown:shrub)
   if(lod<2)p.cyl(0,h*.28,0,h*.02,h*.04,h*.6,0x705640,5)
  }
  const result=p.finish()
  result.name=`示意补景 · ${['近','中','远'][lod]}`
  if(sites.length)nursery?.(result,sites)
  result.userData.isSyntheticInfill=true
  return result
 }

 const bridgeIndex=new Map<CellKey,BridgeSpan[]>()
 for(const span of bridges){
  const [x,z,c,s,n,w,cap]=span,u=x+c*n,v=z+s*n,r=w+cap
  for(let i=Math.floor((Math.min(x,u)-r)/128);i<=Math.floor((Math.max(x,u)+r)/128);i++)
   for(let j=Math.floor((Math.min(z,v)-r)/128);j<=Math.floor((Math.max(z,v)+r)/128);j++){
    const key=keyOf(i,j),rows=bridgeIndex.get(key)??[]
    rows.push(span);bridgeIndex.set(key,rows)
   }
 }
 function waterBlocked(x:number,z:number){
  const modeled=modelSurfaceAt(x,z)
  if(typeof modeled==='number')return false
  if(modeled===null)return true
  return waterAt(x,z)&&!onBridge(bridgeIndex.get(keyOf(Math.floor(x/128),Math.floor(z/128)))??[],x,z)&&waterLayerFloor(x,z)===undefined
 }
 function modelBlockedAt(x:number,z:number,radius=0){
  for(const place of nearbyPlaces(x,z,radius+4)){
   const provider=groupOf(place.id),test=provider&&options.models?.[provider]?.blocked
   if(!test)continue
   if(hypot(x-place.x,z-place.z)>place.radius+radius+4)continue
   const candidates=radius>0?[
    [0,0],...[0,1,2,3,4,5,6,7].map(i=>[Math.cos(i*Math.PI/4)*radius,Math.sin(i*Math.PI/4)*radius])
   ]:[[0,0]]
   for(const [dx,dz] of candidates){
    const [u,v]=local([place.x,place.z,place.yaw],x+dx,z+dz)
    // places.json is the shared source of truth for the landing approach. Some model
    // masks carry an older door coordinate, so reopen the configured corridor here.
    const du=u-place.door[0],dv=v-place.door[1]
    if(abs(du)<2.2&&dv> -1.5&&dv<7.5)continue
    if(test(place.id,u,v))return true
   }
  }
  return false
 }
 function modelSurfaceAt(x:number,z:number):number|null|undefined{
  for(const place of nearbyPlaces(x,z,4)){
   const provider=groupOf(place.id),sample=provider&&options.models?.[provider]?.surface
   if(!sample||hypot(x-place.x,z-place.z)>place.radius+4)continue
   const [u,v]=local([place.x,place.z,place.yaw],x,z),height=sample(place.id,u,v)
   if(height!==undefined)return height
  }
  return undefined
 }
 const infillRoot=new T.Group()
 infillRoot.name='程序化示意补景 · 未计入 OSM'
 infillRoot.userData.isSyntheticInfill=true
 group.add(infillRoot)
 let infillVisible=options.infill!==false
 infillRoot.visible=infillVisible
 const HOUSE_CELL=64
 function indexHouse(grid:Map<CellKey,House[]>,house:House){
  const [x,z,w,d]=house,r=hypot(w,d)/2
  for(let i=Math.floor((x-r)/HOUSE_CELL);i<=Math.floor((x+r)/HOUSE_CELL);i++)
   for(let j=Math.floor((z-r)/HOUSE_CELL);j<=Math.floor((z+r)/HOUSE_CELL);j++){
    const key=keyOf(i,j),list=grid.get(key)??[];list.push(house);grid.set(key,list)
   }
 }
 const houseGrid=(houses:House[])=>{const grid=new Map<CellKey,House[]>();for(const house of houses)indexHouse(grid,house);return grid}
 const collisionRings=new Map<House,Pair[]>()
 const realHouseGrid=houseGrid(renderLots),infillHouseGrid=new Map<CellKey,House[]>(),streetBuildingGrid=new Map<CellKey,House[]>()
 for(const lot of options.reservedLots??[])indexHouse(realHouseGrid,lot)
 const treeGrid=new Map<CellKey,V[]>(),infillTreeGrid=new Map<CellKey,V[]>()
 function insertPoint<T extends V>(grid:Map<CellKey,T[]>,point:T,size=HOUSE_CELL){
  const key=keyOf(Math.floor(point[0]/size),Math.floor(point[1]/size)),list=grid.get(key)??[]
  list.push(point);grid.set(key,list)
 }
 for(const tree of data.trees)insertPoint(treeGrid,tree)
 function nearbyHouses(grid:Map<CellKey,House[]>,box:Box){
  const reach=hypot(box.w,box.d)/2+8,found=new Set<House>()
  for(let i=Math.floor((box.x-reach)/HOUSE_CELL);i<=Math.floor((box.x+reach)/HOUSE_CELL);i++)
   for(let j=Math.floor((box.z-reach)/HOUSE_CELL);j<=Math.floor((box.z+reach)/HOUSE_CELL);j++)
    for(const house of grid.get(keyOf(i,j))??[])found.add(house)
  return found
 }
 // The full, immutable footprint index already checks every surveyed
 // ring against all its peers. A previously visited concave building must
 // not acquire a second, rectangular exclusion zone during streaming.
 const surveyedHouses=new WeakSet<House>()
 function houseConflict(box:Box,pad=2.1,checkedRings=false){
  const reach=hypot(box.w,box.d)/2+pad
  for(const house of nearbyHouses(realHouseGrid,box))if(!(checkedRings&&surveyedHouses.has(house))&&hypot(house[0]-box.x,house[1]-box.z)<=reach+hypot(house[2],house[3])/2&&boxesOverlap(box,{x:house[0],z:house[1],w:house[2],d:house[3],a:house[4]},pad))return true
  for(const house of nearbyHouses(infillHouseGrid,box))if(hypot(house[0]-box.x,house[1]-box.z)<=reach+hypot(house[2],house[3])/2&&boxesOverlap(box,{x:house[0],z:house[1],w:house[2],d:house[3],a:house[4]},pad))return true
  return false
 }
 function treeConflict(box:Box){
  const reach=hypot(box.w,box.d)/2+5
  for(let i=Math.floor((box.x-reach)/HOUSE_CELL);i<=Math.floor((box.x+reach)/HOUSE_CELL);i++)
   for(let j=Math.floor((box.z-reach)/HOUSE_CELL);j<=Math.floor((box.z+reach)/HOUSE_CELL);j++){
    for(const tree of [...(treeGrid.get(keyOf(i,j))??[]),...(infillTreeGrid.get(keyOf(i,j))??[])]){
     const [u,v]=local([box.x,box.z,-box.a],tree[0],tree[1]),dx=Math.max(0,abs(u)-box.w/2),dz=Math.max(0,abs(v)-box.d/2)
     if(dx*dx+dz*dz<2.3*2.3)return true
    }
   }
  return false
 }
 function nearbyRoadLines(x:number,z:number,reach:number){
  const seen=new Set<RoadLine>()
  for(let i=Math.floor((x-reach)/ROAD_CELL);i<=Math.floor((x+reach)/ROAD_CELL);i++)
   for(let j=Math.floor((z-reach)/ROAD_CELL);j<=Math.floor((z+reach)/ROAD_CELL);j++)
    for(const line of roadGrid.get(keyOf(i,j))??[])seen.add(line)
  return seen
 }
 // Lots in the earlier basemap have only a bounding rectangle. Preserve
 // that envelope for siting checks, but use the same cut-out for walls and mesh.
 const trimmedLots=new Map<House,Pair[][]>()
 // The shared entry arcade keeps its original upper storey and outline.
 // Match the entire source tuple rather than assuming a merged array offset.
 const passageLot=renderLots.find(lot=>lot.join(',')==='-34.84,1751.32,18.2,16.4,-1.92977,7.2')
 let overhead:House|undefined
 for(const target of cells.values())for(const lot of target.lots){
  const [x,z,w,d,a,h]=lot,box={x,z,w,d,a}
  const axes=[...nearbyRoadLines(x,z,hypot(w,d)/2+2)].filter(line=>
   line.geoRoadId&&corridorRowsByRoadId.has(line.geoRoadId)&&segmentHitsBox(line.a,line.b,box,.75))
  const adjusted=actualLots.get(lot)
  const original=adjusted?.parts??(lot===passageLot?arcade13.parts as Pair[][]:entranceParts(lot)??(axes.length?(trimProxy(boxCorners(box),axes)??
   trimProxy(boxCorners(box),axes.map(line=>({...line,width:2})))):undefined))
  const parts=shopCourts(lot,original,()=>boxCorners(box))
  const shotId=filmedLots.get(lot)
  if(shotId&&adjusted){
   const shots=adjusted.fronts.map(({part,edge},i)=>prepareFootage({id:shotId,x,z,w,d,h,yaw:-a},adjusted.parts[part],undefined,{part,edge,i}))
    .filter((s):s is SurveyFacade=>!!s)
   if(shots[0])surveys.set(shotId,shots[0])
   if(shots.length>1)additionalFronts.set(shotId,shots.slice(1))
  }else if(shotId&&(!parts||parts.length===1)){
   const survey=prepareFootage({id:shotId,x,z,w,d,h,yaw:-a},parts?.[0]??boxCorners(box))
   if(survey)surveys.set(shotId,survey)
  }
  if(!parts){walls.add(x,z,w,d,a,h);continue}
  trimmedLots.set(lot,parts)
  if(lot===passageLot){
   overhead=[x,z,w,d,-a,arcade13.top]
   collisionRings.set(overhead,arcade13.upper as Pair[]);indexHouse(streetBuildingGrid,overhead)
  }
  for(const ring of parts){
   const lookup:House=[x,z,w,d,-a,lot===passageLot?arcade13.ceiling:h]
   collisionRings.set(lookup,ring);indexHouse(streetBuildingGrid,lookup)
  }
 }
 markInit('proxyRoadSetbacks')
 function roadClear(box:Box,pad:number,ignoreGeoRoadId?:string){
  const reach=hypot(box.w,box.d)/2+18
  for(const line of nearbyRoadLines(box.x,box.z,reach)){
   if(ignoreGeoRoadId&&line.geoRoadId===ignoreGeoRoadId)continue
   // A rotated padded rectangle is inside this conservative square.
   const r=(box.w+box.d)/2+line.width+2*pad
   if((line.a[0]<box.x-r&&line.b[0]<box.x-r)||(line.a[0]>box.x+r&&line.b[0]>box.x+r)||
      (line.a[1]<box.z-r&&line.b[1]<box.z-r)||(line.a[1]>box.z+r&&line.b[1]>box.z+r))continue
   if(segmentHitsBox(line.a,line.b,box,line.width/2+pad))return false
  }
  return true
 }
 // Cache only the nearby 192 m cells. Each query spans all underlying
 // 64 m road buckets, including both neighbours on a cell boundary.
 const courtRoads=new Map<CellKey,Set<RoadLine>>()
 function districtClear(x:number,z:number,w:number,d:number,a:number){
  const box={x,z,w,d,a},r=hypot(w,d)/2+.4
  if(protectedForInfill(x,z,w,d)||ownedByPlace(x,z,w,d,a)||featureIntersects(waterIndex,box)||
   featureIntersects(parkIndex,box)||modelBlockedAt(x,z,r))return false
  for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)
   for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){
    const id=keyOf(i,j)
    let lines=courtRoads.get(id)
    if(!lines){
     if(courtRoads.size>=24)courtRoads.delete(courtRoads.keys().next().value!)
     lines=roadsInCell(roadGrid,keyOf,i,j,CELL,ROAD_CELL);courtRoads.set(id,lines)
    }
    for(const line of lines){
     const pad=line.width/2+.24,reach=r+pad
     if(Math.min(line.a[0],line.b[0])>x+reach||Math.max(line.a[0],line.b[0])<x-reach||
       Math.min(line.a[1],line.b[1])>z+reach||Math.max(line.a[1],line.b[1])<z-reach)continue
     if(segmentHitsBox(line.a,line.b,box,pad))return false
    }
   }
  return true
 }
 function roadClearFootprint(footprint:GeoFootprint,pad:number){
  const radius=hypot(footprint.w,footprint.d)/2+18,ring=footprint.ring
  for(const line of nearbyRoadLines(footprint.x,footprint.z,radius)){
   if(pointInRing(ring,line.a[0],line.a[1])||pointInRing(ring,line.b[0],line.b[1]))return false
   const clearance=line.width/2+pad
   for(let i=1;i<ring.length;i++)if(segmentDistance(line.a,line.b,ring[i-1],ring[i])<=clearance)return false
  }
  return true
 }
 function geoFootprintConflict(box:Box,excludeId?:string){
  const reach=hypot(box.w,box.d)/2+4
  const ownRing=excludeId?footprintById.get(excludeId)?.ring:undefined
  for(const footprint of nearbyFootprints(box.x,box.z,reach)){
   if(footprint.buildingId===excludeId)continue
   if(hypot(footprint.x-box.x,footprint.z-box.z)>reach+hypot(footprint.w,footprint.d)/2)continue
   if(ownRing?polygonRingsOverlap(ownRing,footprint.ring):ringIntersectsBox(footprint.ring,box))return true
  }
  return false
 }
 // Only the locked standalone build has a placement index. It is derived
 // from the exact, hash-checked geometry exported by this same function.
 // SSR, development and preview exports always run the full spatial tests.
 // Unknown or excluded ids still run those tests for the original reason.
 const verified=typeof __QZ_STREET_PLACEMENTS__==='string'?__QZ_STREET_PLACEMENTS__:undefined
 const placements=verified?new Set(verified.split('\n')):undefined
 const streetBuildIds=new Set<string>(),linkedFootprintIds=new Set<string>(),streetWalkKeys=new Set<string>()
 const geoRoadById=new Map((options.geoStreets??[]).map(row=>[row.roadId,row.originalPoints?{...row,points:row.originalPoints}:row]))
 function mappedApproachOffset(source:StreetBuilding,building:{x:number,z:number,w:number,d:number,yaw:number}){
  const approach=(source as Record<string,unknown>).approach as {connectorRoadIds?:unknown}|undefined
  const ids=Array.isArray(approach?.connectorRoadIds)?approach!.connectorRoadIds.filter((id):id is string=>typeof id==='string'):[]
  let bestGap=Infinity,bestX:number|undefined
  for(const id of ids){
   const road=geoRoadById.get(id);if(!road)continue
   for(let i=1;i<road.points.length;i++){
    const a=road.points[i-1],b=road.points[i],length=hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.ceil(length))
    for(let j=0;j<=steps;j++){
     const t=j/steps,[u,v]=local([building.x,building.z,building.yaw],a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),gap=v-building.d/2
     if(gap<-.5||gap>20||abs(u)>building.w/2||gap>=bestGap)continue
     bestGap=gap;bestX=u
    }
   }
  }
  return bestX
 }
 for(const corridor of options.corridors??[])for(const building of corridor.buildings??[])if(building.footprintId)linkedFootprintIds.add(building.footprintId)
 let streetBuildingCount=0,streetWalkCount=0,geoFootprintCount=0
 const skippedStreetItems:{id:string,reason:string}[]=[]
 let skippedStreetCount=0
 type CorridorRuntimeStats={corridorId:string,requested:number,rendered:number,skipped:number,skipReasons:Record<string,number>,skippedItems:{id:string,reason:string}[],walks:number,walkStatus:'pending'|'ready'|'unavailable'|'no-clear-walk',walkSkipReason?:string,walkSkipReasons:Record<string,number>}
 const corridorRuntime=new Map<string,CorridorRuntimeStats>()
 for(const corridor of options.corridors??[]){
  const row=corridorRuntime.get(corridor.id)??{corridorId:corridor.id,requested:0,rendered:0,skipped:0,skipReasons:{},skippedItems:[],walks:0,walkStatus:'pending' as const,walkSkipReasons:{}}
  row.requested+=Array.isArray(corridor.buildings)?corridor.buildings.length:0;corridorRuntime.set(corridor.id,row)
 }
 function skipStreetItem(id:string,reason:string,corridorId?:string){
  skippedStreetCount++;if(skippedStreetItems.length<100)skippedStreetItems.push({id,reason})
  if(corridorId){
   const row=corridorRuntime.get(corridorId);if(row){row.skipped++;row.skipReasons[reason]=(row.skipReasons[reason]??0)+1;row.skippedItems.push({id,reason})}
  }
 }
 const processedFootprintIds=new Set<string>()
 function safeStreetBox(b:{x:number,z:number,w:number,d:number,yaw:number}):Box{return {x:b.x,z:b.z,w:b.w,d:b.d,a:-b.yaw}}
 function withFrontage(source:StreetBuilding,corridor:Corridor,footprint?:GeoFootprint){
  const sourceApproach=(source as Record<string,unknown>).approach as {connectorRoadIds?:unknown}|undefined
  const connectorRoadIds=Array.isArray(sourceApproach?.connectorRoadIds)?sourceApproach.connectorRoadIds.filter((id):id is string=>typeof id==='string'):[]
  return {...source,
   x:footprint?.x??source.x,z:footprint?.z??source.z,w:footprint?.w??source.w,d:footprint?.d??source.d,yaw:footprint?.yaw??source.yaw,
   h:Math.max(source.h,footprint?.h??0),floors:Math.max(1,source.floors),bays:Math.max(1,source.bays),group:corridor.id.split('-',1)[0],district:corridor.district,corridorId:corridor.id,
   frontageRoadIds:[...new Set([...connectorRoadIds,...(typeof source.streetId==='string'?[source.streetId]:[]),corridor.roadId])],
   observedFacade:source.observedFacade?{...source.observedFacade,frontageOffsetX:mappedApproachOffset(source,{x:footprint?.x??source.x,z:footprint?.z??source.z,w:footprint?.w??source.w,d:footprint?.d??source.d,yaw:footprint?.yaw??source.yaw}),frontagePositionBasis:'closest external point on mapped connector road'}:undefined
  } as StreetBuilding
 }
 function addStreetBuilding(source:StreetBuilding,corridor:Corridor){
  if(!source||typeof source.id!=='string'||streetBuildIds.has(source.id)){skipStreetItem(String(source?.id??corridor.id),'duplicate or invalid id',corridor.id);return}
  streetBuildIds.add(source.id)
  const landmark=landmarkForFootprint(source.footprintId)
  if(landmark){skipStreetItem(source.id,'已由手工地标建模 · '+landmark,corridor.id);return}
  const referencedRoad=geoRoadById.get(corridor.roadId)
  if(referencedRoad&&referencedRoad.town!==corridor.town){skipStreetItem(source.id,'corridor town differs from referenced geo road',corridor.id);return}
  const footprint=source.footprintId?footprintById.get(source.footprintId):undefined
  if(source.footprintId&&!footprint){skipStreetItem(source.id,'missing referenced footprint',corridor.id);return}
  // Generic extension buildings use neither surveyed frontages nor
  // the stateful original-town shop picker. Register both wall grids
  // now, preserving order, and attach display fields on the first visit.
  const deferred=placements&&source.id.startsWith('q5-')&&!footprint&&!source.observedFacade&&!footageForBuilding(source.id)
  const building=deferred?source:withFrontage(source,corridor,footprint)
  if(![building.x,building.z,building.w,building.d,building.yaw,building.h].every(Number.isFinite)||building.w<1.2||building.d<1.2||building.h<1.8){skipStreetItem(source.id,'invalid physical dimensions',corridor.id);return}
  if(!placements?.has(source.id)){
   const box=safeStreetBox(building)
   let skipReason:string|undefined
   if(protectedForInfill(box.x,box.z,box.w,box.d))skipReason='protected legacy or ride area'
   else if(waterBlocked(box.x,box.z)||featureIntersects(waterIndex,box))skipReason='overlaps mapped water'
   else if(featureIntersects(parkIndex,box))skipReason='overlaps mapped park'
   else if(geoFootprintConflict(box,source.footprintId))skipReason='overlaps another mapped footprint'
   else if(ownedByPlace(box.x,box.z,box.w,box.d,box.a))skipReason='overlaps landmark exclusion area'
   else if(modelBlockedAt(box.x,box.z,hypot(box.w,box.d)/2))skipReason='overlaps landmark model'
   else if(houseConflict(box,.08))skipReason='overlaps existing mapped building'
   else if(treeConflict(box))skipReason='overlaps recorded tree'
   else if(!(footprint?roadClearFootprint(footprint,.18):roadClear(box,.18)))skipReason='overlaps mapped road'
   if(skipReason){skipStreetItem(source.id,skipReason,corridor.id);return}
  }
  // Box tests use the XZ-plane angle while building.yaw follows Three.js.
  // Keep collision and point-query grids in their own conventions.
  const collisionHouse:House=[building.x,building.z,building.w,building.d,-building.yaw,building.h]
  const lookupHouse:House=[building.x,building.z,building.w,building.d,building.yaw,building.h]
  if(footprint)collisionRings.set(lookupHouse,footprint.ring)
  const target=cell(building.x,building.z);target.streetBuildings.push(building)
  if(deferred)(target.pendingFronts??=[]).push([target.streetBuildings.length-1,corridor])
  else if(footageForBuilding(building.id)){
   const main=footprint?footprintFrontageEdge(footprint,building.frontageRoadIds as string[],geoRoadById):undefined
   const survey=prepareFootage(building,footprint?.ring,main?.index)
   if(survey)surveys.set(building.id,survey)
  }
  planGroundFloor(building)
  indexHouse(realHouseGrid,collisionHouse);indexHouse(streetBuildingGrid,lookupHouse)
  streetBuildingCount++;const runtime=corridorRuntime.get(corridor.id);if(runtime)runtime.rendered++
 }
 function registerStreetBuildings(added:boolean){
  for(const corridor of options.corridors??[]){
   if(corridor.id.startsWith("q5-")!==added)continue
   const buildings=Array.isArray(corridor.buildings)?corridor.buildings:[]
   if(!Array.isArray(corridor.points)||corridor.points.length<2||!Number.isFinite(corridor.width)){
    for(const building of buildings)skipStreetItem(String(building?.id??corridor.id),'invalid corridor geometry',corridor.id)
    continue
   }
   for(const building of buildings)addStreetBuilding(building,corridor)
  }
 }
 registerStreetBuildings(false)
 markInit('corridorBuildingValidation')
 function registerParcels(added:boolean){
  for(const footprint of geoFootprints)if(footprint.buildingId.startsWith("q5-")===added&&!linkedFootprintIds.has(footprint.buildingId)&&!streetBuildIds.has(footprint.buildingId)&&[footprint.x,footprint.z,footprint.w,footprint.d,footprint.yaw,footprint.h].every(Number.isFinite))
   cell(footprint.x,footprint.z).footprintCandidates.push(footprint)
 }
 registerParcels(false)
 function prepareGeoFootprint(footprint:GeoFootprint){
  if(processedFootprintIds.has(footprint.buildingId))return
  processedFootprintIds.add(footprint.buildingId)
  if(linkedFootprintIds.has(footprint.buildingId)||streetBuildIds.has(footprint.buildingId))return
  const landmark=landmarkForFootprint(footprint.buildingId)
  if(landmark){skipStreetItem(footprint.buildingId,'已由手工地标建模 · '+landmark);return}
  if(![footprint.x,footprint.z,footprint.w,footprint.d,footprint.yaw,footprint.h].every(Number.isFinite)||footprint.w<1||footprint.d<1||footprint.h<1){
   skipStreetItem(footprint.buildingId,'invalid mapped footprint dimensions');return
  }
  const box:Box={x:footprint.x,z:footprint.z,w:footprint.w,d:footprint.d,a:-footprint.yaw}
  if(!Array.isArray(footprint.ring)||footprint.ring.length<4||!footprint.ring.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))){
   skipStreetItem(footprint.buildingId,'invalid mapped footprint ring');return
  }
  if(protectedForInfill(box.x,box.z,box.w,box.d)||waterBlocked(box.x,box.z)||featureIntersects(waterIndex,box)||featureIntersects(parkIndex,box)||
   geoFootprintConflict(box,footprint.buildingId)||ownedByPlace(box.x,box.z,box.w,box.d,box.a)||modelBlockedAt(box.x,box.z,hypot(box.w,box.d)/2)||houseConflict(box,.08,true)||treeConflict(box)||!roadClearFootprint(footprint,.18)){
   skipStreetItem(footprint.buildingId,'mapped footprint intersects protected land, water, park, road, place or another structure');return
  }
  const target=cell(footprint.x,footprint.z),collisionHouse:House=[footprint.x,footprint.z,footprint.w,footprint.d,-footprint.yaw,footprint.h]
  const lookupHouse:House=[footprint.x,footprint.z,footprint.w,footprint.d,footprint.yaw,footprint.h]
  collisionRings.set(lookupHouse,footprint.ring)
  surveyedHouses.add(collisionHouse)
  target.footprintBuildings.push(footprint);indexHouse(realHouseGrid,collisionHouse);indexHouse(streetBuildingGrid,lookupHouse)
  if(footageForBuilding(footprint.buildingId)){
   const survey=prepareFootage({...footprint,id:footprint.buildingId},footprint.ring)
   if(survey)surveys.set(footprint.buildingId,survey)
  }
  geoFootprintCount++
 }
 function prepareGeoFootprintsForCell(target:Cell){for(const footprint of target.footprintCandidates)prepareGeoFootprint(footprint)}
 function prepareGeoFootprintsAround(x:number,z:number,r=0){for(const footprint of nearbyFootprints(x,z,r))prepareGeoFootprint(footprint)}
 // Decide parcel ownership before procedural infill or the first floor
 // query. Mesh construction still follows the streaming radius.
 for(const target of cells.values())prepareGeoFootprintsForCell(target)
 // Register the extension against the complete original scene. New street
 // reservations and parcel claims must not displace an existing building.
 markInit('originalParcels')
 indexFootprints(true)
 indexSurveyRoads(true)
 markInit('extensionRoads')
 registerStreetBuildings(true)
 markInit('extensionBuildings')
 registerParcels(true)
 for(const target of cells.values())prepareGeoFootprintsForCell(target)
 if(placements&&streetBuildingCount!==placements.size)throw Error('The validated street placement registry no longer matches the scene')
 markInit('independentFootprintRegistry')
 const processedCorridorWalkLines=new Set<CorridorWalkLine>(),walkLinesRemaining=new Map<string,number>()
 for(const corridor of options.corridors??[]){
  const points=corridor.originalPoints??corridor.points
  const road=geoRoadById.get(corridor.roadId)
  const runtime=corridorRuntime.get(corridor.id)
  if(!Array.isArray(points)||points.length<2||!Number.isFinite(corridor.width)){
   if(runtime){runtime.walkStatus='unavailable';runtime.walkSkipReason='invalid corridor geometry'}
   continue
  }
  if(road&&road.town!==corridor.town){skipStreetItem(corridor.id,'corridor town differs from referenced geo road');if(runtime){runtime.walkStatus='unavailable';runtime.walkSkipReason='corridor town differs from referenced geo road'};continue}
  const walkWidth=road&&Number.isFinite(road.width)?Math.min(corridor.width,road.width):corridor.width
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,length=hypot(dx,dz)
   if(length<.5)continue
   const pieces=Math.max(1,Math.ceil(length/96))
   for(let piece=0;piece<pieces;piece++){
    const f0=piece/pieces,f1=(piece+1)/pieces
    const line:CorridorWalkLine={id:corridor.id,roadId:corridor.roadId,a:[x+dx*f0,z+dz*f0],b:[x+dx*f1,z+dz*f1],width:walkWidth}
    walkLinesRemaining.set(corridor.id,(walkLinesRemaining.get(corridor.id)??0)+1)
    const reach=walkWidth/2+1.6
    for(let ci=Math.floor((Math.min(line.a[0],line.b[0])-reach)/CELL);ci<=Math.floor((Math.max(line.a[0],line.b[0])+reach)/CELL);ci++)
     for(let cj=Math.floor((Math.min(line.a[1],line.b[1])-reach)/CELL);cj<=Math.floor((Math.max(line.a[1],line.b[1])+reach)/CELL);cj++)
      cell(ci*CELL+CELL/2,cj*CELL+CELL/2).walkCandidates.push(line)
   }
  }
 }
 for(const [id,runtime] of corridorRuntime)if(!walkLinesRemaining.has(id)){runtime.walkStatus='no-clear-walk';runtime.walkSkipReason??='no walkable line segments were submitted'}
 markInit('corridorWalkSpatialIndex')
 const pavementLog=new Map<string,{gap:number,added:number,skips:{x:number,z:number,meters:number}[]}>()
 const pavedLines=new Set<CorridorWalkLine>()
 function preparePavement(line:CorridorWalkLine){
  if(pavedLines.has(line))return
  pavedLines.add(line)
  // These are the two districts with mapped but unpaved additions in the
  // second survey. West Street and its extensions belong to the old-town renderer.
  const town=geoRoadById.get(line.roadId)?.town
  if((!line.id.startsWith('q5-')&&town!=='北峰街道'&&town!=='城东街道')||!geoStreetIsSurface(line.roadId))return
  const [x,z]=line.a,[u,v]=line.b,len=hypot(u-x,v-z),a=atan2(v-z,u-x),c=cos(a),s=sin(a)
  const nearby=nearbyRoadLines((x+u)/2,(z+v)/2,len/2+2)
  const gaps=pavementGaps(line.a,line.b,nearby)
  if(!gaps.length)return
  const log=pavementLog.get(line.id)??{gap:0,added:0,skips:[]}
  pavementLog.set(line.id,log)
  function clear(box:Box){
   const {x,z,w,d}=box,reach=hypot(w,d)/2+.2
   if(protectedForInfill(x,z,w,d)||ownedByPlace(x,z,w,d,a)||featureIntersects(waterIndex,box))return false
   prepareGeoFootprintsAround(x,z,reach)
   for(const lot of nearbyHouses(streetBuildingGrid,box)){
    const ring=collisionRings.get(lot)
    if(ring?ringIntersectsBox(ring,box):boxesOverlap(box,{x:lot[0],z:lot[1],w:lot[2],d:lot[3],a:-lot[4]}))return false
   }
   const tested=new Set<object>()
   for(let i=Math.floor((x-reach)/12);i<=Math.floor((x+reach)/12);i++)
    for(let j=Math.floor((z-reach)/12);j<=Math.floor((z+reach)/12);j++)
     for(const b of walls.around(i*12+6,j*12+6)){
      if(tested.has(b))continue
      tested.add(b)
      if(boxesOverlap(box,{x:b.x,z:b.z,w:b.u*2,d:b.v*2,a:atan2(b.s,b.c)}))return false
     }
   return true
  }
  function lay(start:number,end:number){
   const t=(start+end)/2,mx=x+t*c,mz=z+t*s,n=end-start
   const width=line.width,box={x:mx,z:mz,w:n+.14,d:width,a}
   if(!clear(box)){
    if(n>2){lay(start,t);lay(t,end);return}
    box.d=Math.min(width,1.5)
    if(!clear(box)){log.skips.push({x:mx,z:mz,meters:n});return}
   }
   cell(mx,mz).rd.push([mx,mz,a,box.w,box.d,-1,0])
   log.added+=n
  }
  for(const [start,end] of gaps){
   log.gap+=end-start
   lay(start,end)
  }
 }
 function prepareCorridorWalksForCell(target:Cell){
  for(const line of target.walkCandidates){
   if(processedCorridorWalkLines.has(line))continue
   processedCorridorWalkLines.add(line)
   preparePavement(line)
   const [x,z]=line.a,[u,v]=line.b,dx=u-x,dz=v-z,length=hypot(dx,dz)
   if(length<.5)continue
   const a=atan2(dz,dx),parts=Math.max(1,Math.ceil(length/36)),step=length/parts,centerStep=step/2
   let lineWalks=0
   const skipWalk=(reason:string)=>{const runtime=corridorRuntime.get(line.id);if(runtime)runtime.walkSkipReasons[reason]=(runtime.walkSkipReasons[reason]??0)+1}
   const walkReason=(wx:number,wz:number,span:number,side:number)=>{
    const walkBox:Box={x:wx,z:wz,w:span+.18,d:1.38,a},walkKey=`${Math.round(wx/2)},${Math.round(wz/2)}`
    let reason:string|undefined
    if(streetWalkKeys.has(walkKey))reason='duplicate sidewalk sample'
    else if(protectedForInfill(wx,wz,walkBox.w,walkBox.d))reason='protected legacy or ride area'
    else if(waterBlocked(wx,wz)||featureIntersects(waterIndex,walkBox))reason='overlaps mapped water'
    else if(featureIntersects(parkIndex,walkBox))reason='overlaps mapped park'
    else if(geoFootprintConflict(walkBox))reason='overlaps mapped footprint'
    else if(ownedByPlace(wx,wz,walkBox.w,walkBox.d,a))reason='overlaps landmark exclusion area'
    else if(houseConflict(walkBox,.03))reason='overlaps mapped building'
    else if(treeConflict(walkBox))reason='overlaps recorded tree'
    else if(!roadClear(walkBox,.04,line.roadId))reason='overlaps mapped road'
    return {reason,walkBox,walkKey,side}
   }
   const addWalkPart=(wx:number,wz:number,span:number,side:number)=>{
    const result=walkReason(wx,wz,span,side)
    if(result.reason){skipWalk(result.reason);return}
    streetWalkKeys.add(result.walkKey);cell(wx,wz).streetWalks.push([wx,wz,a,span,line.width,side,line.id.startsWith('q5-')]);streetWalkCount++;lineWalks++
   }
   for(let part=0;part<parts;part++){
    const along=part*step+centerStep,cx=x+dx*along/length,cz=z+dz*along/length
    for(const side of [-1,1]){
     const offset=line.width/2+.76,wx=cx-sin(a)*side*offset,wz=cz+cos(a)*side*offset
     const split=step>9&&(
      protectedClockTowerIntersection(wx,wz,step+.18,1.38)||!roadClear({x:wx,z:wz,w:step+.18,d:1.38,a},.04,line.roadId))
     if(split){
      const subparts=Math.ceil(step/6),substep=step/subparts
      for(let sub=0;sub<subparts;sub++){
       const shift=(sub+.5)*substep-step/2,sx=wx+dx/length*shift,sz=wz+dz/length*shift
       addWalkPart(sx,sz,substep,side)
      }
     }else addWalkPart(wx,wz,step,side)
    }
   }
   const runtime=corridorRuntime.get(line.id)
   if(runtime){runtime.walks+=lineWalks;const remaining=(walkLinesRemaining.get(line.id)??1)-1;walkLinesRemaining.set(line.id,remaining)
    if(remaining<=0){runtime.walkStatus=runtime.walks?'ready':'no-clear-walk';if(!runtime.walks){const worst=Object.entries(runtime.walkSkipReasons).sort((a,b)=>b[1]-a[1])[0];runtime.walkSkipReason=worst?.[0]??'no sidewalk samples passed the collision and protection checks'}}
   }
  }
 }
 function roadClusterCount(x:number,z:number){
  const count=0,seen=new Set<House>()
  let total=count
  for(let i=Math.floor((x-205)/HOUSE_CELL);i<=Math.floor((x+205)/HOUSE_CELL);i++)
   for(let j=Math.floor((z-205)/HOUSE_CELL);j<=Math.floor((z+205)/HOUSE_CELL);j++)
    for(const house of realHouseGrid.get(keyOf(i,j))??[]){
     if(seen.has(house))continue
     seen.add(house)
     if(hypot(house[0]-x,house[1]-z)<=205&&++total>=3)return total
    }
  return total
 }
 function nearestPlace(x:number,z:number){
  let best:WorldPlace|undefined,distance=Infinity
  for(const place of placeList){const d=hypot(x-place.x,z-place.z);if(d<distance){best=place;distance=d}}
  return best
 }
 const infillBlocks=new Map<CellKey,InfillBlock[]>(),BLOCK_CELL=12
 function indexBlock(block:InfillBlock){
  const r=block.kind==='building'?hypot(block.box.w,block.box.d)/2+1:block.r+1
  const x=block.kind==='building'?block.box.x:block.x,z=block.kind==='building'?block.box.z:block.z
  for(let i=Math.floor((x-r)/BLOCK_CELL);i<=Math.floor((x+r)/BLOCK_CELL);i++)
   for(let j=Math.floor((z-r)/BLOCK_CELL);j<=Math.floor((z+r)/BLOCK_CELL);j++){
    const key=keyOf(i,j),list=infillBlocks.get(key)??[];list.push(block);infillBlocks.set(key,list)
   }
 }
 function infillBlockedAt(x:number,z:number,radius=0,y=0){
  if(!infillVisible)return false
  for(let i=Math.floor((x-radius-1)/BLOCK_CELL);i<=Math.floor((x+radius+1)/BLOCK_CELL);i++)
   for(let j=Math.floor((z-radius-1)/BLOCK_CELL);j<=Math.floor((z+radius+1)/BLOCK_CELL);j++)
    for(const block of infillBlocks.get(keyOf(i,j))??[]){
     if(y>block.h)continue
     if(block.kind==='tree'){
      if(hypot(x-block.x,z-block.z)<radius+block.r)return true
     }else{
      const dx=x-block.box.x,dz=z-block.box.z,c=cos(block.box.a),s=sin(block.box.a)
      if(abs(dx*c+dz*s)<block.box.w/2+radius&&abs(dz*c-dx*s)<block.box.d/2+radius)return true
     }
    }
  return false
 }
 let infillBuildings=0,infillTreesCount=0,infillSidewalks=0,infillRoadMeters=0
 const infillSampleHouses:House[]=[]
 const byTown:Record<string,{buildings:number,trees:number}>={}
 const walkKeys=new Set<string>()
 const pendingInfillCells:Cell[]=[],pendingInfillSet=new Set<Cell>()
 // The fixed index can expose previously dormant placements. Admit only
 // the reviewed pilot corridor, including when invoked by the scene exporter.
 const pilotInfill=import.meta.env.VITE_XINHUA==='on'&&options.infill!==false
 function queueInfillCell(target:Cell){
  if(!pilotInfill||target.infillGenerated||pendingInfillSet.has(target))return
  if(Math.abs(target.x+1134)>CELL/2+88||Math.abs(target.z+2380)>CELL/2+160)return
  pendingInfillSet.add(target);pendingInfillCells.push(target)
 }
 function processPendingInfillCell(){
  const target=pendingInfillCells.shift();if(!target)return
  pendingInfillSet.delete(target);generateInfillForCell(target)
  if(target.mode>=0&&(target.infillLots.length||target.infillTrees.length||target.infillWalks.length)){
   if(target.infillObj){infillRoot.remove(target.infillObj);disposeGeometry(target.infillObj)}
   target.infillObj=buildInfill(target,target.mode as Level);infillRoot.add(target.infillObj)
  }
  updateInfillControl()
  stats={...stats,infillBuildings,infillTrees:infillTreesCount,infillSidewalks}
 }
 function generateInfillForCell(target:Cell){
  if(!pilotInfill||target.infillGenerated)return
  target.infillGenerated=true
  const roads=roadsInCell(roadGrid,keyOf,target.i,target.j,CELL,ROAD_CELL)
  for(const line of roads){
   if(line.bridge||line.k>1||line.width>13)continue
   const first=Math.ceil((line.from-line.phase)/line.step),last=Math.ceil((line.to-line.phase)/line.step)
   for(let sampleIndex=first;sampleIndex<last;sampleIndex++){
    const station=line.phase+sampleIndex*line.step
    if(station<line.from-.001||station>=line.to-.001)continue
    const f=(station-line.from)/(line.to-line.from),cx=line.a[0]+(line.b[0]-line.a[0])*f,cz=line.a[1]+(line.b[1]-line.a[1])*f
    if(Math.floor(cx/CELL)!==target.i||Math.floor(cz/CELL)!==target.j)continue
    if(!inXinhua(cx,cz))continue
    const a=atan2(line.b[1]-line.a[1],line.b[0]-line.a[0]),width=line.width,spacing=line.step
    const place=coveragePlace(cx,cz),cluster=!place&&roadClusterCount(cx,cz)>=3
    if(!(place||cluster)||waterBlocked(cx,cz))continue
    infillRoadMeters+=spacing
    const stylePlace=place??nearestPlace(cx,cz),roadId=line.roadId
    const group=groupOf(stylePlace?.id??'')??(stylePlace?.district==='丰泽区'?'fz':stylePlace?.district==='鲤城区'?'lc':'jn')
    const hint=`${stylePlace?.id??''} ${stylePlace?.name??''} ${stylePlace?.town??''} ${JSON.stringify(stylePlace?.style??{})}`.toLowerCase()
    const industrialHint=/industry|factory|kiln|apparel|weaving|工业|陶瓷|鞋都|服装|纺织/.test(hint)
    for(const side of [-1,1]){
     const nx=-sin(a),nz=cos(a),curb=width/2+.95
     const wx=cx+nx*side*curb,wz=cz+nz*side*curb
     const walkBox:Box={x:wx,z:wz,w:spacing*.9,d:1.35,a}
     const walkKey=`${Math.round(wx/16)},${Math.round(wz/16)},${side}`
     if(inXinhua(wx,wz,hypot(walkBox.w,walkBox.d)/2)&&!walkKeys.has(walkKey)&&!waterBlocked(wx,wz)&&!featureIntersects(parkIndex,walkBox)&&!houseConflict(walkBox,.6)&&roadClear(walkBox,.18)&&!ownedByPlace(wx,wz,walkBox.w,walkBox.d,a)){
      walkKeys.add(walkKey);cell(wx,wz).infillWalks.push([wx,wz,a,spacing*.9,curb,side]);infillSidewalks++
     }
     const rng=random(Math.floor(abs(cx*151+cz*383+roadId*719+side*31)))
     const chance=group==='lc'?.93:.86
     if(rng()>chance)continue
     const industrial=industrialHint&&(group==='js'||group==='lc'||group==='jn')?rng()<.68:group==='js'&&rng()<.12
     const kind:InfillLot['kind']=industrial?'industrial':group==='lc'?'minnan':group==='fz'?'modern':'residential'
     let bw=8+rng()*7,bd=9+rng()*5,bh=7+rng()*8
     if(kind==='modern'){bw=9+rng()*8;bd=9+rng()*5;bh=12+rng()*15}
     if(kind==='minnan'){bw=6.5+rng()*5.5;bd=9+rng()*6;bh=7+rng()*9}
     if(kind==='residential'){bw=8+rng()*7;bd=9+rng()*6;bh=6+rng()*11}
     if(kind==='industrial'){bw=14+rng()*12;bd=12+rng()*10;bh=5+rng()*6}
     bw=Math.min(bw,spacing*.78)
     const depth=bd,offset=width/2+2.4+depth/2+rng()*1.1
     const hx=cx+nx*side*offset,hz=cz+nz*side*offset,ha=a+(side>0?PI:0)
     const box:Box={x:hx,z:hz,w:bw,d:depth,a:ha},house:House=[hx,hz,bw,depth,ha,bh]
     if(!inXinhua(hx,hz,hypot(bw,depth)/2)||protectedForInfill(hx,hz,bw,depth)||ownedByPlace(hx,hz,bw,depth,ha)||
      featureIntersects(waterIndex,box)||featureIntersects(parkIndex,box)||houseConflict(box)||treeConflict(box)||
      !roadClear(box,.9)||modelBlockedAt(hx,hz,hypot(bw,depth)/2))continue
     cell(hx,hz).infillLots.push({house,kind});indexHouse(infillHouseGrid,house)
     indexBlock({kind:'building',box,h:bh+1})
     if(infillSampleHouses.length<12)infillSampleHouses.push(house)
     infillBuildings++
     const town=stylePlace?.town??'未细分';byTown[town]??={buildings:0,trees:0};byTown[town].buildings++
    }
    if(sampleIndex%2===0){
     const treeRandom=random(4109+roadId*29+sampleIndex*17)
     for(const side of [-1,1]){
      const nx=-sin(a),nz=cos(a),offset=width/2+2.05,tx=cx+nx*side*offset,tz=cz+nz*side*offset
      const treeBox:Box={x:tx,z:tz,w:1.3,d:1.3,a}
      if(!inXinhua(tx,tz,1)||protectedForInfill(tx,tz,0,0)||ownedByPlace(tx,tz,1.3,1.3,a)||waterBlocked(tx,tz)||
       featureIntersects(waterIndex,treeBox)||featureIntersects(parkIndex,treeBox)||treeConflict(treeBox)||houseConflict(treeBox,.8)||
       !roadClear(treeBox,.22)||modelBlockedAt(tx,tz,1.5))continue
      const height=5.2+treeRandom()*3.8,tree:V=[tx,tz,height]
      cell(tx,tz).infillTrees.push(tree);insertPoint(infillTreeGrid,tree)
      indexBlock({kind:'tree',x:tx,z:tz,r:.72,h:height})
      infillTreesCount++
      const town=stylePlace?.town??'未细分';byTown[town]??={buildings:0,trees:0};byTown[town].trees++
     }
    }
   }
  }
 }
 let infillButton:HTMLButtonElement|undefined
 function setInfillVisible(visible:boolean){
  infillVisible=visible;infillRoot.visible=visible
  if(infillButton)infillButton.textContent=visible
   ?`示意补景 · ${infillBuildings.toLocaleString()} 栋 / ${infillTreesCount.toLocaleString()} 棵 · 点击隐藏`
   :`示意补景已隐藏 · 点击显示`
 }
 function updateInfillControl(){
  if(!infillButton&&(infillBuildings||infillTreesCount)){
  const body=typeof document!=='undefined'?document.body:undefined
  if(body){
   infillButton=document.createElement('button');infillButton.type='button'
   infillButton.setAttribute('aria-label','切换程序化示意街景补景')
   infillButton.title='程序化示意环境，不属于 OpenStreetMap 真实统计。'
   Object.assign(infillButton.style,{position:'fixed',right:'18px',bottom:'18px',zIndex:'35',padding:'9px 13px',border:'1px solid rgba(238,231,210,.55)',borderRadius:'18px',background:'rgba(41,54,47,.92)',color:'#f4edda',font:'600 12px system-ui,sans-serif',cursor:'pointer',boxShadow:'0 2px 10px rgba(0,0,0,.24)'})
   infillButton.onclick=()=>setInfillVisible(!infillVisible)
   body.appendChild(infillButton);setInfillVisible(infillVisible)
  }
  }
  if(infillButton)setInfillVisible(infillVisible)
 }
 function streetBuildingBlockedAt(x:number,z:number,r=0,y=0){
  if(y<5.12&&inEastBay(x,z))return false
  // Independent footprints are registered before the first probe.
  const reach=Math.max(r,8)
  for(let i=Math.floor((x-reach)/HOUSE_CELL);i<=Math.floor((x+reach)/HOUSE_CELL);i++)
   for(let j=Math.floor((z-reach)/HOUSE_CELL);j<=Math.floor((z+reach)/HOUSE_CELL);j++)
    for(const house of streetBuildingGrid.get(keyOf(i,j))??[]){
   if(y>house[5]||house===overhead&&y<arcade13.ceiling)continue
   const ring=collisionRings.get(house)
   if(ring){
    // Concave courtyards and setbacks of the extruded mesh are not solid.
    if(pointInRing(ring,x,z))return true
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
     const [ax,az]=ring[j],dx=ring[i][0]-ax,dz=ring[i][1]-az
     const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
     if((x-ax-t*dx)**2+(z-az-t*dz)**2<=r*r)return true
    }
    continue
   }
   const [u,v]=local([house[0],house[1],house[4]],x,z)
   if(abs(u)<=house[2]/2+r&&abs(v)<=house[3]/2+r)return true
  }
  return false
 }
 function blocked(x:number,z:number){return waterBlocked(x,z)||streetBuildingBlockedAt(x,z)||modelBlockedAt(x,z)||infillBlockedAt(x,z)}

 // Bounds remains the shared collision API. Model masks are applied to probes and movement,
 // while the original rectangular solver keeps resolving terrain parcels as before.
 const oldObstructed=walls.obstructed.bind(walls),oldSolve=walls.solve.bind(walls)
 const withModels=(x:number,z:number,y:number,r:number)=>oldObstructed(x,z,y,r)||streetBuildingBlockedAt(x,z,r,y)||modelBlockedAt(x,z,r)||infillBlockedAt(x,z,r,y)
 const solveWithModels=(o:{x:number,z:number},r:number,y:number)=>{
  oldSolve(o,r,y)
  if(!streetBuildingBlockedAt(o.x,o.z,r,y)&&!modelBlockedAt(o.x,o.z,r)&&!infillBlockedAt(o.x,o.z,r,y))return
  // Walk to the nearest free sample, which preserves authored door and road access.
  for(let distance=.32;distance<=12;distance+=.32){
   let bx=o.x,bz=o.z,best=Infinity
   for(let i=0;i<24;i++){
    const a=i*2*PI/24,x=o.x+cos(a)*distance,z=o.z+sin(a)*distance
    if(oldObstructed(x,z,y,r)||waterBlocked(x,z)||streetBuildingBlockedAt(x,z,r,y)||modelBlockedAt(x,z,r)||infillBlockedAt(x,z,r,y))continue
    const d=(x-o.x)**2+(z-o.z)**2
    if(d<best){best=d;bx=x;bz=z}
   }
   if(best<Infinity){o.x=bx;o.z=bz;return}
  }
 }
 walls.obstructed=withModels
 walls.solve=solveWithModels
 // Plan only the streamed roadside, after the complete collision registry and
 // link reservations exist. None of the placements are passed to Bounds.
 const verges=vergeIndex(options.corridors??[],CELL,({box,scale,light})=>{
  const {x,z,w,d,a}=box
  if(protectedForInfill(x,z,w,d)||ownedByPlace(x,z,w,d,a)||treeConflict(box)||walls.obstructed(x,z,0,.87)||foodAt(x,z,7.5,.12))return false
  if(waterBlocked(x,z)||featureIntersects(waterIndex,box)||featureIntersects(parkIndex,box))return false
  const r=light?.58:2.28*scale
  const canopy={x,z,w:Math.max(w,2*r),d:Math.max(d,2*r),a}
  if(geoFootprintConflict(canopy)||houseConflict(canopy,.4)||modelBlockedAt(x,z,r))return false
  for(const line of nearbyRoadLines(x,z,13)){
   const dx=line.b[0]-line.a[0],dz=line.b[1]-line.a[1]
   const parallel=abs(dx*sin(a)-dz*cos(a))<.31*hypot(dx,dz)
   if(segmentHitsBox(line.a,line.b,box,line.width/2+(line.bridge?6.5:parallel?1.46:4.2)))return false
  }
  return true
 },segmentHitsBox)
 function roadClearance(x:number,z:number,r:number){
  return !protectedForInfill(x,z,r*2,r*2)&&!ownedByPlace(x,z,r*2,r*2,0)&&!foodAt(x,z,7.5,.14)&&
   verges.clearAccess({x,z,w:r*2,d:r*2,a:0})
 }
 markInit('countyReady')

 let lastX=Infinity,lastZ=Infinity,lastRange=-1,lastI=Infinity,lastJ=Infinity
 let active=new Set<Cell>()
 let stats:StreamStats={cells:cells.size,visited:0,active:0,built:0,unloaded:0,models:0,infillBuildings,infillTrees:infillTreesCount,infillSidewalks,streetBuildings:streetBuildingCount,streetWalks:streetWalkCount,footprintBuildings:geoFootprintCount}
 function stream(x:number,z:number,range:number){
  const streamStarted=performance.now()
  processPendingInfillCell()
  const playerI=Math.floor(x/CELL),playerJ=Math.floor(z/CELL)
  if(hypot(x-lastX,z-lastZ)<16&&range===lastRange&&playerI===lastI&&playerJ===lastJ){lastStreamMs=+(performance.now()-streamStarted).toFixed(1);return}
  lastX=x;lastZ=z;lastRange=range;lastI=playerI;lastJ=playerJ
  const next=new Set<Cell>(),reach=range+130
  const i1=Math.floor((x-reach)/CELL),i2=Math.floor((x+reach)/CELL)
  const j1=Math.floor((z-reach)/CELL),j2=Math.floor((z+reach)/CELL)
  // Generate only the roadside cells near the player. Aerial overview still streams
  // real roads and mapped buildings at distance without doing a city-wide infill pass.
  const generateReach=Math.min(reach,680),gi1=Math.floor((x-generateReach)/CELL)-1,gi2=Math.floor((x+generateReach)/CELL)+1
  const gj1=Math.floor((z-generateReach)/CELL)-1,gj2=Math.floor((z+generateReach)/CELL)+1
  for(let i=gi1;i<=gi2;i++)for(let j=gj1;j<=gj2;j++){
   const c=cells.get(keyOf(i,j))
   if(c&&hypot(x-c.x,z-c.z)<=generateReach+CELL*1.5){prepareGeoFootprintsForCell(c);prepareCorridorWalksForCell(c);queueInfillCell(c)}
  }
  let visited=0,built=0,unloaded=0,models=0
  for(let i=i1;i<=i2;i++)for(let j=j1;j<=j2;j++){
   const c=cells.get(keyOf(i,j));if(!c)continue
   prepareGeoFootprintsForCell(c);prepareCorridorWalksForCell(c)
   visited++
   const d=hypot(x-c.x,z-c.z)
   let mode:Level|-1
   if(d>reach)mode=-1
   else if(d<(c.mode===0?304:272))mode=0
   else if(d<(c.mode===1?535:495))mode=1
   else mode=2
   if(mode>=0)next.add(c)
   if(c.mode===mode)continue
   if(c.obj){
    group.remove(c.obj);disposeGeometry(c.obj);c.obj=undefined;unloaded++
   }
   if(c.infillObj){infillRoot.remove(c.infillObj);disposeGeometry(c.infillObj);c.infillObj=undefined;unloaded++}
   c.mode=mode
   if(mode>=0){
    const builtCell=build(c,mode as Level)
    c.obj=builtCell.group;group.add(c.obj);built++;models+=builtCell.modelCount
    if(c.infillLots.length||c.infillTrees.length||c.infillWalks.length){
     c.infillObj=buildInfill(c,mode as Level);infillRoot.add(c.infillObj);built++
    }
   }
  }
  for(const c of active){
   if(next.has(c))continue
   if(c.obj){group.remove(c.obj);disposeGeometry(c.obj);c.obj=undefined;unloaded++}
   if(c.infillObj){infillRoot.remove(c.infillObj);disposeGeometry(c.infillObj);c.infillObj=undefined;unloaded++}
   c.mode=-1
  }
  active=next
  lastStreamMs=+(performance.now()-streamStarted).toFixed(1)
  stats={cells:cells.size,visited,active:active.size,built,unloaded,models,infillBuildings,infillTrees:infillTreesCount,infillSidewalks,streetBuildings:streetBuildingCount,streetWalks:streetWalkCount,footprintBuildings:geoFootprintCount}
 }

 function dispose(){
  for(const c of active){
   if(c.obj){group.remove(c.obj);disposeGeometry(c.obj);c.obj=undefined}
   if(c.infillObj){infillRoot.remove(c.infillObj);disposeGeometry(c.infillObj);c.infillObj=undefined}
   c.mode=-1
  }
  active.clear();scene.remove(group)
  infillButton?.remove();infillButton=undefined
  if(walls.obstructed===withModels)walls.obstructed=oldObstructed
  if(walls.solve===solveWithModels)walls.solve=oldSolve
  disposeGeometry(group)
  for(const material of [lawn,green,water,tide,facade]){
   const m=material as T.MeshLambertMaterial
   m.map?.dispose();material.dispose()
  }
  for(const material of facadeSignMaterials.values()){material.map?.dispose();material.dispose()}
  facadeSignMaterials.clear();signPlane.dispose();timberDisk.dispose();timberRing.dispose();exhibitDisk.dispose()
  stats={cells:cells.size,visited:stats.visited,active:0,built:0,unloaded:stats.unloaded,models:0,infillBuildings,infillTrees:infillTreesCount,infillSidewalks,streetBuildings:streetBuildingCount,streetWalks:streetWalkCount,footprintBuildings:geoFootprintCount}
 }
 return {
  stream,blocked,stats:()=>({...stats}),bankSegments:bankSegments.length,setInfillVisible,
  districtClear,roadClearance,
  infill:()=>({buildings:infillBuildings,trees:infillTreesCount,sidewalks:infillSidewalks,roadKm:+(infillRoadMeters/1000).toFixed(2),byTown:{...byTown},sampleHouses:infillSampleHouses.slice()}),
  streetStats:()=>{
   const byCorridor=[...corridorRuntime.values()].map(row=>({...row,skipReasons:{...row.skipReasons},skippedItems:row.skippedItems.map(item=>({...item}))})).sort((a,b)=>a.corridorId.localeCompare(b.corridorId))
   const requestedBuildings=byCorridor.reduce((sum,row)=>sum+row.requested,0),skippedBuildings=byCorridor.reduce((sum,row)=>sum+row.skipped,0)
   return {corridors:(options.corridors??[]).length,requestedBuildings,buildings:streetBuildingCount,skippedBuildings,walks:streetWalkCount,footprints:geoFootprintCount,skippedCount:skippedStreetCount,skipped:skippedStreetItems.slice(),byCorridor,
    timings:{...initPhases,total: +(performance.now()-countyStarted).toFixed(1),lastStreamMs}}
  },dispose
 }
}
