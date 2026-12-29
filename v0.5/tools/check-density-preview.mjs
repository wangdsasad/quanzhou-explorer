import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=resolve('验收/街区补密P1.6')
const result={visits:[],screens:[],errors:[]},browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
 page.on('request',r=>{if(/^https?:/.test(r.url()))result.errors.push(r.url())})
 page.on('pageerror',e=>result.errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))result.errors.push(m.text().slice(0,150))})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.densityTrial)
 })
 const t=Date.now()
 await page.goto(pathToFileURL(resolve(root,'样区','网上泉州·百镇漫游.html')).href,{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:120000})
 result.bootMs=Date.now()-t
 const btn=page.locator('#density-trial-switch button')
 await btn.first().waitFor({timeout:6000})
 for(const i of [-1,3,1,3,2,3,0]){
  if(i>=0)await btn.nth(i).click({timeout:5000})
  await page.evaluate(async()=>{for(let i=0;i<55;i++)await new Promise(requestAnimationFrame)})
  const v=await page.evaluate(()=>{
   const q=window.quanzhou,s=q.state
   return {hash:location.hash,site:document.querySelector('#density-trial-switch button[aria-current=true]')?.textContent,
    x:s.x,z:s.z,air:s.god,walkable:q.isWalkable(s.x,s.z),stats:window.city().userData.densityTrial}
  })
  result.visits.push(v)
  console.log(i,v.site,v.air,v.walkable,v.stats.added,v.stats.retained,v.stats.mapped)
  if(i===-1||i===2||v.hash==='#xiaozuo-air')await page.screenshot({path:resolve(root,'入口-'+v.site+'.jpg'),quality:89})
  assert.equal(v.air,i===3)
  assert.ok(v.walkable)
  assert.equal(v.stats.added,({'池店镇':149,'小岞镇':260,'金龙街道':62})[v.site])
  assert.equal(v.stats.rejected,0)
 }
 for(const flying of [false,true]){
  if(flying)await btn.nth(3).click()
  for(const [width,height] of [[1280,800],[960,730],[390,844],[360,800]]){
   await page.setViewportSize({width,height})
   await page.evaluate(async()=>{for(let i=0;i<7;i++)await new Promise(requestAnimationFrame)})
   const overlaps=await page.evaluate(()=>{
    const b=document.querySelector('#density-trial-switch').getBoundingClientRect()
    return [...document.querySelectorAll('#mission, #hud header, #godFlight .gf-actions, #godFlight .gf-instruments')].filter(el=>{
     const r=el.getBoundingClientRect()
     return r.width>0&&r.height>0&&r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top
    }).map(el=>el.id||el.className)
   })
   result.screens.push({flying,width,overlaps})
   if(width===390||width===1280)await page.screenshot({path:resolve(root,'入口-'+width+(flying?'-飞行':'-步行')+'.jpg'),quality:90})
  }
 }
 await btn.first().click()
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(async()=>{for(let i=0;i<38;i++)await new Promise(requestAnimationFrame)})
 await page.screenshot({path:resolve(root,'入口-窄屏.jpg'),quality:90})
 result.toolbar=await page.locator('#density-trial-switch').boundingBox()
 assert.ok(result.toolbar.x>=0&&result.toolbar.width<391)
 assert.deepEqual(result.errors,[])
 assert.ok(result.screens.every(s=>!s.overlaps.length),JSON.stringify(result.screens))
}finally{
 await writeFile(resolve(root,'入口验收.json'),JSON.stringify(result,null,1))
 await browser.close()
}
