import {playURL} from './play-files.mjs'
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const out=process.env.SHOTS||'dist/test-actions'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[]
try{
 const page=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
 page.on('pageerror',error=>{errors.push(error);console.error(error)})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
 page.setDefaultTimeout(10000)
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let now=0,loop
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!loop||fn===loop)){loop=fn;return -1}
   return raf(fn)
  }
  window.advance=(ms)=>{
   now||=performance.now()
   while(ms>0){const d=Math.min(120,ms);loop(now+=d);ms-=d}
   const q=window.quanzhou
   return {action:q.action,motion:q.motion,photo:q.state.photo,visible:q.state.visible,prop:q.props.id}
  }
 })
 const step=(ms=40)=>page.evaluate(t=>window.advance(t),ms)
 const key=k=>page.keyboard.press(k)
 const click=s=>page.locator(s).click()
 const snap=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:93})
 const select=(s,value)=>page.locator(s).selectOption(String(value))
 async function load(file){
  await page.goto(playURL(file==='西街100米样板'))
  await page.waitForFunction(()=>!!window.quanzhou,null,{polling:100,timeout:50000})
  return step()
 }
 const range=async(s,n)=>page.locator(s).evaluate((el,n)=>{
  el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}))
 },n)
 const open=async()=>{await key('7');await page.locator('#actionDialog').waitFor({state:'visible'})}
 const wheel=()=>page.locator('#wheelSlots button[data-clip]').evaluateAll(items=>items.map(b=>b.dataset.clip))
 const defaults=['wave','jiahao-medley','clap','cheer','stretch','dance','squat','duel']
 const jiahao=['dj','freeze','shot','fists','march','rain','medley'].map(id=>'jiahao-'+id)
 async function slot(n){
  await key(String(n))
  assert.ok(await page.locator('#actionWheel').isVisible(),'Digits must wait for Space')
  assert.equal(await page.locator('#wheelSlots button').nth(n-1).getAttribute('aria-pressed'),'true')
  assert.equal(await page.locator('#wheelSlots [aria-pressed=true]').count(),1)
  await key('Space')
 }
 async function reload(){
  await page.reload()
  await page.waitForFunction(()=>!!window.quanzhou,null,{polling:100,timeout:50000})
  await step()
 }
 assert.equal((await load('西街100米样板')).motion.ride,false)
 await snap('start')
 await open();await snap('wheel')
 assert.deepEqual(await wheel(),defaults)
 await slot(1)
 assert.equal((await step(1020)).action.id,'wave')
 await key('p');await click('#faceLens');await range('#poseTime',1.25)
 const frozen=await step(300)
 assert.equal(frozen.visible,true);assert.equal(frozen.action.paused,true)
 assert.equal(frozen.action.time,1.25)
 await snap('photo')
 await key('c');assert.equal((await step()).visible,false)
 await key('c');await key('w')
 assert.deepEqual((await step()).motion.wrists,frozen.motion.wrists)
 const photo=page.waitForEvent('download')
 await key('Enter');assert.match((await photo).suggestedFilename(),/png$/)
 await key('p');assert.equal((await step(2300)).action.id,null)
 console.log('Single, photo scrub, facing, freeze and PNG OK')
 await open();await click('#wheelSlots [data-clip="jiahao-medley"]')
 assert.equal((await step(430)).action.id,'jiahao-medley')
 await key('x');await step(450)
 await open();await key('j')
 assert.deepEqual(await wheel(),[...jiahao,'duel'])
 await snap('jiahao-wheel');await slot(1)
 assert.equal((await step(520)).action.id,'jiahao-dj')
 await key('x');await step(450)
 await open();await key('l')
 await page.locator('#poseList').waitFor()
 await snap('list');await click('[title="收藏提线木偶舞"]');await slot(2)
 assert.equal((await wheel())[1],'puppet')
 await slot(2)
 assert.equal((await step(2700)).action.id,'puppet')
 await key('w');assert.equal((await step(520)).action.id,null)
 await key('1');assert.equal((await step()).prop,1)
 await open();await slot(7)
 const squat=await step(1280)
 assert.equal(squat.prop,0);assert.equal(squat.action.id,'squat')
 assert.ok(squat.motion.hip<.49)
 await key('2');assert.equal((await step()).action.id,null)
 await key('x');await step(450)
 await page.keyboard.down('7');await page.locator('#wheelSlots [data-clip="dance"]').hover()
 await page.keyboard.up('7');assert.equal((await step(510)).action.id,'dance')
 await key('x');await step(460)
 await open();await key('4');await key('f')
 await page.locator('#poseList').waitFor()
 const highlighted=()=>page.locator('#poseList .current [data-clip]').getAttribute('data-clip')
 assert.equal(await highlighted(),'cheer')
 await key('ArrowRight');await key('ArrowRight')
 assert.equal(await highlighted(),'fold')
 await key('Space')
 await page.locator('#actionWheel').waitFor()
 const personalized=await wheel()
 assert.deepEqual(personalized,['wave','puppet','clap','fold','stretch','dance','squat','duel'])
 await slot(4)
 assert.equal((await step(480)).action.id,personalized[3])
 await key('x');await step(460);await key('c')
 await click('[data-view="action"]')
 for(const [id,t] of [['wave',1.25],['clap',.24],['squat',.95],['sit',1.7],['puppet',.5],['cheer',.82]]){
  await select('#previewClip',id);await range('#previewTime',t);await snap(id)
 }
 await click('#customize')
 await select('#look-jacket',1);await select('#look-face',3);await select('#look-hat',4)
 await select('#look-trousers',2);await select('#look-gait',4)
 await range('#look-width',108);await range('#look-legs',96)
 await range('#look-shirt','#3683bc');await click('#look-glasses');await click('#look-bag')
 await snap('dress')
 await click('#editClip');await click('#newClip');await range('#axes label:nth-child(2) input',.78)
 await click('#mirror');await snap('editor')
 const exported=page.waitForEvent('download')
 await click('#exportClip')
 const file=await (await exported).path()
 await click('#newClip');await page.locator('#clipFile').setInputFiles(file)
 await page.waitForFunction(()=>document.querySelectorAll('#marks button').length===3)
 await click('#saveClip');await click('#applyCast');await step()
 const avatar=await page.evaluate(()=>window.quanzhou.avatar)
 assert.ok(avatar.glasses&&!avatar.bag&&avatar.width===108&&avatar.jacket===1&&avatar.shirt===0x3683bc)
 await reload()
 assert.deepEqual(await page.evaluate(()=>window.quanzhou.avatar),avatar)
 await open();assert.deepEqual(await wheel(),personalized)
 await click('#allPoses');await click('#poseList [data-clip="custom"]')
 assert.equal((await step(1000)).action.id,'custom')
 await key('e');assert.equal((await step(860)).motion.mode,'ride')
 assert.equal((await step()).action.id,null)
 console.log('Holds, loops, favorites, movement, custom look, keyframe export/import, persistence and riding OK')
 assert.equal((await load('百镇漫游')).motion.mode,'ride')
 await open();await key('Escape');assert.equal((await step()).motion.mode,'ride')
 await key('e');await step(1000);await open();await slot(3)
 assert.equal((await step(900)).action.id,'clap')
 await key('x');assert.equal((await step(500)).action.id,null)
 await key('p');assert.equal((await step()).visible,false)
 await click('#choosePose');await slot(5)
 assert.equal((await step()).action.id,'stretch')
 await key('p');await step();await key('c')
 await page.setViewportSize({width:390,height:844})
 if(!await page.locator('#dress').isVisible())await click('#customize')
 await snap('narrow')
 assert.ok(await page.locator('#dress').isVisible())
 await click('#cancelCast')
 // The next key can target a child of the outgoing dialog before paint.
 // Keep the transitions back-to-back, including a still-open text input.
 await open();await key('Escape');await key('o')
 assert.ok(await page.locator('#busPanel[open]').isVisible())
 await key('Escape');await key('m')
 const search=page.locator('#explorer input')
 // On narrow screens the active cycling destination covers the search bar.
 if(!await search.isVisible())await click('#explorer [data-action=back]')
 await search.click();await key('y');await key('7')
 assert.equal(await search.inputValue(),'y7')
 assert.equal(await page.locator('#actionDialog').isVisible(),false)
 await key('Escape');await key('m')
 assert.ok(await page.locator('#explorer[open]').isVisible())
 await key('Escape');await key('c')
 assert.ok(await page.locator('#wardrobe[open]').isVisible())
 await key('c')
 assert.equal(await page.locator('#wardrobe').isVisible(),false)
 console.log('Immediate dialog shortcuts and focused search OK')
 // Seed an old eight-action layout in this isolated browser profile. Its
 // eighth favorite is a real action and must not be replaced on upgrade.
 const legacy=['bow','fold','point','look','cheer','squat','wave','dance']
 await page.evaluate(ids=>localStorage.setItem('quanzhou.wheel.v1',JSON.stringify(ids)),legacy)
 await reload();await open()
 assert.deepEqual(await wheel(),legacy)
 assert.ok(await page.locator('#duelOpen').isVisible())
 await snap('narrow-wheel')
 if((await step()).motion.ride){await key('Escape');await key('e');await step(1000);await open()}
 await slot(8)
 assert.equal((await step(520)).action.id,'dance')
 assert.deepEqual(errors,[])
 console.log('City entry, photo, narrow wardrobe, keyboard wheel and legacy favorites OK')
}finally{await browser.close()}
