import * as T from 'three'
import {Pen,solid,Bounds} from '../geometry'
import {districtFor} from '../districtPlan'
import {plantingList} from './planting'
import {dressTower,surveyPatches,drawPatch,attachSolids,courtMaterial,localDetails} from './districts'
import {footageBuildings,footageForBuilding} from '../../expansion/footage'
import {footprints} from '../../expansion/world/streets'
import {expansionBase} from '../expansion'
import {terrainY,relief} from '../terrain/height'
import {drape} from '../terrain/drape'
import type {StreetBuilding} from '../streets'
import {isApartment} from './shopFinish'
import {tower,face,type Tower} from './towerPlan'
import {towerSurvey,footprintUse} from './towerSurvey'
import {Envelopes,centerKey,legacyTrim,copyBoxes} from './towerMesh'
import {towerMaterial} from './towerMaterial'
import {inKaiyuan,kaiyuan,kaiyuanGL} from './kaiyuanArea'
import {grainAtlas,stoneCourses} from './kaiyuanGrain'
import {kaiyuanReveals} from './kaiyuanFinish'
import {elevations,roofline} from './towerDetails'
import {fitFrontage,frontageDetails} from './xinhuaFrontage'
import {xinhuaStreet} from './xinhuaStreet'
import {residentialDetails,parapet} from './towerLife'
import {surveyCourt,forecourt,overlap,pavingKit,type SiteQuery,type Court} from './forecourt'
import type {surfaces} from './surfaces'
import type {StreetContext} from './world'

type Batch={source:T.Object3D,original:T.Object3D[],replacement:T.Object3D[],tiles:Tile[],
 outlines:number,tagged:number,estimated:number}
type Tile={x:number,z:number,y:number,h:number,buildings:Tower[],courts:Court[],detail?:T.Group,level:number,rank:number,wanted:number,
 panels:number,props:number,solids?:Bounds,planned:boolean}
type Site=(b:Tower)=>SiteQuery

