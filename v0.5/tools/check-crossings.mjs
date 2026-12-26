import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

const json=async file=>JSON.parse(await readFile(file,'utf8'))
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.0001
export async function checkCrossings({routes,base}={}){
 const originalFile='expansion/world/waterCrossings.json'
 const frozen=await readFile('../v0.4/'+originalFile)
 const baseline=(await json('验收/基线.json')).files[originalFile.replaceAll('/','\\')]
 assert.equal(digest(frozen),baseline,'crossing reference must match the original frozen file')
 const old=JSON.parse(frozen),all=await json(originalFile)
 assert.equal(old.length,32)
 assert.deepEqual(all.slice(0,old.length),old,'old 32 crossings must remain intact and in original order')
 const current=all.slice(old.length)
 assert.equal(new Set(all.map(row=>row.id)).size,all.length,'duplicate crossing IDs')
 const expected=await json('tests/geo/crossings.json')
 const byId=new Map(expected.map(row=>[row.id,row]))
 assert.equal(byId.size,expected.length)
 assert.ok(expected.length>=17,'missing surveyed incremental crossing evidence')
 assert.equal(current.length,expected.length,'approved candidate and actual crossing counts disagree')
 const legacy=await json('expansion/geo/base.json')
 base??=await json('expansion/region5/base.json')
 routes??=await json('expansion/region5/corridors.json')
 const streets=new Map(routes.map(row=>[row.id,row]))
 const roads=legacy.roads.concat(base.roads)
 const cuts=[...await json('expansion/world/waterCuts.json'),...await json('expansion/world/waterCuts5.json')]
 const evidence=new Map((await json('tests/geo/crossingAudit.json')).map(row=>[row.id,row]))
 let parts=0
 for(const span of current){
  const record=byId.get(span.id),audit=evidence.get(span.id)
  assert.ok(record&&audit,span.id+' no source survey')
  for(const key of ['roadId','road','water','kind','nodes','streets','width','wetMeters','points','parts']){
   assert.deepEqual(span[key],record[key],span.id+' changed '+key)
   assert.deepEqual(record[key],audit[key],span.id+' differs from survey '+key)
  }
  assert.ok(/推估/.test(span.basis)&&/未核/.test(span.basis),span.id+' estimated crossing needs an uncertainty label')
  assert.ok(span.parts.length>0&&span.nodes.length>=2&&span.streets.length>0&&span.wetMeters>0,span.id)
  assert.ok(span.streets.every(id=>streets.get(id)?.wayId===span.road),span.id+' unrelated street')
  const road=roads[Number(span.roadId.slice(5))]
  assert.ok(road&&road[0]===span.width&&!road[2],span.id+' source road mismatch')
  assert.equal(span.points.length,span.parts.length+1,span.id+' missing surveyed bend')
  for(const [i,part] of span.parts.entries()){
   const {a,b,index,start,end}=part
   assert.deepEqual(road[3].slice(index,index+2),[a,b],span.id+' source edge mismatch')
   const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
   assert.ok(start>=0&&start<end&&end<=length+.00001)
   const at=d=>[a[0]+d*dx/length,a[1]+d*dz/length]
   assert.ok(near(span.points[i],at(start))&&near(span.points[i+1],at(end)),span.id+' line detached from original survey')
   assert.ok(!cuts.some(row=>row.roadId===span.roadId&&row.parts.some(p=>p.index===index&&Math.min(p.end,end)-Math.max(p.start,start)>.00001)),span.id+' overlaps an active cut')
   parts++
  }
 }
 return {legacy:old.length,added:current.length,total:all.length,addedParts:parts}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log('Surveyed crossings',await checkCrossings())
