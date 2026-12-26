import {chromium} from 'playwright'
import {access} from 'node:fs/promises'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try {
 const page=await b.newPage({offline:true,viewport:{width:1320,height:910}})
 const errors=[];page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(new URL('建筑对照.html',import.meta.url).href)
 const data=await page.evaluate(async()=>{
  await Promise.all([...document.images].map(im=>{im.loading='eager';return im.decode()}))
  return {urls:[...document.links].filter(a=>a.protocol==='file:'&&!a.hash).map(a=>a.href),buttons:document.querySelectorAll('button').length,headings:[...document.querySelectorAll('h2')].map(h=>[h.id,h.innerText]),tables:document.querySelectorAll('table').length,missing:[...document.links].filter(a=>a.hash&&a.protocol==='file:'&&!document.getElementById(a.hash.slice(1))).map(a=>a.hash)}
 })
 for(const url of data.urls)await access(new URL(url))
 console.log(data.buttons,data.headings,data.tables,data.missing,data.urls.length)
 assert.equal(data.buttons,31);assert.equal(data.tables,6);assert.deepEqual(data.missing,[])
 await page.locator('button[data-id=N08]').click()
 await page.locator('#atlas').evaluate(n=>n.scrollIntoView())
 await page.waitForTimeout(200)
 await page.screenshot({path:'验证/古城/对照页预览.jpg',quality:90})
 await page.setViewportSize({width:390,height:830})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
 assert.equal(await page.locator('button[aria-pressed=true]').innerText(),'N08')
 assert.deepEqual(errors,[])
} finally {await b.close()}

