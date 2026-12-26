import {preview} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

await mkdir('tests',{recursive:true})
const groupPlaces=[]
let legacyEvidence=[]
try{legacyEvidence=JSON.parse(await readFile('expansion/lc/legacy-sources.json','utf8'))}catch{}
for(const group of ['fz','lc','jn','js']){
 try{
  const places=JSON.parse(await readFile(`expansion/${group}/places.json`,'utf8'))
  if(Array.isArray(places))groupPlaces.push({group,places})
 }catch{}
}
assert.ok(groupPlaces.reduce((n,g)=>n+g.places.length,0)>=43,'the integrated scenario should include at least 43 new place records, including the Xunpu pier update')
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:4193,strictPort:false,open:false}})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1536,height:864},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',error=>errors.push(String(error)))
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
 page.on('response',response=>{if(!response.ok())errors.push(`${response.status()} ${response.url()}`)})
 const openReady=async(target)=>{
  const started=performance.now()
  await target.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:12000})
  try{await target.waitForSelector('#loading',{state:'detached',timeout:Math.max(1,12000-(performance.now()-started))})}
  catch(error){throw new Error(`Web startup exceeded 12 seconds. ${String(error)}`)}
  const elapsed=Math.round(performance.now()-started)
  assert.ok(elapsed<=8000,`Web startup took ${elapsed} ms, expected at most 8000 ms`)
  return elapsed
 }
 const startupMs=await openReady(page)
 const state=()=>page.evaluate(()=>window.quanzhou.state)
 const screenshot=async name=>{await page.waitForTimeout(300);await page.screenshot({path:`tests/${name}.jpg`,quality:93})}
 await screenshot('01-web-oldtown-start')
 assert.equal((await state()).stage,0,'the legacy story should start at the clock tower')
 assert.equal(await page.locator('#stops [data-site]').count(),4,'the original four aerial landmarks should remain available')

 await page.keyboard.press('m');await page.locator('#cityTab').click()
 const first=groupPlaces[0]?.places[0]
 assert.ok(first,'at least one v0.3 place should be available for the integration test')
 const firstRow=page.locator('#cityGo > div').filter({hasText:first.name}).first()
 await firstRow.waitFor({state:'visible'})
 assert.equal(await firstRow.locator('button').count(),3,'place rows expose view, walk and evidence actions')
 await firstRow.locator('button').nth(2).click()
 assert.ok((await page.locator('#placeDetails').innerText()).includes(first.name))
 const westRow=page.locator('#cityGo > div').filter({hasText:'泉州钟楼 · 西街'}).first()
 assert.equal(await westRow.locator('button').count(),2,'the legacy town action should keep its destination button and add a source button')
 await westRow.locator('button').nth(1).click()
 const legacyPanel=await page.locator('#placeDetails').innerText()
 if(legacyEvidence.length){
  for(const record of legacyEvidence){assert.ok(legacyPanel.includes(record.name),`legacy evidence should show ${record.name}`);for(const source of record.sources??[])assert.ok(legacyPanel.includes(source.title),`legacy evidence should show ${source.title}`)}
 }else assert.ok(legacyPanel.includes('尚未登记可复核来源'),'the map should start safely while optional legacy source records are absent')
 await westRow.locator('button').first().click()
 await page.waitForFunction(()=>window.quanzhou.state.air===false)
 assert.ok(Math.abs((await state()).x-16.7)<.05,'the original鐘楼 destination remains available from the legacy row')
 await page.keyboard.press('m');await page.locator('#cityTab').click()
 const labelCountBeforeZoom=Number(await page.locator('#cityPlan').getAttribute('data-label-count'))
 const scaleBeforeZoom=Number(await page.locator('#cityPlan').getAttribute('data-scale-distance-m'))
 await page.locator('#mapZoomIn').click()
 await page.locator('#mapZoomIn').click()
 await page.waitForTimeout(80)
 const scaleAfterZoom=Number(await page.locator('#cityPlan').getAttribute('data-scale-distance-m'))
 const labelCountAfterZoom=Number(await page.locator('#cityPlan').getAttribute('data-label-count'))
 assert.ok(scaleAfterZoom<=scaleBeforeZoom,`scale bar should adapt to zoom from ${scaleBeforeZoom} m to ${scaleAfterZoom} m`)
 assert.ok(labelCountAfterZoom>=labelCountBeforeZoom,`zoom should reveal detailed labels, from ${labelCountBeforeZoom} to ${labelCountAfterZoom}`)
 await page.locator('#mapZoomReset').click()
 const mapCheck=await page.evaluate(()=>{
  const canvas=document.querySelector('#cityPlan'),ctx=canvas.getContext('2d'),pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
  let minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1
  for(let y=0;y<canvas.height;y+=3)for(let x=0;x<canvas.width;x+=3){
   const i=(y*canvas.width+x)*4
   if(Math.abs(pixels[i]-234)+Math.abs(pixels[i+1]-227)+Math.abs(pixels[i+2]-209)>42){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
  }
  return {width:canvas.width,height:canvas.height,contentWidth:maxX-minX,contentHeight:maxY-minY,centerX:(minX+maxX)/2,projection:canvas.dataset.projection,labelCount:Number(canvas.dataset.labelCount),labelNames:JSON.parse(canvas.dataset.labelNames||'[]'),labelFontScreenPx:Number(canvas.dataset.labelFontScreenPx),radarExtent:Number(document.querySelector('#radar').dataset.extentMeters)}
 })
 assert.equal(mapCheck.projection,'equal-metre','the district overview should keep equal horizontal and vertical scale')
 assert.ok(mapCheck.contentWidth/mapCheck.width>.14&&mapCheck.contentHeight/mapCheck.height>.62&&Math.abs(mapCheck.centerX/mapCheck.width-.5)<.12,`district overview should be centered and visible. Content ${mapCheck.contentWidth}x${mapCheck.contentHeight} in ${mapCheck.width}x${mapCheck.height}`)
 assert.ok(mapCheck.labelCount>=4&&mapCheck.labelCount<=18,`overview should keep a few readable labels, got ${mapCheck.labelCount}`)
 assert.ok(mapCheck.labelNames.includes('安平桥')&&mapCheck.labelNames.includes('深沪港'),`overview should show complete short labels for key places, got ${mapCheck.labelNames.join('、')}`)
 assert.ok(mapCheck.labelNames.every(name=>!name.endsWith('产')&&!name.endsWith('与')&&!name.endsWith('加')),`overview labels should not be hard-truncated: ${mapCheck.labelNames.join('、')}`)
 assert.ok(mapCheck.radarExtent<=1000,`radar should stay within a local 1 km view, got ${mapCheck.radarExtent} m`)
 await screenshot('02-web-map-search-evidence')

 const bridge=groupPlaces.find(g=>g.group==='js')?.places.find(place=>place.id==='js-anhai-anping-bridge')
 if(bridge){
  const bridgeX=(bridge.lon-118.5865803)*101020,bridgeZ=(24.9153194-bridge.lat)*110770
  const c=Math.cos(bridge.yaw),s=Math.sin(bridge.yaw)
  const point=(u,v)=>[bridgeX+u*c+v*s,bridgeZ-u*s+v*c]
  const probes=[point(0,0),point(0,38),point(5.2,0),point(8,0)]
  const surfaces=await page.evaluate(points=>points.map(([x,z])=>window.quanzhou.placeSurface(x,z)),probes)
  assert.ok(Math.abs(surfaces[0]-1.62)<.001,`Anping bridge deck height should be 1.62 m, got ${surfaces[0]}`)
  assert.ok(Math.abs(surfaces[1]-.81)<.001,`Anping bridge ramp should interpolate to 0.81 m, got ${surfaces[1]}`)
  assert.equal(surfaces[2],null,'Anping bridge side water and railing should be blocked')
  assert.equal(surfaces[3],undefined,'areas beyond the modeled bridge should delegate to the city floor')
  await page.evaluate(id=>window.quanzhou.flyPlace(id),bridge.id)
  await page.waitForFunction(()=>window.quanzhou.state.air===true)
  await page.locator('#land').click()
  await page.waitForFunction(()=>window.quanzhou.state.air===false)
  const bridgeLanding=await state(),bridgeExpected=await page.evaluate(id=>window.quanzhou.landingPlace(id),bridge.id)
  assert.ok(Math.hypot(bridgeLanding.x-bridgeExpected.x,bridgeLanding.z-bridgeExpected.z)<.05,'bridge land control should use the validated entrance')
  const entranceSurface=await page.evaluate(([x,z])=>window.quanzhou.placeSurface(x,z),[bridgeExpected.x,bridgeExpected.z])
  assert.ok(entranceSurface!==null&&entranceSurface!==undefined&&Math.abs(bridgeLanding.floor-entranceSurface)<.03,`bridge entrance character feet should follow its door surface ${entranceSurface} m, got ${bridgeLanding.floor} m`)
  await page.keyboard.press('g');await page.waitForFunction(()=>window.quanzhou.state.air===true)
  const bridgeReturned=await state()
  assert.ok(Math.hypot(bridgeReturned.airTarget[0]-bridgeLanding.x,bridgeReturned.airTarget[1]-bridgeLanding.z)<.05,'bridge G return should preserve the exact walking point')

  await page.locator('#land').click();await page.waitForFunction(()=>window.quanzhou.state.air===false)
  await page.keyboard.down('Shift');await page.keyboard.down('w');await page.waitForTimeout(8100);await page.keyboard.up('w');await page.keyboard.up('Shift')
  const bridgeWalk=await state()
  const localU=(bridgeWalk.x-bridgeX)*c-(bridgeWalk.z-bridgeZ)*s
  const localV=(bridgeWalk.x-bridgeX)*s+(bridgeWalk.z-bridgeZ)*c
  assert.ok(Math.abs(localU)<.35,`walking on the bridge should stay on the deck centerline, local u=${localU.toFixed(2)} m`)
  const bridgeWalkSurface=await page.evaluate(([x,z])=>window.quanzhou.placeSurface(x,z),[bridgeWalk.x,bridgeWalk.z])
  assert.ok(bridgeWalkSurface!==null&&bridgeWalkSurface!==undefined&&bridgeWalkSurface>.5,`walking along the bridge should stay on the elevated deck or ramp, local v=${localV.toFixed(2)} m, surface=${bridgeWalkSurface}`)
  assert.ok(Math.abs(bridgeWalk.floor-bridgeWalkSurface)<.04,`walking on the bridge should match its deck/ramp surface, local v=${localV.toFixed(2)} m, surface=${bridgeWalkSurface} m, feet=${bridgeWalk.floor} m`)
  // Re-land at the verified door and check lateral blocking near midspan. At the
  // far ramp edge, collision recovery can correctly slide along the bridge axis.
  await page.keyboard.press('g');await page.waitForFunction(()=>window.quanzhou.state.air===true)
  await page.locator('#land').click();await page.waitForFunction(()=>window.quanzhou.state.air===false)
  await page.keyboard.down('Shift');await page.keyboard.down('w');await page.waitForTimeout(2500);await page.keyboard.up('w');await page.keyboard.up('Shift')
  const bridgeDeckWalk=await state(),deckU=(bridgeDeckWalk.x-bridgeX)*c-(bridgeDeckWalk.z-bridgeZ)*s
  assert.ok(Math.abs(deckU)<.35&&Math.abs(bridgeDeckWalk.floor-1.62)<.04,`walking along the center span should stay on the 1.62 m deck, local u=${deckU.toFixed(2)} m, feet=${bridgeDeckWalk.floor} m`)
  const beforeSide=bridgeDeckWalk
  await page.keyboard.down('d');await page.waitForTimeout(2800);await page.keyboard.up('d')
  const afterSide=await state(),sideTravel=Math.hypot(afterSide.x-beforeSide.x,afterSide.z-beforeSide.z)
  const sideU=(afterSide.x-bridgeX)*c-(afterSide.z-bridgeZ)*s
  const sideV=(afterSide.x-bridgeX)*s+(afterSide.z-bridgeZ)*c
  assert.ok(sideTravel<2.5&&Math.abs(sideU)<2.35,`bridge water-side collision should stop the player at the rail, moved ${sideTravel.toFixed(2)} m to local u=${sideU.toFixed(2)} m, v=${sideV.toFixed(2)} m, yaw=${beforeSide.yaw.toFixed(2)}→${afterSide.yaw.toFixed(2)}, heading=${beforeSide.heading.toFixed(2)}→${afterSide.heading.toFixed(2)}`)
  const sideSurface=await page.evaluate(([x,z])=>window.quanzhou.placeSurface(x,z),[afterSide.x,afterSide.z])
  assert.ok(sideSurface!==null&&sideSurface!==undefined&&Math.abs(afterSide.floor-sideSurface)<.04,`side collision should keep the player supported on the same bridge surface, got ${sideSurface} m / ${afterSide.floor} m`)
 }

 const landingFailures=[],landingDetails=[]

 for(const {group,places} of groupPlaces){
  const representative=places[0]
  await page.evaluate(id=>window.quanzhou.flyPlace(id),representative.id)
  await page.waitForFunction(()=>window.quanzhou.state.air===true)
  assert.equal(await page.locator('#landmarkName').innerText(),representative.name,`${group} free-aerial label`)
  const height=Number((await page.locator('#heightValue').innerText()).replace(/\D/g,''))
  assert.ok(height<=Math.max(35,representative.radius*1.75+10),`${group} near view should frame its model. Height ${height} m for radius ${representative.radius} m`)
  assert.equal(await page.locator('#viewRange [data-range="0"]').getAttribute('aria-pressed'),'true','the near preset should match the initial view')
  await screenshot(`QA-v03-${group}-aerial`)
  await page.locator('#viewRange [data-range="1"]').click()
  await page.waitForFunction(()=>document.querySelector('#viewRange [data-range="1"]').getAttribute('aria-pressed')==='true')
  await page.locator('#viewRange [data-range="2"]').click()
  await page.waitForFunction(()=>document.querySelector('#viewRange [data-range="2"]').getAttribute('aria-pressed')==='true')
  await page.locator('#eyeLevel').click()
  await page.waitForFunction(()=>document.querySelector('#eyeLevel').getAttribute('aria-pressed')==='true')
  await page.locator('#viewRange [data-range="0"]').click()
  await page.waitForFunction(()=>document.querySelector('#viewRange [data-range="0"]').getAttribute('aria-pressed')==='true')
  for(const place of places){
   const expected=await page.evaluate(id=>window.quanzhou.landingPlace(id),place.id)
   if(!expected||!Number.isFinite(expected.x)||!Number.isFinite(expected.z)){
    landingFailures.push(`${place.id} has no finite landing`);continue
   }
   const requestedProbe=await page.evaluate(([x,z])=>window.quanzhou.probePoint(x,z),[expected.x,expected.z])
   await page.evaluate(id=>window.quanzhou.walkPlace(id),place.id)
   try{await page.waitForFunction(()=>window.quanzhou.state.air===false,{timeout:5000})}
   catch{landingFailures.push(`${place.id} could not enter walking mode`);continue}
   const grounded=await state(),error=Math.hypot(grounded.x-expected.x,grounded.z-expected.z)
   landingDetails.push({id:place.id,expected,actual:{x:grounded.x,z:grounded.z,floor:grounded.floor},errorMeters:error,requestedProbe})
   if(place.id==='js-shenhu-port'){
    await page.waitForFunction(()=>document.querySelector('#location small')?.textContent?.includes('晋江')&&document.querySelector('#location small')?.textContent?.includes('深沪'))
    const badge=await page.locator('#location small').innerText()
    assert.ok(!badge.includes('洛阳江'),`Shenhu should show its Jinjiang district and town, got ${badge}`)
   }
   if(error>=.05)landingFailures.push(`${place.id} landing coordinate error ${error.toFixed(3)} m`)
   if(!Number.isFinite(grounded.floor))landingFailures.push(`${place.id} landing has no finite walk surface`)
   await page.keyboard.press('g')
   await page.waitForFunction(()=>window.quanzhou.state.air===true)
   const aerial=await state(),returnError=Math.hypot(aerial.airTarget[0]-grounded.x,aerial.airTarget[1]-grounded.z)
   if(returnError>=.05)landingFailures.push(`${place.id} G return error ${returnError.toFixed(3)} m`)
  }
 }

 const huada=groupPlaces.flatMap(g=>g.places).find(place=>place.town==='华大街道')
 assert.ok(huada,'Fengze search coverage should include 华大街道')
 await page.keyboard.press('m');await page.locator('#cityTab').click();await page.locator('#placeSearch').fill('华大')
 assert.equal(await page.locator('#cityGo > div:visible').count(),1,'place search should match the town name')
 await page.locator('#cityGo > div:visible button').first().click()
 await page.waitForFunction(()=>window.quanzhou.state.air===true)
 assert.equal(await page.locator('#landmarkName').innerText(),huada.name)

 for(const [i,button] of (await page.locator('#stops [data-site]').all()).entries()){
  await button.click();await page.waitForTimeout(100)
  assert.ok((await state()).air,`legacy landmark ${i} should enter aerial mode`)
 }
 await page.locator('#toStreet').click();await page.waitForFunction(()=>window.quanzhou.state.air===false)
 await page.keyboard.press('r')
 const oldTownBefore=await state()
 await page.keyboard.down('Shift');await page.keyboard.down('w');await page.waitForTimeout(900);await page.keyboard.up('w');await page.keyboard.up('Shift')
 const oldTownAfter=await state()
 assert.ok(Math.hypot(oldTownAfter.x-oldTownBefore.x,oldTownAfter.z-oldTownBefore.z)>2,'old-town walking and sprinting should still move the player')
 await screenshot('05-web-oldtown-regression')

 const narrow=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1})
 narrow.on('pageerror',error=>errors.push(String(error)))
 const phoneStartupMs=await openReady(narrow)
 await narrow.keyboard.press('m');await narrow.locator('#cityTab').click();await narrow.locator('#placeSearch').fill('华大')
 await narrow.waitForTimeout(200)
 assert.ok(await narrow.locator('#placeSearch').isVisible(),'search should remain usable at phone width')
 assert.equal(await narrow.locator('#cityGo > div:visible').count(),1)
 const narrowLayout=await narrow.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,mapWidth:document.querySelector('#cityPlan').getBoundingClientRect().width,mapLabelFontPx:Number(document.querySelector('#cityPlan').dataset.labelFontScreenPx),searchWidth:document.querySelector('#placeSearch').getBoundingClientRect().width,rowHeight:document.querySelector('#cityGo > div:not([hidden])')?.getBoundingClientRect().height??0}))
 assert.ok(narrowLayout.mapWidth>220&&narrowLayout.searchWidth>180,`map and search should retain usable widths on phone: ${JSON.stringify(narrowLayout)}`)
 assert.ok(narrowLayout.mapLabelFontPx>=7.5,`phone overview labels should remain readable, got ${JSON.stringify(narrowLayout)}`)
 assert.ok(narrowLayout.rowHeight<65,`phone place actions should remain compact and readable: ${JSON.stringify(narrowLayout)}`)
 assert.ok(narrowLayout.scrollWidth<=narrowLayout.viewport+2,`phone layout should not scroll horizontally: ${JSON.stringify(narrowLayout)}`)
 await narrow.screenshot({path:'tests/06-web-narrow-map.jpg',quality:92})
 await narrow.close()

 assert.deepEqual(errors,[])
 const landingCount=groupPlaces.reduce((n,g)=>n+g.places.length,0)
 const report={type:'web-preview',startupMs,phoneStartupMs,oldFourLandmarks:'pass',placeCount:landingCount,groups:groupPlaces.map(g=>g.group),allLandingErrorsUnderMeters:.05,allGReturnErrorsUnderMeters:.05,landingFailures,landingDetails,legacyEvidence:legacyEvidence.length?'pass':'optional-file-missing-startup-pass',bridgeSurfaceContract:bridge?'pass':'unavailable',mapOverview:{contentWidthPx:mapCheck.contentWidth,contentHeightPx:mapCheck.contentHeight,canvasWidthPx:mapCheck.width,canvasHeightPx:mapCheck.height,labelCount:mapCheck.labelCount,labelNames:mapCheck.labelNames,labelFontScreenPx:mapCheck.labelFontScreenPx},radarExtentMeters:mapCheck.radarExtent,zoomedLabelCount:labelCountAfterZoom,nearMiddleFarEyeLevel:'pass',mapZoom:'pass',sourceView:'pass',townSearch:'pass',oldTownRegression:'pass',phoneLayout:'pass',narrowLayout,errors}
 await writeFile('tests/web-smoke.json',JSON.stringify(report,null,2))
 assert.deepEqual(landingFailures,[],'all new places should land on their declared coordinates with G returning exactly')
 console.log('PASS web smoke',JSON.stringify(report))
}finally{await browser.close();server.httpServer.close()}
