// Run from v0.5. Only ship the small dictionary and one code per road.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=file=>JSON.parse(readFileSync(file+'.json','utf8'))
const region=read('public/region').roads,legacy=read('../v0.3/expansion/geo/base').roads
const extra=read('expansion/region5/base').roads,meta=read('expansion/region5/roadMeta')
const access=read('src/roadRouterAccess')
assert.equal(access.start,region.length)
assert.equal(access.end,region.length+legacy.length)
assert.equal(extra.length,meta.length)
const attrs=new Map(read('expansion/geo/street_attributes').map(r=>[r.roadId,r]))
const edges=new Map()
const edge=(a,b)=>a.join(',')+'>'+b.join(',')
function record(points,row){
 for(let i=1;i<points.length;i++){
  const k=edge(points[i-1],points[i])
  if(!edges.has(k))edges.set(k,row)
  else if(edges.get(k)?.wayId!==row.wayId)edges.set(k,null)
 }
}
for(const road of read('expansion/geo/streets')){
 const a=attrs.get(road.roadId)
 if(a?.sourceWayIds?.length===1)record(road.points,{...a,wayId:a.sourceWayIds[0]})
}
// A clipped way may have only a shared junction with another road. Require
// a directed edge and an unambiguous way ID, never a nearest-name match.
const byIndex=new Map()
for(const r of read('expansion/region5/ways')){
 if(r.baseIndex<0||r.baseIndex>=legacy.length)continue
 const points=legacy[r.baseIndex][3]
 const segments=new Set(r.points.slice(1).map((b,i)=>edge(r.points[i],b)))
 if(!points.some((b,i)=>i&&segments.has(edge(points[i-1],b))))continue
 if(!byIndex.has(r.baseIndex))byIndex.set(r.baseIndex,r)
 else if(byIndex.get(r.baseIndex)?.wayId!==r.wayId)byIndex.set(r.baseIndex,null)
}
const elevated=new Set(access.raised)
function old([,,,points],i){
 const candidates=new Map()
 for(let j=1;j<points.length;j++){
  const match=edges.get(edge(points[j-1],points[j]))
  if(match)candidates.set(match.wayId,match)
 }
 const tag=byIndex.has(i)?byIndex.get(i):(candidates.size===1?[...candidates.values()][0]:undefined)
 if(elevated.has(i+region.length))return {...tag,layer:1}
 return tag
}
const tags=legacy.map(old)
for(const [i,r] of meta.entries()){
 assert.equal(r.baseIndex,i+legacy.length)
 assert.equal(r.width,extra[i][0])
 tags.push(r)
}
const table=[],codes=new Map(),bytes=Buffer.alloc(tags.length*2)
for(const [i,r] of tags.entries()){
 const row={
  highway:r?.highway||'',direction:r?.oneway==='yes'?1:r?.oneway==='-1'?-1:0,
  urban:!!r?.town?.endsWith('街道')||!!(r?.name&&r?.town&&/^(primary|secondary|tertiary)$/.test(r.highway)),surface:r?.surface||'',
  separated:!!(r?.bridge||r?.tunnel&&r.tunnel!=='no'||Number(r?.layer)),
  unlit:r?.lit==='no',
  ...(/^(private|no|permit|customers)$/.test(r?.access)?{restricted:true}:{}),
  ...(/^(private|no|permit)$/.test(r?.motorVehicle)?{noMotor:true}:{}),
  ...(/^(no|dismount|private)$/.test(r?.bicycle)?{noBike:true}:{}),
  ...(r?.foot==='no'?{noFoot:true}:{})
 }
 const key=JSON.stringify(row)
 if(!codes.has(key)){codes.set(key,table.length);table.push(row)}
 bytes.writeUInt16LE(codes.get(key),i*2)
}
const result=JSON.stringify({offset:region.length,table,data:bytes.toString('base64')})+'\n'
const file='src/roads/roadIndex.json'
if(process.argv.includes('--check')){
 if(result!==readFileSync(file,'utf8').replaceAll('\r\n','\n'))throw Error('Road attributes changed. Run node tools/build-road-index.mjs')
}else writeFileSync(file,result)
console.log({roads:tags.length+region.length,tagged:tags.filter(t=>t?.highway).length,
 legacyDirections:tags.slice(0,legacy.length).filter(t=>['yes','-1'].includes(t?.oneway)).length,
 profiles:table.length,bytes:Buffer.byteLength(result)})
