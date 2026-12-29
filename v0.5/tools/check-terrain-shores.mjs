import {chromium} from 'playwright'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {terrainStatus} from './terrain-gate.mjs'

// From v0.5, pass --out=<directory> for reports and screenshots.
// Fixed regression points belong to the reviewed v0.5 geometry only.
const web=process.argv.includes('--web')
const out=process.argv.find(arg=>arg.startsWith('--out='))?.slice(6)
assert.ok(out,'Choose an output folder with --out=<directory>')
const refs=resolve('验收/山地地形/七期')
assert.notEqual(resolve(out),refs,'Keep the reference evidence immutable')
const file=resolve(process.env.QZ_TEST_APP||'../网上泉州·百镇漫游.html')
const base=web?'http://127.0.0.1:18891/':pathToFileURL(file).href
if(out)await mkdir(out,{recursive:true})
assert.equal(terrainStatus(),'')
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true})
const errors=[]

try {
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:!web})
 page.setDefaultTimeout(120000)
 page.on('pageerror',error=>errors.push(String(error)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,512))})
 if(web)await page.route(base+'**',route=>{
  const path=new URL(route.request().url()).pathname
  if(!/^\/(assets\/[\w.-]+|region.json|west.json)?$/.test(path))return route.abort()
  return route.fulfill({path:resolve('dist',path==='/'?'index.html':path.slice(1))})
 })
 await page.goto(base+'?terrainTest=1&terrain=1#west',{waitUntil:'commit'})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading'))

 const snap=async (name,x,z,y,offset)=>{
  assert(await page.evaluate(([x,z,y,offset])=>quanzhou.terrain.viewSite(x,z,y,offset),[x,z,y,offset]))
  await page.waitForTimeout(650)
  await page.screenshot({path:join(out,name+'.jpg'),quality:90})
 }

 const ref=JSON.parse(await readFile('src/terrain/height.json','utf8'))
 const targets=JSON.parse(await readFile(join(refs,'现场探针.json'),'utf8'))
 assert.equal(targets.length,103)
 assert.equal(new Set(targets.map(t=>t.id)).size,103)
 const measurements=[]
 const c=ref.campus, key=c.id
 await snap('东海门前',8137.83,5016.78,13,-19)
 await snap('东海全貌',8139,5066,234,166)
 await snap('东海校舍',8139,5051,74,106)
 const campus=await page.evaluate(id=>{
  const q=quanzhou,link=q.getBuildingLink(id),geometry=q.getSceneBuilding(id),t=q.terrain
  const checks=[[8197,5146],[8221,5123],[8140,5067],[8120,5100],[8110,5113],[8138,5017]]
  const [[a,b],[u,v]]=link.path
  const paving=Array.from({length:33},(_,i)=>{
   const x=a+(u-a)*(i+.5)/33,z=b+(v-b)*(i+.5)/33,ground=q.floorAt(x,z)
   const slab=q.inspectGround(x,z).find(s=>s.link&&s.tileLinkIds?.includes(id))
   return {x,z,ground,slab:slab?.y,gap:slab?slab.y-ground:null,blocked:q.wallAt(x,z)}
  })
  return {paving,geometry,link,there:q.inspectPath(link.path,.2),back:q.inspectPath(link.path.slice().reverse(),.2),
   plot:t.plotStats().find(r=>r.ids.includes(id)),waterCells:t.waterCells,source:t.wetCampus,
   tests:checks.map(([x,z])=>({x,z,wall:q.wallAt(x,z),ys:q.inspectGround(x,z).filter(h=>h.flags.waterBody||h.roofCandidate).map(h=>[h.y,h.flags.waterBody,h.roofCandidate])}))}
 },key)
 console.log('campus',campus.geometry?.ring.length,campus.there?.ok,campus.back?.ok,campus.plot?.terrace?.tiers)
 await writeFile(join(out,'校舍实景.json'),JSON.stringify(campus,null,2))
 let last=[1e6,1e6],seen=0
 for(const row of targets){
  const [x,z]=row.pts[1]
  if(Math.hypot(x-last[0],z-last[1])>100||row.id.startsWith('A')){
   assert.ok(await page.evaluate(([x,z])=>quanzhou.terrain.viewSite(x,z,82,54),[x,z]))
   await page.waitForTimeout(390)
   last=[x,z]
  }
  const item=await page.evaluate(row=>{
   const q=quanzhou,t=q.terrain
   const values=row.pts.map(([x,z])=>{
    const surfaces=q.inspectGround(x,z)
    const target=t.waterAt(x,z)-.016
    const wet=surfaces.filter(h=>h.flags.waterBody).sort((a,b)=>Math.abs(a.y-target)-Math.abs(b.y-target))
    const road=surfaces.filter(h=>h.kind==='road'||h.link)
    const y=wet[0]?.y
    return {x,z,at:t.at(x,z),target,y,error:y===undefined?null:Math.abs(y-target),floor:q.floorAt(x,z),road:road.map(t=>t.y).slice(0,5)}
   })
   const [[x0,z0],,[x1,z1]]=row.pts
   const interior=Array.from({length:21},(_,j)=>{
     const x=x0+(x1-x0)*j/20,z=z0+(z1-z0)*j/20,expected=t.waterAt(x,z)-.016
     const hits=q.inspectGround(x,z)
     const near=hits.filter(h=>h.flags.waterBody).sort((a,b)=>b.y-a.y)[0]
     const covers=hits.filter(h=>h.flags.groundCover||h.kind==='grass')
     const above=covers.filter(h=>h.y>expected-.001).map(h=>[h.kind,h.color,h.y-expected])
     return {x,z,expected,greens:covers.length,above,y:near?.y,error:near?Math.abs(near.y-expected):null}
   })
   const ys=interior.map(t=>t.y)
   return {id:row.id,values,gap:Math.abs(values[0].y-values[2].y),interior,spread:Math.max(...ys)-Math.min(...ys),ref:row.after}
  },row)
  measurements.push(item)
  if(['A01','A03','A09','A12','W0611','W1089','W1645','W0027','W0944'].includes(row.id))await page.screenshot({path:join(out,'地形-'+row.id+'.jpg'),quality:88})
  if(++seen%24===0)console.log('measure',seen)
 }
 const pts=measurements.flatMap(r=>r.interior)
 const misses=pts.filter(p=>p.y==null)
 const maxError=Math.max(...pts.map(p=>p.error||0))
 const wetMax=Math.max(...measurements.map(q=>q.gap||0))
 const occluded=pts.filter(p=>p.above.length),understory=pts.filter(p=>p.greens).length
 console.log('covered water and foliage',occluded.length,understory)
 const widest=Math.max(...measurements.map(r=>r.spread))
 console.log('interior',widest)
 console.log('mesh',pts.length,misses.length,maxError,wetMax,'errors',errors.slice(0,1))
 await writeFile(join(out,'实景核验.json'),JSON.stringify({campus,measurements,errors,misses,maxError,wetMax,widest,occluded,understory},null,2))
 assert.equal(pts.length,2163)
 assert.equal(campus.geometry.ring.length,28)
 assert.deepEqual(campus.geometry.ring,c.ring)
 assert.deepEqual(campus.link.path,c.path)
 assert.ok(campus.tests.slice(0,2).every(p=>!p.wall&&p.ys.some(h=>h[1])))
 assert.ok(campus.tests.slice(2,4).every(p=>p.wall))
 assert.equal(campus.source,'way/1570975563')
 assert.ok(campus.there.ok&&campus.back.ok)
 assert.ok(campus.plot?.terrace?.footGap<0)
 console.log('paving',campus.paving.filter(q=>q.slab==null||q.blocked||Math.abs(q.gap)>.08).length)
 assert.ok(campus.paving.every(q=>q.slab!=null&&!q.blocked&&Math.abs(q.gap)<.08))
 assert.equal(misses.length,0)
 assert.equal(occluded.length,0)
 assert.ok(understory>0)
 assert.ok(maxError<.002&&wetMax<1&&widest<1)
 assert.ok(measurements.every(r=>Math.abs(r.gap-r.ref)<.004))
 assert.deepEqual(errors,[])

 const crossings=JSON.parse(await readFile(join(refs,'桥位探针.json'),'utf8'))
 assert.equal(crossings.length,15)
 for(const c of crossings){
  const {x,z}=c
  await page.evaluate(([x,z])=>quanzhou.terrain.viewSite(x,z,72,46),[x,z])
  await page.waitForTimeout(550)
  c.geometry=await page.evaluate(([x,z])=>{
   const q=quanzhou,t=q.terrain
   const all=q.inspectGround(x,z)
   const wet=all.filter(r=>r.flags.waterBody)
   const possible=all.filter(r=>!r.flags.waterBody&&(r.kind==='road'||r.link||r.flags.layerId))
   const y=Math.max(...wet.map(r=>r.y))
   const deck=possible.filter(r=>r.y>y).map(r=>({y:r.y,kind:r.kind,clear:r.y-y,color:r.color,name:r.name,flags:r.flags}))
   const base=t.at(x,z)
   const y0=q.floorAt(x,z)
   return {y,level:t.waterAt(x,z),deck,base,foot:y0,visible:wet.length,alts:deck.length?[]:all.map(h=>[h.y,h.kind,h.name,h.flags.layerId])}
  },[x,z])
  console.log(c.water,c.id,c.geometry.visible,c.geometry.deck.length,c.geometry.deck[0]?.clear)
  if(!c.tag||[1237826743,360002977,198425016].includes(c.id))await page.screenshot({path:join(out,'过水-'+c.id+'.jpg'),quality:90})
 }
 const gameDeck=await page.evaluate(()=>{
  const q=quanzhou,d=q.layers.find(d=>d.id==='network:rw12-608'),points=[]
  for(let i=1;i<d.deck.length;i++){
   const [x,z]=d.deck[i-1],[u,v]=d.deck[i],n=Math.ceil(Math.hypot(u-x,v-z)/.2)
   for(let j=0;j<=n;j++){
    const t=j/n,a=x+(u-x)*t,b=z+(v-z)*t,h=d.heights[i-1]*(1-t)+d.heights[i]*t
    const actual=q.layerFloorAt(a,b,h),clearance=q.terrain.at(a,b)+actual-q.terrain.waterAt(a,b)+.016
    points.push({x:a,z:b,h,actual,clearance})
   }
  }
  return {id:d.id,count:points.length,low:Math.min(...points.filter(p=>p.h>.8).map(p=>p.clearance)),error:Math.max(...points.map(p=>Math.abs((p.actual??-100)-p.h)))}
 })
 console.log(gameDeck,errors)
 await writeFile(join(out,'过水位置.json'),JSON.stringify({crossings,gameDeck,errors},null,2))
 assert.ok(crossings.every(c=>c.geometry.visible&&c.geometry.deck.length))
 assert.ok(Number.isFinite(gameDeck.low)&&gameDeck.low>0&&gameDeck.error<.001)
 assert.deepEqual(errors,[])
 const probes=process.argv.find(v=>v.startsWith('--probes='))?.slice(9)
 if(probes){
  const {inspectSections}=await import('./terrain-section-rays.mjs')
  await inspectSections(page,probes,out)
  assert.deepEqual(errors,[])
 }
} finally {await browser.close()}
