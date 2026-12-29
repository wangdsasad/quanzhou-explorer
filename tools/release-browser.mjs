import assert from 'node:assert/strict'
import {basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

async function checkStreet(p,start){
 assert.equal(await p.locator('#openDessert').count(),1)
 if(start==='drive'){
  assert.ok(await p.evaluate(()=>window.quanzhou.car.active))
  await p.keyboard.press('e')
  await p.waitForFunction(()=>!window.quanzhou.car.active)
 }
 if(start!=='looks')await p.keyboard.press('c')
 await p.locator('#wardrobe[open]').waitFor()
 if(start!=='looks'&&!await p.locator('#dress').isVisible())await p.locator('#customize').click()
 await p.locator('#dress').waitFor()
 await p.locator('#lookPage2').click()
 await p.locator('#look-cut button:nth-child(5)').click()
 await p.locator('#look-fringe').selectOption('5')
 await p.locator('#look-sidelocks').selectOption('2')
 assert.equal(await p.locator('#look-fringe').inputValue(),'5')
 assert.equal(await p.locator('#look-sidelocks').inputValue(),'2')
 await p.locator(start==='looks'?'#applyCast':'#cancelCast').click()
 await p.locator('#wardrobe').waitFor({state:'hidden'})
 await p.keyboard.press('7')
 await p.locator('#actionDialog[open]').waitFor()
 assert.equal(await p.locator('#wheelSlots button[data-clip]').count(),8)
 await p.keyboard.press('Escape')
}

async function checkTowns(p,start){
 assert.equal(await p.locator('#actionDialog').count(),1)
 const facts=await p.evaluate(()=>{
  const {terrain,worldSummary:w}=window.quanzhou
  return [w.towns,w.streets,w.ferries,terrain.enabled,terrain.cells,!!globalThis.__qzData]
 })
 assert.deepEqual(facts,[100,16012,2,start==='ride',start==='ride'?8640:0,false])
 await p.keyboard.press('y')
 await p.locator('#soupShop[open][data-station="prep"]').waitFor()
 assert.equal(await p.locator('.food-pan b').count(),24)
 // Esc exits an untouched order immediately. A started bowl needs confirmation.
 await p.keyboard.press('Escape')
 await p.locator('#soupShop').waitFor({state:'hidden'})
 await p.keyboard.press('y')
 await p.locator('#soupShop[open][data-station="prep"]').waitFor()
 const scoop=p.locator('[data-do="item"][data-val="4"]')
 await scoop.click()
 assert.equal(await scoop.getAttribute('aria-pressed'),'true')
 await p.keyboard.press('Escape')
 await p.locator('[data-do="leave"]').click()
 await p.locator('#soupShop').waitFor({state:'hidden'})

 // No frame or click between close and the next shortcut. Chromium can
 // dispatch that second key to a descendant of the previous dialog.
 const press=key=>p.keyboard.press(key)
 await press('5')
 await p.locator('#qz-mall[open]').waitFor()
 assert.equal(await p.evaluate(()=>window.quanzhou.market.tab),'store')
 await press('Escape')
 await press('6')
 await p.locator('#qz-mall[open]').waitFor()
 assert.equal(await p.evaluate(()=>window.quanzhou.market.tab),'bag')
 await press('Escape')
 await press('c')
 await p.locator('#wardrobe[open]').waitFor()
 await press('c')
 await press('y')
 await p.locator('#soupShop[open]').waitFor()
 await press('Escape')
 if(start==='west'){
  await press('4')
  await p.locator('#fireworkBook[open]').waitFor()
  await press('Escape')
  await press('y')
  await p.locator('#soupShop[open]').waitFor()
  await press('Escape')
 }
 await press('m')
 const search=p.locator('#explorer[open] input[type="search"]')
 await search.click()
 await p.keyboard.type('y4c56m78i')
 assert.equal(await search.inputValue(),'y4c56m78i')
 assert.deepEqual(await p.locator('dialog[open]').evaluateAll(list=>list.map(d=>d.id)),['explorer'])
 await press('Escape')
 await p.locator('#explorer').waitFor({state:'hidden'})
}

async function checkDuel(p){
 // The wrapper has no layout box. The fixed controls overlay the live map.
 const hud=p.locator('#duelHud:not([hidden])[data-phase="pick"]')
 await hud.locator('#duelHand button').first().waitFor()
 assert.equal(await hud.locator('#duelHand button:visible').count(),6)
 assert.ok(await hud.locator('#duelExit').isVisible())
 assert.equal(await p.evaluate(()=>window.quanzhou.duel.phase),'pick')
}

async function checkLink(p,hash){
 if(hash==='ride'||hash==='west'){
  const {state,terrain}=await p.evaluate(()=>({state:window.quanzhou.state,terrain:window.quanzhou.terrain.enabled}))
  assert.equal(state.ride,hash==='ride')
  assert.equal(terrain,hash==='ride')
 }else if(hash==='actions'){
  await p.locator('#actionDialog[open]').waitFor()
  await p.keyboard.press('1');await p.keyboard.press('Space')
  await p.waitForFunction(()=>window.quanzhou.action.id==='wave')
 }else if(hash==='duel'){
  await checkDuel(p)
 }else if(hash==='drive'||hash==='looks'){
  if(hash==='drive')assert.deepEqual(await p.evaluate(()=>{
   const {car,market}=window.quanzhou
   return [car.active,car.trial,car.index,market.wallet,market.items.s1]
  }),[true,true,0,0,0])
  await checkStreet(p,hash)
 }else if(hash==='delivery'){
  await p.locator('#dl-board[open] [data-accept="0"]').waitFor()
  const d=await p.evaluate(()=>window.quanzhou.delivery)
  assert.deepEqual([d.registered,d.stops,d.offers[0].shop,d.offers[0].stop],[20,23,'lanshi','old:0'])
 }else if(hash==='bingzhengtang'){
  await p.waitForFunction(()=>window.quanzhou.bingzhengtang?.ready)
  const shop=await p.evaluate(()=>window.quanzhou.bingzhengtang)
  assert.ok(shop.visible&&!shop.inside&&Math.abs(shop.u)<.01&&shop.depth<0)
 }else if(hash==='bus'){
  assert.equal(await p.evaluate(()=>window.quanzhou.bus.nearby),'钟楼')
  await p.keyboard.press('Enter')
  await p.locator('#busPanel[open]').waitFor()
 }else if(hash==='fireworks'){
  await p.locator('#fireworkBook[open]').waitFor()
  assert.equal(await p.locator('[data-piece]').count(),34)
 }else{
  await p.waitForFunction(()=>window.quanzhou.market.active)
  assert.equal(await p.evaluate(()=>window.quanzhou.market.tab),hash==='bag'?'bag':'store')
  if(hash==='garage'){
   await p.locator('.qz-detail[data-sku="nanfeng"]').waitFor()
   assert.equal(await p.locator('#qz-mall [data-item]').count(),5)
  }
 }
}

// Exercise the redirect pages themselves, not just a URL with the same hash.
// Use fresh browser storage per entry. Keep checking other files after a failure.
export async function checkEntries(entries){
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',
  args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const failures=[]
 try{
  for(const {version,file,start,hash,url} of entries){
   const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}})
   const errors=[]
   p.on('pageerror',e=>errors.push(String(e)))
   p.on('console',m=>{if(m.type()==='error'||/CONTEXT_LOST_WEBGL|解码失败/.test(m.text()))errors.push(m.text())})
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   try{
    const before=performance.now()
    await p.goto(pathToFileURL(file).href,{waitUntil:'commit'})
    if(url)await p.waitForURL(url,{waitUntil:'commit'})
    await p.waitForFunction(()=>window.quanzhou&&!document.getElementById('loading'))
    const ms=Math.round(performance.now()-before)
    assert.equal(version,'v0.5')
    const state=await p.evaluate(()=>{
     const {state,bus}=window.quanzhou
     return {start:document.body.dataset.start,ride:state.ride,stops:bus.platforms.length}
    })
    assert.equal(state.stops,1524)
    if(!hash||hash==='ride'||hash==='west'){
     await p.locator('#wardrobe.welcome #enterWorld').click()
     await p.locator('#wardrobe.creating #applyCast').click()
     await p.locator('#wardrobe').waitFor({state:'hidden'})
     assert.equal(await p.evaluate(()=>window.quanzhou.avatar.resident),true)
    }
    if(hash)await checkLink(p,hash)
    else{
     assert.equal(state.start,start)
     assert.equal(state.ride,start==='ride')
     await checkStreet(p,start)
     await checkTowns(p,start)
     await p.keyboard.press('i')
     await checkDuel(p)
     await p.keyboard.press('Escape')
     await p.keyboard.press('8')
     await p.locator('#carMenu[open]').waitFor()
     assert.equal(await p.locator('#carPlaces button').count(),6)
     await p.keyboard.press('Escape')
     await p.keyboard.press('o')
     await p.locator('#busPanel[open]').waitFor()
    }
    assert.deepEqual(errors,[])
    console.log('Offline entry',basename(file),hash??start,ms+' ms',state.stops+' platforms')
   }catch(error){
    console.error(file,error,errors)
    failures.push(error)
   }finally{await p.close()}
  }
 }finally{await browser.close()}
 if(failures.length)throw new AggregateError(failures,'Offline entry check failed')
}
