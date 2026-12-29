// Verify real launch, foot movement, obstruction probes and high/low streaming
// on the two saved offline files. No debug scene or remote assets.
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {xinhuaPoint} from '../src/infillRoads.ts'
const root=resolve('验收/全图街区P1.5'),browser=await chromium.launch({channel:'chrome'})
const results={errors:[],tests:[]}
const samples=[]
function sample(kind,s,t){
 const {x,z}=xinhuaPoint(s,t)
 samples.push([kind,s,t,x,z])
}
for(let s=0;s<=300;s+=.5)for(const t of [-8.3,0,8.3])sample('road',s,t)
for(let s=100;s<=240;s+=2)for(const t of [-25,-36,-50,-75])sample('park',s,t)
for(const s of [132.65,202])for(let t=8;t<=31;t+=.25)sample('passage',s,t)
for(const [s,end] of [[116,14.45],[150,13.53],[184,14.71],[218,16.15],[252,19.69],[286,18.55]])
 for(let t=8.4;t<=end;t+=.19)sample('door',s,t)
for(const [s,t] of [[116,22],[150,21],[184,22],[218,22],[252,29],[286,24]])sample('existing',s,t)
for(const [s,t] of [[103.42,14.3],[163.2,14],[129.25,23.6],[199.02,25.83],[136.83,15.81],[112.22,12.61]])sample('new',s,t)
const file=version=>pathToFileURL(resolve(root,version==='P1'?'../新华路P1.5/P1':'全图','网上泉州·百镇漫游.html')).href
const page=await browser.newPage({viewport:{width:1440,height:810},offline:true})
page.on('pageerror',e=>results.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))results.errors.push(m.text().slice(0,180))})
page.on('request',r=>{if(/^https?:/.test(r.url()))results.errors.push(r.url())})
await page.addInitScript(()=>{
 const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
 bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
 window.city=()=>scenes.find(s=>s.userData.buildingStream)
 window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
})
const wait=n=>page.evaluate(n=>window.framesFor(n),n)
async function start(url){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:110000})
 await wait(18)
}
const probe=()=>page.evaluate(points=>points.map(([,,,x,z])=>window.quanzhou.isWalkable(x,z)),samples)
const status=()=>page.evaluate(()=>{
 const {x,z,god,ride,draw,tris,cam}=window.quanzhou.state
 const scene=window.city()
 const basis=new Set(),counts=[],addresses=new Set()
 scene.traverseVisible(m=>{
  if(!m.isMesh)return
  if(m.userData.rigidDatum){
   const codes=m.geometry.attributes.qzPlan
   for(let i=0;i<codes.count;i++){basis.add(Math.floor(codes.getX(i)/8));addresses.add(codes.getY(i))}
  }
  if(m.parent?.name?.startsWith('新华路')||m.parent?.parent?.name?.startsWith('新华路'))counts.push([m.material.name,m.geometry.index.count/3])
 })
 return {x,z,god,ride,draw,tris,cam,districts:scene.userData.districts,pilot:scene.userData.xinhua,basis:[...basis],addresses:[...addresses],counts}
})
try{
 let old
 for(const version of ['P1','P1.5']){
  await start(file(version)+'?terrainTest')
  const fly=async(x,z,y,s)=>{await page.evaluate(args=>window.quanzhou.terrain.viewSite(...args),[x,z,y,s]);await wait(28)}
  await fly(-1115.9,-2410.5,49,59)
  const snap=await status(),points=await probe()
  results.tests.push({version,snap})
  if(version==='P1'){old=points;continue}
  const summary={},diff=[]
  samples.forEach(([kind,s,t],i)=>{
   const q=summary[kind]??={n:0,previous:0,current:0,changes:0}
   q.n++;q.previous+=+old[i];q.current+=+points[i]
   if(old[i]!==points[i]){q.changes++;if(kind!=='new')diff.push({kind,s,t})}
  })
  results.summary=summary
  console.log(summary,'diff',diff.slice(0,6),'districts',snap.districts)
  results.diff=diff
  for(let i=0;i<2;i++){
   await fly(0,0,150,100)
   const far=await status()
   assert.ok(!far.pilot.active&&far.pilot.built===far.pilot.released)
   await fly(-1115.9,-2410.5,49,59)
   const back=await status()
   assert.ok(back.pilot.active&&back.pilot.built===back.pilot.released+1)
   assert.deepEqual(await probe(),points)
   results.tests.push({far,back})
  }
  await page.keyboard.press('Backquote');await wait(12)
  const off=await status()
  assert.ok(!off.pilot.active)
  assert.deepEqual(await probe(),old)
  await page.keyboard.press('Backquote');await wait(25)
  assert.deepEqual(await probe(),points)
 }
 await start(file('P1.5'))
 const initial=await status()
 console.log('spawn',initial.x,initial.z,initial.ride,initial.god,initial.pilot)
 await page.screenshot({path:resolve(root,'试玩入口.jpg'),quality:93})
 await page.keyboard.down('w');await wait(86);await page.keyboard.up('w')
 const walked=await status()
 const travelled=Math.hypot(walked.x-initial.x,walked.z-initial.z)
 await page.keyboard.press('v');await wait(16)
 const flying=await status()
 await page.keyboard.press('Enter');await wait(18)
 const landed=await status()
 results.launch={initial,walked,travelled,flying,landed}
 console.log('movement',travelled,'flight',flying.god,'land',!landed.god)
 assert.ok(!initial.god&&initial.ride&&!initial.pilot.active&&travelled>1&&flying.god&&!landed.god)
 assert.equal(results.diff.length,0)
 assert.equal(results.summary.new.current,0)
 assert.equal(results.summary.existing.current,0)
 assert.equal(results.tests[1].snap.basis.length,4)
 assert.equal(results.tests[1].snap.addresses.length,8)
 assert.deepEqual(results.errors,[])
}finally{
 await writeFile(resolve(root,'通行与加载.json'),JSON.stringify(results,null,2)+'\n')
 await browser.close()
}