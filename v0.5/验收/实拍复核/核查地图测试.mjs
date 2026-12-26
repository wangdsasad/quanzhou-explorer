import {chromium} from 'playwright'
import {read,save,dir,file,digest} from './浏览器.mjs'
import {fileURLToPath} from 'node:url'
const b=await chromium.launch({headless:true,channel:'chrome'})
const page=await b.newPage({offline:true,viewport:{width:1440,height:900}}),report={sha:await digest(file),errors:[],counts:[],buildings:0}
const check=(x,msg)=>{if(!x)report.errors.push(msg)}
const snap=async name=>{await page.waitForTimeout(140);await page.screenshot({path:fileURLToPath(new URL(name+'.jpg',dir)),quality:90})}
page.on('pageerror',err=>report.errors.push(err.message))
page.setDefaultTimeout(5500)
try{
 await page.goto(new URL('三地实拍核查地图.html',dir).href)
 await page.locator('#list button').first().waitFor()
 await snap('核查地图全图')
 const st=await read('离线/覆盖核算.json'),f=await read('离线/证据核对.json'),by=new Map(f.buildings.map(t=>[t.buildingId,t]))
 for(const r of st.regions){
   await page.selectOption('#area',r.district)
   const counts=await page.evaluate(()=>[...document.querySelectorAll('#chips b')].map(t=>Number(t.textContent.replaceAll(',',''))))
   check(JSON.stringify(counts)===JSON.stringify([r.all,r.withItem,r.road,r.attachment,r.union-r.batch,r.missing]),'核算差异 '+r.district)
   report.counts.push([r.district,counts])
 }
 await page.click('#clear')
 const names=await page.evaluate(()=>source.flatMap(t=>t.b.filter(v=>v.n).map(o=>[o.i,o.n])))
 for(const [id,name] of names){
   const checkCard=await page.evaluate(id=>{
     $('q').value=id;filter()
     const cards=[...document.querySelectorAll('#detail details')],t=cards.find(x=>x.textContent.includes(id))
     if(!t)return null
     t.querySelector('[data-locate]')?.click()
     return {on:focus?.i,id:selected?.i,links:[...t.querySelectorAll('a')].map(v=>v.href)}
   },id)
   check(checkCard?.id===id&&by.get(id)?.streetId===checkCard?.on&&checkCard?.links.length===2&&checkCard?.links.every(t=>decodeURIComponent(t).endsWith(id)),'楼位 '+id)
   report.buildings++
 }
 await page.click('#clear')
 for(const width of [1280,1440,1920]){
   await page.setViewportSize({width,height:Math.round(width*.625)})
   await page.fill('#q','泉州图书馆东海馆')
   check(await page.locator('#detail h1').count()===1,'地图搜索')
   check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('article').scrollWidth<=document.querySelector('article').clientWidth+1),'溢出 '+width)
   if(width===1440)await snap('核查地图楼位')
   await page.fill('#q','')
 }
 await page.fill('#q','base-lot:477')
 const link=await page.locator('a[href*="对照.html#"]').first().getAttribute('href')
 await page.goto(new URL(link,dir).href);await page.locator('#name').waitFor()
 check((await page.locator('#loc').innerText()).includes('base-lot:477'),'对照页跳转')
}catch(e){report.errors.push(String(e).slice(0,300))}finally{await b.close()}
report.passed=!report.errors.length
await save('核查地图测试',report);console.log(report);if(!report.passed)process.exitCode=1
