import {enterGame,playFile} from './play-files.mjs'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const file=resolve(process.env.TITLE_FILE||playFile())
const out=process.env.SHOTS||'dist/test-titles'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.error(e)})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 // Step only the street loop, leaving the wardrobe's own animation on real RAF.
 await page.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window)
  let loop,now=0
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!loop||loop===fn)){loop=fn;return -1}
   return raf(fn)
  }
  window.advance=ms=>{
   now||=performance.now()
   while(ms>0){const dt=Math.min(ms,100);loop(now+=dt);ms-=dt}
   return window.quanzhou.motion.mode
  }
 })
 const step=ms=>page.evaluate(t=>window.advance(t),ms)
 const key=page.keyboard,click=s=>page.locator(s).click()
 const snap=name=>page.screenshot({path:out+'/'+name+'.png'})
 const live=page.locator('#playerTitle'),preview=page.locator('#titlePreview')
 const title=async (el,name)=>{
  assert.ok(await el.isVisible())
  const text=await el.innerText()
  assert.match(text,/四果汤仙人/)
  assert.ok(text.includes(name),text)
 }
 async function street(){
  await enterGame(page)
  await page.waitForFunction(()=>window.quanzhou&&!document.getElementById('loading'),null,{polling:100,timeout:60000})
  await page.evaluate(()=>window.quanzhou.spawn(1))
  assert.equal(await step(300),'idle')
 }
 async function choose(id){
  await key.press('c')
  await click('#manageTitles')
  await click('#titlePanel [data-title="'+id+'"]')
 }
 async function finish(save){
  await click(save?'#applyCast':'#cancelCast')
  await page.locator('#wardrobe').waitFor({state:'hidden'})
  await step(200)
 }
 await page.goto(pathToFileURL(file).href)
 await street()
 await title(live,'泉州旅人')
 await snap('street')
 await choose('none')
 assert.equal(await page.locator('#titlePanel [data-title]').count(),2)
 assert.ok(await preview.isHidden())
 await finish(false)
 await title(live,'泉州旅人')
 await choose('none');await finish(true)
 assert.ok(await live.isHidden())
 await page.reload();await street()
 assert.ok(await live.isHidden(),'unequipped title reappeared on reload')
 await choose('soup')
 await click('[data-view="run"]')
 await page.evaluate(()=>Promise.all(document.querySelector('#wardrobe').getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))))
 await title(preview,'泉州旅人')
 await snap('wardrobe-run')
 await finish(true)
 await title(live,'泉州旅人')

 // A straight, level stretch on West Street. Let FOV and follow distance
 // settle before checking for step-synchronous bob over a full running stride.
 await key.down('w')
 assert.equal(await step(950),'walk')
 await title(live,'泉州旅人')
 await snap('walk')
 await key.down('Shift')
 assert.equal(await step(1200),'run')
 const samples=[]
 for(let i=0;i<14;i++){
  assert.equal(await step(50),'run')
  const box=await live.boundingBox()
  assert.ok(box&&box.y>0&&box.y+box.height<540,'title out of view')
  samples.push({x:box.x+box.width/2,y:box.y+box.height})
 }
 const span=k=>Math.max(...samples.map(s=>s[k]))-Math.min(...samples.map(s=>s[k]))
 console.log('Steady run title movement in CSS pixels:',{x:span('x'),y:span('y')})
 assert.ok(span('x')<8&&span('y')<8,'unstable title '+JSON.stringify(samples))
 await snap('run')
 await key.up('w');await key.up('Shift');await step(850)
 await key.press('p');await step(200)
 assert.ok(await live.isHidden(),'title visible in photo mode')
 await key.press('p');await step(200)
 await title(live,'泉州旅人')
 await key.press('1');await step(200)
 assert.ok(await live.isHidden(),'title covers the four-fruit soup sight')
 await key.press('x');await step(600)
 await title(live,'泉州旅人')
 await key.press('u');await step(100)
 assert.ok(await live.isHidden(),'title visible with HUD hidden')
 await key.press('u');await step(100)
 await title(live,'泉州旅人')
 await key.press('c');await page.locator('#residentName').fill('新旅人');await finish(true)
 await title(live,'新旅人')
 await page.reload();await street()
 await title(live,'新旅人')
 await snap('changed-character')
 await choose('soup')
 for(const [width,height] of [[390,844],[844,390]]){
  await page.setViewportSize({width,height})
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const box=await preview.boundingBox(),canvas=await page.locator('#castCanvas').boundingBox()
  assert.ok(box&&canvas&&box.y>=canvas.y&&box.x>=canvas.x&&box.x+box.width<=canvas.x+canvas.width)
  const apply=await page.locator('#applyCast').boundingBox()
  assert.ok(apply&&apply.y+apply.height<=height,'confirmation off screen')
  await snap('wardrobe-'+width)
 }
 assert.deepEqual(errors,[])
 console.log('Title preview, cancel, equip, unequip, persistence, resident rename, movement and photo mode OK')
}finally{await browser.close()}
