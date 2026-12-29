// Dry run for v0.5. No map writes, mesh generation, siting or GPU work.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const out=resolve(process.env.QZ_PERF||'tests/clockreal/perf')
mkdirSync(out,{recursive:true})
const districts=['fz','lc','jn','js','region5']
const t=performance.now()
const streets=districts.flatMap(tag=>JSON.parse(readFileSync('expansion/'+tag+'/corridors.json','utf8')))
const parseMs=performance.now()-t,spans=new Set(),towns=new Set(),buildings={},classes={}
const groups=['through','residential','service','slow','unclassified']
function groupOf(r){
 if(['secondary','primary','tertiary','tertiary_link'].includes(r.highway))return 0
 if(['residential','living_street'].includes(r.highway))return 1
 if(r.highway==='service')return 2
 if(['cycleway','footway','pedestrian','path','steps','track'].includes(r.highway))return 3
 return 4
}
function seed(id){
 let code=0
 for(const c of String(id))code=(Math.imul(31,code)+c.charCodeAt(0))>>>0
 return code
}
// Example 8-byte record per existing ordered corridor: seed, cm width,
// profile and flags. Road shape, buildings and IDs are in the base map.
function parameters(){
 const block=Buffer.alloc(streets.length*8)
 for(const [i,r] of streets.entries()){
  block.writeUInt32LE(seed(r.id),8*i)
  block.writeUInt16LE(Math.round(r.width*100),8*i+4)
  block[8*i+6]=groupOf(r)
  block[8*i+7]=(r.bridge?1:0)|(r.buildings.length?2:0)|(r.surface?4:0)
 }
 return block
}
const packTimes=[]
let block
for(let i=0;i<7;i++){const t=performance.now();block=parameters();packTimes.push(performance.now()-t)}
let metres=0,unique=0,segments=0,withBuildings=0,withSurface=0,knownWidth=0
const bins=new Map()
const start=performance.now()
for(const r of streets){
 const g=groups[groupOf(r)],k=classes[g]??={count:0,m:0,buildings:0}
 k.count++
 towns.add(r.district+'/'+r.town)
 if(r.buildings.length)withBuildings++
 if(r.surface)withSurface++
 if(Number.isFinite(r.width)&&r.width>0)knownWidth++
 k.buildings+=r.buildings.length
 for(const b of r.buildings)buildings[b.basis]=(buildings[b.basis]||0)+1
 for(let i=1;i<r.points.length;i++){
  const [x,z]=r.points[i-1],[u,v]=r.points[i],dx=u-x,dz=v-z
  const len=Math.hypot(dx,dz)
  const id=x<u||(x===u&&z<v)?[x,z,u,v].join(','):[u,v,x,z].join(',')
  if(!spans.has(id)){unique+=len;spans.add(id)}
  metres+=len;k.m+=len;segments++
  // Split at real county.ts CELL boundaries. Adjacent carriageways count separately.
  const cuts=[0,1]
  for(const [a,b] of [[x,u],[z,v]]){
   for(let n=(Math.floor(Math.min(a,b)/192)+1)*192;n<Math.max(a,b);n+=192)cuts.push((n-a)/(b-a))
  }
  cuts.sort((a,b)=>a-b)
  for(let j=1;j<cuts.length;j++){
   const m=(cuts[j]+cuts[j-1])*.5,d=len*(cuts[j]-cuts[j-1])
   if(d<=0)continue
   const key=Math.floor((x+dx*m)/192)+','+Math.floor((z+dz*m)/192)
   bins.set(key,(bins.get(key)||0)+d)
  }
 }
}
const tileMs=performance.now()-start
const lengths=[...bins.values()].sort((a,b)=>a-b)
assert.ok(Math.abs(metres-lengths.reduce((s,n)=>s+n,0))<.01)
const percentile=p=>lengths[Math.ceil(p*lengths.length)-1]
const report={districts,towns:towns.size,records:streets.length,segments,metres,undirectedUniqueMetres:unique,
 withBuildings,withSurface,knownWidth,buildings,classes,parseMs,tileMs,packTimes,
 example:{bytes:block.length,gzip:gzipSync(block).length},cells:{size:192,occupied:bins.size,p50:percentile(.5),p95:percentile(.95),max:percentile(1)}}
writeFileSync(resolve(out,'coverage.json'),JSON.stringify(report,null,2)+'\n')
console.log(report)
