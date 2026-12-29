// From v0.5: node tests/flight/buildGeometry.mjs
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {loadScene,outputPath as local,json,changedInputs,fingerprints,preview} from './sceneSource.mjs'
import {bakeLinks,oldSurfaces} from './scenePavement.mjs'
import {traceTowns} from './towns.mjs'
import {joinRoads} from './joinRoads.mjs'
import {museumApproaches} from './museumApproaches.mjs'
import {traceSlabs,checkSpans} from './slabTrace.mjs'

export const round=x=>Math.round(x*1000)/1000
const pt=([x,z])=>[round(x),round(z)]
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const areaOf=r=>Math.abs(r.reduce((a,[x,z],i)=>a+x*r[(i+1)%r.length][1]-z*r[(i+1)%r.length][0],0))/2
const scene=await loadScene()
const {area,merged,data,I,plates,all,extensions,worldPoint}=scene
const buildings=[],roads=[],counts={},pieces={}
const count=(k,n=1)=>counts[k]=(counts[k]??0)+n
function shape(kind,id,ring){
  ring=ring.map(pt)
  if(dist(ring[0],ring.at(-1))<.0001)ring.pop()
  assert.ok(id&&ring.length>=3&&ring.every(p=>p.every(Number.isFinite))&&areaOf(ring)>0,id)
  buildings.push({id,ring});count(kind)
}
function box(kind,id,[x,z,w,d,a],inset=0){
  shape(kind,id,I.boxCorners({x:x+Math.sin(a)*inset/2,z:z-Math.cos(a)*inset/2,w,d:d-inset,a}))
}
function road(kind,id,coords,width,precise=false,fields){
  const points=(precise?coords:coords.map(pt)).filter((p,i,arr)=>!i||dist(p,arr[i-1])>.0001)
  assert.ok(id&&points.every(p=>p.every(Number.isFinite))&&width>0,id)
  if(points.length<2)return
  roads.push({id,points,width:fields?width:round(width),...fields});count(kind)
}
const lotIds=new Map(merged.lots.map((l,i)=>[l,i<area.lots.length?'region-lot:'+i:'base-lot:'+(i-area.lots.length)]))
const sourceRoads=new Map(),inferred=[]
let slabs=0
for(const cell of all){
  for(const lot of cell.lots){
    const id=lotIds.get(lot),cuts=I.trimmedLots.get(lot)
    if(!cuts){box('base',id,lot);continue}
    const rings=cuts.toSorted((a,b)=>areaOf(b)-areaOf(a))
    pieces[id]=rings.length
    rings.forEach(ring=>shape('cut',id,ring))
  }
  for(const b of cell.streetBuildings){
    const exact=I.footprintById.get(b.footprintId)
    if(exact){shape('streetExact',b.id,exact.ring);continue}
    const w=Math.max(2,b.w),d=Math.max(2,b.d)
    if(b.facadeProfile==='js-dongpu-cultural'){
      const r=Math.max(.2,Math.min(2.4,w*.12,d*.24))
      const outline=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2-r]]
      for(let i=1;i<=16;i++)outline.push([w/2-r+r*Math.cos(Math.PI*i/32),d/2-r+r*Math.sin(Math.PI*i/32)])
      outline.push([-w/2,d/2])
      shape('streetCurved',b.id,outline.map(([x,z])=>{
        const p=worldPoint([b.x,b.z,b.yaw],x,0,z);return [p.x,p.z]
      }))
    }else box('streetBox',b.id,[b.x,b.z,w,d,-b.yaw])
  }
  for(const f of cell.footprintBuildings)shape('independent',f.buildingId,f.ring)
  cell.infillLots.forEach(({house},i)=>box('infill',`infill:${cell.i},${cell.j}:${i}`,house))
  for(const slab of cell.rd){
    slabs++
    if(slab.roadId===undefined){
      const [x,z,a,n,w,k]=slab,dx=Math.cos(a)*n/2,dz=Math.sin(a)*n/2
      const p=[x-dx,z-dz],q=[x+dx,z+dz]
      const id=(k===-1?'pavement:':'surface:')+round(x)+','+round(z)
      road('supplement',id,[p,q],w)
    }else{
      const list=sourceRoads.get(slab.roadId)??[]
      list.push(slab);sourceRoads.set(slab.roadId,list)
    }
  }
}
// Reassemble the actual ordered slabs. Never bridge a missing piece or a width
// change with a straight line. Drop only interior split points on straight runs.
for(const [i,list] of sourceRoads){
  const id=i<area.roads.length?'region:'+i:i<merged.roads.length?'base:'+(i-area.roads.length):'approach:'+(i-merged.roads.length)
  const kind=i<merged.roads.length?'ground':'approach'
  traceSlabs(list,(path,width,mode)=>{
    road(kind,id,path,width)
    if(mode>=2)inferred.push(roads.at(-1))
  })
}
sourceRoads.clear()
const crossingRecords=checkSpans(inferred,scene.world.inferredCrossings)
// Verify each omitted, unbridged water interval against its own source road.
// Other mapped roads or bridges crossing the same space cannot stand in for it.
const cuts=await json('expansion/world/waterCuts5.json')
const byCut=new Map(cuts.map(c=>[c.roadId,[]]))
for(const r of roads)byCut.get(r.id)?.push(r.points)
let cutParts=0
for(const c of cuts)for(const {a,b,start,end} of c.parts){
  cutParts++
  const n=dist(a,b),dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n
  for(const line of byCut.get(c.roadId))for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i]
    if(Math.abs((x-a[0])*dz-(z-a[1])*dx)>.001||Math.abs((u-a[0])*dz-(v-a[1])*dx)>.001)continue
    const l=(x-a[0])*dx+(z-a[1])*dz,h=(u-a[0])*dx+(v-a[1])*dz
    assert.ok(Math.min(end,Math.max(l,h))-Math.max(start,Math.min(l,h))<.002,'Paving crosses the water cut on '+c.roadId)
  }
}
// An arcade can be cut into two disjoint bays by a new shop. Treat the
// pieces like trimmed lots, but only when the original survey seed agrees.
const oldBays=new Map()
for(const [seed,h,row] of plates.old){
  const id=row?'front:'+row.front.code:'west-house:'+seed
  const prior=oldBays.get(id)
  if(prior){
    assert.equal(prior.seed,seed,'Unrelated old buildings share '+id)
    const [x,z,w,d,a]=h,[u,v,b,depth,angle]=prior.house
    assert.ok(!pieces[id]&&a===angle&&d===depth&&Math.hypot(x-u,z-v)>(w+b)/2,'Invalid arcade split '+id)
    pieces[id]=2
  }else oldBays.set(id,{seed,house:h})
  if(!row){box('old',id,h,h[5]===2?1.35:0);continue}
  const [x,z,,d,a]=h,wall=scene.innerWall(row)
  box('old',id,[x+Math.cos(a)*wall.x,z+Math.sin(a)*wall.x,wall.width,d,a],row.front.inset)
}
for(const [seed,...h] of plates.arcades)box('arcade','ride-old:'+seed,h)
plates.north.forEach((lot,i)=>box('north','ride-north:'+i,lot))
const old=oldSurfaces(data)
for(const [i,r] of data.roads.entries()){
  const ext=extensions[i-data.roads.length+extensions.length]
  if(ext)road('west','west:'+r.id,r.p,ext.r>=7?2*ext.r-4.5:r.w)
  else for(const path of old.clip(r.p))road('west','west:'+r.id,path,r.w)
}
plates.ride.forEach(([a,b],i)=>road('ride','ride:'+i,[[a.x,a.z],[b.x,b.z]],a.half+b.half))
road('ride','ride:roundabout',Array.from({length:97},(_,i)=>[91.85+26.755*Math.cos(i*Math.PI/48),-1076.4+26.755*Math.sin(i*Math.PI/48)]),14.79)
function site(i,id,line,width){
  road('site','walk:'+id,line.map(([x,z])=>{
    const p=worldPoint(area.sites[i],x,0,z);return [p.x,p.z]
  }),width,i===1)
}
for(const s of [-1,1]){
  site(0,'mintai-'+s,[[0,98.5],[24*s,98.5],[24*s,196]],5)
}
museumApproaches(site)
site(3,'luoyang',[[0,-365.77],[-8.53,-222.41],[-8.98,-214.31],[-12.98,-133.83],[-16.03,98.41],[-15.29,145.2],[-8.97,159.89],[-5.87,197.15],[-5.87*(365.77-273.5)/(365.77-197.15),273.5]],4.5)
site(3,'luoyang',[[-5.87*(365.77-273.5)/(365.77-197.15),273.5],[0,365.77]],7)
road('site','walk:kaiyuan-ns',[[-562,-90],[-562,-190]],17)
road('site','walk:kaiyuan-ew',[[-666.5,-148],[-471.5,-148]],10)
// These two inputs are first read by bakeLinks, after cell generation.
Object.assign(scene.sources,await fingerprints(['src/roadRouterLinks.json','expansion/world/buildingLinks.json']))
const {patches,report,newLinks}=await bakeLinks(scene,roads,buildings,old,road)
const links=report.summary
const interrupted=report.groups.router.filter(r=>r.rejected||r.excluded)
await writeFile(local('tests/flight/rework-audit.json'),JSON.stringify({links,interrupted,unverified:report.unverified},null,1)+'\n')
if(interrupted.length)console.warn('Review before publication',interrupted.map(r=>[r.id,r.examples,r.gaps?.[0],r.excluded]))
const roadJoins=joinRoads(newLinks,scene.world.corridors,roads)
await writeFile(local('tests/flight/road-joins.json'),JSON.stringify(roadJoins,null,1)+'\n')
assert.equal(roadJoins.missing.length,0,'missing physical road for a verified doorway')
const towns=await traceTowns(scene,buildings,newLinks,report)
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
buildings.sort(byId);roads.sort(byId)
const ids=new Set(buildings.map(b=>b.id))
const unexpected=buildings.filter((b,i)=>i&&b.id===buildings[i-1].id&&!pieces[b.id]).map(b=>b.id)
assert.deepEqual(unexpected,[],'unrelated buildings must retain separate ids')
const {buildings:original,ids:legacyIDs}=await json('tests/flight/legacy.json')
const liveIDs=new Set(scene.world.corridors.map(c=>c.id))
assert.deepEqual(legacyIDs.filter(id=>!liveIDs.has(id)),[],'missing original street')
assert.equal(links.legacyLinks,554,'legacy approaches')
assert.equal(links.newLinks,36533,'regional and restored approaches')
assert.equal(links.unverified,0)
assert.equal(links.router.excluded,0,'unrendered approaches')
assert.deepEqual(links.router.rejected,[],'blocked approaches')
const missing=original.filter(id=>!ids.has(id))
const stats={preview,cutParts,crossings:crossingRecords.length,buildings:buildings.length,roads:roads.length,cells:I.cells.size,slabs,
  uniqueBuildings:ids.size,splitBuildings:Object.keys(pieces).length,counts,baseline:original.length,missing,links,
  activeTowns:towns.filter(t=>t.streets>0).length,verifiedTowns:towns.filter(t=>t.sample).length,
  newStreets:towns.reduce((n,t)=>n+t.streets,0),bounds:scene.region.bounds}
console.log(stats)
assert.deepEqual(missing,[],'missing baseline buildings')
assert.deepEqual(await changedInputs(scene.sources),[],'Scene sources changed during export. Re-run buildGeometry.')
await writeFile(local('src/sceneLinksData.json'),JSON.stringify(patches)+'\n')
await writeFile(local('src/sceneLinks5.json'),JSON.stringify(newLinks)+'\n')
await writeFile(local('expansion/world/sceneGeometry.json'),JSON.stringify({buildings,roads})+'\n')
await writeFile(local('tests/flight/link-report.json'),JSON.stringify(report)+'\n')
await writeFile(local('tests/flight/crossing-records.json'),JSON.stringify(crossingRecords,null,1)+'\n')
await writeFile(local('tests/flight/geometry-report.json'),JSON.stringify({...stats,pieces,towns,sources:scene.sources},null,1)+'\n')
