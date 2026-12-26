import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const file=resolve(process.cwd(),'../网上泉州·三地漫游.html')
const html=await readFile(file,'utf8')
const west=JSON.parse(await readFile('public/west.json','utf8'))
const region=JSON.parse(await readFile('public/region.json','utf8'))
assert.equal(/<(?:script|img|iframe)[^>]*\ssrc=["']https?:|<link[^>]*href=["']https?:/i.test(html),false,'offline HTML should not request external page resources')
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true,offline:true})
 const page=await context.newPage(),errors=[],http=[]
 page.on('pageerror',error=>errors.push(String(error)))
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
 page.on('request',request=>{if(/^https?:/i.test(request.url()))http.push(request.url())})
 const startupStarted=performance.now()
 await page.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded',timeout:12000})
 try{await page.waitForSelector('#loading',{state:'detached',timeout:Math.max(1,12000-(performance.now()-startupStarted))})}
 catch(error){
  const loading=await page.locator('#loading').textContent().catch(()=>'<loading element not present>')
  throw new Error(`offline startup exceeded 12 seconds. Loading panel says ${loading}. ${String(error)}`)
 }
 const startupMs=Math.round(performance.now()-startupStarted)
 assert.ok(startupMs<=8000,`offline startup took ${startupMs} ms, expected at most 8000 ms`)
 const embedded=await page.evaluate(()=>({west:JSON.parse(document.querySelector('#district').textContent),area:JSON.parse(document.querySelector('#area').textContent)}))
 assert.deepEqual(embedded.west,west,'offline project road data should match public/west.json')
 assert.deepEqual(embedded.area,region,'offline base region should match public/region.json')
 const exported=await page.evaluate(async()=>{
  const combined=await fetch(document.querySelector('#regionLink').href).then(response=>response.json())
  const increment=await fetch(document.querySelector('#incrementLink').href).then(response=>response.json())
  return {attribution:combined.attribution,incrementCredit:increment.credit,incrementRoads:increment.roads?.length??0,incrementWater:increment.water?.length??0,placeCount:combined.places?.length??0}
 })
 assert.ok(exported.attribution.includes('OpenStreetMap')&&exported.incrementCredit.includes('ODbL'),'offline exports should retain OpenStreetMap attribution')
 assert.ok(exported.incrementRoads>0&&exported.incrementWater>0,'offline export should include the v0.3 OSM increment')
 assert.ok(exported.placeCount>=43,'the combined offline export should include the Xunpu pier update and all new place records')
 await page.keyboard.press('m');await page.locator('#cityTab').click()
 await page.locator('#placeSearch').fill('清源山南麓')
 const row=page.locator('#cityGo > div:visible').first()
 assert.ok(await row.count(),'the FZ place should be searchable while offline')
 await row.locator('button').first().click()
 await page.waitForFunction(()=>window.quanzhou.state.air===true)
 assert.equal(await page.locator('#landmarkName').innerText(),'清源山南麓石刻与山门步道')
 await page.screenshot({path:'tests/07-offline-fz-aerial.jpg',quality:94})
 await page.locator('#land').click()
 await page.waitForFunction(()=>window.quanzhou.state.air===false)
 const grounded=await page.evaluate(()=>window.quanzhou.state)
 await page.keyboard.press('g')
 await page.waitForFunction(()=>window.quanzhou.state.air===true)
 const returned=await page.evaluate(()=>window.quanzhou.state)
 assert.ok(Math.hypot(returned.airTarget[0]-grounded.x,returned.airTarget[1]-grounded.z)<.05,'G should return to the same landing coordinates')
 assert.deepEqual(errors,[])
 assert.deepEqual(http,[],'no network request should occur with the offline context')
 const report={file,bytes:Buffer.byteLength(html),startupMs,oldRegionEmbedded:true,expansionExport:exported,fzSearch:true,freeAerial:true,groundedAt:{x:grounded.x,z:grounded.z},gReturnErrorM:Math.hypot(returned.airTarget[0]-grounded.x,returned.airTarget[1]-grounded.z),networkRequests:http,errors}
 await writeFile('tests/offline-smoke.json',JSON.stringify(report,null,2))
 console.log('PASS offline smoke',JSON.stringify(report))
}finally{await browser.close()}
