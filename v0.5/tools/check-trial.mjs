import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {playURL} from './play-files.mjs'
import {trialSites} from '../src/car/trial.ts'

const out=resolve(process.env.SHOTS||'dist/test-trial')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',
 args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 for(const west of [false,true]){
  const errors=[],edition=west?'west':'city'
  const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
  p.on('pageerror',e=>{errors.push(String(e));console.error(e)})
  p.on('console',m=>{if(m.type()==='error'||/CONTEXT_LOST_WEBGL/.test(m.text()))errors.push(m.text())})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const click=s=>p.locator(s).click()
  const key=k=>p.keyboard.press(k)
  const read=()=>p.evaluate(()=>{
   const {car,market:{wallet,items,history},avatar}=window.quanzhou
   return {car,account:{wallet,items,history},avatar}
  })
  const snap=label=>p.screenshot({path:resolve(out,edition+'-'+label+'.jpg'),quality:91})
  const menu=()=>p.locator('#carMenu[open]').waitFor()
  const ready=()=>p.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'))
  await p.goto(playURL(west,'#drive'),{waitUntil:'commit'})
  await ready()
  const {account}=await read()
  assert.equal(account.wallet,0)
  assert.equal(account.items.s1,0)
  assert.deepEqual(account.history,[])
  for(const [i,site] of trialSites.entries()){
   if(i){
    if(i===1)await click('#driveSites')
    else await key('f')
    await menu()
    assert.equal(await p.locator('#carPlaces button').count(),6)
    await click('#carPlaces [data-site="'+i+'"]')
   }
   const {car,account:current}=await read()
   assert.ok(car.active&&car.trial&&car.id==='s1'&&car.index===i,JSON.stringify({site,car,errors}))
   assert.deepEqual(current,account)
   assert.ok(Math.hypot(car.x-site.x,car.z-site.z)<.001&&Number.isFinite(car.y),site.name)
   assert.ok(await p.locator('#s1-cockpit').isVisible())
   if(!i){
    await snap('drive')
    await key('t')
    await key('p')
    await p.locator('#photo').waitFor()
    assert.ok(await p.locator('#s1-cockpit').isHidden())
    await key('Escape')
    await p.locator('#s1-cockpit').waitFor()
    await key('Escape');await menu();await key('Escape')
    await key('b')
    assert.equal(await p.evaluate(()=>window.quanzhou.state.wet),true)
    await key('b')
    await key('m');await p.locator('#explorer[open]').waitFor()
    await key('Escape')
    assert.equal((await read()).car.active,true)
    await p.keyboard.down('w')
    await p.waitForFunction(()=>window.quanzhou.car.speed>1)
    await p.keyboard.up('w')
    await key('e')
    await p.waitForFunction(()=>!window.quanzhou.car.active)
    assert.ok((await read()).car.travel>.05)
   }else{
    const pedal=i===5?'s':'w'
    await p.keyboard.down(pedal)
    await p.waitForFunction(()=>window.quanzhou.car.travel>.12)
    await p.keyboard.up(pedal)
    await key('e')
    await p.waitForFunction(()=>!window.quanzhou.car.active)
   }
   const parked=await read()
   assert.ok(parked.car.placed&&parked.car.trial&&!parked.car.active,site.name)
   if(i===2){
    await key('c')
    await p.locator('#wardrobe[open]').waitFor()
    await p.locator('#look-face button[aria-pressed=false]').first().click()
    await click('#applyCast')
    assert.notEqual((await read()).avatar.face,parked.avatar.face)
   }
   await key('e')
   assert.ok((await read()).car.active,site.name+' re-entry')
   console.log(edition,site.name,'Y',car.y,'exit and re-entry OK')
  }
  await key('e')
  const bay=(await read()).car
  await key('8');await menu();await click('#resumeTrial')
  const resumed=(await read()).car
  assert.equal(resumed.active,true)
  assert.deepEqual([resumed.x,resumed.z,resumed.index],[bay.x,bay.z,bay.index])
  await key('e');await key('8');await menu()
  await click('#returnTrial')
  assert.ok(!(await read()).car.placed)
  assert.deepEqual((await read()).account,account)
  await p.setViewportSize({width:390,height:844})
  await click('#openPlay')
  for(const id of ['looks','emote','duelRide','tryCar'])await p.locator('#'+id).click({trial:true})
  await snap('menu')
  await click('#tryCar');await menu()
  await snap('sites')
  await click('#carPlaces [data-site="0"]')
  assert.ok((await read()).car.active)
  await p.reload({waitUntil:'commit'});await ready()
  assert.deepEqual((await read()).account,account)
  assert.ok((await read()).car.trial)
  await key('e');await key('8');await menu();await key('Escape');await key('y')
  await p.locator('#soupShop[open]').waitFor()
  assert.deepEqual(errors,[])
  console.log(edition,'free trial, reload, mobile controls and unchanged inventory OK')
  await p.close()
 }
}finally{await browser.close()}
