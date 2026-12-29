import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve('验收/全图街区P1.6')
const read=async(name)=>JSON.parse(await readFile(resolve(root,name,'机位.json'),'utf8'))
const [before,after]=await Promise.all(['道路基线','正式'].map(read))
const errors=[],browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1400,height:930}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',r=>errors.push(r.url()))
 await page.goto(pathToFileURL(resolve(root,'实机对比.html')).href)
 const opts=await page.locator('#choice option').count()
 assert.equal(opts,before.shots.length);assert.equal(opts,after.shots.length)
 const listed=new Set(),largest={heading:0,cam:0}
 for(let i=0;i<opts;i++){
  await page.selectOption('#choice',String(i))
  const key=await page.evaluate(async()=>{
   const photos=[...document.images]
   for(const p of photos){
    await p.decode()
    if(p.naturalWidth!==1280||p.naturalHeight!==800)throw Error('invalid dimensions')
   }
   return decodeURIComponent(photos[0].src.split('/').pop()).slice(0,-4)
  })
  listed.add(key)
  const a=before.shots.find(s=>s.key===key),b=after.shots.find(s=>s.key===key)
  assert.ok(a&&b,key)
  for(const item of ['heading','cam']){
   const diff=Math.hypot(...a[item].map((x,j)=>x-b[item][j]))
   largest[item]=Math.max(diff,largest[item])
   assert.ok(diff<(item==='cam'?.03:.002),key+' '+item+' offset '+diff)
  }
 }
 assert.equal(listed.size,opts)
 await page.locator('#next').click()
 assert.equal(await page.locator('#choice').inputValue(),'0')
 await page.locator('[data-cut="0"]').click()
 assert.equal(await page.locator('#frame').getAttribute('aria-valuenow'),'0')
 await page.locator('[data-cut="38"]').click()
 const box=await page.locator('#frame').boundingBox()
 await page.mouse.move(box.x+box.width*.4,box.y+box.height*.5)
 await page.mouse.down();await page.mouse.move(box.x+box.width*.71,box.y+box.height*.5);await page.mouse.up()
 assert.equal(await page.locator('#frame').getAttribute('aria-valuenow'),'71')
 await page.locator('[data-cut="38"]').click()
 for(const [width,height] of [[1400,930],[390,844]]){
  await page.setViewportSize({width,height})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.screenshot({path:resolve(root,'对比页-'+width+'.jpg'),quality:85,fullPage:true})
 }
 assert.deepEqual(errors,[])
 const summary={pairs:opts,largest,errors}
 await writeFile(resolve(root,'同机位校验.json'),JSON.stringify(summary,null,1)+'\n')
 console.log(summary)
}finally{await browser.close()}
