import {dev,home,file,save,dir,digest} from './浏览器.mjs'
import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
const path=new URL(dev?'预检导览.html':'../百镇验收地图.html',home)
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const rep={sha:dev?null:await digest(file),errors:[],checks:[],links:[]}
const check=(ok,why)=>{if(!ok)rep.errors.push(why)}
const page=await b.newPage({viewport:{width:1440,height:890},offline:true})
const snap=async(p,name)=>{await p.waitForTimeout(250);await p.screenshot({path:fileURLToPath(new URL(name+'.jpg',dir)),quality:90})}
page.on('pageerror',err=>rep.errors.push(err.message.slice(0,200)))
try{
 await page.goto(path.href)
 await page.locator('#towns button').first().waitFor({timeout:8000})
 await snap(page,'验收地图总览')
 for(const [i,n] of [100,28,8,19,45].entries()){
  await page.locator('#tabs button').nth(i).click()
  const count=await page.locator('#towns button').count()
  check(n===count,'分类 '+i);rep.checks.push(count)
 }
 await page.locator('#tabs button').first().click()
 const all=await page.evaluate(()=>{
   const a=[],bad=[]
   for(const el of document.querySelectorAll('#towns button')){
    el.click()
    const r=DATA.rows.find(row=>row.town===el.dataset.name)
    const sel=document.querySelector('#road')
    if(!r||document.querySelector('h2').textContent!==r.town||sel.options.length!==r.streets)bad.push(el.dataset.name)
    for(const row of r.lines)a.push(row[0])
    if(decodeURIComponent(new URL(document.querySelector('#go').href).hash.slice(8))!==r.lines[0][0])bad.push(el.dataset.name)
   }
   return {count:a.length,unique:new Set(a).size,bad}
 })
 rep.all=all;check(!all.bad.length&&all.count===all.unique&&all.count>15000,'重复或缺少街段')
 if(await page.locator('#missed').isEnabled()){
  await page.locator('#missed').click()
  rep.remaining=await page.evaluate(()=>{
   let count=0,selected=0
   for(const el of document.querySelectorAll('#towns button')){
    el.click()
    const select=document.querySelector('#road')
    count+=select.options.length
    if(!DATA.rows.find(row=>row.town===el.dataset.name).lines[Number(select.value)]||!document.querySelector('#info').classList.contains('reviewed'))selected++
   }
   return {count,selected,expected:Object.keys(DATA.fixed).length}
  })
  check(rep.remaining.count===rep.remaining.expected&&!rep.remaining.selected,'返工复核筛选失效')
  await snap(page,'返工复核筛选')
  await page.locator('#missed').click()
 }
 const examples=['东海街道','马甲镇','崇武镇','向阳乡']
 for(const key of examples){
  await page.locator('#find').fill(key)
  await page.locator('button[data-name="'+key+'"]').click()
  if(key==='崇武镇')await snap(page,'验收地图镇街')
  const a=page.locator('#go')
  const id=decodeURIComponent(new URL(await a.evaluate(el=>el.href)).hash.slice(8))
  const row={key,id}
  rep.links.push(row)
  if(!dev){
   const qpage=page.context().pages()[1]
   const op=qpage?Promise.resolve(qpage):page.context().waitForEvent('page',{timeout:15000})
   await a.click()
   const p=await op;p.on('pageerror',err=>rep.errors.push(err.message.slice(0,220)))
   await p.waitForFunction(id=>window.quanzhouMap?.visible().selected?.streetId===id,id,{timeout:90000})
   row.checked=await p.evaluate(id=>{
    const m=quanzhouMap.visible(),c=quanzhou.getStreet(id)
    return m.open&&m.selected?.streetId===id&&!!c&&!!document.querySelector('#explorer .ex-card [data-action=walk]')
   },id)
   check(row.checked,key+' 未正确定位')
   if(key==='崇武镇')await snap(p,'深链定位')
   await page.bringToFront()
  }
  if(key==='马甲镇'){
   await page.locator('#road').selectOption({index:1})
   const other=await a.evaluate(el=>el.href)
   check(!other.endsWith(id),'切换街段无响应')
  }
 }
 await page.setViewportSize({width:390,height:844});await snap(page,'手机验收地图')
}catch(e){rep.errors.push(String(e.stack||e).slice(0,660));await snap(page,'验收地图异常').catch(()=>{})}
finally{await b.close();rep.passed=!rep.errors.length;await save('导览核验',rep);console.log(rep);if(!rep.passed)process.exitCode=1}
