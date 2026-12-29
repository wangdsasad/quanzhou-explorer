// Validate current sector loading, active collision lifetime and pedestrian
// access against the real v0.5 solver. Run in v0.5 after build-infill.py.
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const root=resolve('验收/百镇补密P1.6'),json=async p=>JSON.parse(await readFile(p,'utf8'))
const name=process.argv[2]||'正式'
const file=resolve(name==='正式'?'..':resolve(process.env.QZ_INFILL_STAGE||root,name),'网上泉州·百镇漫游.html')
const plan=await json(resolve(root,'全图核查.json'))
const samples=await json(resolve(root,'优化样区/通行抽查点.json'))
const fallback=new Map()
for(const group of ['lc','fz','jn','js','region5'])for(const c of await json('expansion/'+group+'/corridors.json')){
 const t=c.district+'/'+c.town
 if(c.buildings.length>0&&!fallback.has(t))fallback.set(t,c.points[0])
}
// Index only the 3×3 neighbourhoods actually visited. Sampling every
// metre of every remote road would keep millions of unused JS pairs.
const paths=new Map(),wanted=new Set()
for(const [town,data] of Object.entries(plan.byTown)){
 const [x,z]=data.sample??fallback.get(town)
 const u=Math.floor(x/128),v=Math.floor(z/128)
 for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++)wanted.add(i*65536+j)
}
function add(points,width=0){
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i]
  const i0=Math.floor(Math.min(x,u)/128),i1=Math.floor(Math.max(x,u)/128)
  const j0=Math.floor(Math.min(z,v)/128),j1=Math.floor(Math.max(z,v)/128)
  let near=false
  for(let a=i0;a<=i1&&!near;a++)for(let b=j0;b<=j1;b++)if(wanted.has(a*65536+b)){near=true;break}
  if(!near)continue
  const n=Math.ceil(Math.hypot(x-u,z-v)/1.65),a=Math.atan2(v-z,u-x)
  for(let k=0;k<=n&&n;k++){
   const p=x+(u-x)*k/n,q=z+(v-z)*k/n
   const key=Math.floor(p/128)*65536+Math.floor(q/128)
   if(!wanted.has(key))continue
   if(!paths.has(key))paths.set(key,[])
   const bucket=paths.get(key)
   bucket.push([p,q])
   if(width>1.4)for(const s of [-1,1])bucket.push([p-s*(width/2+.64)*Math.sin(a),q+s*(width/2+.64)*Math.cos(a)])
  }
 }
}
for(const r of (await json('expansion/world/sceneGeometry.json')).roads)add(r.points,r.width)
for(const r of [...await json('src/sceneLinks5.json'),...await json('expansion/world/buildingLinks.json')])if(r.path)add(r.path)
for(const r of await json('src/sceneLinksData.json'))if(r.length>=6)add([[r[1],r[2]],[r[3],r[4]]])
function probes(x,z){
 const rows=[],u=Math.floor(x/128),v=Math.floor(z/128)
 for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++)for(const p of paths.get(i*65536+j)??[]){
  if((p[0]-x)**2+(p[1]-z)**2<=84*84)rows.push(p)
 }
 return rows
}
const output=resolve(root,name+'-全图实测.json')
const report={sha256:createHash('sha256').update(await readFile(file)).digest('hex'),towns:[],sites:[],errors:[],samples:0,diffs:[],solidsTested:0,removed:0}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1024,height:640},offline:true})
 page.on('pageerror',e=>report.errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))report.errors.push(m.text().slice(0,320))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })

 await page.goto(pathToFileURL(file).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:120000})
 const wait=n=>page.evaluate(n=>window.framesFor(n),n)
 const view=async(x,z)=>{
  assert.ok(await page.evaluate(([x,z])=>window.quanzhou.terrain.viewSite(x-4,z-4,14,4),[x,z]))
  await wait(10)
 }
 async function settle(){
  await page.waitForFunction(()=>!window.city().userData.densityTrial.queued&&!window.city().userData.neighborhoods.queued,null,{timeout:20000})
  await wait(3)
 }
 const toggle=async()=>{
  await page.evaluate(()=>document.querySelector('[data-layer="infill"]').click());await wait(3)
 }
 const read=(routes,houses)=>page.evaluate(({routes,houses})=>{
  const q=window.quanzhou
  return {stats:{...window.city().userData.densityTrial},route:routes.map(([x,z])=>+q.isWalkable(x,z)).join(''),
    blocked:houses.map(([x,z])=>+q.wallAt(x,z,.12)),corner:q.isWalkable(-3522,284)}
 },{routes,houses})
 const diff=(s,t)=>Array.from(s,(val,i)=>val===t[i]?-1:i).filter(i=>i>=0)
 async function test(x,z,routes,houses,town,restore){
  await view(x,z);await settle()
  const on=await read(routes,houses)
  await toggle()
  const off=await read(routes,houses)
  assert.equal(off.stats.tiles,0,town+' release')
  const hits=diff(on.route,off.route)
  for(const i of hits)report.diffs.push({town,xy:routes[i],on:on.route[i],off:off.route[i]})
  report.samples+=routes.length
  report.solidsTested+=houses.length
  report.removed+=on.blocked.filter((flag,i)=>flag&&!off.blocked[i]).length
  const row={town,x,z,checks:routes.length,changes:hits.length,probed:houses.length,
   blocked:on.blocked.filter(Boolean).length,disabled:off.blocked.filter(Boolean).length,
   absent:houses.filter((_,i)=>!on.blocked[i]),...on.stats}
  await toggle()
  if(restore){
   await settle()
   const again=await read(routes,houses)
   row.unrestored=diff(again.blocked,on.blocked)
   row.missed=diff(again.route,on.route)
   if(town==='jinlong')row.corner=on.corner
  }
  return row
 }
 for(const [id,x,z] of [['chidian',-2498.2,3981.1],['xiaozuo',41088.8,-4657.96],['jinlong',-3568,333]]){
  const {routes,houses}=samples[id]
  const row=await test(x,z,routes,houses,id,true)
  report.sites.push(row)
  console.log(id,row.checks,row.changes,row.blocked,row.disabled,row.absent.slice(0,3))
 }
 await writeFile(output,JSON.stringify(report,null,1))
 for(const [town,data] of Object.entries(plan.byTown)){
  const [x,z,bx,bz]=data.sample??fallback.get(town)
  const points=probes(x,z)
  const row=await test(x,z,points,data.sample?[[bx,bz]]:[],town,false)
  report.towns.push(row)
  if(report.towns.length%10===0){
   console.log(report.towns.length,town,report.samples,report.diffs.length)
   await writeFile(output,JSON.stringify(report,null,1))
  }
 }
 await view(-350,20)
 await page.evaluate(()=>window.quanzhou.terrain.viewSite(200,200,590,1))
 await wait(6)
 report.away=(await read([],[])).stats
 assert.equal(report.away.tiles,0)
}finally{
 await writeFile(output,JSON.stringify(report,null,1))
 await browser.close()
}
console.log('towns',report.towns.length,'loaded',report.towns.filter(x=>x.added).length,'probes',report.samples,'diff',report.diffs.length,'removed',report.removed)
assert.deepEqual(report.errors,[])
assert.equal(report.towns.length,100)
assert.equal(report.diffs.length,0)
for(const row of report.sites){
 assert.deepEqual(row.unrestored,[]);assert.deepEqual(row.missed,[])
 assert.equal(row.disabled,0)
 if(row.town==='jinlong')assert.equal(row.corner,true)
}
