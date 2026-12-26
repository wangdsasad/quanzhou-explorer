import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const read=async n=>JSON.parse((await readFile(new URL(n+'.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''))
const groups=process.argv.slice(2).filter(n=>/^1[1-4]$/.test(n))
const ids=new Set((await read('../../../验收/主路返工/基线/remaining')).map(r=>r.id))
const baseline=await read('../../../验收/主路返工/基线/roadRouterLinks'),current=await read('../../../src/roadRouterLinks')
const [east]=await read('donghai')
const links=new Map(baseline.map(r=>[r.id,r.id===east.id?east:r]))
assert.equal(links.size,205)
const layerData=await read('../../../expansion/world/layers5').catch(()=>[])
const layers=new Set(layerData.map(r=>r.id))
for(const r of current.slice(205))links.set(r.id,r)
for(const n of groups){
 const candidate=await read('../links'+n)
 const structures=await read('../layers'+n).catch(e=>{if(e.code!=='ENOENT')throw e;return []})
 assert.equal(candidate.length,new Set(candidate.map(r=>r.id)).size)
 const excluded=[]
 for(const r of candidate){
  assert(r.id.startsWith('network:rw'+n+'-'),r.id)
  assert(r.width>0&&r.points.length>=2&&r.points.every(p=>p.length===2&&p.every(Number.isFinite)),r.id)
  assert(r.streetIds.every(k=>ids.has(k)),r.id)
  assert(r.source.includes('推估')||r.source.includes('估算'),r.id+' disclosure missing')
  if(structures.some(t=>t.id===r.id)||r.separated||r.structureId||layers.has(r.id)){
   if(!layers.has(r.id)){excluded.push(r.id);continue}
   for(const layer of layerData.filter(v=>v.id===r.id))assert.deepEqual(r.points,layer.points,r.id)
   r.separated=true;r.structureId=r.id
  }
  links.set(r.id,r)
 }
 console.log('group',n,'input',candidate.length,'pending layers',excluded)
}
const rows=[...links.values()]
const joined=[...new Set(rows.slice(205).flatMap(r=>r.streetIds))]
console.log(rows.length,'links',joined.length,'of',ids.size,'target ids',rows.filter(r=>r.separated).length,'separated')
if(process.argv.includes('--write')){
 await writeFile(new URL('../../../src/roadRouterLinks.json',import.meta.url),JSON.stringify(rows,null,1)+'\n')
 await writeFile(new URL('pending.json',import.meta.url),JSON.stringify([...ids].filter(id=>!joined.includes(id)),null,1))
}
