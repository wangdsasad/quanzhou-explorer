import assert from 'node:assert/strict'

export async function openMap(page){
 await page.keyboard.press('m')
 await page.locator('#explorer[open]').waitFor({state:'visible'})
 const info=await page.evaluate(()=>{
  const api=window.quanzhou,canvas=document.querySelector('#explorerMap')
  return {open:api.state.explorer,panel:document.querySelector('#panel').open,
   width:canvas.clientWidth/innerWidth,height:canvas.clientHeight/innerHeight,
   sites:api.pois.filter(p=>p.kind==='site').length,facade:api.pois.some(p=>p.kind==='facade')}
 })
 assert.ok(info.open&&!info.panel&&info.width>.95&&info.height>.95,'M opens the fullscreen map alone')
 assert.equal(info.sites,4)
 assert.ok(info.facade,'at least one retained custom façade should be mapped')
}

export async function legacyMap(page,tab='cityTab'){
 await openMap(page)
 const link=page.locator('#explorer [data-action="'+tab+'"]')
 if(!await link.isVisible()){
  const back=page.locator('#explorer [data-action="back"]')
  if(await back.isVisible())await back.click()
  await page.locator('#explorer [data-action="fold"]').click()
 }
 await link.click()
 await page.locator('#panel[open]').waitFor({state:'visible'})
 assert.equal(await page.evaluate(()=>window.quanzhou.state.explorer),false)
 assert.equal(await page.locator('#'+tab).getAttribute('aria-pressed'),'true')
}

export async function checkFlight(page){
 const snapshot=()=>page.evaluate(()=>{
  const {god,cam,x,z,air,ride,explorer,live}=window.quanzhou.state
  return {god,cam,x,z,air,ride,explorer,live:[live.x,live.z,live.yaw]}
 })
 const before=await snapshot()
 await page.keyboard.press('v')
 await page.locator('#godFlight').waitFor({state:'visible'})
 const start=await snapshot()
 assert.ok(start.god&&!start.air&&start.cam[1]>5)
 await page.keyboard.down('w')
 try{
  await page.waitForFunction(cam=>Math.hypot(window.quanzhou.state.cam[0]-cam[0],window.quanzhou.state.cam[2]-cam[2])>3,start.cam)
  await openMap(page)
 }finally{await page.keyboard.up('w')}
 const paused=await snapshot()
 assert.ok(paused.god&&paused.explorer)
 assert.deepEqual(paused.live.slice(0,2),[paused.cam[0],paused.cam[2]])
 await page.keyboard.down('e')
 await page.waitForTimeout(220)
 await page.keyboard.up('e')
 assert.deepEqual((await snapshot()).cam,paused.cam,'the map pauses flight')
 await page.keyboard.press('Escape')
 assert.ok((await snapshot()).god,'closing the map keeps flight active')
 await page.keyboard.press('v')
 await page.locator('#godFlight').waitFor({state:'hidden'})
 const end=await snapshot()
 assert.ok(!end.god&&!end.explorer)
 assert.deepEqual([end.x,end.z,end.ride],[before.x,before.z,before.ride],'V returns to the parked player')
}

export async function checkRoute(page){
 await openMap(page)
 const search=page.locator('#explorer input[type="search"]')
 await search.fill('西街')
 const row=page.locator('#explorer .ex-list button[title="西街"]').first()
 await row.click()
 await page.locator('#explorer [data-action="route"]').click()
 const route=await page.evaluate(()=>{
  const {navOk,navDistance,path,waypoint,cycling}=window.quanzhou.state
  return {navOk,navDistance,name:waypoint?.name,cycling,size:path.length}
 })
 assert.ok(route.navOk&&route.navDistance>90&&route.navDistance<160&&route.size>=2&&!route.cycling,JSON.stringify(route))
 assert.equal(route.name,'西街')
 await page.keyboard.press('Escape')
 await page.locator('#clearNav').waitFor({state:'visible'})
 assert.match(await page.locator('#distance').innerText(),/\d+ m/)
 await page.locator('#task').waitFor({state:'visible'})
 const radar=await page.evaluate(()=>{
  const map=document.querySelector('#radar'),rect=map.getBoundingClientRect()
  const label=document.querySelector('#task'),box=label.getBoundingClientRect()
  const pixels=map.getContext('2d').getImageData(0,0,map.width,map.height)
  return {visible:!!document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('#locate'),
   clear:box.left>=rect.right||box.right<=rect.left||box.top>=rect.bottom||box.bottom<=rect.top,
   text:label.innerText,colors:new Set(new Uint32Array(pixels.data.buffer)).size}
 })
 assert.ok(radar.visible&&radar.clear&&radar.text.includes(route.name)&&radar.colors>50,'radar visible and destination outside map: '+JSON.stringify(radar))
 await page.locator('#locate').click()
 await page.locator('#explorer .ex-gps [data-action="clear"]').click()
 assert.equal(await page.evaluate(()=>window.quanzhou.state.waypoint),null)
 await page.keyboard.press('Escape')
 await page.locator('#clearNav').waitFor({state:'hidden'})
}
