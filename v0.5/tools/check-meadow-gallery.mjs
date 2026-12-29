import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const trees=process.argv.includes('--trees')
const root=resolve(trees?'验收/全图树木P1.8':'验收/自然植被P1.7')
const read=async(name)=>JSON.parse(await readFile(resolve(root,name,'机位.json'),'utf8'))
const [before,after]=await Promise.all(['改造前','正式'].map(read))
const errors=[],browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1400,height:930}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',r=>errors.push(r.url()))
 await page.goto(pathToFileURL(resolve(root,'实机对比.html')).href)
 const opts=await page.locator('#choice option').count()
 assert.equal(opts,before.shots.length);assert.equal(opts,after.shots.length)
 const listed=new Set(),largest={direction:0,cam:0}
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
  const a=before.shots.find(s=>s.name===key),b=after.shots.find(s=>s.name===key)
  assert.ok(a&&b,key)
  if(trees){
   assert.ok(!a.god&&!b.god&&b.arbor.active>0&&!b.overstory,key)
   assert.ok(b.arbor.full<=12&&b.arbor.full+b.arbor.medium<=50&&b.arbor.active<=192,key)
  }
  assert.equal(a.rain,b.rain,key+' weather')
  assert.ok(Math.abs(a.hour-b.hour)<.12,key+' light')
  for(const item of ['direction','cam']){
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
 if(trees){
  await page.locator('#both').click()
  for(const [width,height] of [[390,844],[1660,990]]){
   await page.setViewportSize({width,height})
   const a=await page.locator('#old').boundingBox(),b=await page.locator('#fresh').boundingBox()
   assert.ok(width<720?b.y>a.y+a.height-1:b.x>a.x+a.width-1)
  }
  await page.locator('#both').click()
  const grid=await browser.newPage({offline:true,viewport:{width:1920,height:1260}})
  await grid.goto(pathToFileURL(resolve(root,'实机对比.html')).href)
  const base=pathToFileURL(root+'/').href
  await grid.setContent(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><base href="${base}">
   <style>*{box-sizing:border-box}body{margin:0;background:#eef1eb;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px}
   img{width:100%;display:block}figure{margin:0;position:relative}figcaption{position:absolute;top:15px;left:16px;color:white;font:600 23px/1.5 'Microsoft YaHei UI',sans-serif;background:#152b28dc;padding:5px 16px;border-radius:6px}
   figure:nth-child(even) figcaption{background:#135d4de8}</style></head><body>
   ${[['西湖','西湖公园'],['城东枝梢','城东']].map(([name,where])=>['改造前','正式'].map((folder,k)=>
    '<figure><img src="'+folder+'/'+name+'.jpg"><figcaption>'+where+'  ·  '+(k?'改造后':'改造前')+'</figcaption></figure>').join('')).join('')}</body></html>`)
  await grid.evaluate(()=>Promise.all([...document.images].map(p=>p.decode())))
  await grid.locator('body').screenshot({path:resolve(root,'实机前后.jpg'),quality:95})
  await grid.close()
 }
 assert.deepEqual(errors,[])
 const summary={pairs:opts,largest,errors}
 await writeFile(resolve(root,'同机位校验.json'),JSON.stringify(summary,null,1)+'\n')
 console.log(summary)
}finally{await browser.close()}
