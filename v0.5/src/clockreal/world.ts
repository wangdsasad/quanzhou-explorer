import {foodAt} from '../foodSites'
import * as T from 'three'
import {Pen,solid,type Bounds,type Region} from '../geometry'
import type {Deck} from '../roads/layout'
import {terrainY} from '../terrain/height'
import {inXinhua} from '../infillRoads'
import type {Area} from '../area'
import type {Platform} from '../transit/stations'
import {corridors,type StreetBuilding} from '../streets'
import {footageForBuilding} from '../../expansion/footage'
import {shopGlass} from '../storefront'
import {atShopUV} from './shopFinish'
import {roadFaces,oldAxes,type Span} from './pavement'
import {roadDetail,homeDetail,shopDetail,type Plant,type Opening,type Front} from './furniture'
import {roadside,counts} from './roadside'
import type {Lamp} from './lamps'
import type {grove} from './grove'
import type {Corridor} from './alignment'
import type {surfaces} from './surfaces'
import {architecture} from './architecture'
import {kaiyuan} from './kaiyuanArea'
import {kaiyuanTrees} from './kaiyuanTrees'
import type {Tower} from './towerPlan'

type Spot={x:number,z:number}
type Spec=({type:'road'}&Span)|({type:'shop'}&Opening)|({type:'house'}&Front)|({type:'lamp'}&Lamp)|({type:'crown'}&Plant)
type Keep=Spot&{pad:number,access:boolean,lamp?:boolean}
type Bucket={id:number,x:number,z:number,rows:Set<Spec>,keep:Set<Keep>,revision:number}
type Decor=Spot&{a:number,side:number,light:boolean,scale:number,seed:number,bed:number,coast:boolean}
type Plan=ReturnType<typeof grove>
type Instance=ReturnType<Plan['plant']>
export type StreetContext={area:Area,floor:(x:number,z:number)=>number|null,platforms:readonly Platform[],
 roadClearance:(x:number,z:number,pad:number)=>boolean,
 districtClear:(x:number,z:number,w:number,d:number,a:number)=>boolean}
const size=30,load=90,drop=108
const key=(i:number,j:number)=>i*65536+j
const distance=(a:Spot,b:Spot)=>Math.hypot(a.x-b.x,a.z-b.z)
const shades=[0xbdce88,0xacc898,0xd3db90,0xbdcf85,0xa7c882,0xe1d789,0x99b979]
const coord=(x:number)=>Math.floor(x/size)

function openings(m:T.Mesh,accept:(o:Opening)=>void){
 const mat=m.material as T.MeshLambertMaterial
 if(!shopGlass.map||mat.map!==shopGlass.map)return
 const {uv,position:p}=m.geometry.attributes
 if(!p||!uv)return
 for(let i=0;i+3<p.count;i+=4){
  const tile=atShopUV(uv.getX(i),uv.getY(i))
  if(!tile)continue
  const x=(p.getX(i)+p.getX(i+3))*.5,z=(p.getZ(i)+p.getZ(i+3))*.5
  const dx=p.getX(i+1)-p.getX(i),dz=p.getZ(i+1)-p.getZ(i)
  const base=p.getY(i+2),high=p.getY(i)-base
  if(base<-.1||base>.55||high<1.5)continue
  accept({x,z,a:Math.atan2(dz,dx),width:Math.hypot(dx,dz),high,base,tile})
 }
}

