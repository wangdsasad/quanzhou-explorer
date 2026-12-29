// 在 v0.5 目录运行 node tools/estimate-clock300.mjs。只读，输出 JSON。
import {existsSync,readFileSync,statSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../',import.meta.url))
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'))
const {roads,buildings}=read('expansion/world/sceneGeometry.json')
const retained=new Set(buildings.map(b=>b.id))
const streets=['fz','lc','jn','js','region5'].flatMap(d=>read('expansion/'+d+'/corridors.json'))
function distance({points}){
 let metres=0
 for(let i=1;i<points.length;i++)metres+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])
 return metres
}
function geometry(records){
 let metres=0,blocks=0
 for(const row of records){
  const d=distance(row)
  assert.ok(Number.isFinite(d))
  metres+=d
  blocks+=Math.ceil(d/30)
 }
 return {records:records.length,metres,blocks}
}
const candidates=streets.flatMap(s=>s.buildings)
const accepted=candidates.filter(b=>retained.has(b.id))
const coverage={
 towns:new Set(streets.map(s=>s.district+'/'+s.town)).size,
 corridors:geometry(streets),typeAndWidth:streets.filter(r=>r.highway&&r.width>0).length,
 surfaceOrSurfaceTag:streets.filter(r=>r.surface||r.surfaceTag).length,
 withRetainedBuildings:streets.filter(s=>s.buildings.some(b=>retained.has(b.id))).length,
 candidates:candidates.length,accepted:accepted.length,byFootprint:accepted.filter(b=>b.basis==='footprint').length,
 byInference:accepted.filter(b=>b.basis==='inferred').length,
 sceneRoads:geometry(roads),sceneBuildings:buildings.length
}
// Keep the original cost comparison reproducible after publishing the
// new renderer at the main game path. Baseline files are local backups.
const pack=name=>{
 const leaf='网上泉州·'+name+'.html'
 const original=resolve(root,'验收/全图写实/基线',leaf)
 if(existsSync(original))return original
 const path=resolve(root,'..',leaf)
 if(name==='百镇漫游'&&statSync(path).size!==58832101)throw Error('缺少全图改造前的百镇原版，无法复算原版增量')
 return path
}
const [base,short,current]=['百镇漫游','东西街100米写实版','东西街300米写实版'].map(n=>statSync(pack(n)).size)
const html=readFileSync(pack('东西街300米写实版'),'utf8')
const art=resolve(root,'src/clockreal/art')
const assets=readdirSync(art).filter(n=>/^[\w-]+\.(bin|glb|jpg|hdr)$/.test(n))
let artBytes=0,encoded=0
for(const n of assets){
 const prefix='id="cr-'+n+'">', i=html.indexOf(prefix)
 assert.ok(i>=0,n)
 const data=readFileSync(resolve(art,n))
 const j=i+prefix.length
 const payload=html.slice(j,html.indexOf('</script>',j))
 assert.equal(payload===data.toString('base64'),true,n+' differs from current release')
 artBytes+=data.length
 encoded+=payload.length
}
const measured={base,short,current,vsBase:current-base,vsShort:current-short,assets:assets.length,artBytes,encoded,otherDelta:current-base-encoded}
// 预算模型按底图稳定顺序引用行号，不重复计入关联街段，不存逐物件模型。
function size(rowBytes,blockBytes,allowance){
 const table=(roads.length+buildings.length)*rowBytes+coverage.sceneRoads.blocks*blockBytes
 const base64Bytes=4*Math.ceil(table/3)
 const total=current+base64Bytes+allowance
 return {rowBytes,blockBytes,allowance,table,base64Bytes,total,vsBase:total-base,vsCurrent:total-current}
}
const scenarios={derived:size(8,0,300000),derivedHigh:size(16,0,1000000),preindexed:size(16,8,1000000)}
console.log(JSON.stringify({coverage,measured,scenarios},null,2))
