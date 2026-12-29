import {playFile} from './play-files.mjs'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const file=resolve(process.env.LOOK_FILE||playFile())
const out=process.env.SHOTS||'dist/test-looks'
await mkdir(out,{recursive:true})
const server=await chromium.launchServer({
 host:'127.0.0.1',channel:process.env.BROWSER||'msedge',
 args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
})
try{
 const browser=await chromium.connect(server.wsEndpoint())
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const el=s=>page.locator(s),dialog=el('#wardrobe'),dress=el('#dress')
 const field=k=>el('#look-'+k)
 const avatar=()=>page.evaluate(()=>window.quanzhou.avatar)
 const ready=()=>page.waitForFunction(()=>window.quanzhou&&!document.getElementById('loading'),null,{timeout:60000})
 const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
 const snap=async name=>{await frame();await page.screenshot({path:out+'/'+name+'.png'})}
 async function input(key,value){
  await field(key).evaluate((node,v)=>{
   node.value=String(v)
   node.dispatchEvent(new Event('input',{bubbles:true}))
  },value)
  assert.equal(await field(key).inputValue(),String(value),key)
 }
 async function close(button){
  await el(button).click()
  await dialog.waitFor({state:'hidden'})
 }

 await page.goto(pathToFileURL(file).href+'#looks')
 await ready()
 await dialog.waitFor()
 await dress.waitFor()
 const presets=el('#lookPresets button'),looks=new Set()
 const tab=i=>el('#lookPage'+i).click()
 const select=(key,n)=>field(key).selectOption(String(n))
 assert.equal(await presets.count(),4)
 assert.equal(await field('cut').inputValue(),'5')
 await snap('start')
 const face=await field('face').inputValue()
 await input('hairLayers',1)
 await snap('single')
 await input('hairLayers',4)
 await input('hairVolume',120);await input('hairSpread',115)
 await input('hairLength',121)
 await snap('layers')
 await tab(1)
 await snap('accessories')
 for(const style of [0,1,2,3,4,5]){
  await select('sleeveLeft',style)
  assert.equal(await field('sleeveRight').inputValue(),String(style))
  assert.equal(await field('cuffWidth').isVisible(),style>=2)
 }
 await field('linkSleeves').uncheck()
 await select('sleeveRight',2)
 await select('neckwear',2);await select('headphones',1)
 await input('cuffWidth',127)
 await input('sleeveColor','#406a8b');await input('tieColor','#cb3345');await input('earColor','#27355b')
 await tab(0)
 await select('jacket',1)
 await tab(1)
 assert.equal(await field('sleeveRight').inputValue(),'2')
 assert.equal(await field('sleeveLeft').inputValue(),'5')
 await snap('split')
 await select('neckwear',3)
 await tab(2)
 await snap('shape')
 for(const key of ['width','waist','hips','legWidth','armWidth','legs','arms','torso']){
  await input(key,Number(await field(key).getAttribute('max')))
 }
 await snap('tall')
 await el('.resetBody').click()
 assert.equal(await field('legs').inputValue(),'100')
 await tab(0)
 assert.equal(await field('face').inputValue(),face)
 for(let i=0;i<4;i++){
  await presets.nth(i).click()
  assert.equal(await presets.nth(i).getAttribute('aria-pressed'),'true')
  await snap('preset-'+(i+1))
  looks.add(await dress.evaluate(box=>JSON.stringify(Array.from(box.querySelectorAll('input,select'),n=>n.type==='checkbox'?n.checked:n.value))))
 }
 assert.equal(looks.size,4,'presets should produce four different looks')
 await input('hairLength',116)
 await input('hairSpread',117)
 await tab(2)
 await input('width',84);await input('waist',79);await input('hips',91)
 await input('armWidth',81);await input('legWidth',85);await input('legs',109)
 await tab(0)
 await el('#poses [data-view="back"]').click()
 await snap('preset-back')
 await el('#poses [data-view="front"]').click()
 // Try the other two looks on neighbouring templates and compare them in the game's own gallery.
 for(const [person,style] of [[1,2],[2,1]]){
  await el('#characters button').nth(person).click()
  await presets.nth(style).click()
 }
 await el('#characters button').nth(3).click()
 await el('#customize').click()
 await snap('gallery')
 await close('#applyCast')
 await page.keyboard.press('u')
 await snap('promenade')
 await page.mouse.move(710,432);await page.mouse.wheel(0,-650)
 await page.keyboard.down('s');await page.waitForTimeout(445);await page.keyboard.up('s')
 for(let i=0;i<14;i++)await frame()
 await snap('clock')
 await page.keyboard.press('u')
 await page.keyboard.press('c')
 await dress.waitFor()
 for(const cut of [5,6,4])await field('cut').selectOption(String(cut))
 for(const length of [30,120,95])await input('hairLength',length)
 for(const skirt of [6,5])await field('trousers').selectOption(String(skirt))
 for(const length of [30,75,45])await input('skirtLength',length)
 await field('jacket').selectOption('1')
 await input('hair','#6465be')
 await input('hairLayers',3)
 await input('hairVolume',115)
 await tab(1)
 await field('linkSleeves').uncheck()
 await select('sleeveLeft',3)
 await select('sleeveRight',1)
 await select('neckwear',2)
 await input('cuffWidth',127)
 await input('sleeveColor','#406a8b')
 await input('tieColor','#cb3345')
 await input('earColor','#27355b')
 for(const view of ['front','back']){
  await el('#poses [data-view="'+view+'"]').click()
  await snap(view)
 }
 await close('#applyCast')
 const saved=await avatar()
 for(const [key,value] of Object.entries({cut:4,hairLength:95,trousers:5,skirtLength:45,jacket:1,hair:0x6465be,
  hairLayers:3,hairVolume:115,hairSpread:117,neckwear:2,headphones:2,sleeveLeft:3,sleeveRight:1,
  cuffWidth:127,sleeveColor:0x406a8b,tieColor:0xcb3345,earColor:0x27355b,
  width:84,waist:79,hips:91,armWidth:81,legWidth:85,legs:109,face:Number(face)})){
  assert.equal(saved[key],value,key)
 }
 await snap('street')

 await page.reload()
 await ready()
 await frame()
 assert.deepEqual(await avatar(),saved,'look changed on reload')
 if(!await dialog.isVisible())await page.keyboard.press('c')
 await dialog.waitFor()
 if(!await dress.isVisible())await el('#customize').click()
 await dress.waitFor()
 assert.equal(await field('hairLength').inputValue(),'95')
 assert.equal(await field('skirtLength').inputValue(),'45')
 await page.setViewportSize({width:390,height:844})
 await snap('narrow')
 await tab(1)
 assert.ok(!await field('linkSleeves').isChecked())
 await snap('narrow-extras')
 await tab(2)
 assert.equal(await field('waist').inputValue(),'79')
 await tab(0)
 for(const selector of ['#castCanvas','#dress','#applyCast']){
  const b=await el(selector).boundingBox()
  assert.ok(b&&b.width>0&&b.height>0&&b.x>=-1&&b.y>=-1&&b.x+b.width<=391&&b.y+b.height<=845,selector+' off screen')
 }
 await el('#characters button[aria-pressed=false]').first().click()
 assert.ok(Number(await field('cut').inputValue())<4)
 assert.ok(Number(await field('trousers').inputValue())<5)
 await close('#cancelCast')
 assert.deepEqual(await avatar(),saved,'cancel applied the legacy template')
 assert.deepEqual(errors,[])
 await page.close()
 await browser.close()
 console.log('Offline presets, hair layers, split sleeves, accessories, proportions, street, reload, narrow layout and cancel OK')
}finally{
 // On Windows Edge can linger after its last page closes. Only stop this test's own process.
 const timeout=setTimeout(()=>server.process().kill(),5000)
 try{await server.close()}finally{clearTimeout(timeout)}
}