// Register only the 192 m county cells the game actually admits. Every
// removal releases its references. Decorations live outside the county
// subtree, so terrain alignment never translates them a second time.
export function worldStreets(scene:T.Scene,quarter:T.Scene,data:Region,context:StreetContext,
 walls:Bounds,axis:Corridor,kit:Plan,warm:T.MeshBasicMaterial,look:ReturnType<typeof surfaces>,sky:T.Texture){
 const county=scene.getObjectByName('泉州 · 百镇漫游')!
 const root=new T.Group()
 root.name='百镇 · 写实街道近景'
 scene.add(root)
 const cells=new Map<number,Bucket>(),owners=new WeakMap<T.Object3D,(()=>void)[]>()
 const byId=new Map<string,StreetBuilding>()
 for(const row of corridors)for(const b of row.buildings)byId.set(b.id,b)
 function bucket(x:number,z:number){
  const i=coord(x),j=coord(z),id=key(i,j)
  let b=cells.get(id)
  if(!b){
   b={id,x:(i+.5)*size,z:(j+.5)*size,rows:new Set(),keep:new Set(),revision:0}
   cells.set(id,b)
  }
  return b
 }
 function special(x:number,z:number){
  if(Math.abs(x)>186||Math.abs(z)>85)return false
  const q=axis.project(x,z)
  return Math.abs(q.s)<=153&&Math.abs(q.offset)<22
 }
 function add(t:Spec|Keep,release?:(()=>void)[]){
  const b=bucket(t.x,t.z)
  if('type' in t){b.rows.add(t);b.revision++}else b.keep.add(t)
  if(release)release.push(()=>{
   if('type' in t){b.rows.delete(t);b.revision++}else b.keep.delete(t)
   if(!b.rows.size&&!b.keep.size)cells.delete(b.id)
  })
 }
 function reserve(x:number,z:number,pad:number,access:boolean,release?:(()=>void)[]){
  add({x,z,pad,access},release)
 }
 function road(row:Span,release?:(()=>void)[]){
  const n=Math.ceil(row.length/size)
  for(let i=0;i<n;i++){
   const offset=((i+.5)/n-.5)*row.length
   const x=row.x+row.c*offset,z=row.z+row.s*offset
   add({...row,type:'road',x,z,from:row.from+i*row.length/n,length:row.length/n},release)
  }
 }
 oldAxes(data.roads,r=>road(r))
 for(const row of corridors)reserve(...row.entry,1.9,true)
 for(const [x,z] of data.trees)reserve(x,z,2.4,false)
 for(const [x,z] of context.area.trees)reserve(x,z,2.48,false)
 for(const stop of context.platforms){
  reserve(stop.x,stop.z,Math.max(3.2,stop.span*.52+1.6),true)
  reserve(...stop.door,2.25,true)
 }
 const avenue=kaiyuan?kaiyuanTrees(scene):undefined
 function register(node:T.Object3D,region:boolean){
  if(owners.has(node)||!(node instanceof T.Group))return
  if(region&&!Array.isArray(node.userData.streetBuildings))return
  const release:(()=>void)[]=[]
  owners.set(node,release)
  const decks:Deck[]=node.userData.roadDecks??[]
  for(const deck of decks){
   const {x,z,c,s,length,half,top,roadId,from,section}=deck
   if(half<.5||length<.1)continue
   road({x,z,c,s,length,half,top,roadId,from,deck,kind:section.kind,direction:section.direction,
    urban:section.urban,walk:section.walk||!deck.open.length},release)
  }
  for(const child of node.children){
   if(!(child instanceof T.Mesh))continue
   if(decks.length&&child.material===solid)roadFaces(child.geometry,decks)
   openings(child,o=>{
    if(special(o.x,o.z))return
    add({type:'shop',...o},release)
    reserve(o.x-Math.sin(o.a)*1.36,o.z+Math.cos(o.a)*1.36,1.14,true,release)
   })
  }
  if(!region)return
  if(avenue)for(const child of node.children){
   if(child.userData.kaiyuanTree)release.push(avenue.register(child))
  }
  for(const b of node.userData.streetBuildings){
   const raw=byId.get(b.id)
   if(!raw)continue
   if(raw.door)reserve(raw.door[0],raw.door[1],1.66,true,release)
   if(raw.roadPoint)reserve(raw.roadPoint[0],raw.roadPoint[1],1.34,true,release)
   for(const point of raw.doorPath??[])reserve(point[0],point[1],1.06,true,release)
   if(b.basis!=='inferred'||b.footprintId||b.observedFacade||b.facadeProfile||footageForBuilding(b.id))continue
   const x=raw.x+Math.sin(raw.yaw)*raw.d*.5,z=raw.z+Math.cos(raw.yaw)*raw.d*.5
   if(!special(x,z))add({x,z,type:'house',b:raw},release)
  }
  for(const v of (node.userData.roadside??[]) as Decor[]){
   add({x:v.x,z:v.z,pad:v.light?1.56:2.13,access:false,lamp:v.light},release)
   if(special(v.x,v.z))continue
   if(!v.light){
    // Never layer the old duplicate crown over a replacement tree.
    if(!node.userData.plantedVerge&&v.scale>.54)add({type:'crown',x:v.x,z:v.z,a:v.a+(v.seed%89)*.037,
     seed:v.seed,y:terrainY(v.x,v.z),overstory:v.scale*(4.5+v.seed%129*.01)*.646},release)
    continue
   }
   const nx=-Math.sin(v.a)*v.side,nz=Math.cos(v.a)*v.side
   const ground=terrainY(v.x,v.z)
   add({type:'lamp',x:v.x-.994*nx,z:v.z-.994*nz,ground,h:ground+4.53+v.scale*1.23,
    color:v.coast?0xffecd0:v.seed%4?0xffd493:0xffedcf,power:54+v.seed%13,aim:[-nx*2.24,-nz*2.24]},release)
  }
 }
 function unregister(node:T.Object3D){
  for(const off of owners.get(node)??[])off()
  owners.delete(node)
 }
 for(const child of quarter.children)register(child,false)
 quarter.addEventListener('childadded',({child})=>register(child,false))
 quarter.addEventListener('childremoved',({child})=>unregister(child))
 const infill=county.getObjectByName('程序化示意补景 · 未计入 OSM')
 // Use the same street reservations for planted verges and forecourts.
 // Query on demand only when the streamed detail tile is scheduled.
 function site(b:Tower){
  const roads:Span[]=[],keep:Keep[]=[]
  const reach=52+Math.hypot(b.w,b.d)*.5
  for(let i=coord(b.x-reach);i<=coord(b.x+reach);i++)for(let j=coord(b.z-reach);j<=coord(b.z+reach);j++){
   const cell=cells.get(key(i,j))
   if(!cell)continue
   for(const row of cell.rows)if(row.type==='road')roads.push(row)
   for(const point of cell.keep)keep.push(point)
  }
  function clear(x:number,z:number,pad:number){
   if(special(x,z))return false
   for(const k of keep)if((k.x-x)**2+(k.z-z)**2<(pad+k.pad)**2)return false
   for(const g of roads){
    const dx=x-g.x,dz=z-g.z
    if(Math.abs(dx*g.c+dz*g.s)>g.length*.5+pad+.55)continue
    if(Math.abs(dz*g.c-dx*g.s)<g.half+pad+(g.urban?1.52:.44))return false
   }
   return true
  }
  return {roads,clear}
 }
 const buildings=architecture(scene,context,walls,look,sky,byId,site,special)
 scene.userData.buildingStream=buildings.stats
 // Infill is nested under county. Read its original materials before the
 // first county paint. Every streamed cell then follows the same ordering.
 if(infill)look.watch(infill,buildings)
 look.watch(county,{
  register:child=>{register(child,true);buildings.register(child)},
  unregister:child=>{unregister(child);buildings.unregister(child)}
 })
 look.watch(root)

 const stats={loaded:0,built:0,released:0,pending:0,trees:0,lights:0,grid:size,request:load,release:drop,roads:counts()}
 const live=new Map<number,ReturnType<typeof build>>()
 const lamps:Lamp[]=[]
 type Tree={at:Plant,item?:Instance,group:T.Group,d:number}
 const ranked:Tree[]=[]
 let busy=false
 function build(b:Bucket,roadOnly:boolean){
  const p=new Pen(),lights:Lamp[]=[],plants:Plant[]=[],adjacent:Span[]=[],keep:Keep[]=[]
  for(let i=coord(b.x)-2;i<=coord(b.x)+2;i++)for(let j=coord(b.z)-2;j<=coord(b.z)+2;j++){
   const q=cells.get(key(i,j))
   if(!q)continue
   for(const pt of q.keep)keep.push(pt)
   for(const row of q.rows)if(row.type==='road')adjacent.push(row)
  }
  function blocked(x:number,z:number,pad:number,own:Span){
   if(special(x,z)||walls.obstructed(x,z,.44,pad)||context.floor(x,z)!==0||foodAt(x,z,7.5,.15))return true
   for(const f of keep)if(f.access&&(x-f.x)**2+(z-f.z)**2<(pad+f.pad)**2)return true
   for(const g of adjacent){
    if(g===own)continue
    if(own.roadId>=0&&g.roadId===own.roadId&&Math.abs(g.from-own.from)<=32&&g.c*own.c+g.s*own.s>.93)continue
    const dx=x-g.x,dz=z-g.z,along=Math.abs(dx*g.c+dz*g.s)
    if(along>g.length*.5+pad+.24)continue
    const lane=Math.abs(dz*g.c-dx*g.s)
    // The straight continuation is allowed. Side streets and parallel
    // carriageways retain the full width of their travel lanes.
    if(Math.abs(g.c*own.s-g.s*own.c)<.082&&along>=g.length*.5-.12&&lane>=g.half-.09)continue
    if(lane<g.half+pad+.18)return true
   }
   return false
  }
  function occupied(x:number,z:number,r:number){
   for(const k of keep)if((x-k.x)**2+(z-k.z)**2<(r+k.pad)**2)return true
   const near=(k:Spot)=>(x-k.x)**2+(z-k.z)**2<r*r
   if(plants.some(near)||lights.some(near))return true
   for(const q of live.values())if(distance(q.cell,b)<75&&(q.plants.some(near)||q.lights.some(near)))return true
   return false
  }
  // New fixtures only consult permanent reservations. A tile built before
  // its neighbour must get the same lamp stations on a return visit.
  function available(x:number,z:number,r:number,own:Span,lamp=false){
   if(Math.abs(own.half-6.85)<.02&&inXinhua(x,z))return false
   if(blocked(x,z,r,own)||!context.roadClearance(x,z,r))return false
   for(const k of keep)if(!k.access){
    const reach=lamp&&k.lamp?9:k.pad+r
    if((x-k.x)**2+(z-k.z)**2<reach*reach)return false
   }
   return true
  }
  const peers=adjacent.filter(q=>!q.walk&&q.direction&&q.deck?.section.side!=='none')
  const guard={clear:(x:number,z:number,r:number,own:Span)=>!blocked(x,z,r,own),occupied,available,peers}
  const totals=counts()
  for(const row of b.rows)if(row.type==='road'&&row.deck&&!special(row.x,row.z))roadside(p,row,guard,warm,lights,totals)
  for(const row of b.rows){
   if(row.type==='lamp')lights.push(row)
   else if(row.type==='road'){
    if(!special(row.x,row.z))roadDetail(p,row,guard,warm,lights,plants,roadOnly)
   }
   else if(roadOnly)continue
   else if(row.type==='crown')plants.push(row)
   else if(row.type==='shop')shopDetail(p,row,warm,lights)
   else if(row.type==='house')homeDetail(p,row,warm,lights)
  }
  const group=new T.Group(),batch=p.finish()
  group.name='近景 · '+b.id
  group.userData.roads=totals
  group.add(batch)
  const trees:Tree[]=plants.map(at=>({at,group,d:Infinity}))
  root.add(group);stats.built++
  const metrics=Object.keys(totals) as (keyof typeof totals)[]
  for(const k of metrics)stats.roads[k]+=totals[k]
  return {cell:b,revision:b.revision,roadOnly,lights,trees,plants,release(){
   for(const k of metrics)stats.roads[k]-=totals[k]
   root.remove(group)
   for(const m of batch.children)(m as T.Mesh).geometry.dispose()
   stats.released++
  }}
 }
 function update(active:boolean,eye:T.Vector3,pressure=0,roadOnly=false){
  avenue?.update(active,eye,pressure)
  if(pressure>.65)busy=true
  if(pressure<.37)busy=false
  const budget=2.56-1.31*pressure,request=busy?78:load
  stats.request=request
  root.visible=active
  for(const [id,item] of live){
   if(active&&roadOnly===item.roadOnly&&distance(item.cell,eye)<=drop&&item.cell===cells.get(id)&&item.revision===item.cell.revision)continue
   item.release();live.delete(id)
  }
  lamps.length=0
  const pending:{b:Bucket,d:number}[]=[]
  if(active){
   for(let i=coord(eye.x-load);i<=coord(eye.x+load);i++)for(let j=coord(eye.z-load);j<=coord(eye.z+load);j++){
    const b=cells.get(key(i,j))
    if(!b?.rows.size||live.has(b.id))continue
    const d=distance(b,eye)
    if(d<=request)pending.push({b,d})
   }
   pending.sort((a,b)=>a.d-b.d)
   const start=performance.now()
   let created=0
   for(const {b,d} of pending){
    if(created>0&&(created>=(busy?2:4)||performance.now()-start>=budget&&d>20))break
    created++
    live.set(b.id,build(b,roadOnly))
   }
  }
  // Only allocate trees within the actual visible budget. Keep the
  // resulting group while the parent block is resident to avoid U-turn churn.
  ranked.length=0
  for(const q of live.values()){
   lamps.push(...q.lights)
   for(const t of q.trees){
    t.d=distance(t.at,eye)
    if(t.item)t.item.tree.visible=false
    if(t.d<(t.at.overstory?64:92))ranked.push(t)
   }
  }
  ranked.sort((a,b)=>a.d-b.d)
  let visible=0,created=0
  for(let i=0;i<Math.min(ranked.length,busy?34:44);i++){
   const t=ranked[i]
   if(!t.item){
    if(created>=(busy?3:6)&&t.d>16)continue
    const {x,z,y,a,seed,overstory}=t.at
    const bay=seed%4===1,v=.91+(seed%19)*.011
    t.item=kit.plant(bay?'bay':'elm',x,z,y,a,(bay?1.55:2.17)*v,(bay?1.65:2.04)*v,shades[seed%shades.length],overstory)
    t.group.add(t.item.tree);created++
   }
   t.item.tree.visible=true
   t.item.choose(eye,i<(busy?4:8)?0:i<(busy?11:18)?1:2)
   visible++
  }
  stats.loaded=live.size;stats.pending=pending.filter(q=>!live.has(q.b.id)).length
  stats.trees=visible;stats.lights=lamps.length
  return lamps
 }
 // Reuse the actual streamed road decks, including approaches and bridges.
 function groundRoads(x:number,z:number,r:number,visit:(line:Span)=>void,shade:(tree:Keep)=>void,lamp?:(spot:Keep)=>void){
  for(let i=coord(x-r-19);i<=coord(x+r+19);i++)for(let j=coord(z-r-19);j<=coord(z+r+19);j++){
   const b=cells.get(key(i,j))
   if(!b)continue
   for(const row of b.rows)if(row.type==='road')visit(row)
   for(const point of b.keep)if(point.lamp)lamp?.(point);else if(!point.access)shade(point)
  }
 }
 return {update,stats,buildings:buildings.update,facade:buildings.facade,groundRoads}
}
