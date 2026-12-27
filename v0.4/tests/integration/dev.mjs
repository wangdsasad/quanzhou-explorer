import {createServer} from 'vite'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {checkAlignment,walkApproach,inspectCrossing,crossDistrict} from './alignment.mjs'
import {checkFlight,checkRoute,openMap,legacyMap} from './explorer.mjs'

const offline=process.argv.includes('--offline')
const server=offline?undefined:await createServer({server:{host:'127.0.0.1',port:5196,strictPort:true,hmr:false}})
await server?.listen()
let browser
try{
 browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline,viewport:{width:1366,height:768}})
 p.setDefaultTimeout(12000)
 const errors=[]
 if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request: '+r.url())})
 p.on('pageerror',e=>{errors.push(String(e));console.error(e.stack)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const wait=()=>p.waitForFunction(()=>!!window.quanzhou,null,{timeout:30000})
 const state=()=>p.evaluate(()=>window.quanzhou.state)
 const click=action=>p.locator('#explorer [data-action="'+action+'"]').click()
 const snap=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'tests/integration/'+name+'.jpg',quality:91})}
 const choose=async id=>{
  const name=await p.evaluate(id=>window.quanzhou.pois.find(p=>p.id===id).name,id)
  await p.locator('#explorer input[type="search"]').fill(name)
  await p.locator('#explorer .ex-list button[title="'+name+'"]').first().click()
 }
 const start=Date.now()
 await p.goto(offline?pathToFileURL(resolve('../网上泉州·逐街漫游.html')).href:'http://127.0.0.1:5196/')
 await wait()
 console.log('Ready',Date.now()-start,'ms')
 const inventory=await p.evaluate(()=>{
  const q=window.quanzhou,stats=q.streetRenderStats,points=q.pois
  const count=fn=>points.filter(fn).length
  const styles=Array.from(document.querySelectorAll('style'),s=>s.textContent).join('\n')
  const css=Object.fromEntries(['--paper','--ex-gold','--gf-glass'].map(key=>[key,styles.match(new RegExp(key+'\\s*:','g'))?.length??0]))
  const fronts=count(a=>a.kind==='facade'||a.id.startsWith('front:'))
  return {protocol:location.protocol,css,corridors:q.streetIds.length,requested:stats.requestedBuildings,kept:stats.buildings,skipped:stats.skippedBuildings,
   total:points.length,unique:new Set(points.map(a=>a.id)).size,landmarks:points.length-fronts,fronts,
   kinds:Object.fromEntries(['site','place','old','facade','street'].map(k=>[k,count(a=>a.kind===k)])),
   unwalkable:points.filter(a=>!q.isWalkable(...a.door)).map(a=>a.id),
   clearance:points.filter(a=>{const result=q.probePoint(...a.door);return result.blocked||result.floor===null}).map(a=>a.id)}
 })
 console.log(inventory)
 assert.equal(inventory.kept+inventory.skipped,inventory.requested)
 assert.equal(inventory.unique,inventory.total)
 assert.equal(inventory.kinds.site,4)
 assert.equal(inventory.kinds.place,43)
 if(offline){
  assert.equal(inventory.protocol,'file:')
  assert.deepEqual(Object.values(inventory.css),[1,1,1])
 }
 if(process.argv.includes('--audit'))await checkAlignment(p,{release:offline})
 const initial=await state()
 assert.ok(initial.cycling&&initial.waypoint.kind==='site'&&initial.path.length>25&&initial.navDistance>2000)
 await snap('ride')
 await openMap(p);await snap('ride-map')
 assert.match(await p.locator('#explorer .ex-gps span').innerText(),/闽台缘/)
 await p.keyboard.press('m')
 assert.ok(!(await state()).explorer)
 await checkFlight(p)
 await legacyMap(p,'rideTab')
 await p.locator('#rideCancel').click()
 await p.keyboard.press('e')
 await p.keyboard.press('r')
 console.log('Riding, M, V and legacy ride panel OK')
 await checkRoute(p)
 await p.locator('#map').click()
 await choose('old:3')
 await click('route')
 const route=await state()
 assert.ok(route.navOk&&route.navDistance>500&&route.navDistance<800)
 const blocked=await p.evaluate(()=>{
  const q=window.quanzhou,{path}=q.state
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(u-x,v-z)/.25)
   for(let j=0;j<=n;j++)if(n&&!q.isWalkable(x+(u-x)*j/n,z+(v-z)*j/n))return [i,j]
  }
  return null
 })
 assert.equal(blocked,null,'route should avoid blocked ground')
 await snap('route')
 await p.keyboard.press('Escape')
 await p.keyboard.down('w')
 try{await p.waitForFunction(d=>window.quanzhou.state.navDistance<d-1,route.navDistance)}finally{await p.keyboard.up('w')}
 await snap('hud')
 await p.locator('#clearNav').click()
 assert.ok(!(await state()).waypoint)
 await openMap(p);await choose('old:3');await click('god')
 const over=await state()
 assert.ok(over.god&&!over.explorer&&Math.hypot(over.cam[0]+562,over.cam[2]+109)<140)
 await snap('flight')
 await p.keyboard.press('Enter')
 const landed=await state()
 assert.ok(!landed.god&&Math.hypot(landed.x-over.cam[0],landed.z-over.cam[2])<=90.1)
 const probe=await p.evaluate(({x,z})=>window.quanzhou.probePoint(x,z),landed)
 assert.ok(!probe.blocked&&probe.floor!==null)
 console.log('Navigation, progress, clear and landing OK')
 await openMap(p);await choose('site:1');await click('fly')
 assert.ok((await state()).air)
 const orbit=await state()
 await p.locator('#airGod').click()
 assert.ok((await state()).god)
 await p.keyboard.press('u');assert.ok(!await p.locator('#godFlight').isVisible())
 await p.keyboard.press('u');assert.ok(await p.locator('#godFlight').isVisible())
 await p.locator('#godFlight [data-gf="exit"]').click()
 const returned=await state()
 assert.ok(returned.air&&!returned.god&&Math.hypot(...returned.cam.map((v,i)=>v-orbit.cam[i]))<.05)
 await p.locator('#allPlaces').click()
 assert.ok((await state()).explorer)
 await choose('old:0');await click('walk')
 const walked=await state()
 assert.ok(!walked.air&&!walked.god&&Math.hypot(walked.x,walked.z)<20)
 await openMap(p)
 await p.locator('#explorerMap').click({button:'right',position:{x:830,y:390}})
 const pin=await state()
 assert.equal(pin.waypoint.kind,'street')
 assert.ok(pin.navOk?pin.path.length>=2:pin.navDistance===0&&pin.path.length===0)
 await p.locator('#explorer .ex-gps [data-action="clear"]').click()
 await p.keyboard.press('Escape')
 await p.locator('#menuToggle').click()
 await p.locator('#godView').click()
 assert.ok((await state()).god)
 await p.keyboard.press('Escape')
 assert.ok(!(await state()).god)
 for(const tab of ['atlasTab','cityTab','streetTab']){
  await legacyMap(p,tab)
  await p.keyboard.press('Escape')
 }
 if(process.argv.includes('--audit')){
  await walkApproach(p)
  await inspectCrossing(p)
  await crossDistrict(p,offline)
 }
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>window.quanzhou.spawn())
 await p.locator('#menuToggle').click()
 await p.locator('#fromClock').click()
 await snap('phone')
 await openMap(p);await snap('phone-map')
 await p.keyboard.press('Escape')
 await legacyMap(p,'cityTab')
 await p.keyboard.press('Escape')
 await p.locator('#rideStop').click()
 await checkRoute(p)
 assert.deepEqual(errors,[])
 if(offline)await writeFile('tests/integration/offline.json',JSON.stringify({...inventory,errors,tests:['ride','flight','map','route','walk','legacy','mobile']},null,2))
 console.log('Map actions, old panel links, narrow layout OK')
}finally{await browser?.close();await server?.close()}
