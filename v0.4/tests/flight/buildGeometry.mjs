// From v0.4: node tests/flight/buildGeometry.mjs
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {loadScene,local,changedInputs,fingerprints} from './sceneSource.mjs'
import {bakeLinks,oldSurfaces} from './scenePavement.mjs'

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
function road(kind,id,coords,width){
  const points=coords.map(pt).filter((p,i,arr)=>!i||dist(p,arr[i-1])>.0001)
  assert.ok(id&&points.every(p=>p.every(Number.isFinite))&&width>0,id)
  if(points.length<2)return
  roads.push({id,points,width:round(width)});count(kind)
}
const lotIds=new Map(merged.lots.map((l,i)=>[l,i<area.lots.length?'region-lot:'+i:'base-lot:'+(i-area.lots.length)]))
const sourceRoads=new Map()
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
    const [x,z,a,n,w,k]=slab,dx=Math.cos(a)*n/2,dz=Math.sin(a)*n/2
    const p=[x-dx,z-dz],q=[x+dx,z+dz]
    if(slab.roadId===undefined){
      const id=(k===-1?'pavement:':'surface:')+round(x)+','+round(z)
      road('supplement',id,[p,q],w)
    }else{
      const list=sourceRoads.get(slab.roadId)??[]
      list.push({p,q,w,t:slab.station,mode:slab[6]});sourceRoads.set(slab.roadId,list)
    }
  }
}
// Reassemble the actual ordered slabs. Never bridge a missing piece or a width
// change with a straight line. Drop only interior split points on straight runs.
for(const [i,list] of sourceRoads){
  const id=i<area.roads.length?'region:'+i:i<merged.roads.length?'base:'+(i-area.roads.length):'approach:'+(i-merged.roads.length)
  const kind=i<merged.roads.length?'ground':'approach'
  let path=[],width,mode
  const flush=()=>{if(path.length)road(kind,id,path,width);path=[]}
  for(const {p,q,w,mode:surface} of list.sort((a,b)=>a.t-b.t)){
    if(path.length&&(width!==w||mode!==surface||dist(path.at(-1),p)>.0001))flush()
    width=w;mode=surface
    if(!path.length)path.push(p)
    if(path.length>=2){
      const a=path.at(-2),b=path.at(-1)
      if(Math.abs(dist(a,b)+dist(b,q)-dist(a,q))<1e-10)path.pop()
    }
    path.push(q)
  }
  flush()
}
for(const [seed,h,f] of plates.old)box('old',f?'front:'+f.code:'west-house:'+seed,h,f?.inset??(h[5]===2?1.35:0))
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
  }),width)
}
for(const s of [-1,1]){
  site(0,'mintai-'+s,[[0,98.5],[24*s,98.5],[24*s,196]],5)
  site(1,'quanzhou-'+s,[[s*36.99,71.06],[s*36.99,136]],7.7)
  const curve=t=>[s*(36.99-18*t*t-3.99*t*t*t),136+42*t-21*t*t]
  for(let j=0;j<16;j++)site(1,'quanzhou-'+s,[curve(j/16),curve((j+1)/16)],7.7-1.6*(j+.5)/16)
}
site(1,'quanzhou-return',[[-15,157],[15,157]],6.1)
site(1,'quanzhou-gate',[[-72.75,170.6],[72.75,170.6]],10.4)
site(3,'luoyang',[[0,-365.77],[-8.53,-222.41],[-8.98,-214.31],[-12.98,-133.83],[-16.03,98.41],[-15.29,145.2],[-8.97,159.89],[-5.87,197.15],[-5.87*(365.77-273.5)/(365.77-197.15),273.5]],4.5)
site(3,'luoyang',[[-5.87*(365.77-273.5)/(365.77-197.15),273.5],[0,365.77]],7)
road('site','walk:kaiyuan-ns',[[-562,-90],[-562,-190]],17)
road('site','walk:kaiyuan-ew',[[-666.5,-148],[-471.5,-148]],10)
// These two inputs are first read by bakeLinks, after cell generation.
Object.assign(scene.sources,await fingerprints(['src/roadRouterLinks.json','expansion/world/buildingLinks.json']))
const {patches,report}=await bakeLinks(scene,roads,buildings,old,road)
const links=report.summary
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
buildings.sort(byId);roads.sort(byId)
const ids=new Set(buildings.map(b=>b.id))
const unexpected=buildings.filter((b,i)=>i&&b.id===buildings[i-1].id&&!pieces[b.id]).map(b=>b.id)
assert.deepEqual(unexpected,[],'unrelated buildings must retain separate ids')
const baseline=await readFile(local('验收/通行返工/基线/未验证通行楼栋.csv'),'utf8')
const original=baseline.trim().split(/\r?\n/).slice(1).map(line=>line.split(',')[1])
const missing=original.filter(id=>!ids.has(id))
const stats={buildings:buildings.length,roads:roads.length,cells:all.length,slabs:all.reduce((n,c)=>n+c.rd.length,0),
  uniqueBuildings:ids.size,splitBuildings:Object.keys(pieces).length,counts,baseline:original.length,missing,links}
console.log(stats)
assert.deepEqual(missing,[],'missing baseline buildings')
assert.deepEqual(await changedInputs(scene.sources),[],'Scene sources changed during export. Re-run buildGeometry.')
await writeFile(local('src/sceneLinksData.json'),JSON.stringify(patches)+'\n')
await writeFile(local('expansion/world/sceneGeometry.json'),JSON.stringify({buildings,roads})+'\n')
await writeFile(local('tests/flight/link-report.json'),JSON.stringify(report)+'\n')
await writeFile(local('tests/flight/geometry-report.json'),JSON.stringify({...stats,pieces,sources:scene.sources},null,1)+'\n')
