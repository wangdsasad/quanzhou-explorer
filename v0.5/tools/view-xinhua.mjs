import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
const root=resolve('验收/新华路P1.5')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1600,height:960}})
 const problems=[]
 page.on('pageerror',e=>problems.push(e.message))
 page.on('requestfailed',r=>problems.push(r.url()))
 const file=pathToFileURL(resolve(root,'实机对比.html')).href
 await page.goto(file)
 const ready=()=>page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,m=>m.decode()))})
 await ready()
 for(const [id,n] of [['feet',9],['flight',4]]){
  await page.click('#'+id)
  assert.equal(await page.locator('#strip button').count(),n)
  for(let i=0;i<n;i++){
   await page.locator('#strip button').nth(i).click()
   await ready()
   assert.ok(await page.evaluate(()=>['before','after'].every(id=>document.getElementById(id).naturalWidth===1440)))
  }
 }
 await page.click('#swipe')
 await page.locator('#slide').fill('25')
 assert.equal(await page.locator('#stage').evaluate(s=>s.style.getPropertyValue('--split')),'25%')
 await page.setViewportSize({width:390,height:860})
 await page.click('#feet');await page.click('#pair')
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.setViewportSize({width:1600,height:960})
 await page.reload()
 await ready()
 await page.screenshot({path:resolve(root,'对比页预览.jpg'),quality:94,fullPage:true})
 await page.goto('about:blank')
 await page.goto(file+'#sheet')
 await ready()
 await page.locator('#sheet').screenshot({path:resolve(root,'实机总览.jpg'),quality:97})
 assert.deepEqual(problems,[])
 console.log('13 pairs, local images, desktop/mobile UI and divider passed')
}finally{await browser.close()}