export function architecture(scene:T.Scene,
 context:StreetContext,walls:Bounds,look:ReturnType<typeof surfaces>,sky:T.Texture,
 byId:Map<string,StreetBuilding>,site:Site,special:(x:number,z:number)=>boolean){
 const facade=towerMaterial(sky,look.reflection,look.center)
 const localFacade=kaiyuan?towerMaterial(sky,look.reflection,look.center,true):undefined
 const pavement=pavingKit(),sourceById=new Map(footprints.map(f=>[f.buildingId,f]))
 const aggregate=courtMaterial(pavement)
 if(kaiyuan){
  const apply=aggregate.onBeforeCompile
  aggregate.customProgramCacheKey=()=> 'kaiyuan-court-stone'
  aggregate.onBeforeCompile=(s,r)=>{
   apply.call(aggregate,s,r)
   s.uniforms.kyWear={value:grainAtlas()}
   s.vertexShader='varying vec3 kyCourt;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nkyCourt=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader=kaiyuanGL+stoneCourses+'uniform sampler2D kyWear;varying vec3 kyCourt;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 station=kyRoad(kyCourt.xz);
     float range=length(cameraPosition-kyCourt);
     float coverage=kyEdge(station)*(1.-smoothstep(48.,94.,range));
     if(coverage>.002){
      vec3 wear=texture2D(kyWear,station/5.74).rgb;
      vec3 stone=kyStone(station,range,wear,clamp((diffuseColor.g-.38)*.57,-.21,.12));
      diffuseColor.rgb=mix(diffuseColor.rgb,stone*.82,coverage*.97);
     }`)
  }
 }
 const pilot=import.meta.env.VITE_REAL_WORLD==='on'?xinhuaStreet(scene,walls,look,pavement):undefined
 const districts=scene.userData.districts={plans:0,types:Array<number>(9).fill(0),panels:0,props:0}
 const patches=new WeakMap<Tower,ReturnType<typeof surveyPatches>>()
 const surveyed=new Set<number>()
 const baseIndex=context.area.lots.length-(expansionBase?.lots?.length??0)
 const survey=towerSurvey(context.area.lots,baseIndex)
 for(const row of footageBuildings){
  const match=/^(base|region)-lot:(\d+)$/.exec(row.buildingId)
  if(!match)continue
  const lot=context.area.lots[Number(match[2])+(match[1]==='base'?baseIndex:0)]
  if(lot)surveyed.add(centerKey(lot[0],lot[1]))
 }
 const extras=new T.Group()
 extras.name='百镇 · 楼顶、入口与庭院'
 scene.add(extras)
 const batches=new Map<T.Object3D,Batch>()
 const visible=new Set<Tile>(),pending:Tile[]=[]
 const courtCache=new WeakMap<Tower,Court|null>()
 const stats={cells:0,shells:0,active:0,queued:0,near:0,built:0,released:0,
  templates:survey.templates,outlines:0,tagged:0,estimated:0}
 const direction=new T.Vector3()
 let on=true,limited=false,fixtures=false
 function switchBatch(batch:Batch){
  for(const mesh of batch.original)mesh.visible=!on
  for(const mesh of batch.replacement)mesh.visible=on
 }
 function release(tile:Tile){
  if(!tile.detail)return
  if(tile.solids)attachSolids(walls,tile.solids,false)
  districts.panels-=tile.panels;districts.props-=tile.props
  tile.solids=undefined;tile.panels=tile.props=0
  extras.remove(tile.detail)
  tile.detail.traverse(m=>{if(m instanceof T.Mesh)m.geometry.dispose()})
  tile.detail=undefined;tile.level=0;tile.courts.length=0;visible.delete(tile)
  stats.released++
 }
 function unregister(group:T.Object3D){
  const batch=batches.get(group)
  if(!batch)return
  for(const tile of batch.tiles){
   release(tile);stats.shells-=tile.buildings.length
   for(const b of tile.buildings)if(b.district){districts.plans--;districts.types[b.district.kind]--}
  }
  // county.disposeGeometry owns the attached envelope and legacy meshes.
  stats.outlines-=batch.outlines;stats.tagged-=batch.tagged;stats.estimated-=batch.estimated
  batches.delete(group)
 }
 function register(source:T.Object3D){
  if(!(source instanceof T.Group)||batches.has(source))return
  const synthetic=!!source.userData.isSyntheticInfill
  if(!synthetic&&!Array.isArray(source.userData.streetBuildings))return
  const batch:Batch={source,original:[],replacement:[],tiles:[],outlines:0,tagged:0,estimated:0}
  const env=new Envelopes(),plots:{x:number,z:number,w:number,d:number,h:number}[]=[]
  const rigid=pilot?new Envelopes():undefined
  const ceramic=localFacade?new Envelopes():undefined
  const blocks=new Map<number,Tile>()
  function plot(b:Tower){
   const i=Math.floor(b.x/64),j=Math.floor(b.z/64),id=i*65536+j
   let t=blocks.get(id)
   if(!t){
    t={x:i*64+32,z:j*64+32,y:terrainY(b.x,b.z),h:b.h,buildings:[],courts:[],level:0,rank:0,wanted:0,
     panels:0,props:0,planned:false}
    blocks.set(id,t);batch.tiles.push(t)
   }
   t.h=Math.max(b.h,t.h);t.buildings.push(b)
   if(b.district){districts.plans++;districts.types[b.district.kind]++;t.planned=true}
   stats.shells++
  }
  // The dedicated legacy canvas is used only by rectangular lot boxes.
  // Read each complete +Z/-Z face pair before terrain alignment. All
  // other scene parts, surveyed envelopes and custom landmarks keep their
  // original ownership, floor data and exact collision footprint.
  for(const m of source.children){
   if(!(m instanceof T.Mesh)||Array.isArray(m.material)||!isApartment(m.material))continue
   const {position:p}=m.geometry.attributes,idx=m.geometry.index
   if(!p||!idx||p.count%24||idx.count!==p.count*1.5)continue
   const retained:number[]=[]
   for(let i=0;i<p.count;i+=24){
    const ax=p.getX(i+16),az=p.getZ(i+16),bx=p.getX(i+17),bz=p.getZ(i+17)
    const cx=p.getX(i+20),cz=p.getZ(i+20)
    const x=(ax+cx)*.5,z=(az+cz)*.5,w=Math.hypot(bx-ax,bz-az),d=Math.hypot(cx-bx,cz-bz)
    const h=Math.round((p.getY(i+16)-.005)*1000)/1000
    if(h<4.4||Math.min(w,d)<3||Math.abs(p.getY(i+18)+.125)>.02||
      surveyed.has(centerKey(x,z))||special(x,z)){
     retained.push(i/24*36);continue
    }
    const a=Math.atan2(bz-az,bx-ax)
    const match=synthetic?undefined:survey.plan(x,z,w,d,a,h)
    const b=match?.b??tower(x,z,w,d,a,h)
    if(match?.basis==='synthetic')batch.estimated++
    if(match?.basis==='height'||match?.basis==='levels')batch.tagged++
    if(match?.ring?.length){
     b.outline=match.ring
     env.mapped(b,match.ring);batch.outlines++
    }else if(rigid&&!synthetic&&fitFrontage(b))rigid.volume(b)
    else{
     const d=synthetic?undefined:districtFor('',x,z)
     if(d)dressTower(b,d)
     if(ceramic&&inKaiyuan(b.x,b.z)&&b.district)ceramic.volume(b)
     else env.volume(b)
    }
    plot(b)
    // Retire the *original* cap and bands, even when the new height differs.
    if(h>=15.999||b.outline||b.h!==h)plots.push({x,z,w,d,h})
   }
   if(retained.length===p.count/24)continue
   if(retained.length)batch.replacement.push(copyBoxes(m,retained))
   batch.original.push(m)
  }
  if(plots.length)for(const m of source.children){
   if(!(m instanceof T.Mesh)||m.material!==solid)continue
   const trim=legacyTrim(m,plots)
   if(trim){source.add(trim);batch.original.push(trim);break}
  }
  for(const row of source.userData.geoFootprints??[]){
   const f=sourceById.get(row.buildingId)
   if(!f||f.h<5.9||f.ring.length<3||special(f.x,f.z)||footageForBuilding(f.buildingId))continue
   const {use,floors}=footprintUse(f.buildingId)
   if(/^(roof|shed|garage|garages|carport|ruins|greenhouse|construction)$/.test(use))continue
   const b=tower(f.x,f.z,f.w,f.d,-f.yaw,Math.min(500,f.h),use||String(f.kind??f.building??''),floors,true)
   // Follow the true polygon, including concave corners. Do not put a
   // rectangular roof or apron across a mapped internal courtyard.
   env.footprint(b,f.ring)
  }
  for(const row of source.userData.streetBuildings??[]){
   const b=byId.get(row.id)
   if(!b||row.basis!=='inferred'||row.footprintId||row.observedFacade||row.facadeProfile||
    row.sourceIds?.length||footageForBuilding(row.id)||special(b.x,b.z))continue
   const d=districtFor(b.id,b.x,b.z)
   if(!d&&b.h<8)continue
   const t=tower(b.x,b.z,b.w,b.d,-b.yaw,b.h,b.kind,b.floors,true)
   if(d)dressTower(t,d)
   t.pitched=b.roofType!=='flat'
   if(d&&row.id.startsWith('q5-'))t.frontLevel=b.h/Math.max(1,b.floors)
   // District 5 already has four faces of individually recessed windows.
   // Preserve those and every original storefront, including door access.
   if(!row.id.startsWith('q5-')&&b.h>=12){
    for(const s of [1,2,3])env.wall(t,face(t,s),t.base,b.h-.12,-1,.039)
   }
   if(!t.pitched||d)plot(t)
  }
  const shell=env.finish(facade.mat)
  if(shell)batch.replacement.push(shell)
  const tiled=localFacade&&ceramic?.finish(localFacade.mat)
  if(tiled)batch.replacement.push(tiled)
  const fixed=rigid?.finish(facade.mat)
  if(fixed){fixed.userData.rigidDatum=true;batch.replacement.push(fixed)}
  if(!batch.replacement.length&&!batch.tiles.length)return
  stats.outlines+=batch.outlines;stats.tagged+=batch.tagged;stats.estimated+=batch.estimated
  for(const m of batch.replacement)source.add(m)
  switchBatch(batch);batches.set(source,batch)
 }
 function build(tile:Tile){
  const p=new Pen(),close=tile.wanted===2
  let panels=0,props=0
  const solids=new Bounds(),trees=plantingList(solids)
  const fitted=pilot&&tile.buildings.some(b=>b.frontage)?new Pen():undefined
  const plans:Court[]=[]
  for(const other of visible)if(other!==tile&&Math.abs(other.x-tile.x)<=128&&Math.abs(other.z-tile.z)<=128)
   plans.push(...other.courts)
  const reserved=plans.length
  for(const b of tile.buildings){
   if(b.frontage&&fitted){frontageDetails(fitted,b,close);continue}
   if(b.district?.yards){
    let rows=patches.get(b)
    if(!rows){
     rows=surveyPatches(b,context,walls,site(b));patches.set(b,rows)
    }
    for(const row of rows){
     panels++;props+=drawPatch(p,b,row,aggregate,close,solids,fixtures)
    }
   }
   if(!b.district&&(b.pitched||b.existing&&b.h<8))continue
   const ground=terrainY(b.x,b.z)
   // Large grade changes belong to the terrain foundation system. Avoid
   // projecting additional roof decks or balconies across a cliff.
   let safe=true
   for(let side=0;side<4;side++){
    const edge=face(b,side)
    if(Math.abs(terrainY(edge.x,edge.z)-ground)>.87){safe=false;break}
   }
   if(!safe)continue
   if(close&&localFacade&&inKaiyuan(b.x,b.z))kaiyuanReveals(p,b)
   if(b.district)localDetails(p,b,close)
   if(b.pitched||b.existing&&b.h<8)continue
   if(b.outline)parapet(p,b,b.outline,close)
   else if(b.h>=15.99){
    roofline(p,b,close)
    elevations(p,b,close)
   }
   if(close)residentialDetails(p,b)
   if(b.district||b.h<8||b.existing||!close&&b.h<15.99)continue
   let yard=courtCache.get(b)
   if(yard===undefined){
    const nearby=site(b)
    yard=surveyCourt(b,{roads:nearby.roads,clear:(x,z,pad)=>nearby.clear(x,z,pad)&&
     !walls.obstructed(x,z,.45,pad)&&context.floor(x,z)===0})??null
    courtCache.set(b,yard)
   }
   if(yard&&!plans.some(other=>overlap(other,yard))){
    plans.push(yard);forecourt(p,b,yard,pavement,close)
   }
  }
  const detail=p.finish()
  if(relief)for(const m of detail.children)if(m instanceof T.Mesh)drape(m)
  if(fitted)for(const mesh of fitted.finish().children.slice())detail.add(mesh)
  look.paint(detail)
  if(trees.length)scene.userData.treeBatch(detail,trees)
  release(tile)
  if(props){attachSolids(walls,solids,true);tile.solids=solids}
  tile.panels=panels;tile.props=props
  districts.panels+=panels;districts.props+=props
  tile.courts=plans.slice(reserved)
  tile.level=tile.wanted;tile.detail=detail;extras.add(detail)
  visible.add(tile);stats.built++
 }
 function update(active:boolean,cam:T.PerspectiveCamera,day:number,rain:number,pressure:number,near:boolean){
  pilot?.update(active,cam.position,day,pressure)
  const furnishings=scene.userData.neighborhoods?.options.fixtures??false
  if(fixtures!==furnishings){
   fixtures=furnishings
   for(const tile of visible)if(tile.panels)release(tile)
  }
  if(active!==on){
   on=active;for(const b of batches.values())switchBatch(b)
  }
  facade.state.set(day,rain,pressure,near&&look.reflection.value?1:0)
  if(localFacade)localFacade.state.set(day,rain,pressure,look.reflection.value?look.localProbe.weight:0)
  extras.visible=on
  stats.cells=batches.size
  pending.length=0
  if(!on){
   for(const t of visible)release(t)
   stats.active=stats.near=stats.queued=0
   return
  }
  if(pressure>.67)limited=true
  if(pressure<.38)limited=false
  const eye=cam.position
  cam.getWorldDirection(direction)
  const onAvenue=kaiyuan&&inKaiyuan(eye.x,eye.z)&&eye.y-terrainY(eye.x,eye.z)<48
  const focal=clampScreen(innerHeight)*.5*cam.projectionMatrix.elements[5]
  // Independent of the ground-only street furniture. Use projected height
  // and distance to the building's vertical span, including close fly-bys.
  for(const group of batches.values()){
   const enabled=group.source.visible&&group.source.parent?.visible
   for(const t of group.tiles){
    const dx=t.x-eye.x,dz=t.z-eye.z,dy=t.y-eye.y
    if(!enabled||Math.abs(dx)>318||Math.abs(dz)>318){
     if(t.level)release(t)
     continue
    }
    const horizontal=Math.hypot(dx,dz)
    const range=Math.max(1,Math.hypot(Math.max(0,horizontal-39),Math.max(0,dy,-dy-t.h)))
    const height=t.h*focal/Math.max(10,range)
    const front=dx*direction.x+dz*direction.z+(dy+t.h*.5)*direction.y
    const nearDist=(limited?51:73)+(t.level===2?16:0)
    const midDist=(limited?158:242)+(t.level?32:0)
    // Build the high-detail side of the next bend before it fills the
    // camera. Keep the normal limits on both resident cells and draw range.
    const ahead=onAvenue&&front>horizontal*.68&&horizontal>0&&pressure<.55
    const close=range<nearDist+(ahead?13:0)&&(height>76||range<29)
    const mid=range<midDist&&(height>(t.level?33:43)||t.planned&&range<(limited?98:141))
    if(front<-(72+t.h*.65)||!close&&!mid){
     release(t);continue
    }
    t.wanted=close?2:1
    t.rank=range-.175*front-.056*Math.min(400,height)+(t.level?7:0)
    if(t.level!==t.wanted)pending.push(t)
   }
  }
  pending.sort((a,b)=>a.rank-b.rank)
  const begin=performance.now()
  const maxTiles=limited?23:40
  let made=0
  for(const t of pending){
   if(made>0&&(made>=(onAvenue||limited?1:3)||performance.now()-begin>2.22-1.17*pressure))break
   if(!t.level&&visible.size>=maxTiles){
    let last:Tile|undefined
    for(const other of visible)if(!last||other.rank>last.rank)last=other
    if(!last||last.rank<t.rank+16)continue
    release(last)
   }
   build(t);made++
  }
  while(visible.size>maxTiles){
   let last:Tile|undefined
   for(const t of visible)if(!last||t.rank>last.rank)last=t
   if(!last)break
   release(last)
  }
  let detailed=0
  for(const t of visible)if(t.level===2)detailed++
  stats.active=visible.size;stats.near=detailed;stats.queued=pending.length-made
 }
 return {register,unregister,update,stats,facade:facade.mat}
}
const clampScreen=(px:number)=>Math.min(1440,Math.max(480,px))
