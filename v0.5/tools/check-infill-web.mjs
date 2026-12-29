import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const dir='验收/百镇补密P1.6/'
const server=await preview({configFile:false,preview:{port:0,host:'127.0.0.1',open:false},build:{outDir:'dist'}})
const browser=await chromium.launch({channel:'chrome'})
const report={errors:[],layers:[],views:[]}
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 page.on('pageerror',e=>report.errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))report.errors.push(m.text().slice(0,240))})
 page.on('response',r=>{if(r.status()>=400)report.errors.push([r.status(),r.url()])})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
 })
 await page.goto(server.resolvedUrls.local[0]+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading'),null,{timeout:120000})
 const controls=page.locator('#neighborhood-layers')
 await page.locator('#openPlay').click()
 await controls.locator('summary').click()
 report.layers=await controls.locator('label').allTextContents()
 assert.ok(report.layers.includes('推估补建')&&report.layers.includes('草地与林下植被'))
 for(const [width,height] of [[1280,800],[390,844]]){
  await page.setViewportSize({width,height})
  const infill=controls.locator('input[data-layer="infill"]')
  await infill.uncheck();assert.ok(!await infill.isChecked())
  await infill.check();assert.ok(await infill.isChecked())
  const box=await infill.boundingBox()
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height)
  await page.screenshot({path:dir+'玩法-'+width+'.jpg',quality:87})
  report.views.push({width,height,box})
 }
 await page.keyboard.press('Escape')
 await page.setViewportSize({width:1280,height:800})
 assert.ok(await page.evaluate(()=>window.quanzhou.terrain.viewSite(-2498.2,3981.1,20,4)))
 await page.evaluate(async()=>{for(let i=0;i<35;i++)await new Promise(requestAnimationFrame)})
 await page.waitForFunction(()=>!window.city().userData.densityTrial?.queued)
 report.site=await page.evaluate(()=>window.city().userData.densityTrial)
 assert.ok(report.site.added>100)
 assert.equal(await page.locator('#density-trial-switch').count(),0)
 report.readerReleased=await page.evaluate(()=>!window.__qzData)
 assert.ok(report.readerReleased)
 assert.deepEqual(report.errors,[])
 console.log(report)
}finally{
 await writeFile(dir+'网页版.json',JSON.stringify(report,null,1)+'\n')
 await browser.close();await server.close()
}
