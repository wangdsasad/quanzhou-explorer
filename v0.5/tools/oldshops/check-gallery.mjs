// Exercise the actual local entry point without the terrain inspection flag.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {access,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const out=resolve('验收/丰鲤老店取餐')
const browser=await chromium.launch({
 ...(process.env.QZ_BROWSER_PATH?{executablePath:process.env.QZ_BROWSER_PATH}:{channel:process.env.BROWSER||'chrome'}),
 args:['--enable-gpu','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
})
try{
 const p=await browser.newPage({viewport:{width:1430,height:913},offline:true})
 p.setDefaultTimeout(40000)
 const errors=[],assets=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 p.on('response',r=>{if(r.url().includes('/landmarks/'))assets.push(r.url().split('/').pop())})
 await p.goto(pathToFileURL(resolve('../网上泉州·老店取餐.html')).href)
 const hrefs=await p.evaluate(async()=>{
  const imgs=[...document.querySelectorAll('article img')]
  for(const el of imgs)el.loading='eager'
  await Promise.all(imgs.map(i=>i.decode()))
  return [...document.querySelectorAll('.play')].map(a=>a.href)
 })
 assert.equal(new Set(hrefs).size,20)
 for(const href of hrefs)await access(fileURLToPath(href))
 await p.screenshot({path:resolve(out,'老店导览.jpg'),quality:92})
 await p.getByRole('button',{name:'丰泽'}).click()
 assert.equal(await p.locator('article:visible').count(),5)
 await p.locator('input').fill('冻花蟹')
 assert.equal(await p.locator('article:visible').count(),1)
 await p.locator('article:visible button').click()
 const go=p.locator('dialog a')
 assert.ok((await go.getAttribute('href')).endsWith('#shop:qingyouyu'))
 await p.locator('dialog img').evaluate(el=>el.decode())
 await p.keyboard.press('Escape')
 await p.setViewportSize({width:385,height:830})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.setViewportSize({width:1280,height:720})
 await p.locator('article:visible .play').click()
 await p.waitForFunction(()=>window.quanzhou?.foodShop.shop?.lod==='exterior'&&!document.getElementById('loading'),null,{timeout:90000})
 const state=()=>p.evaluate(()=>window.quanzhou.foodShop)
 const start=await state()
 assert.equal(start.shop.id,'qingyouyu')
 assert.ok(!start.shop.inside&&start.shop.depth< -5)
 await p.keyboard.down('w')
 try{
  await p.waitForFunction(()=>window.quanzhou.foodShop.shop?.atCounter)
 }finally{await p.keyboard.up('w')}
 await p.locator('#prompt [data-action=auto]').click()
 await p.waitForFunction(()=>window.quanzhou.foodShop.held)
 const end=await state()
 assert.equal(end.order,'qingyouyu')
 assert.equal(end.shop.onCounter,false)
 assert.deepEqual(errors,[])
 assert.ok(assets.includes('qingyouyu-exterior.js')&&assets.includes('qz-hall-seafood.js'))
 await writeFile(resolve(out,'导览直达.json'),JSON.stringify({offline:true,stores:hrefs.length,start,end,assets,errors},null,2)+'\n')
 console.log('导览检查通过，20 家门店。断网直达庆有余，步行上楼取餐',assets)
}finally{await browser.close()}

