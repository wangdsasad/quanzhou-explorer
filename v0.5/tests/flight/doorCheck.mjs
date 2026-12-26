// Run after the export. This pass deliberately reads the written files again
// to catch swapped coordinates, wrong street IDs or stale serialized geometry.
import {json,local} from './sceneSource.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const geometry=await json('expansion/world/sceneGeometry.json')
const roads=new Map()
for(const r of geometry.roads){
  if(!roads.has(r.id))roads.set(r.id,[])
  roads.get(r.id).push(r)
}
function roadMargin([x,z],id){
  let margin=-Infinity
  for(const {points,width} of roads.get(id)??[])for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[u,v]=points[i],dx=u-a,dz=v-b
    const t=((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)
    if(t>=0&&t<=1)margin=Math.max(margin,width/2-Math.hypot(x-a-dx*t,z-b-dz*t))
  }
  return margin
}
const rings=new Map(geometry.buildings.filter(b=>b.id.startsWith('q5-')).map(b=>[b.id,b.ring]))
const rows=await json('src/sceneLinks5.json'),paths=new Map(rows.map(r=>[r.id,r]))
const streets=await json('expansion/region5/corridors.json')
const towns=new Map(),errors=[],distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function offset([x,z],points,closed=false){
  let best=Infinity
  for(let i=closed?0:1;i<points.length;i++){
    const [a,b]=points[i?i-1:points.length-1],[u,v]=points[i],dx=u-a,dz=v-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*t,z-b-dz*t))
  }
  return best
}
let buildings=0,onPavement=0,margin=Infinity
for(const street of streets){
  const key=street.district+'/'+street.town
  const stats=towns.get(key)??{town:key,streets:0,buildings:0,verified:0,maxRoadOffset:0,minDoorDistance:Infinity,maxDoorDistance:0}
  towns.set(key,stats)
  stats.streets++
  for(const b of street.buildings){
    buildings++;stats.buildings++
    const id=b.id,ring=rings.get(id),link=paths.get(id)
    const issue=reason=>errors.push({town:key,street:street.id,id,reason})
    if(!ring||!link){issue(!ring?'missing geometry':'missing path');continue}
    if(link.streetId!==street.id||link.roadId!==street.roadId){issue('different road');continue}
    const edge=roadMargin(link.path.at(-1),link.sceneRoadId)
    if(!(edge>=0)){issue('sceneRoadId misses rendered pavement');continue}
    onPavement++;margin=Math.min(margin,edge)
    const path=b.doorPath??b.path??[b.door,b.roadPoint]
    if(path.length!==link.path.length||path.some((p,i)=>distance(p,link.path[i])>.001)){issue('path differs');continue}
    const road=offset(link.path.at(-1),street.points),door=offset(link.path[0],ring,true)
    stats.maxRoadOffset=Math.max(stats.maxRoadOffset,road)
    stats.minDoorDistance=Math.min(stats.minDoorDistance,door)
    stats.maxDoorDistance=Math.max(stats.maxDoorDistance,door)
    if(road>.01){issue('road offset '+road);continue}
    stats.verified++
  }
}
const summary={streets:streets.length,buildings,links:paths.size,towns:towns.size,errors:errors.length,onPavement,margin,
  maxRoadOffset:Math.max(...[...towns.values()].map(t=>t.maxRoadOffset)),
  minDoorDistance:Math.min(...[...towns.values()].map(t=>t.minDoorDistance)),
  maxDoorDistance:Math.max(...[...towns.values()].map(t=>t.maxDoorDistance))}
console.log(summary,errors.slice(0,3))
await writeFile(local('tests/flight/doors.json'),JSON.stringify({summary,towns:[...towns.values()],errors},null,1)+'\n')
assert.equal(rows.length,paths.size)
const restored=await json('tests/rework/doors13.json')
for(const {id,path,roadId} of restored){
  const row=paths.get(id)
  assert.deepEqual(row.path,path)
  assert.equal(row.sceneRoadId,roadId)
  assert.ok(roadMargin(path.at(-1),roadId)>=0)
}
assert.equal(buildings+restored.length,rows.length)
assert.equal(summary.towns,72)
assert.equal(errors.length,0)
