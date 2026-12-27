import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,stat} from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const screenshots=process.env.FESTIVAL_SHOTS
const errors=[]
try{
 if(screenshots)await mkdir(screenshots,{recursive:true})
 const page=await browser.newPage({offline:true,viewport:{width:1100,height:680}})
 page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,580))}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url())})
 await page.addInitScript(()=>{
  const native=window.requestAnimationFrame.bind(window)
  let draw,now
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!draw||draw===fn)){draw=fn;return -1}
   return native(fn)
  }
  window.runFestivalFrames=n=>{
   now??=performance.now()
   for(let i=0;i<n;i++)draw(now+=125)
   return window.quanzhou.props
  }
 })
 const frame=n=>page.evaluate(n=>window.runFestivalFrames(n),n)
 const press=k=>page.keyboard.press(k)
 const click=s=>page.locator('#fireworkBook '+s).evaluate(b=>b.click())
 const snap=name=>screenshots&&page.screenshot({path:resolve(screenshots,name+'.jpg'),quality:91})
 await page.goto(pathToFileURL(resolve(process.env.QZ_OFFLINE_PREVIEW||'..','网上泉州·烟花夜游.html')).href,{timeout:90000,waitUntil:'commit'})
 await page.waitForFunction(()=>window.quanzhou?.props&&document.querySelector('#fireworkBook[open]')&&!document.querySelector('#loading'),null,{polling:200,timeout:100000})
 await frame(23)
 assert.equal(await page.locator('[data-piece]').count(),34)
 assert.ok(await page.locator('[data-group="经典"][aria-pressed=true]').isVisible())
 assert.ok(await page.locator('[data-piece="21"][aria-pressed=true]').isVisible())
 await snap('book')
 console.log('工坊已打开')
 if(process.env.FESTIVAL_GALLERY){
  const {gallery,handheld,ground}=await import('./festival-gallery.mjs')
  await gallery(page,process.env.FESTIVAL_GALLERY,true)
  if(screenshots)await handheld(page,resolve(screenshots,'handheld.jpg'))
  if(screenshots)await ground(page,resolve(screenshots,'ground.jpg'))
 }
 for(const [group,num] of [['手持',13],['地面',17],['景观',4],['经典',14],['全部',34]]){
  await click('[data-group="'+group+'"]')
  assert.equal(await page.locator('.fw-grid [data-piece]:visible').count(),num)
 }
 const names=new Set()
 const ids=process.env.FESTIVAL_IDS?process.env.FESTIVAL_IDS.split(',').map(Number):Array.from({length:34},(_,i)=>i+1)
 for(const [i,id] of ids.entries()){
  const hand=id<=8||id===21||(id>=27&&id<=30)
  if(i)await press('4')
  await click('[data-piece="'+id+'"]')
  await frame(2)
  await click('[data-equip]')
  const start=await frame(4)
  assert.equal(start.id,4)
  assert.equal(start.festival.selected,id)
  names.add(start.name)
  if(!hand){
   if(!start.festival.ready)await snap('blocked-'+id)
   assert.ok(start.festival.ready,JSON.stringify(start.festival))
   if(id===9){
    await press('i');await press(']')
    const changed=await frame(1)
    assert.ok(changed.festival.rotation>0&&changed.festival.ready)
    assert.notDeepEqual(changed.festival.point,start.festival.point)
   }
  }
  await press('j')
  if(id===8){
   const first=await frame(6)
   assert.ok(first.festival.smoke>0)
   await snap('sword-start')
  }
  const moment=[24,63,32,33,45,122,36,37,28,39,57,38,31,50][id-21]
  await frame(moment??(hand?12:id>=18?75:id===12?58:id===17?39:23))
  if(hand)await press('j')
  const state=await frame(3)
  const f=state.festival
  console.log(id,state.name,'points',f.points,'lines',f.lines)
  await snap('lit-'+id)
  if(id>=31){
   assert.equal(f.handTime,-1)
   assert.ok(f.smoke>0&&f.lines>0&&f.pearls===0,'地面烟花应有余烟和近地火星')
   if(id===34){
    const late=(await frame(55)).festival
    assert.ok(late.lines>0&&late.smoke>0,'三分钟喷花尾段仍有金雨')
    await snap('gold-34')
   }
  }
  if(id>=27&&id<=30){
   assert.equal(f.placing,false)
   assert.ok(f.lines>0&&f.pearls===0,'应显示近身火花')
   if(id===30){
    const late=await frame(49)
    assert.ok(late.festival.smoke>0,'线香落珠时应留下余烟')
   }
   const out=await frame(id===30?14:96)
   assert.equal(out.festival.handTime,-1)
   assert.equal(out.festival.alive,0)
   await press('j')
   assert.ok((await frame(15)).festival.points>0,'手持烟花应能复燃')
   await press('x')
   assert.equal((await frame(24)).festival.alive,0)
  }
  if(id===21){
   assert.ok(f.pearls>=12&&f.smoke>80&&f.lines>450,'加特林应同时保留多组亮珠、银线和余烟')
   const end=await frame(72)
   assert.equal(end.festival.handTime,-1)
   assert.equal(end.festival.pearls,0)
   await press('j')
   assert.ok((await frame(9)).festival.pearls>=4,'可再次点燃')
   await press('x')
   assert.ok((await frame(1)).festival.pearls>0,'收起后空中的亮珠仍应继续飞行')
   assert.equal((await frame(29)).festival.alive,0)
  }
  if(id===8){
   const rain=await frame(27)
   assert.ok(rain.festival.lines>450)
   await snap('sword-rain')
   const last=await frame(62)
   assert.ok(last.festival.handTime<0&&last.festival.smoke>0)
   const out=await frame(25)
   assert.equal(out.festival.alive,0)
  }
  if(hand)assert.ok(f.handTime>1)
  else assert.ok(f.placed.some(m=>m.id===id&&m.time>1))
  assert.ok(f.points+f.lines>0)
  if(!hand){
   if(id===14||id===17){
    // Locate a target through the same screen-space picking path as a pointer.
    const hit=await page.evaluate(()=>{
     const canvas=document.querySelector('#world')
     for(let y=140;y<445;y+=15)for(let x=370;x<885;x+=15){
      const opts={clientX:x,clientY:y,button:0,pointerId:1,isPrimary:true}
      for(const kind of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(kind,opts))
      if(window.quanzhou.props.festival.hits)return [x,y]
     }
    })
    assert.ok(hit,'No target for '+state.name)
    console.log(state.name,'命中',hit)
    assert.ok((await frame(1)).festival.hits>0)
   }
   if(id===9){
    assert.ok((await frame(52)).festival.snapshot)
    assert.ok(await page.locator('#propSnapshot').isVisible())
    const got=page.waitForEvent('download')
    await page.locator('#propSnapshot').evaluate(b=>b.click())
    const download=await got
    assert.match(download.suggestedFilename(),/星光拍立得.*\.png$/)
    const {size}=await stat(await download.path())
    assert.ok(size>50000,'快照不能为空')
    if(screenshots)await download.saveAs(resolve(screenshots,'instant.png'))
   }
   await press('x')
   assert.equal((await frame(1)).festival.placed.length,1)
   assert.equal((await frame(id===9?32:102)).festival.placed.length,0)
   if(id>=31)assert.equal((await frame(4)).festival.alive,0)
  }
 }
 assert.equal(names.size,ids.length)
 // An occupied spot must reject a second piece, but a new spot works.
 await press('4')
 await click('[data-piece="16"]')
 await click('[data-equip]')
 await frame(3);await press('j');await frame(8)
 await press('j')
 assert.equal((await frame(1)).festival.ready,false)
 for(let i=0;i<4;i++)await press(']')
 assert.equal((await frame(1)).festival.ready,true)
 await press('j')
 assert.equal((await frame(12)).festival.placed.length,2)
 await snap('pair')
 await press('4')
 await click('[data-piece="1"]')
 await press('Enter')
 assert.equal((await frame(2)).festival.selected,1)
 await press('l')
 assert.equal((await frame(2)).festival.selected,2)
 await press('p');await frame(1);await press('j')
 assert.ok((await frame(5)).festival.handTime>0)
 await press('c')
 const hidden=await frame(10)
 assert.ok(hidden.festival.points>0)
 await press('p');await frame(2)
 await press('2');await press('j')
 assert.ok((await frame(4)).burning>0)
 await press('3')
 for(const name of ['金丝垂柳','刺桐花开','海丝星环']){
  assert.equal((await frame(1)).flower,name)
  await press('j')
  assert.equal((await frame(16)).lastFlower,name)
  await press('l')
 }
 await press('x')
 assert.equal((await frame(1)).id,0)
 await press('4')
 await page.setViewportSize({width:390,height:844})
 await page.locator('#fireworkBook [data-group="经典"]').focus()
 await click('[data-group="经典"]')
 await frame(10)
 const btn=await page.locator('#fireworkBook [data-equip]').boundingBox()
 assert.ok(btn&&btn.x>=0&&btn.x+btn.width<=390&&btn.y+btn.height<=844)
 assert.ok(await page.locator('.fw-tabs').evaluate(el=>el.scrollWidth<=el.clientWidth))
 await snap('portrait')
 await click('[data-piece="30"]')
 await frame(65)
 assert.equal(await page.locator('.fw-copy h3').innerText(),'线香花火')
 await snap('portrait-senko')
 await press('ArrowRight')
 assert.equal(await page.locator('.fw-copy h3').innerText(),'孔雀开屏')
 await frame(82)
 await snap('portrait-peacock')
 await page.locator('[data-piece="34"]').click()
 await frame(3)
 assert.equal(await page.locator('.fw-copy h3').innerText(),'三分钟喷花')
 assert.match(await page.locator('[data-equip]').innerText(),/摆放/)
 await snap('portrait-ground')
 await press('Escape')
 await page.locator('#fireworkBook').waitFor({state:'hidden',timeout:3000})
 assert.equal(await page.locator('#fireworkBook[open]').count(),0)
 assert.deepEqual(errors,[])
 console.log('通过',names.size,'款工坊烟花、仙女棒、三款升空烟花与合影检查')
}finally{await browser.close()}
