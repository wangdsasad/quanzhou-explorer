import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve('验收/百镇补密P1.6')
const input=async(path)=>JSON.parse(await readFile(resolve(root,path),'utf8'))
const [base,enabled]=await Promise.all(['同源对照','正式'].map(t=>input(t+'/机位.json')))
const results={pairs:[],errors:[]}
for(const r of [base,enabled]){assert.ok(r.shots.length>=12);assert.deepEqual(r.errors,[])}
for(const [i,b] of base.shots.entries()){
 const p=enabled.shots[i],diff=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]))
 for(const k of ['cam','heading','rain','walk','key','fov'])assert.deepEqual(b[k],p[k],b.key+' '+k)
 assert.ok(p.density.added>0)
 assert.equal(p.density.queued,0)

 if(i<12)assert.equal(p.density.mapped,i>=8?1:0)
 assert.equal(b.density,undefined)
 assert.ok(Math.abs(p.hour-b.hour)<.005)
 results.pairs.push({key:b.key,distance:diff(p.cam,b.cam),direction:diff(p.heading,b.heading),fov:b.fov,gameSeconds:Math.abs(p.hour-b.hour)*3600})
}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:940}})
 page.on('pageerror',e=>results.errors.push(e.message))
 page.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED')results.errors.push(r.url())})
 const html=pathToFileURL(resolve(root,'实机对比.html')).href
 await page.goto(html)
 const images=async()=>page.evaluate(async()=>{
  const imgs=Array.from(document.images)
  await Promise.all(imgs.map(img=>img.decode()))
  return imgs.every(img=>img.naturalWidth===1440&&img.naturalHeight===900)
 })
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:width>400?940:844})
  await page.locator('nav button').first().click()
  await page.locator('#choices button').nth(0).click()
  assert.ok(await images())
  const size=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth])
  assert.equal(size[0],size[1])
  await page.screenshot({path:resolve(root,'图集-'+width+'.jpg'),quality:91,fullPage:true})
  const other=page.locator('details.results')
  await other.locator('summary').click()
  assert.ok(await images())
  assert.equal(await other.locator('#more img').count(),16)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await other.locator('summary').click()
  for(let i=0;i<12;i++){
   const key=base.shots[i].key
   assert.ok(await images())
   const tags=await page.evaluate(()=>['#before','#after'].map(q=>decodeURIComponent(document.querySelector(q).src)))
   assert.ok(tags[0].endsWith('同源对照/'+key+'.jpg')&&tags[1].endsWith('正式/'+key+'.jpg'))
   await page.keyboard.press('d')
  }
  const slider=page.locator('#slider'),b=await slider.boundingBox()
  await page.mouse.move(b.x+b.width/2,b.y+b.height*.37)
  await page.mouse.down();await page.mouse.move(b.x+b.width*.75,b.y+b.height*.37,{steps:6});await page.mouse.up()
  assert.ok(Math.abs(Number(await slider.inputValue())-75)<3)
  for(const mode of ['after','before','split']){
   await page.locator('[data-m="'+mode+'"]').click()
   assert.equal(await page.locator('#view').getAttribute('data-mode'),mode)
  }
 }
 await page.setViewportSize({width:1848,height:1820})
 for(const [name,views] of [['步行',['楼后','步行','步行']],['飞行',['飞行','飞行','飞行']],['楼群调整',['飞行','飞行','飞行']]]){
  const original=name==='楼群调整'
  const folders=[original?'../街区补密P1.6/样区':'同源对照','正式']
  const places=['池店','小岞','金龙']
  const rows=places.map((town,i)=>'<section>'+folders.map((v,j)=>'<div><img src="'+v+'/'+town+'-'+views[i]+'.jpg"><span>'+['池店镇','小岞镇','金龙街道'][i]+'　'+(original?(j?'本轮全图版':'原样区'):(j?'改造后':'改造前'))+'</span></div>').join('')+'</section>').join('')
  const doc='<html><head><meta charset="utf-8"><base href="'+html+'"><style>*{box-sizing:border-box}body{margin:0;background:#f6f6f1;color:#183733;font:600 23px/1.3 Microsoft YaHei,system-ui;padding:18px 18px 5px}header,section{display:flex;justify-content:space-between;align-items:center}header{font-size:32px;padding:4px 2px 20px;letter-spacing:1px}small{color:#5c736c;font-size:20px;font-weight:500}section{margin-bottom:12px;gap:12px}div{flex:1;position:relative;overflow:hidden;border-radius:7px}img{width:100%;display:block}span{position:absolute;top:16px;left:16px;padding:9px 18px;border-radius:5px;background:#223334e8;color:white}div+div span{background:#125649ed}</style></head><body><header>网上泉州　/　'+(original?'楼群调整':name+'视角')+'<small>P1.6　·　三地同机位实机　　'+(original?'左为上次样区，右为本轮全图版':'左为改造前，右为改造后')+'</small></header>'+rows+'</body></html>'
  await page.setContent(doc)
  assert.ok(await images())
  await page.locator('body').screenshot({path:resolve(root,name+'对比.jpg'),quality:94})
 }
 const examples=[
  ['丰泽区','北峰街道','住宅楼分组错开，楼间留出支巷'],
  ['惠安县','黄塘镇','坡地上的短排低楼，院落间距更宽'],
  ['晋江市','内坑镇','大跨度厂房，保留装卸和通行空间'],
  ['惠安县','崇武镇','低层石厝与红瓦坡顶交错']
 ]
 const tiles=examples.map(([area,place,note])=>'<section><img src="正式/'+place+'-俯瞰.jpg" alt="'+place+'"><div><b>'+area+'　'+place+'</b><p>'+note+'</p></div></section>').join('')
 await page.setViewportSize({width:1800,height:1412})
 await page.setContent('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><base href="'+html+'"><style>*{box-sizing:border-box}body{margin:0;padding:30px;background:#f3f4ed;color:#142f29;font:500 24px/1.45 Microsoft YaHei,system-ui}header{display:flex;align-items:baseline;justify-content:space-between;padding:0 2px 23px}header b{font-size:38px}header span,p{color:#51655d}main{display:grid;grid-template-columns:1fr 1fr;gap:20px}section{overflow:hidden;border-radius:9px;background:white}img{width:100%;display:block}section div{padding:16px 22px 17px}div b{font-size:26px}p{margin:5px 0 0;font-size:22px}</style></head><body><header><b>网上泉州　/　四地街区</b><span>百镇漫游　·　P1.6　　正式版飞行实拍</span></header><main>'+tiles+'</main></body></html>')
 assert.ok(await images())
 await page.locator('body').screenshot({path:resolve(root,'镇街差异.jpg'),quality:95})
 assert.deepEqual(results.errors,[])
 console.log('Checked camera pairs, desktop/mobile, controls and overview sheets')
}finally{
 await browser.close()
 await writeFile(resolve(root,'同机位校验.json'),JSON.stringify(results,null,1))
}