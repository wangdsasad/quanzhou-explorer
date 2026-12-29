import {touchesShop} from '../foodSites'
import * as T from 'three'
import {Pen,Bounds} from '../geometry'
import {terrainY,relief} from '../terrain/height'
import {drape} from '../terrain/drape'
import {plantingList} from './planting'
import {attachSolids} from './districts'
import {Envelopes} from './towerMesh'
import {neighborhoodMap,sector,layer,type Plot,type Layers} from './neighborhoodMap'
import {plotArt} from './neighborhoodArt'
import {actorLevel} from './actorLod'
import type {StreetContext,worldStreets} from './world'
import {meadow} from './meadow'
import {densityTrial} from './densityTrial'
import type {surfaces} from './surfaces'
import type {Art} from './assets'

type Bucket={x:number,z:number,key:number,rows:Plot[],distance:number}
type Tile={bucket:Bucket,detail:boolean,group:T.Group,solids:Bounds,counts:number[],rejected:number}
function switches(options:Layers,changed:(key:keyof Layers)=>void){
 const menu=document.getElementById('playMenu')
 if(!menu)return
 const panel=document.createElement('details')
 panel.id='neighborhood-layers'
 const title=document.createElement('summary')
 title.textContent='街区布置'
 title.style.cssText='padding:10px;font-size:14px;font-weight:600;cursor:pointer'
 panel.append(title)
 for(const [key,label] of [['surface','地表与巷道'],['infill','推估补建'],['garden','绿化与菜地'],['fixtures','停车与院落设施'],['meadow','草地与林下植被'],['trees','写实树干与树冠']] as const){
  const row=document.createElement('label'),box=document.createElement('input')
  row.style.cssText='display:flex;align-items:center;gap:9px;padding:9px 10px 9px 18px;cursor:pointer;font-size:14px'
  box.type='checkbox';box.checked=options[key];box.dataset.layer=key
  box.style.cssText='width:17px;height:17px;accent-color:#7ccdb0'
  row.append(box,document.createTextNode(label));panel.append(row)
  box.onchange=()=>{options[key]=box.checked;changed(key)}
 }
 menu.append(panel)
}
export function neighborhoods(scene:T.Scene,context:StreetContext,walls:Bounds,look:ReturnType<typeof surfaces>,facade:T.Material,art:Art,roads:ReturnType<typeof worldStreets>['groundRoads'],infillSource?:string){
 const root=new T.Group()
 root.name='百镇 · 街坊与后巷（推估）';scene.add(root)
 const options:Layers={surface:true,infill:true,garden:true,fixtures:true,meadow:true,trees:true}
 const flags=new URLSearchParams(location.search)
 const baseline=flags.has('terrainTest')&&flags.has('densityBaseline')
 const trial=(import.meta.env.VITE_DENSITY_TRIAL==='on'||infillSource)&&!baseline?
  densityTrial(scene,walls,look,facade,art,options,permitted,infillSource):undefined
 const map=neighborhoodMap(scene,options,trial?.extra)
 const vegetation=meadow(scene,context,walls,map,roads)
 const live=new Map<number,Tile>()
 const parked=new Set<T.Mesh>()
 const stats=scene.userData.neighborhoods={active:0,byType:Array<number>(12).fill(0),rejected:0,built:0,released:0,queued:0,options}
 const platforms=new Map<number,{x:number,z:number,r:number}[]>()
 for(const p of context.platforms)for(const [x,z,r] of [[p.x,p.z,p.span*.5+2.2],[...p.door,2.7]]){
  const key=sector(Math.floor(x/64),Math.floor(z/64)),rows=platforms.get(key)??[]
  rows.push({x,z,r});platforms.set(key,rows)
 }
 function permitted(b:Plot,toleranceOverride?:number){
  const {x,z,w,d,a,type}=b
  if(touchesShop(x,z,w,d,a,.52))return false
  if(!context.districtClear(x,z,w+.22,d+.22,a))return false
  const i=Math.floor(x/64),j=Math.floor(z/64),c=Math.cos(a),s=Math.sin(a)
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)
   for(const p of platforms.get(sector(u,v))??[]){
    const dx=p.x-x,dz=p.z-z
    if(Math.abs(dx*c+dz*s)<w/2+p.r&&Math.abs(dz*c-dx*s)<d/2+p.r)return false
   }
  const y=terrainY(x,z),tolerance=toleranceOverride??(type<=2?.49:type===3||type===5||type===11?.19:.62)
  for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
   const px=x+c*w*u-s*d*v,pz=z+s*w*u+c*d*v
   if(Math.abs(terrainY(px,pz)-y)>tolerance||context.floor(px,pz)!==0||walls.obstructed(px,pz,.4,.12))return false
  }
  return true
 }
 function release(t:Tile){
  for(let k=1;k<=11;k++)stats.byType[k]-=t.counts[k]
  stats.rejected-=t.rejected
  attachSolids(walls,t.solids,false)
  root.remove(t.group)
  for(const m of t.group.children)if(m instanceof T.Mesh){
   if(m.userData.sharedCar)parked.delete(m)
   else m.geometry.dispose()
  }
  live.delete(t.bucket.key);stats.released++
 }
 function make(b:Bucket,detail:boolean){
  const shell=new Envelopes(),group=new T.Group(),rigid=new Pen(),flex=new Pen(),solids=new Bounds()
  const trees=plantingList(solids)
  let rejected=0
  const counts=Array<number>(12).fill(0)
  for(const p of b.rows){
   if(!options[layer(p.type)])continue
   if(!permitted(p)){rejected++;continue}
   plotArt(group,p.type<=2?rigid:flex,shell,solids,p,detail,art)
   counts[p.type]++
  }
  const mesh=shell.finish(facade)
  if(mesh)group.add(mesh)
  for(const obj of rigid.finish().children.slice())group.add(obj)
  for(const obj of flex.finish().children.slice()){
   if(relief&&obj instanceof T.Mesh)drape(obj)
   group.add(obj)
  }
  group.name='街坊 '+b.key
  for(const m of group.children)if(m instanceof T.Mesh&&m.userData.sharedCar)parked.add(m)
  look.paint(group)
  if(trees.length)scene.userData.treeBatch(group,trees)
  if(group.children.length||trees.length)root.add(group)
  attachSolids(walls,solids,true)
  live.set(b.key,{bucket:b,detail,group,solids,counts,rejected})
  for(let k=1;k<=11;k++)stats.byType[k]+=counts[k]
  stats.rejected+=rejected;stats.built++
 }
 let lastX=Infinity,lastZ=Infinity,limited=false
 let wanted:Bucket[]=[]
 function clear(){
  for(const tile of live.values())release(tile)
  stats.active=stats.queued=0
  lastX=Infinity;wanted=[]
 }
 switches(options,k=>{if(k!=='meadow'&&k!=='trees'){clear();map.reset()}})
 // Furniture and planting keep their normal ground-level admission.
 // Keep building silhouettes visible above the furniture altitude cutoff.
 function update(active:boolean,eye:T.Vector3,pressure:number,time:number,rain:number,quality=active){
  const {x,z}=eye
  trial?.update(quality,eye,pressure)
  map.update(active,x,z,!!trial?.aerial(eye))
  vegetation(active&&options.meadow,eye,pressure,time,rain)
  if(!active){if(live.size||wanted.length)clear();return}
  const high=pressure>.69||limited&&pressure>.39
  const u=Math.round(x/16),v=Math.round(z/16)
  if(u!==lastX||v!==lastZ||high!==limited){
   lastX=u;lastZ=v;limited=high
   const reach=high?139:174
   const wantedByKey=new Map<number,Bucket>()
   map.visit(u*16,v*16,reach+56,p=>{
    if(p.type===0||p.type>=8&&p.type<=10||!options[layer(p.type)])return
    if(trial&&p.type<=2&&trial.owns(p))return
    const i=Math.floor(p.x/64),j=Math.floor(p.z/64),key=sector(i,j)
    let b=wantedByKey.get(key)
    if(!b){
     const bx=i*64+32,bz=j*64+32,distance=Math.hypot(u*16-bx,v*16-bz)
     if(distance>reach+(live.has(key)?20:0))return
     b={x:bx,z:bz,key,distance,rows:[]};wantedByKey.set(key,b)
    }
    b.rows.push(p)
   })
   for(const t of live.values())if(!wantedByKey.has(t.bucket.key))release(t)
   wanted=[...wantedByKey.values()].sort((a,b)=>a.distance-b.distance)
  }
  const start=performance.now()
  let created=0,pending=0
  for(const b of wanted){
   const t=live.get(b.key),detail=b.distance<(limited?53:77)+(t?.detail?19:0)
   if(t?.detail===detail)continue
   if(created&&(created>=(limited?1:3)||performance.now()-start>1.55)){pending++;continue}
   if(t)release(t)
   make(b,detail);created++
  }
  for(const m of parked)actorLevel(m,art.cars[m.userData.carModel].geometry,m.position.distanceTo(eye),17)
  stats.queued=pending;stats.active=live.size
 }
 return update
}
