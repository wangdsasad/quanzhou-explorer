// Revalidate the shared West Street build against the installed arcade geometry.
// Keep the original survey as a separate control, including the old shopfront.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {arcadePlans,hasPosts} from '../src/arcadePlan.ts'
import survey from '../public/west.json' with {type:'json'}

const {outputFiles:[f]}=await build({entryPoints:['src/foodSites.ts'],bundle:true,format:'esm',write:false})
const {reserveOldShops,foodSites}=await import('data:text/javascript;base64,'+Buffer.from(f.contents).toString('base64'))
const game=resolve('tests/integration/west100-v05.html')
const report={sha256:createHash('sha256').update(await readFile(game)).digest('hex'),errors:[]}
const site=foodSites.find(t=>t.id==='lanshi')
const point=(code,[x,z])=>({code,x,z})
function sets(s){
 const rows=Array.from(arcadePlans(s).values())
 const probes=[],walls=[]
 for(const {house,front,left,right,bays,start,sharedEnd} of rows){
  if(!hasPosts(front))continue
  const [x,z,w,d,a]=house,c=Math.cos(a),sin=Math.sin(a),depth=front.inset/2
  const at=(u,v)=>point(front.code,[x+u*c-(d/2-v)*sin,z+u*sin+(d/2-v)*c])
  const sharedStart=rows.some(r=>r.sharedEnd&&Math.hypot(start[0]-r.end[0],start[1]-r.end[1])<.01)
  const lo=-w/2+depth*left+(sharedStart?0:.33),hi=w/2-depth*right-(sharedEnd?0:.33),n=Math.ceil((hi-lo)/.24)
  for(let j=0;j<=n;j++)probes.push(at(lo+(hi-lo)*j/n,depth))
  for(const bay of bays)walls.push(at(bay.x,front.inset+.25))
 }
 return {probes,walls,pieces:rows.filter(r=>r.front.code==='E04').length}
}
const original=sets(survey)
const actual=structuredClone(survey)
reserveOldShops(actual)
const current=sets(actual)
assert.equal(current.pieces,2)
// Follow the two remaining centre lines, crossing outside the colonnade and
// returning under the arcade on the other side, with a spur to the door.
const path=[]
function line(from,to){
 const n=Math.ceil(Math.hypot(from[0]-to[0],from[1]-to[1])/.12)
 for(let i=0;i<=n;i++)path.push(point('E04',site.at(...from.map((v,j)=>v+(to[j]-v)*i/n))))
}
const pts=current.probes.filter(v=>v.code==='E04').map(p=>[site.u(p.x,p.z),site.d(p.x,p.z)])
const atEachSide=[-1,1].map(s=>pts.reduce((a,b)=>Math.abs(b[0]-s*(site.half+1.7))<Math.abs(a[0]-s*(site.half+1.7))?b:a))
const outside=atEachSide.map(([u])=>[u,-2.5])
line(atEachSide[0],outside[0]);line(...outside);line(outside[1],atEachSide[1]);line([site.entry,-2.5],[site.entry,1])
const browser=await chromium.launch({channel:'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1500,height:844}})
 page.on('pageerror',e=>report.errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,220))})
 await page.goto(pathToFileURL(game).href)
 await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:90000})
 await page.evaluate(()=>window.quanzhou.spawn(1))
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1)))))
 for(const [name,group] of Object.entries({original,current,shop:{probes:path,walls:[]}})){
  report[name]=await page.evaluate(({probes,walls,pieces})=>{
   const q=window.quanzhou
   return {pieces,paths:probes.length,walls:walls.length,blocked:probes.filter(p=>!q.isWalkable(p.x,p.z)),missing:walls.filter(p=>!q.wallAt(p.x,p.z))}
  },group)
  const v=report[name]
  console.log(name,v.paths,v.walls,v.blocked.length,v.missing.length,JSON.stringify(v.blocked.slice(0,2)))
 }
 assert.deepEqual(report.errors,[])
 for(const v of [report.current,report.shop]){
  assert.equal(v.blocked.length,0)
  assert.equal(v.missing.length,0)
 }
}finally{
 await browser.close()
 await writeFile('验收/百镇补密P1.6/西街复核.json',JSON.stringify(report,null,1))
}