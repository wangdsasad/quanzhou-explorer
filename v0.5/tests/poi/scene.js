import * as T from 'three'
import {buildPOIs} from '../../src/poiCatalog'
import {Bounds,Pen} from '../../src/geometry'
import {city} from '../../src/city'
import {prepareArt} from '../../src/art'
import {letterBox,streetLife,scooter} from '../../src/actors'
import {clockTower,monastery} from '../../src/landmarks'
import {regionWorld,sites} from '../../src/views'
import {expansionBase,expansionPlaces,mergeExpansionBase,placeSurface} from '../../src/expansion'
import {pointInRing} from '../../src/county'
import {places,destinations} from '../../src/map'
import {corridors} from '../../src/streets'
import {rideStreet} from '../../src/rideStreet'
import {rideNorth} from '../../src/rideNorth'
import {rideOld} from '../../src/rideOld'
import {busStops} from '../../src/rideStops'
import {parcels} from '../../src/rideNorthPlan'

// Observe the real builders, including LOD and lazy street filtering. No
// main.ts, test hooks in the app, substitute geometry, or alternate floor.
export async function audit(){
 const [old,base]=await Promise.all(['/west.json','/region.json'].map(url=>fetch(url).then(r=>r.json())))
 const area=mergeExpansionBase(base),src={old,area,corridors}
 const scene=new T.Scene(),walls=new Bounds(),errors=[]
 const check=(ok,...reason)=>{if(!ok)errors.push(reason.join(' '))}
 const pair=({x,z})=>[x,z]
 const near=([x,z],[a,b])=>Math.hypot(x-a,z-b)<.001
 const projected=([x,z,yaw],[u,v])=>pair(new T.Vector3(u,0,v).applyAxisAngle(new T.Vector3(0,1,0),yaw).add(new T.Vector3(x,0,z)))
 const key=([x,z])=>x.toFixed(4)+','+z.toFixed(4)
 const built=new Set(),bridge=new Set()
 let log=built
 const at=Pen.prototype.at,box=Pen.prototype.box
 Pen.prototype.at=function(...args){
  const pen=at.apply(this,args)
  if(log)log.add(key(this.point(0,0)))
  return pen
 }
 Pen.prototype.box=function(...args){
  if(log)log.add(key(this.point(args[0],args[2])))
  return box.apply(this,args)
 }
 await prepareArt()
 const updateCity=city(scene,old,walls)
 clockTower(scene,walls)
 monastery(scene,old,walls)
 const region=regionWorld(scene,walls,base)
 const sections=[rideStreet,rideOld,rideNorth].map(f=>f(old,area,walls,scene))
 busStops(scene,walls)
 letterBox(scene,walls)
 const mailbox=scene.children.at(-1)
 streetLife(scene,old,walls,scooter())
 walls.add(-560.1,-97,.43,.38,-.48,1.73)
 updateCity(0,0)
 for(const update of sections)for(let z=0;z>=-2500;z-=80)update(100,z)
 log=bridge
 sites[3].build(0)
 log=null
 Pen.prototype.at=at
 Pen.prototype.box=box
 const stats=region.streetStats()
 const skipped=new Set(stats.byCorridor.flatMap(c=>c.skippedItems.map(b=>b.id)))
 const buildings=corridors.flatMap(c=>c.buildings.map(b=>[c,b]))
 const accepted=new Set(buildings.map(([,b])=>b.id).filter(id=>!skipped.has(id)))
 const pois=buildPOIs(src,accepted),byId=new Map(pois.map(p=>[p.id,p]))
 check(byId.size===pois.length,'duplicate id')
 check(new Set(pois.map(p=>p.name)).size===pois.length,'duplicate name')
 check(new Set(pois.map(p=>key(pair(p)))).size===pois.length,'duplicate anchor')
 check(new Set(pois.map(p=>key(p.door))).size===pois.length,'duplicate landing')
 check(accepted.size===stats.buildings,'retained count')
 const kind=k=>pois.filter(p=>p.kind===k)
 const indexed=(k,i)=>kind(k).find(p=>p.index===i)
 const rendered=new Set(),facadeHits=new Set()
 const stream=(p)=>{
  region.update(new T.Vector3(p.x,7,p.z),false,false)
  scene.traverse(obj=>{
   for(const b of obj.userData.streetBuildings??[])if(b.observedFacade||b.facadeProfile){
    rendered.add(b.id)
    if(b.id!==p.id)continue
    obj.updateMatrixWorld(true)
    const ray=new T.Raycaster(new T.Vector3(p.x,p.h+50,p.z),new T.Vector3(0,-1,0))
    if(ray.intersectObject(obj,true).some(hit=>hit.point.y>=p.h-.1))facadeHits.add(b.id)
   }
  })
 }
 check(sites.length===4&&kind('site').length===4,'site count')
 sites.forEach((s,i)=>{
  const p=indexed('site',i),root=area.sites[i]
  stream(p)
  const obj=scene.children.find(o=>o.name===s.name+' · 近')
  check(obj&&near(pair(obj.position),root)&&obj.rotation.y===root[2],'site transform',s.name)
  check(p.name===s.name&&near(p.door,projected(root,s.door)),'site door',s.name)
  check(i===3?region.floor(p.x,p.z)===2.6:near(pair(p),root),'site anchor',s.name)
 })
 check(places.length===6&&kind('old').filter(p=>p.index!==undefined).length===6,'old index count')
 places.forEach(([name],i)=>{
  const p=indexed('old',i)
  check(p.name.includes(name)&&near(p.door,destinations[i]),'old index',name)
 })
 for(const p of kind('old')){
  if(p.id==='west:mailbox')check(near(pair(p),pair(mailbox.position)),'mailbox')
  else if(p.id.startsWith('museum:')){
   const i=p.id==='museum:stele'?0:1
   stream(indexed('site',i))
   const model=scene.children.find(o=>o.name===sites[i].name+' · 近')
   // Intersect the actual upright sign, gate lintel or lodge roof.
   const ray=new T.Raycaster(new T.Vector3(p.x,45,p.z),new T.Vector3(0,-1,0))
   check(ray.intersectObject(model,true).some(hit=>hit.point.y>2.5),'museum mesh',p.id)
  }else if(p.id.startsWith('luoyang:')){
   const local=new T.Vector3(p.x-area.sites[3][0],0,p.z-area.sites[3][1]).applyAxisAngle(new T.Vector3(0,1,0),-area.sites[3][2])
   check(bridge.has(key(pair(local))),'bridge mesh',p.id)
  }else if(p.index!==1)check(built.has(key(pair(p))),'old mesh',p.id,key(pair(p)))
 }
 const fronts=old.houses.filter(h=>old.fronts[h[5]-100])
 for(const [x,z,,,,k] of fronts){
  const code=old.fronts[k-100].code
  check(near(pair(byId.get('front:'+code)),[x,z]),'front',code)
 }
 const uses=['clinic','patrol','market','puming','office','vienna','restaurant','spahotel']
 for(const [x,z,,,,,use] of parcels)if(uses.includes(use))check(near(pair(byId.get('ride:'+use)),[x,z]),'north parcel',use)
 check(expansionPlaces.length===43&&kind('place').length===43,'place count')
 for(const [i,place] of expansionPlaces.entries()){
  const p=indexed('place',i)
  stream(p)
  let model
  scene.traverse(o=>{if(o.userData.placeId===place.id)model=o})
  check(model&&model.rotation.y===place.yaw&&near(pair(model.position),pair(place)),'place mesh',place.id)
  if(!model)continue
  const anchor=place.id==='fz-donghu'?model.children.find(o=>o.isGroup):model
  check(anchor&&near(pair(p),pair(anchor.getWorldPosition(new T.Vector3()))),'place anchor',place.id)
  check(p.id===place.id&&p.name===place.name&&near(p.door,projected([place.x,place.z,place.yaw],place.door)),'place index/door',place.id)
 }
 const candidates=buildings.filter(([,b])=>b.observedFacade||b.facadeProfile)
 check(candidates.length===12&&candidates.filter(([,b])=>b.facadeProfile==='fz-tongyuan-night-market').length===7,'special count')
 for(const [street,b] of candidates){
  stream(b)
  const p=byId.get(b.id)
  check(p?.kind==='facade'&&p.streetId===street.id&&near(pair(p),pair(b))&&rendered.has(b.id)&&facadeHits.has(b.id),'facade',b.id,skipped.has(b.id)?'skipped':'')
 }
 check(rendered.size===kind('facade').length,'facade render count',rendered.size,kind('facade').length)
 check(!buildPOIs(src,new Set()).some(p=>p.kind==='facade'),'skipped facade visible')
 const unsafe=[]
 const clear=([x,z])=>{
  const h=region.floor(x,z)
  if(h===null||!Number.isFinite(h)||walls.obstructed(x,z,0,.65))return false
  if(h!==0)for(let i=0;i<8;i++)if(placeSurface(x+.65*Math.cos(i*Math.PI/4),z+.65*Math.sin(i*Math.PI/4))===null)return false
  return true
 }
 function escape([x,z]){
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12
   let h=region.floor(x,z),steps=0
   for(let j=1;j<=10;j++){
    const u=x+Math.cos(a)*j*.25,v=z+Math.sin(a)*j*.25,y=region.floor(u,v)
    if(y===null||Math.abs(h-y)>.54||walls.obstructed(u,v,0,.34))break
    h=y
    steps++
   }
   if(steps===10)return true
  }
  return false
 }
 for(const p of pois){
  check([p.name,p.district,p.town,p.description,p.category].every(Boolean)&&[p.x,p.z,...p.door].every(Number.isFinite),'invalid data',p.id)
  const within=expansionBase.boundaries.filter(b=>b.rings.some(r=>pointInRing(r,p.x,p.z))).map(b=>b.name)
  if(within.length>1)check(within.includes(p.district)&&within.includes(p.town),'district',p.id,within)
  check(escape(p.door),'no walkable exit',p.id)
  if(!clear(p.door)){
   const options=[]
   for(let r=.5;r<=15&&!options.length;r+=.5)for(let k=0;k<12;k++){
    const q=[p.door[0]+r*Math.cos(k*Math.PI/6),p.door[1]+r*Math.sin(k*Math.PI/6)]
    if(clear(q))options.push(q.map(x=>+x.toFixed(3)))
   }
   unsafe.push({name:p.name,door:p.door,options})
  }
 }
 const counts={total:pois.length,sites:kind('site').length,old:places.length,places:kind('place').length,
  facades:kind('facade').length,fronts:fronts.length,ride:pois.filter(p=>p.id.startsWith('ride:')).length,
  temple:pois.filter(p=>p.id.startsWith('kaiyuan:')).length,bridge:pois.filter(p=>p.id.startsWith('luoyang:')).length,
  museumFronts:pois.filter(p=>p.id.startsWith('museum:')).length,mailbox:Number(byId.has('west:mailbox'))}
 check(counts.fronts===31&&counts.ride===21&&counts.temple===2&&counts.bridge===11&&counts.museumFronts===4&&counts.mailbox===1,'legacy inventory')
 return {counts,rendered:rendered.size,facadeHits:facadeHits.size,accepted:accepted.size,errors,unsafe,pois}
}
