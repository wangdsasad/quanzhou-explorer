import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const read=async p=>JSON.parse(await readFile(p,'utf8'))
const root='tests/integration/footage-fix/',base='tests/integration/footage-release/evidence-822088/'
const prior=await read(base+'bindings.json')
const active=await read('tests/footage/16/bindings.json')
const ids=new Map(active.map(b=>[b.id,b]))
const previous=new Map(prior.map(b=>[b.id,b]))
const additions=active.filter(b=>!previous.has(b.id)).map(b=>b.id).sort()
const all=[],groups=[]
for(const group of [11,12,13,14,15]){
 const file='tests/footage/'+group+'/second.json'
 const rows=await read(file)
 groups.push({group,file,total:rows.length,added:rows.filter(r=>r.verdict==='可提取').length})
 for(const row of rows){
  const b=ids.get(row.id)
  assert.ok(!previous.has(row.id),'Previously verified object '+row.id)
  assert.equal(row.verdict,b?'可提取':'缺证',row.id)
  assert.ok(row.reason?.trim(),row.id)
  if(b)assert.equal(row.street,b.streetId,row.id)
  all.push({group,...row,...b?{name:b.name,fields:Object.keys(b.params),frameIds:b.frameIds}:{}})
 }
}
assert.equal(all.length,57)
assert.equal(new Set(all.map(t=>t.id)).size,57)
assert.deepEqual(all.filter(t=>t.fields).map(t=>t.id).sort(),additions)
assert.equal(additions.length,8)
const history=ids.get('fz-r2-b-777a2c14766e7415')
assert.match(history.name,/284号.*2022年东南历史侧面/)
assert.deepEqual(Object.keys(history.params).sort(),['wall','windowHeightRatio'])
for(const param of Object.values(history.params))assert.equal(param.method,'estimate')
const report={total:all.length,added:additions.length,unconfirmed:all.length-additions.length,groups,entries:all}
await writeFile(root+'second-check.json',JSON.stringify(report,null,2))
console.log(report.total,'reviewed,',report.added,'added,',report.unconfirmed,'unconfirmed.')

