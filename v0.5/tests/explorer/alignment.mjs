import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const dir=fileURLToPath(new URL('.',import.meta.url)),world=dir+'../../expansion/world/'
const server=await createServer({root:dir+'../..',configFile:false,server:{host:'127.0.0.1',port:5195,strictPort:true,hmr:false},logLevel:'error'})
let browser
try{
 const src=JSON.parse(await readFile(world+'sceneGeometry.json','utf8'))
 const legacy=JSON.parse(await readFile(world+'buildingLinks.json','utf8'))
 const links=legacy.concat(JSON.parse(await readFile(dir+'../../src/sceneLinks5.json','utf8')))
 const additions=JSON.parse(await readFile(dir+'../../expansion/region5/corridors.json','utf8'))
 assert.equal(legacy.length,554)
 const spans=JSON.parse(await readFile(world+'waterCrossings.json','utf8'))
 const waterDetours=JSON.parse(await readFile(world+'waterDetours.json','utf8'))
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.goto('http://127.0.0.1:5195/#west',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.quanzhouMap&&window.quanzhou&&!document.getElementById('loading'),null,{timeout:150000})
 await page.keyboard.press('m')
 const snap=async name=>{await page.waitForTimeout(200);await page.screenshot({path:dir+name+'.png'})}
 const ui=page.locator('#explorer')
 await ui.waitFor()
 const data=await page.evaluate(()=>{
  const m=window.quanzhouMap,ids=m.reviewIDs()
  return {summary:m.summary(),ids,buildings:ids.buildings.map(id=>m.building(id)),streets:ids.streets.map(id=>{
    const s=m.street(id)
    return {id,changed:s.changed,original:s.originalMeters,overlay:s.overlay,originalPoints:s.originalPoints?.length,currentPoints:s.points?.length,
      pieces:s.displayed.length,current:s.currentMeters,displayed:s.displayedMeters,reason:s.reason}
  })}
 })
 const {summary,ids}=data
 assert.equal(ids.buildings.length,556)
 assert.equal(ids.streets.length,90)
 assert.equal(summary.streets,4979+additions.length)
 assert.equal(summary.menu,summary.pois+summary.streets)
 assert.deepEqual(summary.stages,[28,8,19,45])
 assert.equal(summary.roadParts,src.roads.length)
 assert.equal(summary.buildingParts,src.buildings.length)
 assert.deepEqual(summary.missingGeometry,[])
 assert.deepEqual(summary.missingStreets,[])
 const byId=new Map()
 for(const b of src.buildings){if(!byId.has(b.id))byId.set(b.id,[]);byId.get(b.id).push(b.ring)}
 const byLink=new Map(links.map(l=>[l.id,l]))
 for(const b of data.buildings){
  assert.deepEqual(b.rings,byId.get(b.id))
  assert.deepEqual(b.link,byLink.get(b.id)??null)
 }
 for(const s of data.streets){
  assert.ok(s.originalPoints>1&&s.currentPoints>1,s.id)
  assert.ok(s.displayed<=s.current+.01,s.id)
 }
 await ui.locator('select').selectOption('受检楼栋')
 assert.equal(await ui.locator('.ex-heading small').innerText(),'556 处')
 await ui.locator('select').selectOption('复核街段')
 assert.equal(await ui.locator('.ex-heading small').innerText(),'90 处')
 await ui.locator('select').selectOption('')
 const unchecked=[]
 for(let i=0;i<ids.buildings.length;i+=24){
  const misses=await page.evaluate(rows=>{
   const m=window.quanzhouMap,misses=[]
   for(const id of rows){
    const result=m.focus(id),b=m.building(id),v=m.visible()
    const [x,y]=m.toScreen(...b.anchor)
    const picked=m.atScreen(x,y).some(p=>p.id==='building:'+id)
    const rendered=v.buildings.includes(id),highlighted=!b.link||v.links.includes(id)
    if(!result||!picked||!rendered||!highlighted||v.selected?.id!=='building:'+id)
      misses.push({id,result,picked,rendered,highlighted,x,y,scale:v.view.k})
   }
   return misses
  },ids.buildings.slice(i,i+24))
  unchecked.push(...misses)
 }
 const consistency=await page.evaluate(rows=>{
  const q=window.quanzhou,m=window.quanzhouMap,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  return rows.filter(id=>{
   const s=m.street(id)
   return !same(s.originalPoints,q.getOriginalStreet(id).points)||!same(s.points,q.getStreet(id).points)
  })
 },ids.streets)
 assert.deepEqual(consistency,[])
 const streetMisses=await page.evaluate(rows=>{
  const m=window.quanzhouMap
  return rows.filter(id=>!m.focus(id)||m.visible().selected?.streetId!==id||!m.visible().roads.length)
 },ids.streets)
 assert.deepEqual(streetMisses,[])
 const pending=ids.buildings.filter(id=>!byLink.has(id))
 for(const id of pending){
  await page.evaluate(id=>window.quanzhouMap.focus(id),id)
  const card=ui.locator('.ex-card')
  assert.equal(await card.getAttribute('data-building-id'),id)
  assert.ok((await card.innerText()).includes('入口待核'))
  assert.equal(await card.locator('[data-action=walk],[data-action=route]').count(),0)
 }
 if(pending.length)await snap('audit-pending')
 const selected=ids.buildings.find(id=>id.startsWith('lc-')&&(byLink.get(id)?.path.length??0)>2)??ids.buildings.find(id=>id.startsWith('lc-')&&byLink.has(id))??ids.buildings[0]
 await ui.locator('input').fill(selected)
 await page.keyboard.press('Enter')
 await snap('audit-building')
 await page.setViewportSize({width:390,height:844})
 await snap('audit-phone')
 await page.setViewportSize({width:1366,height:768})
 await page.waitForTimeout(150)
 const pin=await page.evaluate(id=>window.quanzhouMap.toScreen(...window.quanzhouMap.building(id).anchor),selected)
 await page.mouse.click(...pin)
 if(await ui.locator('.ex-card').isHidden())await ui.locator('[data-row]').first().click()
 assert.equal(await ui.locator('.ex-card').getAttribute('data-building-id'),selected)
 const sample={id:selected}
 if(byLink.has(selected)){
  const [tx,tz]=byLink.get(selected).path[0]
  await ui.locator('[data-action=route]').click()
  sample.navigation=await page.evaluate(()=>{
   const s=window.quanzhou.state
   return {ok:s.navOk,door:s.waypoint?.door,last:s.path.at(-1),distance:s.navDistance,reason:s.live.route?.reason}
  })
  assert.deepEqual(sample.navigation.door,[tx,tz])
  if(sample.navigation.ok)assert.ok(Math.hypot(sample.navigation.last[0]-tx,sample.navigation.last[1]-tz)<.05)
  await snap('audit-route')
  await ui.locator('[data-action=clear]').first().click()
  await ui.locator('[data-action=walk]').click()
  await page.waitForFunction(()=>!window.quanzhou.state.explorer)
  const actual=await page.evaluate(()=>[window.quanzhou.state.x,window.quanzhou.state.z])
  sample.landingError=Math.hypot(actual[0]-tx,actual[1]-tz)
  assert.ok(sample.landingError<.1,'walk landed away from link '+selected)
  await snap('audit-door')
  await page.keyboard.press('m')
  await page.evaluate(id=>window.quanzhouMap.focus(id),selected)
  await ui.locator('[data-action=god]').click()
  await page.waitForFunction(()=>window.quanzhou.state.god)
  const view=await page.evaluate(()=>window.quanzhou.state.live)
  sample.flightOffset=Math.hypot(tx-view.x,tz-view.z)
  sample.flightHeadingError=Math.abs((tx-view.x)*Math.cos(view.yaw)-(tz-view.z)*Math.sin(view.yaw))
  assert.ok(sample.flightHeadingError<.05&&Math.abs(sample.flightOffset-86)<.05)
  await snap('audit-flight')
  await page.keyboard.press('m')
 }else assert.equal(await ui.locator('[data-action=walk]').count(),0)
 const detour=data.streets.find(s=>s.changed)??data.streets[0]
 await page.evaluate(id=>window.quanzhouMap.focus(id),detour.id)
 await snap('audit-street')
 const crossingIds=[...new Set(spans.flatMap(s=>s.streets))]
 assert.equal(summary.inferredSpans,spans.length)
 assert.equal(summary.crossingStreets,crossingIds.length)
 await ui.locator('select').selectOption('推估跨水路面')
 assert.equal(await ui.locator('.ex-heading small').innerText(),crossingIds.length+' 处')
 const water=await page.evaluate(ids=>ids.map(id=>{
  const m=window.quanzhouMap
  m.focus(id)
  const row=m.street(id),card=document.querySelector('#explorer .ex-card')
  const notice=card.querySelector('.ex-crossing')?.innerText
  return {id,notice,wetMeters:row.wetMeters,spanIDs:row.crossings.map(r=>r.id),count:card.querySelectorAll('[data-span]').length}
 }),crossingIds)
 for(const info of water){
  const expected=spans.filter(s=>s.streets.includes(info.id))
  assert.deepEqual(info.spanIDs,expected.map(s=>s.id))
  assert.equal(info.count,expected.length)
  assert.equal(info.wetMeters,+expected.reduce((n,s)=>n+s.wetMeters,0).toFixed(3))
  assert.ok(info.notice.includes(expected[0].id.startsWith('inferred5:')?'推估过水路面，结构未核':'按连续道路推估跨水路面 · 桥型未核实'))
  assert.ok(info.notice.includes(String(info.wetMeters)))
 }
 await ui.locator('input').fill('九十九溪')
 const riverIDs=spans.filter(s=>s.water===6967611).flatMap(s=>s.streets)
 assert.equal(await ui.locator('.ex-heading small').innerText(),new Set(riverIDs).size+' 处')
 for(const id of [...new Set(riverIDs)]){
  const info=water.find(r=>r.id===id)
  const format=info.count>1?'phone':'desktop'
  if(format==='phone')await page.setViewportSize({width:390,height:844})
  await page.evaluate(id=>window.quanzhouMap.focus(id),id)
  await snap('audit-crossing-'+format)
  await ui.locator('[data-span]').last().click()
  await snap('audit-span-'+format)
  await page.setViewportSize({width:1366,height:768})
 }
 const layouts=[]
 const double=water.find(x=>x.count===2&&x.notice.includes('九十九溪')).id
 for(const [width,height] of [[1200,750],[1366,768],[1024,720],[844,390],[390,844],[375,667],[1440,900]]){
  await page.setViewportSize({width,height})
  await page.evaluate(id=>window.quanzhouMap.focus(id),double)
  await page.waitForTimeout(120)
  const layout=await page.evaluate(()=>{
   const rect=document.querySelector('.ex-card').getBoundingClientRect()
   const buttons=[...document.querySelectorAll('.ex-card .ex-actions button')]
   return {buttons:buttons.length,visible:buttons.every(el=>{
    const b=el.getBoundingClientRect()
    return b.top>=rect.top&&b.left>=rect.left&&b.right<=rect.right&&b.bottom<=rect.bottom&&
     b.bottom<=innerHeight&&b.right<=innerWidth&&b.height>=30&&el.contains(document.elementFromPoint(b.left+b.width/2,b.bottom-3))
   })}
  })
  layouts.push({width,height,...layout})
  assert.ok(layout.buttons===4&&layout.visible,JSON.stringify(layouts))
  if(width===1200||width===844)await snap('audit-crossing-'+width)
 }
 await page.setViewportSize({width:1366,height:768})
 for(const {id} of waterDetours){
  const size=waterDetours[0].id===id?'desktop':'phone'
  if(size==='phone')await page.setViewportSize({width:390,height:844})
  const info=await page.evaluate(id=>{window.quanzhouMap.focus(id);return window.quanzhouMap.street(id)},id)
  if(info.changed){
   const detour=await ui.locator('.ex-detour').innerText()
   assert.ok(detour.includes(Math.round(info.originalMeters).toLocaleString('zh-CN')))
   assert.ok(detour.includes(Math.round(info.currentMeters).toLocaleString('zh-CN')))
   assert.ok((await ui.locator('.ex-card p').innerText()).includes(info.reason))
   await snap('audit-detour-'+size)
  }
 }
 await page.setViewportSize({width:1366,height:768})
 await ui.locator('[data-action=cityTab]').click()
 await page.waitForSelector('#cityPlan:visible')
 const atlas=await page.locator('#cityPlan').evaluate(el=>({...el.dataset}))
 assert.equal(+atlas.sceneBuildings,src.buildings.length)
 assert.equal(+atlas.sceneRoads,src.roads.length)
 assert.equal(+atlas.sceneLinks,links.length)
 await snap('audit-atlas')
 const report={summary,sample,unchecked,streetMisses,consistency,pending,water,layouts,streets:data.streets,buildings:data.buildings.map(b=>({id:b.id,parts:b.rings.length,door:b.link?.path[0],roadId:b.link?.roadId,linked:!!b.link})),errors}
 await writeFile(dir+'alignment.json',JSON.stringify(report,null,2))
 console.log({sample,geometry:summary.buildingParts,roads:summary.roadParts,links:links.length,reviewMissing:summary.missingLinks.length,unchecked:unchecked.length,errors,streetGaps:data.streets.filter(s=>s.current-s.displayed>.1).length})
 assert.deepEqual(unchecked,[])
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}
