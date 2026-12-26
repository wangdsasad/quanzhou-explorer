import * as T from 'three'
import {Pen,Bounds,type Pair,type V,type House,PI,sin,cos,hypot,abs,atan2,random,surface} from './geometry'
import {foliage} from './foliage'
import {northFront} from './rideNorth'
import {oldFront} from './rideOld'
import {rideReserve} from './ridePath'

export type Area={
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
 bounds?:[number,number,number,number]
 places?:WorldPlace[]
 models?:Partial<Record<GroupId,ModelSet>>
 bankSegments?:BankSegment[]
 shorelines?:Pair[][]
 boundaries?:{name:string,rings:Pair[][]}[]
 infill?:boolean
}
export type StreamStats={cells:number,visited:number,active:number,built:number,unloaded:number,models:number,infillBuildings:number,infillTrees:number,infillSidewalks:number}

const CELL=192
const PLACE_CELL=512
const keyOf=(i:number,j:number)=>`${i},${j}`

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

/** Keep general infill out of the hand-built old-town and ride corridors. */
export function protectedForInfill(x:number,z:number,w:number,d:number){
 return oldFront(x,z,w,d)||northFront(x,z,w,d)||rideReserve(x,z,w,d)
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
type RoadCell=[number,number,number,number,number,number,number]
type InfillLot={house:House,kind:'modern'|'minnan'|'residential'|'industrial'}
type WalkCell=[number,number,number,number,number,number]
type Cell={i:number,j:number,x:number,z:number,lots:House[],trees:V[],rd:RoadCell[],places:WorldPlace[],infillLots:InfillLot[],infillTrees:V[],infillWalks:WalkCell[],infillGenerated:boolean,mode:number,obj?:T.Group,infillObj?:T.Group}
type InfillBlock={kind:'building',box:Box,h:number}|{kind:'tree',x:number,z:number,r:number,h:number}
type BridgeSpan=[number,number,number,number,number,number]
type WaterField={rings:Pair[][],x1:number,x2:number,z1:number,z2:number}
type RoadLine={a:Pair,b:Pair,width:number,k:number,bridge:number,roadId:number,from:number,to:number,step:number,phase:number}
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

function roadSpans(data:Area){
 const bridges:BridgeSpan[]=[]
 for(const [w,,bridge,line] of data.roads){
  if(!bridge)continue
  for(let j=1;j<line.length;j++){
   const [x,z]=line[j-1],[u,v]=line[j],length=hypot(u-x,v-z)
   if(length<.1)continue
   const a=atan2(v-z,u-x)
   bridges.push([x,z,cos(a),sin(a),length,w/2+.45])
  }
 }
 return bridges
}

function waterFields(water:Pair[][][]):WaterField[]{
 const out:WaterField[]=[]
 for(const rings of water){
  const outer=rings[0]
  if(!outer||outer.length<3)continue
  let x1=Infinity,z1=Infinity,x2=-Infinity,z2=-Infinity
  for(const [x,z] of outer){x1=Math.min(x1,x);z1=Math.min(z1,z);x2=Math.max(x2,x);z2=Math.max(z2,z)}
  out.push({rings,x1,x2,z1,z2})
 }
 return out
}
function isWater(f:WaterField[],x:number,z:number){
 for(const body of f){
  if(x<body.x1||x>body.x2||z<body.z1||z>body.z2||!pointInRing(body.rings[0],x,z))continue
  if(!body.rings.slice(1).some(r=>pointInRing(r,x,z)))return true
 }
 return false
}
function onBridge(spans:BridgeSpan[],x:number,z:number){
 for(const [u,v,c,s,n,w] of spans){
  const d=(x-u)*c+(z-v)*s
  if(d>=-1.2&&d<=n+1.2&&abs((z-v)*c-(x-u)*s)<w)return true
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
function polygonIntersectsBox(rings:Pair[][],box:Box){
 const outer=rings[0]
 if(!outer||outer.length<3)return false
 const corners=boxCorners(box),inside=(p:Pair)=>pointInRing(outer,p[0],p[1])&&!rings.slice(1).some(r=>pointInRing(r,p[0],p[1]))
 if(inside([box.x,box.z])||corners.some(inside))return true
 for(const ring of rings){
  for(const p of ring){
   const dx=p[0]-box.x,dz=p[1]-box.z,c=cos(box.a),s=sin(box.a)
   if(abs(dx*c+dz*s)<=box.w/2&&abs(dz*c-dx*s)<=box.d/2)return true
  }
  for(let i=1;i<ring.length;i++)if(segmentHitsBox(ring[i-1],ring[i],box))return true
 }
 return false
}
function disposeGeometry(root:T.Object3D){
 root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
}

/** Build the legacy-area surface plus offline expansion features. */
export function county(scene:T.Scene,walls:Bounds,data:Area,options:CountyOptions={}){
 const group=new T.Group()
 group.name='泉州 · 三地漫游'
 scene.add(group)
 const [x1,z1,x2,z2]=extents(data,options.bounds),landRing:Pair[]=[[x1,z1],[x2,z1],[x2,z2],[x1,z2],[x1,z1]]
 const mainWater=data.water[0]?.[0]
 const lawn=surface(new T.MeshLambertMaterial({color:0x99a77b}))
 const districtLand=options.boundaries?.filter(b=>['丰泽区','鲤城区','晋江市'].includes(b.name))??[]
 const legacyRing:Pair[]=[[-4500,-8300],[15800,-8300],[15800,4550],[-4500,4550],[-4500,-8300]]
 const legacyLand=sheet(mainWater?.length?[legacyRing,mainWater]:[legacyRing],lawn,-.073)
 if(districtLand.length){
  if(legacyLand)group.add(legacyLand)
  // The full base bounds include long coastal and river extents. Ground only the
  // submitted district components rather than stretching a rectangle to those bounds.
  for(const district of districtLand)for(const ring of district.rings){
   const mesh=sheet([ring],lawn,-.070)
   if(mesh)group.add(mesh)
  }
 }else{
  const land=sheet(mainWater?.length?[landRing,mainWater]:[landRing],lawn,-.073)
  if(land)group.add(land)
 }
 const water=textureWater(false),tide=textureWater(true)
 data.water.forEach((body,i)=>{const mesh=sheet(body,i===0?tide:water,districtLand.length?-.016:i===0?-1.4:-.016);if(mesh)group.add(mesh)})
 const green=surface(new T.MeshLambertMaterial({color:0x8cab65}))
 for(const rings of data.parks){const mesh=sheet(rings,green,-.048);if(mesh)group.add(mesh)}

 // OSM natural=coastline paths give a checked edge but not a safe open-sea extent.
 // Show only a narrow water-side band at those traced paths. The district rings cap
 // the land sheet, so the local world no longer draws a bounding-box lawn to the sea.
 const shorelineFields:WaterField[]=[],shorePositions:number[]=[],shoreIndices:number[]=[]
 const shoreWidth=260,shoreStep=150
 for(const line of options.shorelines??[]){
  for(let j=1;j<line.length;j++){
   const [x,z]=line[j-1],[u,v]=line[j],dx=u-x,dz=v-z,n=hypot(dx,dz)
   if(n<.1)continue
   const pieces=Math.ceil(n/shoreStep)
   for(let piece=0;piece<pieces;piece++){
    const f0=piece/pieces,f1=(piece+1)/pieces
    const ax=x+dx*f0,az=z+dz*f0,bx=x+dx*f1,bz=z+dz*f1
    const part=hypot(bx-ax,bz-az)||1,nx=-(bz-az)/part,nz=(bx-ax)/part
    const ring:Pair[]=[[ax,az],[bx,bz],[bx+nx*shoreWidth,bz+nz*shoreWidth],[ax+nx*shoreWidth,az+nz*shoreWidth],[ax,az]]
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
    const fx1=Math.min(...xs),fx2=Math.max(...xs),fz1=Math.min(...zs),fz2=Math.max(...zs)
    shorelineFields.push({rings:[ring],x1:fx1,x2:fx2,z1:fz1,z2:fz2})
    const start=shorePositions.length/3
    shorePositions.push(ax,-.014,az,bx,-.014,bz,bx+nx*shoreWidth,-.014,bz+nz*shoreWidth,ax+nx*shoreWidth,-.014,az+nz*shoreWidth)
    shoreIndices.push(start,start+2,start+1,start,start+3,start+2)
   }
  }
 }
 if(shorePositions.length){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(shorePositions,3));geometry.setIndex(shoreIndices);geometry.computeVertexNormals()
  const band=new T.Mesh(geometry,water);band.name='OSM coastline · narrow nearshore band';band.receiveShadow=true;group.add(band)
 }

 const rawWaterFields=waterFields(data.water),fields=[...rawWaterFields,...shorelineFields]
 const fieldGrid=(rows:WaterField[])=>{
  const grid=new Map<string,WaterField[]>(),size=512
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
   if(polygonIntersectsBox(field.rings,box))return true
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

 const cells=new Map<string,Cell>()
 function cell(x:number,z:number){
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL),key=keyOf(i,j)
  if(!cells.has(key))cells.set(key,{i,j,x:i*CELL+CELL/2,z:j*CELL+CELL/2,mode:-1,lots:[],trees:[],rd:[],places:[],infillLots:[],infillTrees:[],infillWalks:[],infillGenerated:false})
  return cells.get(key)!
 }
 const placeList=options.places??[]
 const placeGrid=new Map<string,WorldPlace[]>()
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
 function ownedByPlace(x:number,z:number,w:number,d:number,a:number){
  const reach=hypot(w,d)/2+3
  for(const place of nearbyPlaces(x,z,reach))if(overlapsPlace(x,z,w,d,a,place))return true
  return false
 }
 for(const lot of data.lots){
  const [x,z,w,d,a,h]=lot
  if(protectedForInfill(x,z,w,d)||ownedByPlace(x,z,w,d,a))continue
  cell(x,z).lots.push(lot)
  walls.add(x,z,w,d,a,h)
 }
 for(const tree of data.trees){
  const [x,z,h]=tree
  if(protectedForInfill(x,z,0,0)||ownedByPlace(x,z,0,0,0))continue
  cell(x,z).trees.push(tree)
 }
 const bridges=roadSpans(data)
 const roadGrid=new Map<string,RoadLine[]>(),roadLines:RoadLine[]=[],ROAD_CELL=CELL
 function indexRoad(line:RoadLine){
  roadLines.push(line)
  const pad=line.width/2+1
  for(let i=Math.floor((Math.min(line.a[0],line.b[0])-pad)/ROAD_CELL);i<=Math.floor((Math.max(line.a[0],line.b[0])+pad)/ROAD_CELL);i++)
   for(let j=Math.floor((Math.min(line.a[1],line.b[1])-pad)/ROAD_CELL);j<=Math.floor((Math.max(line.a[1],line.b[1])+pad)/ROAD_CELL);j++){
    const key=keyOf(i,j),rows=roadGrid.get(key)??[]
    rows.push(line);roadGrid.set(key,rows)
   }
 }
 for(let roadId=0;roadId<data.roads.length;roadId++){
  const [w,k,b,points]=data.roads[roadId],step=44+((roadId*13)%17),phase=((roadId*7919)%1000)/1000*step
  let route=0
  for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[u,v]=points[j],a=atan2(v-z,u-x),n=hypot(u-x,v-z)
   if(n<.1)continue
   const pieces=Math.ceil(n/80)
   for(let q=0;q<pieces;q++){
    const f0=q/pieces,f1=(q+1)/pieces
    indexRoad({a:[x+(u-x)*f0,z+(v-z)*f0],b:[x+(u-x)*f1,z+(v-z)*f1],width:w,k,bridge:b,roadId,from:route+n*f0,to:route+n*f1,step,phase})
   }
   const count=Math.ceil(n/90)
   for(let q=0;q<count;q++){
    const f=(q+.5)/count,cx=x+(u-x)*f,cz=z+(v-z)*f
    cell(cx,cz).rd.push([cx,cz,a,n/count,w,k,b])
   }
   route+=n
  }
 }
 const coverageGrid=new Map<string,WorldPlace[]>()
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
 for(const p of placeList)cell(p.x,p.z).places.push(p)

 const facade=facadeMaterial()
 const palette=[0xf1e7d5,0xe5d4b9,0xeee2d0,0xbba795,0xd4c5b4,0xd5b1a0,0xf3ecdf,0xd1d3cc]
 const leaves=[0x709847,0x648a41,0x558444,0x88ad4c,0x6c994f,0x417b49,0x9da550]
 const {near:crown,far:shrub}=foliage()
 const roofs=[0xa45a43,0xc17b5b,0xa45946,0x8c6453,0x858782,0xb2a28c]
 function build(c:Cell,lod:Level){
  const p=new Pen(),r=random(c.x*1951+c.z*1181)
  for(const [x,z,a,n,w,k,b] of c.rd){
   const top=b?.079:.002+k*.006
   p.at(x,z,a)
   if(b)p.box(0,top-.26,0,n+.23,.5,w+.26,0xa59c8a)
   p.primitive(flat,0,top,0,n+Math.min(w*.52,.95),w,1,k===2?0x7e8485:k===1?0xa7a398:0xd4c9b2,-PI/2)
   if(k===2&&lod===0){
    p.primitive(flat,0,top+.012,0,n,.122,1,0xf0d391,-PI/2)
    for(const s of [-1,1])p.primitive(flat,0,top+.012,s*w*.44,n,.106,1,0xf5f0e5,-PI/2)
   }
   if(b&&lod<2)for(const s of [-1,1]){
    p.box(0,top+.81,s*w*.48,n+.11,.13,.17,0xd1c3a3)
    p.box(0,top+.25,s*w*.48,n+.11,.41,.24,0xad9e85)
    if(lod===0)for(let i=-n/2;i<n/2;i+=2.9)p.box(i,top+.59,s*w*.48,.24,1.18,.24,0xccc1ac)
   }
  }
  for(const [x,z,w,d,a,h] of c.lots){
   p.at(x,z,a)
   const col=palette[Math.floor(r()*palette.length)],roof=roofs[Math.floor(r()*roofs.length)]
   p.box(0,h*.5-.06,0,w,h+.13,d,col,0,0,0,facade)
   if(lod===2){
    p.box(0,h+.16,0,w+.25,.32,d+.25,roof)
   }else if(h<16&&w<43&&d<39){
    const t=.27
    for(const sign of [-1,1])p.box(0,h+d*.064,sign*d*.25,w+.92,.28,d*.528+.48,roof,t*sign)
    if(lod===0)p.box(0,h+d*.135,0,w+1.04,.26,.4,0xe5c3a3)
   }else{
    p.box(0,h+.18,0,w+.42,.47,d+.42,0xbdb4aa)
    if(lod===0){
     p.box(w*.16,h+1.24,0,w*.29,2.18,d*.45,col)
     p.box(0,1.3,0,w+.24,2.67,d+.24,0xa39988)
     for(let i=4.2;i<h;i+=3.2)p.box(0,i,0,w+.32,.14,d+.32,col)
    }
   }
  }
  for(const [x,z,h] of c.trees){
   const k=Math.floor(r()*leaves.length),s=h*(.46+r()*.21)
   p.at(x,z,r()*PI)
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
  }
  const result=p.finish()
  let modelCount=0
  for(const place of c.places){
   const provider=groupOf(place.id),builder=provider&&options.models?.[provider]
   if(!builder)continue
   const model=builder.build(place.id,lod)
   model.position.set(place.x,0,place.z);model.rotation.y=place.yaw
   if(builder.surface?.(place.id,place.door[0],place.door[1])!==undefined)model.userData.preserveGroundY=true
   groundModel(model)
   model.name=`${place.name} · ${['近','中','远'][lod]}`
   model.userData.placeId=place.id
   model.updateMatrixWorld(true)
   result.add(model);modelCount++
  }
  return {group:result,modelCount}
 }

 function buildInfill(c:Cell,lod:Level){
  const p=new Pen(),r=random(c.x*31+c.z*19+73)
  for(const [x,z,a,n,curb,side] of c.infillWalks){
   p.at(x,z,a)
   p.primitive(flat,0,.002,side*curb,n,1,1.35,0xa79f8f,-PI/2)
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
  for(const [x,z,h] of c.infillTrees){
   const crownSize=h*(.46+r()*.16),color=leaves[Math.floor(r()*leaves.length)]
   p.at(x,z,r()*PI)
   const count=lod===0?4:lod===1?2:1
   for(let i=0;i<count;i++)p.primitive(flat,0,h*.64,0,crownSize*2,h*.82,1,color,(i%2?-.34:.34)+i*.08,i*PI/count,0,lod===0?crown:shrub)
   if(lod<2)p.cyl(0,h*.28,0,h*.02,h*.04,h*.6,0x705640,5)
  }
  const result=p.finish()
  result.name=`示意补景 · ${['近','中','远'][lod]}`
  result.userData.isSyntheticInfill=true
  return result
 }

 function waterBlocked(x:number,z:number){
  const modeled=modelSurfaceAt(x,z)
  if(typeof modeled==='number')return false
  if(modeled===null)return true
  return waterAt(x,z)&&!onBridge(bridges,x,z)
 }
 function modelBlockedAt(x:number,z:number,radius=0){
  const candidates=radius>0?[
   [0,0],...[0,1,2,3,4,5,6,7].map(i=>[Math.cos(i*Math.PI/4)*radius,Math.sin(i*Math.PI/4)*radius])
  ]:[[0,0]]
  for(const place of nearbyPlaces(x,z,radius+4)){
   const provider=groupOf(place.id),test=provider&&options.models?.[provider]?.blocked
   if(!test)continue
   if(hypot(x-place.x,z-place.z)>place.radius+radius+4)continue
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
 const HOUSE_CELL=256
 function indexHouse(grid:Map<string,House[]>,house:House){
  const [x,z,w,d]=house,r=hypot(w,d)/2
  for(let i=Math.floor((x-r)/HOUSE_CELL);i<=Math.floor((x+r)/HOUSE_CELL);i++)
   for(let j=Math.floor((z-r)/HOUSE_CELL);j<=Math.floor((z+r)/HOUSE_CELL);j++){
    const key=keyOf(i,j),list=grid.get(key)??[];list.push(house);grid.set(key,list)
   }
 }
 const houseGrid=(houses:House[])=>{const grid=new Map<string,House[]>();for(const house of houses)indexHouse(grid,house);return grid}
 const realHouseGrid=houseGrid(data.lots),infillHouseGrid=new Map<string,House[]>()
 const treeGrid=new Map<string,V[]>(),infillTreeGrid=new Map<string,V[]>()
 function insertPoint<T extends V>(grid:Map<string,T[]>,point:T,size=HOUSE_CELL){
  const key=keyOf(Math.floor(point[0]/size),Math.floor(point[1]/size)),list=grid.get(key)??[]
  list.push(point);grid.set(key,list)
 }
 for(const tree of data.trees)insertPoint(treeGrid,tree)
 function nearbyHouses(grid:Map<string,House[]>,box:Box){
  const reach=hypot(box.w,box.d)/2+8,found=new Set<House>()
  for(let i=Math.floor((box.x-reach)/HOUSE_CELL);i<=Math.floor((box.x+reach)/HOUSE_CELL);i++)
   for(let j=Math.floor((box.z-reach)/HOUSE_CELL);j<=Math.floor((box.z+reach)/HOUSE_CELL);j++)
    for(const house of grid.get(keyOf(i,j))??[])found.add(house)
  return found
 }
 function houseConflict(box:Box,pad=2.1){
  for(const house of nearbyHouses(realHouseGrid,box))if(boxesOverlap(box,{x:house[0],z:house[1],w:house[2],d:house[3],a:house[4]},pad))return true
  for(const house of nearbyHouses(infillHouseGrid,box))if(boxesOverlap(box,{x:house[0],z:house[1],w:house[2],d:house[3],a:house[4]},pad))return true
  return false
 }
 function treeConflict(box:Box){
  const reach=hypot(box.w,box.d)/2+5
  for(let i=Math.floor((box.x-reach)/HOUSE_CELL);i<=Math.floor((box.x+reach)/HOUSE_CELL);i++)
   for(let j=Math.floor((box.z-reach)/HOUSE_CELL);j<=Math.floor((box.z+reach)/HOUSE_CELL);j++){
    for(const tree of [...treeGrid.get(keyOf(i,j))??[],...infillTreeGrid.get(keyOf(i,j))??[]])
     if(hypot(tree[0]-box.x,tree[1]-box.z)<reach+2.3)return true
   }
  return false
 }
 function roadClear(box:Box,pad:number){
  const reach=hypot(box.w,box.d)/2+18,seen=new Set<RoadLine>()
  for(let i=Math.floor((box.x-reach)/ROAD_CELL);i<=Math.floor((box.x+reach)/ROAD_CELL);i++)
   for(let j=Math.floor((box.z-reach)/ROAD_CELL);j<=Math.floor((box.z+reach)/ROAD_CELL);j++)
    for(const line of roadGrid.get(keyOf(i,j))??[])seen.add(line)
  for(const line of seen)if(segmentHitsBox(line.a,line.b,box,line.width/2+pad))return false
  return true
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
 const infillBlocks=new Map<string,InfillBlock[]>(),BLOCK_CELL=12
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
 function generateInfillForCell(target:Cell){
  if(options.infill===false||target.infillGenerated)return
  target.infillGenerated=true
  const roads=new Set(roadGrid.get(keyOf(target.i,target.j))??[])
  for(const line of roads){
   if(line.bridge||line.k>1||line.width>13)continue
   const first=Math.ceil((line.from-line.phase)/line.step),last=Math.ceil((line.to-line.phase)/line.step)
   for(let sampleIndex=first;sampleIndex<last;sampleIndex++){
    const station=line.phase+sampleIndex*line.step
    if(station<line.from-.001||station>=line.to-.001)continue
    const f=(station-line.from)/(line.to-line.from),cx=line.a[0]+(line.b[0]-line.a[0])*f,cz=line.a[1]+(line.b[1]-line.a[1])*f
    if(Math.floor(cx/CELL)!==target.i||Math.floor(cz/CELL)!==target.j)continue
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
     if(!walkKeys.has(walkKey)&&!waterBlocked(wx,wz)&&!featureIntersects(parkIndex,walkBox)&&!houseConflict(walkBox,.6)&&roadClear(walkBox,.18)&&!ownedByPlace(wx,wz,walkBox.w,walkBox.d,a)){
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
     if(protectedForInfill(hx,hz,bw,depth)||ownedByPlace(hx,hz,bw,depth,ha)||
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
      if(protectedForInfill(tx,tz,0,0)||ownedByPlace(tx,tz,1.3,1.3,a)||waterBlocked(tx,tz)||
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
 function blocked(x:number,z:number){return waterBlocked(x,z)||modelBlockedAt(x,z)||infillBlockedAt(x,z)}

 // Bounds remains the shared collision API. Model masks are applied to probes and movement,
 // while the original rectangular solver keeps resolving terrain parcels as before.
 const oldObstructed=walls.obstructed.bind(walls),oldSolve=walls.solve.bind(walls)
 const withModels=(x:number,z:number,y:number,r:number)=>oldObstructed(x,z,y,r)||modelBlockedAt(x,z,r)||infillBlockedAt(x,z,r,y)
 const solveWithModels=(o:{x:number,z:number},r:number,y:number)=>{
  oldSolve(o,r,y)
  if(!modelBlockedAt(o.x,o.z,r)&&!infillBlockedAt(o.x,o.z,r,y))return
  // Walk to the nearest free sample, which preserves authored door and road access.
  for(let distance=.32;distance<=12;distance+=.32){
   let bx=o.x,bz=o.z,best=Infinity
   for(let i=0;i<24;i++){
    const a=i*2*PI/24,x=o.x+cos(a)*distance,z=o.z+sin(a)*distance
    if(modelBlockedAt(x,z,r)||infillBlockedAt(x,z,r,y))continue
    const d=(x-o.x)**2+(z-o.z)**2
    if(d<best){best=d;bx=x;bz=z}
   }
   if(best<Infinity){o.x=bx;o.z=bz;return}
  }
 }
 walls.obstructed=withModels
 walls.solve=solveWithModels

 let lastX=Infinity,lastZ=Infinity,lastRange=-1,lastI=Infinity,lastJ=Infinity
 let active=new Set<Cell>()
 let stats:StreamStats={cells:cells.size,visited:0,active:0,built:0,unloaded:0,models:0,infillBuildings,infillTrees:infillTreesCount,infillSidewalks}
 function stream(x:number,z:number,range:number){
  const playerI=Math.floor(x/CELL),playerJ=Math.floor(z/CELL)
  if(hypot(x-lastX,z-lastZ)<16&&range===lastRange&&playerI===lastI&&playerJ===lastJ)return
  lastX=x;lastZ=z;lastRange=range;lastI=playerI;lastJ=playerJ
  const next=new Set<Cell>(),reach=range+130
  const i1=Math.floor((x-reach)/CELL),i2=Math.floor((x+reach)/CELL)
  const j1=Math.floor((z-reach)/CELL),j2=Math.floor((z+reach)/CELL)
  // Generate only the roadside cells near the player. Aerial overview still streams
  // real roads and mapped buildings at distance without doing a city-wide infill pass.
  const generateReach=Math.min(reach,680),gi1=Math.floor((x-generateReach)/CELL)-1,gi2=Math.floor((x+generateReach)/CELL)+1
  const gj1=Math.floor((z-generateReach)/CELL)-1,gj2=Math.floor((z+generateReach)/CELL)+1
  for(let pass=0;pass<2;pass++)for(let i=gi1;i<=gi2;i++)for(let j=gj1;j<=gj2;j++){
   const c=cells.get(keyOf(i,j))
   if(c&&hypot(x-c.x,z-c.z)<=generateReach+CELL*1.5)generateInfillForCell(c)
  }
  updateInfillControl()
  let visited=0,built=0,unloaded=0,models=0
  for(let i=i1;i<=i2;i++)for(let j=j1;j<=j2;j++){
   const c=cells.get(keyOf(i,j));if(!c)continue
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
  stats={cells:cells.size,visited,active:active.size,built,unloaded,models,infillBuildings,infillTrees:infillTreesCount,infillSidewalks}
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
  stats={cells:cells.size,visited:stats.visited,active:0,built:0,unloaded:stats.unloaded,models:0,infillBuildings,infillTrees:infillTreesCount,infillSidewalks}
 }
 return {
  stream,blocked,stats:()=>({...stats}),bankSegments:bankSegments.length,setInfillVisible,
  infill:()=>({buildings:infillBuildings,trees:infillTreesCount,sidewalks:infillSidewalks,roadKm:+(infillRoadMeters/1000).toFixed(2),byTown:{...byTown},sampleHouses:infillSampleHouses.slice()}),dispose
 }
}
