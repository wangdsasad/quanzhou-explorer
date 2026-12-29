import * as T from 'three'
import data from './plots.json'
import {worldBlocks} from './world'
import {Bounds,Pen} from '../../geometry'
import {terrainY} from '../../terrain/height'
import {attachSolids} from '../districts'
import {Envelopes} from '../towerMesh'
import {annexDetail,plotArt} from '../neighborhoodArt'
import {sector,type Plot,type Layers} from '../neighborhoodMap'
import type {surfaces} from '../surfaces'
import type {Art} from '../assets'
import {house,shell,frontage,mapped,type House,type Survey} from './art'

type Detail={x:number,z:number,rows:House[],old:Plot[],group?:T.Group}
type Loaded={scene:T.Group,colliders:Bounds,accepted:House[],rejected:number,legacy:Plot[],restored:number,parts:Detail[]}
export type Cell={x:number,z:number,build:House[],old:Plot[],survey?:Survey,live?:Loaded}
function unpack([type,zone,x,z,w,d,a,seed,floors,row]:number[]):House{
 return {type,zone,x,z,w,d,a,seed,floors,row}
}

// The three tuned corridors and generalised rows share one streaming budget,
// one collision lifetime and one ground/vegetation mask.
export function densityTrial(scene:T.Scene,walls:Bounds,look:ReturnType<typeof surfaces>,facade:T.Material,
 art:Art,layers:Layers,permitted:(row:Plot,limit?:number)=>boolean,source?:string){
 const extra=new Map<number,Plot[]>(),cells=new Map<number,Cell>()
 const known=new Set<number>()
 const key=(p:Plot)=>Math.round(p.x*100)*16777216+Math.round(p.z*100)
 const owns=(p:Plot)=>'floors' in p||known.has(key(p))
 const live=new Map<number,Cell>()
 const group=new T.Group()
 const groves:{x:number,z:number,tree:T.Group}[]=[]
 group.name=source?'百镇 · 楼后街坊（推估）':'池店 · 小岞 · 金龙 | 补密样区'
 scene.add(group)
 const stats=scene.userData.densityTrial={added:0,retained:0,mapped:0,rejected:0,tiles:0,detailed:0,queued:0,built:0,released:0}
 function cell(x:number,z:number){
  const i=Math.floor(x/96),j=Math.floor(z/96),k=sector(i,j)
  if(!cells.has(k))cells.set(k,{x:i*96+48,z:j*96+48,build:[],old:[]})
  return cells.get(k)!
 }
 function add(p:Plot){
  const id=sector(Math.floor(p.x/192),Math.floor(p.z/192))
  if(!extra.has(id))extra.set(id,[])
  extra.get(id)!.push(p)
 }
 for(const site of data){
  const trees=new Pen()
  for(const r of site.plots){
   const p=unpack(r);add(p)
   if(p.type===1){known.add(key(p));cell(p.x,p.z).build.push(p)}
   if(p.type===4||p.type===11){
    const h=p.zone===5?4.3:5.45
    trees.at(p.x,p.z,p.a,terrainY(p.x,p.z))
    trees.cyl(0,h*.38,0,.095,.18,h*.77,0x655537,5)
    for(const k of [-1,0,1])trees.ball(k*.93,h*(k?.77:.93),k*.56,1.68,1.63,1.74,k?0x496539:0x677e45)
   }
  }
  const tree=trees.finish(),[, ,x,z]=site.plots[Math.floor(site.plots.length/2)]
  tree.visible=false;look.paint(tree);group.add(tree);groves.push({x,z,tree})
  for(const r of site.retain){
   const p=unpack(r);known.add(key(p));cell(p.x,p.z).old.push(p)
  }
  if(site.mapped){
   const s=site.mapped as Survey
   cell(s.base[0][0],s.base[0][1]).survey=s
   for(const [x,z,w,d,a] of s.base){
    const p={type:1,zone:1,x,z,w,d,a,seed:1}
    add(p);known.add(key(p))
   }
  }
 }
 const blocks=source?worldBlocks(source,extra,cells):undefined
 function dispose(o:T.Group){
  o.removeFromParent()
  for(const m of o.children)if(m instanceof T.Mesh)m.geometry.dispose()
 }
 function unload(c:Cell){
  const l=c.live!
  attachSolids(walls,l.colliders,false)
  for(const part of l.parts)if(part.group){dispose(part.group);stats.detailed--}
  dispose(l.scene)
  stats.tiles--;stats.released++;stats.added-=l.accepted.length;stats.retained-=l.legacy.length;stats.rejected-=l.rejected;stats.mapped-=l.restored
  c.live=undefined;live.delete(sector(Math.floor(c.x/96),Math.floor(c.z/96)))
 }
 function load(c:Cell){
  const env=new Envelopes(),p=new Pen(),root=new T.Group(),colliders=new Bounds(),accepted:House[]=[]
  const legacy:Plot[]=[]
  let rejected=0,restored=0
  for(const b of c.build){
   if(!permitted(b,1.02)){rejected++;continue}
   shell(env,p,house(b),b,colliders);accepted.push(b)
  }
  for(const b of c.old){
   if(!permitted(b)){rejected++;continue}
   plotArt(root,p,env,colliders,b,false,art);legacy.push(b)
  }
  if(c.survey&&c.survey.base.every(([x,z,w,d,a])=>permitted({x,z,w,d,a,type:1,zone:1,seed:1},3.85))){
   mapped(env,p,colliders,c.survey);restored=1
  }else if(c.survey)rejected++
  const wallsMesh=env.finish(facade)
  // Opaque walls establish depth before foliage, crowning pieces and
  // the land shader. Keep the full material on every exposed window.
  if(wallsMesh){wallsMesh.renderOrder=-6;root.add(wallsMesh)}
  for(const mesh of p.finish().children.slice())root.add(mesh)
  look.paint(root);group.add(root)
  attachSolids(walls,colliders,true)
  const parts=new Map<number,Detail>()
  function part(b:Plot){
   const i=Math.floor(b.x/48),j=Math.floor(b.z/48),k=sector(i,j)
   if(!parts.has(k))parts.set(k,{x:i*48+24,z:j*48+24,rows:[],old:[]})
   return parts.get(k)!
  }
  for(const b of accepted)part(b).rows.push(b)
  for(const b of legacy)part(b).old.push(b)
  c.live={scene:root,colliders,accepted,rejected,legacy,restored,parts:[...parts.values()]}
  live.set(sector(Math.floor(c.x/96),Math.floor(c.z/96)),c)
  stats.built++;stats.tiles++;stats.added+=accepted.length;stats.retained+=legacy.length;stats.mapped+=restored;stats.rejected+=rejected
 }
 function detail(l:Detail){
  const p=new Pen()
  for(const q of l.rows)frontage(p,q,house(q))
  for(const b of l.old){
   const floors=b.zone===2?3+b.seed%4:2+b.seed%2
   annexDetail(p,b,floors*3.21+.36,floors,terrainY(b.x,b.z))
  }
  l.group=p.finish()
  // The main volume already casts the building shadow. Tiny rails stay in
  // the colour pass, without adding another draw in both shadow cascades.
  for(const m of l.group.children)m.castShadow=false
  look.paint(l.group);group.add(l.group);stats.detailed++
 }
 let lastX=Infinity,lastZ=Infinity,lastY=Infinity,limited=false
 type Job={cell:Cell,rank:number,part?:Detail}
 const jobs:Job[]=[]
 function distance(c:{x:number,z:number},eye:T.Vector3){
  return Math.hypot(c.x-eye.x,c.z-eye.z)
 }
 function scheduleParts(c:Cell,eye:T.Vector3,height:number){
  for(const p of c.live!.parts){
   const r=Math.hypot(p.x-eye.x,p.z-eye.z,Math.max(0,height)*1.43)
   if(p.group){
    if(r>(limited?76:93)){dispose(p.group);p.group=undefined;stats.detailed--}
   }else if(r<(limited?55:71))jobs.push({cell:c,rank:r+34,part:p})
  }
 }
 // Rebuild the queue only on a spatial or pressure transition. The front
 // of the queue prioritises the player's collision cell, then nearby walls.
 function update(on:boolean,eye:T.Vector3,pressure:number){
  const height=eye.y-terrainY(eye.x,eye.z)
  const high=pressure>.71||limited&&pressure>.39
  const active=on&&layers.infill&&height<490
  for(const g of groves)g.tree.visible=active&&layers.garden&&height>=48&&distance(g,eye)<610
  if(!active){
   if(stats.tiles)for(const c of live.values())unload(c)
   lastX=Infinity;stats.queued=jobs.length=0;return
  }
  const u=Math.round(eye.x/12),v=Math.round(eye.z/12),h=Math.round(height/6)
  if(u!==lastX||v!==lastZ||lastY!==h||high!==limited){
   lastX=u;lastZ=v;lastY=h;limited=high;jobs.length=0
   const radius=height>45?585:330
   for(const c of live.values()){
    if(distance(c,eye)>radius+55){unload(c);continue}
    scheduleParts(c,eye,height)
   }
   for(let i=Math.floor((eye.x-radius)/96);i<=Math.floor((eye.x+radius)/96);i++)
    for(let j=Math.floor((eye.z-radius)/96);j<=Math.floor((eye.z+radius)/96);j++){
     const k=sector(i,j)
     if(live.has(k))continue
     const c=blocks?blocks.tile(i,j):cells.get(k)
     if(!c)continue
     const r=distance(c,eye)
     if(r<=radius)jobs.push({cell:c,rank:r})
    }
   jobs.sort((a,b)=>b.rank-a.rank)
  }
  if(!jobs.length){stats.queued=0;return}
  const t=performance.now()
  for(let n=0;jobs.length&&n<4;n++){
   const {cell:c,part}=jobs.pop()!
   if(part)detail(part)
   else{
    load(c)
    const previous=jobs.length
    scheduleParts(c,eye,height)
    if(previous<jobs.length)jobs.sort((a,b)=>b.rank-a.rank)
   }
   if(performance.now()-t>(limited?.72:1.14))break
  }
  stats.queued=jobs.length
 }
 function aerial(eye:T.Vector3){
  if(!stats.tiles)return false
  const h=eye.y-terrainY(eye.x,eye.z)
  return h>=47&&h<320
 }
 return {extra:blocks??extra,owns,update,aerial}
}