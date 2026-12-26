import {legacyMap,checkFlight,checkRoute} from '../tests/integration/explorer.mjs'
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
 const openReady=async(target,url=server.resolvedUrls.local[0])=>{
  const started=performance.now()
  await target.goto(url,{waitUntil:'domcontentloaded',timeout:12000})
  try{await target.waitForSelector('#loading',{state:'detached',timeout:Math.max(1,12000-(performance.now()-started))})}
  catch(error){throw new Error(`Web startup exceeded 12 seconds. ${String(error)}`)}
  const elapsed=Math.round(performance.now()-started)
  assert.ok(elapsed<=8000,`Web startup took ${elapsed} ms, expected at most 8000 ms`)
  return elapsed
 }
 const startupMs=await openReady(page)
 const panelState=target=>target.locator('#panel').evaluate(element=>({open:element.open,display:getComputedStyle(element).display,rect:element.getBoundingClientRect().toJSON()}))
 const defaultPanel=await panelState(page)
 assert.deepEqual({open:defaultPanel.open,display:defaultPanel.display},{open:false,display:'none'},`closed dialog should not cover the game on default load: ${JSON.stringify(defaultPanel)}`)
 const westPage=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1})
 await openReady(westPage,`${server.resolvedUrls.local[0]}#west`)
 const westPanel=await panelState(westPage)
 assert.deepEqual({open:westPanel.open,display:westPanel.display},{open:false,display:'none'},`#west should keep the panel closed: ${JSON.stringify(westPanel)}`)
 await checkFlight(westPage)
 await checkRoute(westPage)
 await westPage.close()
 await legacyMap(page)
 const openPanel=await panelState(page)
 assert.equal(openPanel.display,'flex','an open native dialog should use the map panel layout')
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>document.querySelector('#panel')?.open===false)
 const escapePanel=await panelState(page)
 assert.deepEqual({open:escapePanel.open,display:escapePanel.display},{open:false,display:'none'},`Escape should hide the closed dialog: ${JSON.stringify(escapePanel)}`)
 const state=()=>page.evaluate(()=>window.quanzhou.state)
 const screenshot=async name=>{await page.waitForTimeout(300);await page.screenshot({path:`tests/${name}.jpg`,quality:93})}
 await screenshot('01-web-oldtown-start')
 assert.equal((await state()).stage,0,'the legacy story should start at the clock tower')
 assert.equal(await page.locator('#stops [data-site]').count(),4,'the original four aerial landmarks should remain available')

 await legacyMap(page)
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
 await legacyMap(page)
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

 const streetIds=await page.evaluate(()=>window.quanzhou.streetIds)
 assert.ok(Array.isArray(streetIds)&&streetIds.length>=28,`the street integration should expose data for all target towns, got ${streetIds?.length??0} corridor ids`)
 const evidenceCoverage=await page.evaluate(ids=>{const q=window.quanzhou,rows=ids.map(id=>q.evidenceForStreet(id));return {linked:rows.filter(evidence=>evidence.length>0).length,frames:rows.filter(evidence=>evidence.some(source=>source.kind==='frame')).length,previews:rows.filter(evidence=>evidence.some(source=>source.kind==='preview')).length}},streetIds)
 assert.ok(!(await page.evaluate(()=>window.quanzhou.streetEvidence.some(source=>source.id==='media-lizhong-tumen-guanyue-cctv-0001'))),'withdrawn CCTV evidence must not be exposed while its frame is misidentified')
 const ceylonAudit=await page.evaluate(()=>{const q=window.quanzhou,source=q.streetEvidence.find(item=>item.id==='media-lizhong-tumen-xilan-cctv-0001'||item.id==='lc-r2-silan-oldresidence-cctv-0001'||item.title?.includes('血脉里的潮汐')),corridor=q.streetIds.map(id=>q.getStreet(id)).find(item=>item.town==='鲤中街道'&&q.evidenceForStreet(item.id).some(row=>row.title?.includes('血脉里的潮汐')));return {sourceId:source?.id,sourceTown:source?.town,sourceTime:source?.time,sourceKind:source?.kind,sourceTitle:source?.title,corridorId:corridor?.id,linked:q.evidenceForStreet(corridor?.id??'').map(row=>({id:row.id,title:row.title,time:row.time,kind:row.kind}))}})
 assert.ok(ceylonAudit.sourceId&&ceylonAudit.corridorId,`the corrected Xilan frame should be available and linked to the Tumen Street route: ${JSON.stringify(ceylonAudit)}`)
 assert.equal(ceylonAudit.sourceTown,'鲤中街道')
 assert.equal(ceylonAudit.sourceTime,'00:00:45')
 assert.equal(ceylonAudit.sourceKind,'preview','the corrected public source should retain the media group preview classification')
 assert.ok(ceylonAudit.sourceTitle.includes('血脉里的潮汐'))
 const streetRenderTotals=await page.evaluate(()=>{const stats=window.quanzhou.streetRenderStats,rows=stats.byCorridor;return {requested:stats.requestedBuildings,rendered:stats.buildings,skipped:stats.skippedBuildings,byCorridorRequested:rows.reduce((sum,row)=>sum+row.requested,0),byCorridorRendered:rows.reduce((sum,row)=>sum+row.rendered,0),byCorridorSkipped:rows.reduce((sum,row)=>sum+row.skipped,0)}})
 assert.equal(streetRenderTotals.byCorridorRequested,streetRenderTotals.requested,'per-street requested model counts should exclude unrelated scene geometry')
 assert.equal(streetRenderTotals.byCorridorRendered,streetRenderTotals.rendered,'per-street retained models should sum to the retained street model total')
 assert.equal(streetRenderTotals.byCorridorSkipped,streetRenderTotals.skipped,'per-street skipped models should sum to skippedBuildings only')
 assert.equal(streetRenderTotals.rendered+streetRenderTotals.skipped,streetRenderTotals.requested,'street model counts should partition into retained and skipped models')
 const duplicateEvidence=await page.evaluate(()=>{const seen=new Map(),duplicates=[];for(const source of window.quanzhou.streetEvidence){if(!source.url)continue;const url=new URL(source.url);url.hash='';const key=`${url.toString().replace(/\/$/,'').toLowerCase()}|${source.time||''}|${source.kind||''}`;if(seen.has(key)&&seen.get(key)!==source.id)duplicates.push([seen.get(key),source.id]);else seen.set(key,source.id)}return duplicates})
 assert.deepEqual(duplicateEvidence,[],'the same footage frame should not be duplicated under different evidence ids')
 assert.equal(Number(await page.locator('#cityPlan').getAttribute('data-street-count')),streetIds.length,'overview should draw every registered street corridor')
 await page.locator('#streetTab').click()
 await page.waitForFunction(()=>!document.querySelector('#streetPane').hidden)
 assert.equal(await page.locator('#cityTab').getAttribute('aria-pressed'),'false','only the active street tab should be selected')
 assert.equal(await page.locator('#streetTab').getAttribute('aria-pressed'),'true')
 await page.locator('#streetEvidenceFilter').selectOption('linked')
 await page.locator('#streetSearch').fill(ceylonAudit.corridorId)
 assert.equal(await page.locator('#streetRows .streetRow').count(),1,'the corrected Xilan preview should make Tumen Street discoverable under the evidence filter')
 await page.locator('#streetRows .streetRow button').first().click()
 const ceylonDetails=await page.locator('#streetDetails').innerText()
 assert.ok(ceylonDetails.includes('预览')&&ceylonDetails.includes(ceylonAudit.sourceTitle)&&ceylonDetails.includes('00:00:45')&&ceylonDetails.includes('锡兰世家'),'Tumen Street should show the correctly classified preview, timestamp, and visible sign')
 await page.locator('#streetEvidenceFilter').selectOption('all')
 await page.locator('#streetSearch').fill('')
 const panelStreetId=ceylonAudit.corridorId
 assert.ok(panelStreetId,'a street with a safe landing should be available for the dialog-close audit')
 await page.evaluate(id=>window.quanzhou.walkStreet(id),panelStreetId)
 await page.waitForFunction(()=>window.quanzhou.state.air===false)
 await page.waitForFunction(()=>document.querySelector('#location small')?.textContent?.includes('鲤中')&&document.querySelector('#location-name')?.textContent?.includes('涂门街'))
 const selectedStreetHud=await page.evaluate(()=>({town:document.querySelector('#location small')?.textContent,street:document.querySelector('#location-name')?.textContent}))
 assert.ok(selectedStreetHud.town?.includes('鲤中')&&selectedStreetHud.street?.includes('涂门街'),`walk HUD should prioritize the selected street and town: ${JSON.stringify(selectedStreetHud)}`)
 const walkPanel=await panelState(page)
 assert.deepEqual({open:walkPanel.open,display:walkPanel.display},{open:false,display:'none'},`street walking should close and hide the dialog: ${JSON.stringify(walkPanel)}`)
 await page.evaluate(id=>window.quanzhou.flyStreet(id),panelStreetId)
 await page.waitForFunction(()=>window.quanzhou.state.air===true)
 const aerialPanel=await panelState(page)
 assert.deepEqual({open:aerialPanel.open,display:aerialPanel.display},{open:false,display:'none'},`street aerial mode should keep the dialog hidden: ${JSON.stringify(aerialPanel)}`)
 await page.evaluate(id=>window.quanzhou.walkStreet(id),panelStreetId)
 await page.waitForFunction(()=>window.quanzhou.state.air===false)
 const distantStreetId=await page.evaluate(ids=>ids.find(id=>window.quanzhou.getStreet(id)?.town==='英林镇'&&window.quanzhou.streetLanding(id)),streetIds)
 assert.ok(distantStreetId,'a distant street should be available for HUD location recovery')
 await page.evaluate(id=>window.quanzhou.walkStreet(id),distantStreetId)
 const distantStreet=await page.evaluate(id=>window.quanzhou.getStreet(id),distantStreetId)
 await page.waitForFunction(({town,name})=>document.querySelector('#location small')?.textContent?.includes(town)&&document.querySelector('#location-name')?.textContent?.includes(name),{town:'英林',name:distantStreet.name})
 const distantHud=await page.evaluate(()=>({town:document.querySelector('#location small')?.textContent,street:document.querySelector('#location-name')?.textContent}))
 assert.ok(distantHud.town?.includes('英林')&&distantHud.street?.includes(distantStreet.name),`HUD should switch to the newly selected distant route instead of retaining the old-town label: ${JSON.stringify(distantHud)}`)
 const panelVisibility={default:'pass',westHash:'pass',escape:'pass',streetWalk:'pass',streetAerial:'pass'}
 await legacyMap(page,'streetTab')
 const desktopStreetLayout=await page.evaluate(()=>({aside:document.querySelector('#cityAtlas aside').getBoundingClientRect().width,map:document.querySelector('#cityPlan').getBoundingClientRect().width}))
 assert.ok(desktopStreetLayout.aside>=290,`desktop street details need a readable sidebar width: ${JSON.stringify(desktopStreetLayout)}`)
 const initialStreetRows=await page.locator('#streetRows .streetRow').count()
 assert.ok(initialStreetRows>0,'street mode should render searchable corridor rows')
 assert.ok(initialStreetRows<=60,`street rows should render in bounded batches, initially got ${initialStreetRows}`)
 let loadedStreetRows=initialStreetRows
 if(streetIds.length>60){
  assert.ok(await page.locator('#streetMore').isVisible(),'large street catalog should expose a load-more control')
  await page.locator('#streetMore').click()
  loadedStreetRows=await page.locator('#streetRows .streetRow').count()
  assert.equal(loadedStreetRows,Math.min(120,streetIds.length),'load-more should append one bounded batch')
 }
 const lastStreetId=streetIds.at(-1),lastStreet=await page.evaluate(id=>window.quanzhou.getStreet(id),lastStreetId)
 await page.locator('#streetSearch').fill(lastStreetId)
 assert.equal(await page.locator('#streetRows .streetRow').count(),1,'street search should search the full catalog, including entries beyond the visible batch')
 await page.locator('#streetRows .streetRow button').first().click()
 assert.ok((await page.locator('#streetDetails').innerText()).includes(lastStreet.name),'selecting a search result should show its matching details')
 const firstStreetId=await page.evaluate(ids=>ids.find(id=>window.quanzhou.getStreet(id)?.buildings?.length>0),streetIds)
 assert.ok(firstStreetId,'at least one street should provide building-level parameters')
 await page.locator('#streetSearch').fill(firstStreetId)
 assert.equal(await page.locator('#streetRows .streetRow').count(),1)
 assert.equal(await page.locator('#streetDetails').isVisible(),false,'details should collapse when the selected route is filtered out')
 const firstStreet=await page.evaluate(id=>window.quanzhou.getStreet(id),firstStreetId)
 const renderStatus=await page.evaluate(id=>window.quanzhou.getStreetRenderStatus(id),firstStreetId)
 assert.ok(renderStatus,'county rendering should report retained and avoided buildings per street')
 assert.equal(renderStatus.requested,firstStreet.buildings.length,'render request count should match source building parameters')
 assert.equal(renderStatus.rendered+renderStatus.skipped,renderStatus.requested,'each requested model should be either renderable or avoided')
 assert.ok(Array.isArray(renderStatus.skippedItems),'the county should expose per-building avoidance reasons')
 assert.equal(renderStatus.skippedItems.length,renderStatus.skipped,'every avoided building should have an explanation record')
 assert.ok(renderStatus.skippedItems.every(item=>item.id&&item.reason),'each avoided building should identify its id and reason')
 await page.locator('#streetEvidenceFilter').selectOption('buildings')
 assert.ok(await page.locator('#streetRows .streetRow').count()>0,'the has-buildings filter should find parameterized streets')
 const buildingRows=await page.locator('#streetRows .streetRow').evaluateAll(rows=>rows.map(row=>Number(row.dataset.buildingCount)))
 assert.ok(buildingRows.every(count=>count>0))
 await page.locator('#streetSearch').fill('')
 await page.locator('#streetEvidenceFilter').selectOption('rendered')
 assert.ok(await page.locator('#streetRows .streetRow').count()>0,'the retained-building filter should find street geometry that passed collision and avoidance checks')
 await page.locator('#streetEvidenceFilter').selectOption('all')
 const recordedStreet=await page.evaluate(ids=>ids.map(id=>({id,evidence:window.quanzhou.evidenceForStreet(id)})).find(item=>item.evidence.length>0),streetIds)
 let linkedEvidenceStatus='pending'
 if(recordedStreet){
  await page.locator('#streetSearch').fill(recordedStreet.id)
  await page.locator('#streetEvidenceFilter').selectOption('linked')
  assert.equal(await page.locator('#streetRows .streetRow').count(),1,'the footage filter should find a street with linked evidence')
  assert.ok(Number(await page.locator('#streetRows .streetRow').first().getAttribute('data-evidence-count'))>0)
  linkedEvidenceStatus='pass'
 }
 const frameStreet=await page.evaluate(ids=>ids.map(id=>({id,evidence:window.quanzhou.evidenceForStreet(id)})).find(item=>item.evidence.some(source=>source.kind==='frame')),streetIds)
 let linkedFrameStatus='pending'
 if(frameStreet){
  await page.locator('#streetSearch').fill(frameStreet.id)
  await page.locator('#streetEvidenceFilter').selectOption('frame')
  assert.equal(await page.locator('#streetRows .streetRow').count(),1,'the actual-frame filter should find a filmed route')
  await page.locator('#streetRows .streetRow button').first().click()
  assert.ok((await page.locator('#streetDetails').innerText()).includes('实拍帧'),'the filmed route should label its linked frame as a real captured frame')
  linkedFrameStatus='pass'
 }
 const bothStreet=await page.evaluate(ids=>ids.map(id=>({id,evidence:window.quanzhou.evidenceForStreet(id),stats:window.quanzhou.getStreetRenderStatus(id)})).find(item=>item.evidence.some(source=>source.kind==='frame')&&item.stats?.rendered>0),streetIds)
 let retainedAndFrameStatus='pending'
 if(bothStreet){
  await page.locator('#streetSearch').fill(bothStreet.id)
  await page.locator('#streetEvidenceFilter').selectOption('rendered-frame')
  assert.ok(await page.locator('#streetRows .streetRow').count()>0,'the combined filter should find a route with both a retained model and a real footage frame')
  await page.locator('#streetRows .streetRow button').first().click()
  assert.ok((await page.locator('#streetDetails').innerText()).includes(bothStreet.evidence.find(source=>source.kind==='frame').title),'street details should show the exact linked public source')
  retainedAndFrameStatus='pass'
 }
 await page.locator('#streetEvidenceFilter').selectOption('all')
 await page.locator('#streetSearch').fill(firstStreetId)
 assert.ok(firstStreet&&firstStreet.buildings?.length>0,`the first street should have per-building parameters, got ${firstStreet?.buildings?.length??0}`)
 await page.locator('#streetRows .streetRow').first().locator('button').first().click()
 const streetPanel=await page.locator('#streetDetails').innerText()
 assert.ok(streetPanel.includes('影像出处')&&streetPanel.includes('沿街建筑参数'),'street details should show video sources and building parameters')
 const townFrameStreet=await page.evaluate(ids=>ids.map(id=>({id,corridor:window.quanzhou.getStreet(id)})).find(item=>window.quanzhou.streetEvidence.some(source=>source.kind==='frame'&&source.town===item.corridor.town)),streetIds)
 assert.ok(townFrameStreet,'a town with real footage should be discoverable even when its frames are not bound to this street')
 await page.locator('#streetSearch').fill(townFrameStreet.id)
 await page.locator('#streetRows .streetRow button').first().click()
 const townIndex=page.locator('#streetDetails .townEvidenceIndex-frame')
 assert.ok(await townIndex.isVisible(),'street details should expose a town-level real-footage index')
 await townIndex.locator('summary').click()
 await page.waitForFunction(()=>document.querySelector('#streetDetails .townEvidenceIndex-frame')?.dataset.loaded==='true')
 const townEvidenceRecords=page.locator('#streetDetails .townEvidenceRecord')
 assert.ok(await townEvidenceRecords.count()>0,'town-level footage index should list records that are not route-bound')
 await townEvidenceRecords.first().locator('summary').click()
 const townEvidenceText=await townEvidenceRecords.first().innerText()
 assert.ok(townEvidenceText.includes('定位依据')&&townEvidenceText.includes('可见外观参数')&&townEvidenceText.includes('模型引用'),'town-level evidence should show time, location basis, visible appearance parameters and model-reference state')
 assert.ok(townEvidenceText.includes('待定位')||townEvidenceText.includes('已关联模型'),'town-level evidence should state whether a frame is bound to street/building models')
 assert.ok(await townEvidenceRecords.first().locator('a').count()>0,'town-level frame evidence should link to the real public program page')
 const previewIndexCases=[{town:'东湖街道',needle:'东湖公园'},{town:'开元街道',needle:'泉州西街'},{town:'鲤中街道',needle:'锡兰世家'}]
 for(const item of previewIndexCases){
  const routeId=await page.evaluate(town=>window.quanzhou.streetIds.find(id=>window.quanzhou.getStreet(id)?.town===town),item.town)
  assert.ok(routeId,`${item.town} should be available for its town-level preview index`)
  await page.locator('#streetSearch').fill(routeId)
  await page.locator('#streetEvidenceFilter').selectOption('all')
  await page.locator('#streetRows .streetRow button').first().click()
  const previewIndex=page.locator('#streetDetails .townEvidenceIndex-preview')
  await previewIndex.locator('summary').click()
  await page.waitForFunction(()=>document.querySelector('#streetDetails .townEvidenceIndex-preview')?.dataset.loaded==='true')
  const previewRecord=previewIndex.locator('.townEvidenceRecord').filter({hasText:item.needle}).first()
  assert.ok(await previewRecord.count()>0,`${item.town} preview index should include its expected public source`)
  await previewRecord.locator('summary').click()
  const previewText=await previewRecord.innerText()
  assert.ok(previewText.includes(item.needle)&&previewText.includes('已看预览'),`${item.town} should keep its preview-only program source searchable in a separate town index`)
 }
 await page.locator('#streetSearch').fill(firstStreetId)
 await page.locator('#streetRows .streetRow').first().locator('button').first().click()
 assert.ok(Number(await page.locator('#cityPlan').getAttribute('data-street-focus-zoom'))>1,'selecting a street should focus the map on its neighborhood')
 assert.equal(await page.locator('#cityPlan').getAttribute('data-selected-street-id'),firstStreetId,'selected corridor should be highlighted on the map')
 const streetDoor=await page.evaluate(id=>window.quanzhou.streetLanding(id),firstStreetId)
 assert.ok(streetDoor&&Number.isFinite(streetDoor.x)&&Number.isFinite(streetDoor.z)&&Number.isFinite(streetDoor.a),'streetLanding should expose a finite entry and heading')
 await page.evaluate(id=>window.quanzhou.flyStreet(id),firstStreetId)
 await page.waitForFunction(()=>window.quanzhou.state.air===true)
 assert.equal(await page.locator('#landmarkName').innerText(),firstStreet.name,'flyStreet should frame the selected street')
 await page.locator('#land').click();await page.waitForFunction(()=>window.quanzhou.state.air===false)
 const streetGround=await state()
 assert.ok(Math.hypot(streetGround.x-streetDoor.x,streetGround.z-streetDoor.z)<.05,'street landing should start at its declared entry')
 const streetProbe=await page.evaluate(([x,z])=>window.quanzhou.probePoint(x,z),[streetGround.x,streetGround.z])
 assert.ok(streetProbe.floor!==null&&!streetProbe.blocked,'street entry should be on an unblocked walk surface')
 await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w')
 const streetWalk=await state()
 assert.ok(Math.hypot(streetWalk.x-streetGround.x,streetWalk.z-streetGround.z)>.2,'street walking should move continuously from the selected entry')
 await page.keyboard.press('g');await page.waitForFunction(()=>window.quanzhou.state.air===true)
 const streetReturn=await state()
 assert.ok(Math.hypot(streetReturn.airTarget[0]-streetWalk.x,streetReturn.airTarget[1]-streetWalk.z)<.05,'G should return to the exact street walking point')
 const westGReturnId='lc-r2-osm-road-lc-0bc4a611091a815f'
 assert.ok(streetIds.includes(westGReturnId),'the reported West Street G-return route should be present')
 await page.evaluate(id=>window.quanzhou.walkStreet(id),westGReturnId)
 await page.waitForFunction(()=>window.quanzhou.state.air===false)
 const westStreetGround=await state(),westStreetDoor=await page.evaluate(id=>window.quanzhou.streetLanding(id),westGReturnId)
 assert.ok(westStreetDoor&&Math.hypot(westStreetGround.x-westStreetDoor.x,westStreetGround.z-westStreetDoor.z)<.05,'West Street should walk from its declared entry')
 await page.keyboard.press('g');await page.waitForFunction(()=>window.quanzhou.state.air===true)
 const westStreetGReturn=await state()
 const westStreetGReturnError=Math.hypot(westStreetGReturn.airTarget[0]-westStreetGround.x,westStreetGReturn.airTarget[1]-westStreetGround.z)
 assert.ok(westStreetGReturnError<.05,`G from the West Street walking entry should open aerial at the current position, got ${westStreetGReturnError.toFixed(3)} m error`)
 await page.evaluate(id=>window.quanzhou.flyStreet(id),lastStreetId)
 await page.waitForFunction(name=>document.querySelector('#landmarkName')?.textContent===name,lastStreet.name)
 await page.evaluate(id=>window.quanzhou.walkStreet(id),lastStreetId)
 await page.waitForFunction(()=>window.quanzhou.state.air===false)
 const secondStreetGround=await state(),secondStreetDoor=await page.evaluate(id=>window.quanzhou.streetLanding(id),lastStreetId)
 assert.ok(Math.hypot(secondStreetGround.x-secondStreetDoor.x,secondStreetGround.z-secondStreetDoor.z)<.05,'a second street jump should start at its own declared entry')
 await page.keyboard.press('g');await page.waitForFunction(()=>window.quanzhou.state.air===true)
 const secondStreetReturn=await state()
 assert.ok(Math.hypot(secondStreetReturn.airTarget[0]-secondStreetGround.x,secondStreetReturn.airTarget[1]-secondStreetGround.z)<.05,'G should return to the exact entry of the second street')
 const poolStreetId='jn-r2-road-38b17fcd27eca25f'
 assert.ok(streetIds.includes(poolStreetId),'the reported blocked Chidian Town entry should be present in the integrated data')
 const poolStreetLanding=await page.evaluate(id=>window.quanzhou.streetLanding(id),poolStreetId)
 assert.ok(poolStreetLanding&&Number.isFinite(poolStreetLanding.x)&&Number.isFinite(poolStreetLanding.z),'resolved Chidian landing should be finite')
 const poolStreetProbe=await page.evaluate(([x,z])=>window.quanzhou.probePoint(x,z),[poolStreetLanding.x,poolStreetLanding.z])
 assert.ok(poolStreetProbe.floor!==null&&!poolStreetProbe.blocked,'resolved Chidian landing should be on safe walkable ground')
 await page.evaluate(id=>window.quanzhou.flyStreet(id),poolStreetId)
 await page.waitForFunction(()=>window.quanzhou.state.air===true)
 const poolAir=await state()
 assert.ok(Math.hypot(poolAir.airTarget[0]-poolStreetLanding.x,poolAir.airTarget[1]-poolStreetLanding.z)<.05,'Chidian aerial preview should use the resolved safe landing')
 await page.evaluate(id=>window.quanzhou.walkStreet(id),poolStreetId)
 await page.waitForFunction(()=>window.quanzhou.state.air===false)
 const poolGround=await state()
 assert.ok(Math.hypot(poolGround.x-poolStreetLanding.x,poolGround.z-poolStreetLanding.z)<.05,'Chidian walk should use the same resolved safe landing as the preview')
 const poolGroundProbe=await page.evaluate(([x,z])=>window.quanzhou.probePoint(x,z),[poolGround.x,poolGround.z])
 assert.ok(poolGroundProbe.floor!==null&&!poolGroundProbe.blocked,'Chidian walk should not place the player inside an obstacle')
 await page.keyboard.press('g');await page.waitForFunction(()=>window.quanzhou.state.air===true)
 const safeEntryAudit=await page.evaluate(ids=>{const q=window.quanzhou,failures=[],shifted=[];for(const id of ids){const declared=q.streetDeclaredLanding(id),resolved=q.streetLanding(id);if(!resolved){failures.push(`${id} has no resolved entrance`);continue}const probe=q.probePoint(resolved.x,resolved.z);if(probe.floor===null||probe.blocked)failures.push(`${id} resolved entrance is still blocked`);if(declared&&Math.hypot(declared.x-resolved.x,declared.z-resolved.z)>.01)shifted.push({id,declared,resolved})}let maxPreviewError=0,maxWalkError=0;for(const item of shifted){q.flyStreet(item.id);const air=q.state;const previewError=air.airTarget?Math.hypot(air.airTarget[0]-item.resolved.x,air.airTarget[1]-item.resolved.z):Infinity;q.walkStreet(item.id);const ground=q.state,probe=q.probePoint(ground.x,ground.z),walkError=Math.hypot(ground.x-item.resolved.x,ground.z-item.resolved.z);maxPreviewError=Math.max(maxPreviewError,previewError);maxWalkError=Math.max(maxWalkError,walkError);if(!air.air||previewError>.05||walkError>.05||probe.floor===null||probe.blocked)failures.push(`${item.id} aerial/walk resolved landing mismatch or collision`)}return {count:ids.length,shifted:shifted.length,shiftedIds:shifted.map(item=>item.id),maxPreviewError,maxWalkError,failures}},streetIds)
 assert.ok(safeEntryAudit.shifted>=1,'the resolved-entry audit should exercise blocked entries from the 9-entry review')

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
 await legacyMap(page);await page.locator('#placeSearch').fill('华大')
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
 await legacyMap(narrow);await narrow.locator('#placeSearch').fill('华大')
 await narrow.waitForTimeout(200)
 assert.ok(await narrow.locator('#placeSearch').isVisible(),'search should remain usable at phone width')
 assert.equal(await narrow.locator('#cityGo > div:visible').count(),1)
 const phoneOverviewLayout=await narrow.evaluate(()=>({searchWidth:document.querySelector('#placeSearch').getBoundingClientRect().width,rowHeight:document.querySelector('#cityGo > div:not([hidden])')?.getBoundingClientRect().height??0}))
 await narrow.locator('#streetTab').click()
 assert.ok(await narrow.locator('#streetPane').isVisible(),'street search should stay usable at phone width')
 await narrow.locator('#streetSearch').fill('青阳')
 assert.ok(await narrow.locator('#streetRows .streetRow:visible').count()>0,'phone street search should match the town name')
 await narrow.locator('#streetSearch').fill(firstStreetId)
 await narrow.locator('#streetRows .streetRow button').first().click()
 assert.ok(await narrow.locator('#streetDetails').isVisible(),'phone street selection should open the dedicated details view')
 const phoneStreetDetails=await narrow.locator('#streetDetails').innerText()
 assert.ok(phoneStreetDetails.includes(firstStreet.name)&&phoneStreetDetails.includes('沿街建筑参数'),'phone details should show the selected route title and building parameters')
 assert.equal(await narrow.locator('#streetRows').isVisible(),false,'phone details should not be pushed below the entire street list')
 await narrow.locator('#streetDetails').evaluate(element=>element.scrollTop=0)
 const phoneDetailsLayout=await narrow.evaluate(()=>{const container=document.querySelector('#streetDetails'),title=container.querySelector('h4'),params=[...container.querySelectorAll('h4')].find(item=>item.textContent.includes('沿街建筑参数')),box=(element)=>{const r=element?.getBoundingClientRect();return r?{top:r.top,bottom:r.bottom,height:r.height}:null},outer=container.getBoundingClientRect();return {width:outer.width,height:outer.height,scrollHeight:container.scrollHeight,title:box(title),params:box(params),viewport:innerHeight}})
 assert.ok(phoneDetailsLayout.height>=240,`phone details need a useful visible height: ${JSON.stringify(phoneDetailsLayout)}`)
 assert.ok(phoneDetailsLayout.title&&phoneDetailsLayout.title.top>=0&&phoneDetailsLayout.title.bottom<=phoneDetailsLayout.viewport,`phone street title should be visible in the viewport: ${JSON.stringify(phoneDetailsLayout)}`)
 assert.ok(phoneDetailsLayout.params&&phoneDetailsLayout.params.top>=phoneDetailsLayout.title.top&&phoneDetailsLayout.params.bottom<=phoneDetailsLayout.title.bottom+phoneDetailsLayout.height,`phone building-parameter heading should be reachable in the dedicated details pane: ${JSON.stringify(phoneDetailsLayout)}`)
 const narrowLayout=await narrow.evaluate(()=>({viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,mapWidth:document.querySelector('#cityPlan').getBoundingClientRect().width,mapLabelFontPx:Number(document.querySelector('#cityPlan').dataset.labelFontScreenPx)}))
 Object.assign(narrowLayout,phoneOverviewLayout)
 assert.ok(narrowLayout.mapWidth>220&&narrowLayout.searchWidth>180,`map and search should retain usable widths on phone: ${JSON.stringify(narrowLayout)}`)
 assert.ok(narrowLayout.mapLabelFontPx>=7.5,`phone overview labels should remain readable, got ${JSON.stringify(narrowLayout)}`)
 assert.ok(narrowLayout.rowHeight<65,`phone place actions should remain compact and readable: ${JSON.stringify(narrowLayout)}`)
 assert.ok(narrowLayout.scrollWidth<=narrowLayout.viewport+2,`phone layout should not scroll horizontally: ${JSON.stringify(narrowLayout)}`)
 await narrow.screenshot({path:'tests/06-web-narrow-map.jpg',quality:92})
 await narrow.close()

 assert.deepEqual(errors,[])
 const landingCount=groupPlaces.reduce((n,g)=>n+g.places.length,0)
 const report={type:'web-preview',startupMs,phoneStartupMs,oldFourLandmarks:'pass',panelVisibility,ceylonAudit,evidenceCoverage,placeCount:landingCount,groups:groupPlaces.map(g=>g.group),streetCount:streetIds.length,streetList:{initialRows:initialStreetRows,afterOneLoadMore:loadedStreetRows,fullCatalogSearch:'pass',staleDetailsCollapsed:'pass',buildingFilter:'pass',retainedBuildingFilter:'pass',linkedSourceFilter:linkedEvidenceStatus,frameFilter:linkedFrameStatus,combinedFrameAndBuildingFilter:retainedAndFrameStatus,streetRenderTotals,townEvidenceIndex:'pass',townPreviewIndex:'pass',selectedStreetHud,distantHud},streetLandingErrorMeters:Math.hypot(streetGround.x-streetDoor.x,streetGround.z-streetDoor.z),streetWalkingMeters:Math.hypot(streetWalk.x-streetGround.x,streetWalk.z-streetGround.z),streetGReturnErrorMeters:Math.hypot(streetReturn.airTarget[0]-streetWalk.x,streetReturn.airTarget[1]-streetWalk.z),westStreetGReturnErrorMeters:westStreetGReturnError,secondStreetLandingErrorMeters:Math.hypot(secondStreetGround.x-secondStreetDoor.x,secondStreetGround.z-secondStreetDoor.z),secondStreetGReturnErrorMeters:Math.hypot(secondStreetReturn.airTarget[0]-secondStreetGround.x,secondStreetReturn.airTarget[1]-secondStreetGround.z),poolStreetLandingErrorMeters:Math.hypot(poolGround.x-poolStreetLanding.x,poolGround.z-poolStreetLanding.z),poolStreetPreviewErrorMeters:Math.hypot(poolAir.airTarget[0]-poolStreetLanding.x,poolAir.airTarget[1]-poolStreetLanding.z),poolStreetSafe:!poolGroundProbe.blocked,safeEntryAudit,allLandingErrorsUnderMeters:.05,allGReturnErrorsUnderMeters:.05,landingFailures,landingDetails,legacyEvidence:legacyEvidence.length?'pass':'optional-file-missing-startup-pass',bridgeSurfaceContract:bridge?'pass':'unavailable',mapOverview:{contentWidthPx:mapCheck.contentWidth,contentHeightPx:mapCheck.contentHeight,canvasWidthPx:mapCheck.width,canvasHeightPx:mapCheck.height,labelCount:mapCheck.labelCount,labelNames:mapCheck.labelNames,labelFontScreenPx:mapCheck.labelFontScreenPx},radarExtentMeters:mapCheck.radarExtent,zoomedLabelCount:labelCountAfterZoom,nearMiddleFarEyeLevel:'pass',mapZoom:'pass',streetFilterAndSources:linkedEvidenceStatus==='pass'&&linkedFrameStatus==='pass'&&retainedAndFrameStatus==='pass'?'pass':'source-link-pending',sourceView:'pass',townSearch:'pass',oldTownRegression:'pass',phoneLayout:'pass',phoneStreetDetails:phoneStreetDetails.slice(0,500),phoneDetailsLayout,desktopStreetLayout,streetFocusZoom:Number(await page.locator('#cityPlan').getAttribute('data-street-focus-zoom')),narrowLayout,errors}
 await writeFile('tests/web-smoke.json',JSON.stringify(report,null,2))
 assert.deepEqual(safeEntryAudit.failures,[],'all reported blocked entrances should resolve to the same safe point in the aerial preview and street walk')
 assert.deepEqual(landingFailures,[],'all new places should land on their declared coordinates with G returning exactly')
 console.log('PASS web smoke',JSON.stringify(report))
}finally{await browser.close();server.httpServer.close()}
