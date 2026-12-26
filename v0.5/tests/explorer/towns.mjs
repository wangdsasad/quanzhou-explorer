import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const dir=fileURLToPath(new URL('.',import.meta.url)),root=dir+'../..'
const lite=process.argv.includes('--map'),uiOnly=process.argv.includes('--ui')
const out=lite?'map-':'town-'
const server=await createServer({root,configFile:false,server:{host:'127.0.0.1',port:5195,strictPort:true,hmr:false},logLevel:'error'})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true})
 page.setDefaultTimeout(45000)
 page.setDefaultNavigationTimeout(160000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,160))})
 await page.goto('http://127.0.0.1:5195/'+(lite?'tests/explorer/':'#west'),{waitUntil:'commit'})
 await page.waitForFunction(lite?()=>window.quanzhouMap:()=>window.quanzhouMap&&window.quanzhou&&!document.getElementById('loading'),null,{timeout:180000})
 const ui=page.locator('#explorer'),click=a=>ui.locator('[data-action="'+a+'"]:visible').first().click()
 const next=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
 const snap=async name=>{await next();await page.screenshot({path:dir+out+name+'.png'})}
 if(!lite)await page.keyboard.press('m')
 await ui.waitFor()
 const summary=await page.evaluate(()=>window.quanzhouMap.summary())
 console.log(summary.towns,summary.stages,summary.streets,summary.linkCount,summary.roadParts)
 assert.deepEqual(summary.stages,[28,8,19,45])
 assert.equal(summary.pois,135)
 assert.equal(summary.reviewedBuildings,556)
 const towns=await page.evaluate(()=>window.quanzhouMap.towns())
 assert.equal(towns.length,100)
 const scan=await page.evaluate(()=>{
  const m=quanzhouMap,rows=m.towns(),start=performance.now(),gaps=[]
  let count=0,current=0,displayed=0
  for(const t of rows)for(const id of t.streetIds){
   const s=m.street(id)
   current+=s.currentMeters;displayed+=s.displayedMeters;count++
   if(!s.displayed.length||Math.abs(s.currentMeters-s.displayedMeters)>.1)gaps.push(id)
  }
  return {count,current,displayed,gaps,ms:performance.now()-start,verified:rows.filter(t=>t.verified).length}
 })
 console.log('m.street',scan)
 assert.deepEqual(scan.gaps,[])
 assert.equal(scan.verified,100)
 const ids=towns.flatMap(t=>t.streetIds)
 assert.equal(new Set(ids).size,summary.streets)
 assert.equal(ids.filter(id=>!id.startsWith('q5-')).length,4979)
 for(const t of towns){assert(t.streets>1&&t.streetIds.includes(t.entryId),t.key)}
 await click('towns')
 await snap('overview')
 assert.equal(await ui.locator('[data-town]').count(),100)
 const labels=await page.evaluate(()=>quanzhouMap.visible().labels)
 console.log('labels',labels.map(l=>l.title))
 assert.ok(labels.length>3)
 const [l,t,r,b]=labels[0].rect
 await page.mouse.click((l+r)/2,(t+b)/2)
 await next()
 assert.ok(await page.evaluate(()=>!!quanzhouMap.visible().district||!!quanzhouMap.visible().town))
 if(!(await page.evaluate(()=>quanzhouMap.visible().browse)))await click('towns')
 for(const [stage,count] of summary.stages.entries()){
  await ui.locator('[data-stage="'+stage+'"]').click()
  assert.equal(await ui.locator('[data-town]').count(),count)
 }
 await snap('stage3')
 const target=towns.find(t=>t.stage===3&&t.district==='南安市'&&t.named&&t.estimated)
 await ui.locator('input').fill(target.district+' '+target.town)
 assert.equal(await ui.locator('[data-town]').count(),1)
 await ui.locator('[data-town]').click()
 await snap('local')
 assert.equal(await page.evaluate(()=>quanzhouMap.visible().town),target.key)
 await click('entry')
 await snap('entry')
 assert.equal(await ui.locator('.ex-card').getAttribute('data-street-id'),target.entryId)
 await click('back')
 if(target.buildings){
  await click('houses')
  await snap('doors')
  await ui.locator('[data-row="0"]').click()
  await snap('house')
  assert.equal(await ui.locator('.ex-card').getAttribute('data-linked'),'true')
  await click('back')
 }
 await click('reset')
 await ui.locator('input').fill('丰泽区 东海街道')
 await ui.locator('[data-town="丰泽区/东海街道"]').click()
 const roadName=await ui.locator('[data-row="0"] strong').innerText()
 assert(roadName.length>0)
 await click('reset')
 await ui.locator('input').fill('东海街道 '+roadName)
 await ui.locator('[data-row="0"]').click()
 await snap('road')
 await page.setViewportSize({width:390,height:844})
 await click('back')
 await click('towns')
 await snap('phone')
 await ui.locator('[data-stage="2"]').click()
 await ui.locator('[data-town="泉州台商投资区/百崎回族乡"]').click()
 await snap('phone-local')
 await click('entry')
 await snap('phone-entry')
 const layouts=[]
 for(const [width,height] of [[375,667],[844,390],[1200,750]]){
  await page.setViewportSize({width,height});await next()
  const buttons=await ui.locator('.ex-actions button').evaluateAll(btns=>btns.filter(el=>{
   const {left,right,bottom,top,height}=el.getBoundingClientRect()
   return height>=30&&bottom<=innerHeight&&el.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2))
  }).length)
  layouts.push({width,height,buttons});assert.equal(buttons,4)
 }
 await click('back')
 await page.setViewportSize({width:1366,height:768})
 const checks=await page.evaluate(()=>{
  const m=window.quanzhouMap,errors=[]
  for(const t of m.towns()){
   if(!m.focusTown(t.district,t.town))errors.push(t.key)
   const lead=document.querySelector('#explorer [data-row="0"]')
   if(lead?.dataset.id!==t.entryId||document.querySelector('.ex-start')?.dataset.entry!==t.entryId||document.querySelector('.ex-start')?.dataset.verified!==String(t.verified))errors.push(t.key+' lead')
   const el=document.querySelector('#explorer [data-action=entry]')
   el.click()
   const card=document.querySelector('#explorer .ex-card')
   if(card.dataset.streetId!==t.entryId||card.querySelectorAll('.ex-actions button').length!==4)errors.push(t.key)
  }
  return errors
 })
 assert.deepEqual(checks,[])
 const visits=[]
 if(!lite){
  for(const id of ['base-lot:1542','base-lot:1543']){
   const linked=await page.evaluate(id=>{quanzhouMap.focus(id);return !!quanzhouMap.building(id).link},id)
   assert.equal(await ui.locator('.ex-card [data-action=walk],.ex-card [data-action=route]').count(),linked?2:0)
  }
  await ui.locator('select').selectOption('受检楼栋')
  assert.equal(await ui.locator('.ex-heading small').innerText(),'556 处')
  await ui.locator('select').selectOption('复核街段')
  assert.equal(await ui.locator('.ex-heading small').innerText(),'90 处')
  await ui.locator('select').selectOption('')
  await ui.locator('input').fill('1189632841')
  await ui.locator('[data-row="0"]').click()
  assert.match(await ui.locator('.ex-card').innerText(),/陆路不通/)
  await snap('island')
  await click('cityTab')
  await page.waitForSelector('#cityPlan:visible')
  await snap('atlas')
  assert.equal(await page.locator('#cityPlan').getAttribute('data-town-count'),'100')
  await page.locator('#mapTowns').click()
  await ui.waitFor()
  assert.equal(await ui.locator('[data-town]').count(),100)
  if(!uiOnly)for(const t of [1,2,3].map(n=>towns.find(t=>t.stage===n&&t.buildings))){
   assert.ok(t,'new links missing')
   await page.evaluate(t=>quanzhouMap.focusTown(t.district,t.town),t)
   await click('entryRoute')
   const route=await page.evaluate(()=>({ok:quanzhou.state.navOk,distance:quanzhou.state.navDistance}))
   console.log('route',t.key,route)
   assert.ok(route.ok,t.key)
   await snap('route'+t.stage)
   await ui.locator('.ex-actions [data-action=clear]').click()
   await click('back')
   await click('houses')
   await ui.locator('[data-row="0"]').click()
   await next()
   const info=await page.evaluate(()=>{
    const m=quanzhouMap,s=m.visible(),p=s.selected,id=p.id.slice(9)
    const b=m.building(id)
    return {id,door:b.link.path[0],hit:m.atScreen(...m.toScreen(...b.anchor)).some(r=>r.id===p.id),shown:s.buildings.includes(id)&&s.links.includes(id)}
   })
   assert.ok(info.shown&&info.hit,JSON.stringify(info))
   await click('walk')
   await page.waitForFunction(([x,z])=>Math.hypot(quanzhou.state.x-x,quanzhou.state.z-z)<.15,info.door)
   await snap('walk'+t.stage)
   await page.waitForFunction(id=>quanzhouMap.visible().radar.links.includes(id)&&quanzhouMap.visible().radar.buildings.includes(id),info.id)
   await page.keyboard.press('m');await ui.waitFor()
   await page.evaluate(id=>quanzhouMap.focus(id),info.id)
   await click('god')
   await page.waitForFunction(()=>quanzhou.state.god)
   await snap('flight'+t.stage)
   await page.keyboard.press('Escape')
   await page.waitForFunction(()=>!quanzhou.state.god)
   await page.keyboard.press('m');await ui.waitFor()
   visits.push({key:t.key,route,...info})
  }
 }
 assert.deepEqual(errors,[])
 console.log('map interaction passed',layouts,visits)
 await writeFile(dir+out+'report.json',JSON.stringify({summary,scan,labels,layouts,visits,errors,checks,towns:towns.map(({buildingIds,streetIds,...t})=>t)},null,2))
}finally{await browser?.close();await server.close()}
