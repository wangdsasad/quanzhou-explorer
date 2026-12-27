import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {cars,savingMinutes} from '../src/market/garage.ts'
import {SedanMotion,idle} from '../../v0.4/src/car/motion.ts'

// Reference manoeuvres on an empty, level road. Extra cost must never
// create a higher speed limit. See 商场与背包.md for the comparison table.
const testRoad={test:()=>'',normal:{x:0,z:0}}
const profiles=cars.map(spec=>{
 const motion=new SedanMotion(spec),controls={...idle(),w:true}
 const simulate=seconds=>{
  for(let tick=0;tick<seconds*120;tick++)motion.step(1/120,controls,testRoad)
  return motion.speed*3.6
 }
 const start=simulate(1)
 assert.ok(Math.abs(simulate(8)-60)<.001,spec.name+' 常规限速')
 controls.fast=true
 assert.ok(Math.abs(simulate(10)-100)<.001,spec.name+' 加速限速')
 motion.place({x:0,z:0,a:0})
 controls.fast=false;controls.turn=1;simulate(.6)
 return {id:spec.id,start,radius:(spec.front-spec.rear)/Math.tan(motion.steer)}
})
assert.equal(profiles.toSorted((a,b)=>a.radius-b.radius)[0].id,'citong')
assert.equal(profiles.toSorted((a,b)=>b.start-a.start)[0].id,'jinshui')
console.table(profiles.map(p=>({id:p.id,kmhAfter1s:p.start.toFixed(1),rearAxleRadius:p.radius.toFixed(2)})))

// node tools/check-cars.mjs <离线 HTML 或展厅入口> [截图目录]
const [,,file='../网上泉州·百镇漫游.html',shots]=process.argv
if(file==='--motion-only')process.exit(0)
const url=pathToFileURL(resolve(file))
url.hash='garage'
if(shots)await mkdir(shots,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true,
 args:['--enable-gpu','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const errors=[],desktop={width:1360,height:820}
const context=await browser.newContext({viewport:desktop,offline:true,reducedMotion:'reduce'})
const page=await context.newPage()
page.setDefaultTimeout(45000)
page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
page.on('console',m=>{if(m.type()==='error'||m.text().includes('商品预览不可用'))errors.push(m.text().slice(0,300))})
const snap=async name=>{if(shots)await page.screenshot({path:resolve(shots,name+'.jpg'),quality:93})}
const state=()=>page.evaluate(()=>({car:window.quanzhou.car,account:window.quanzhou.market}))
const mall=s=>page.locator('#qz-mall '+s)
const act=a=>mall('[data-act="'+a+'"]').click()
const press=k=>page.keyboard.press(k)
const category=()=>mall('[data-category=car]').click()
const show=async id=>{
 await mall('[data-item="'+id+'"]').click()
 await page.waitForFunction(id=>document.querySelector('.qz-detail').dataset.sku===id&&
  document.querySelector('.qz-stage canvas')?.width>300,id)
}
const ready=()=>page.waitForFunction(()=>window.quanzhou?.market?.active&&
 document.querySelector('.qz-detail')?.dataset.sku==='nanfeng'&&!document.querySelector('#loading'),null,{polling:200,timeout:120000})
const painted=()=>page.waitForFunction(()=>Array.from(document.querySelectorAll('#qz-mall canvas')).every(c=>{
 const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data
 let solid=0
 for(let i=3;i<rgba.length;i+=44)if(rgba[i]>150&&++solid>200)return true
 return false
}),null,{polling:200})
const inspect=async action=>{
 const image=await mall('.qz-stage canvas').evaluate(c=>c.toDataURL())
 await act(action)
 await page.waitForFunction(before=>document.querySelector('.qz-stage canvas').toDataURL()!==before,image)
}
const drive=id=>page.waitForFunction(id=>window.quanzhou.car.active&&window.quanzhou.car.id===id&&!window.quanzhou.market.active,id)
async function leave(){
 await press('e')
 await page.waitForFunction(()=>!window.quanzhou.car.active)
}
try{
 await page.goto(url.href,{waitUntil:'commit',timeout:120000})
 await ready();await painted()
 assert.deepEqual(await mall('[data-item]').evaluateAll(list=>list.map(b=>b.dataset.item)),cars.map(c=>c.id))
 assert.deepEqual(await mall('.qz-time').allTextContents(),cars.map(c=>'约 '+savingMinutes(c.price)+' 分钟'))
 assert.ok(await mall('.qz-cardline').evaluateAll(list=>list.every(el=>el.scrollWidth<=el.clientWidth)))
 await snap('garage')
 await inspect('rear');await snap('garage-rear')
 await inspect('roof');await snap('garage-roof')
 await inspect('rear');await inspect('roof')
 await page.setViewportSize({width:390,height:844})
 await page.waitForTimeout(400);await painted();await snap('garage-mobile')
 await page.setViewportSize(desktop)
 for(const {id,price} of cars){
  await show(id)
  assert.equal(await mall('[data-act=roof]').count(),id==='nanfeng'?1:0)
  assert.ok((await mall('.qz-tip').innerText()).includes('约 '+savingMinutes(price)+' 分钟'))
  assert.equal(await mall('[data-act=buy]').count(),0)
 }
 await show('nanfeng')
 await act('goal')
 assert.equal((await state()).account.goal,'nanfeng')
 assert.match(await mall('.qz-target').innerText(),/120 分钟/)
 await snap('garage-saving')
 assert.equal((await state()).account.wallet,0)
 console.log('新玩家可看五款车，余额不足只显示攒钱入口与实际差额')
 // Use a disposable browser context and a legacy account to exercise the
 // migration, shop and real driving UI without a currency cheat in the game.
 let wallet=cars.reduce((sum,c)=>sum+c.price,0)
 await page.evaluate(coins=>{
  localStorage.removeItem('qz-activities-v2')
  localStorage.setItem('qz-activities-v1',JSON.stringify({wallet:coins/10,name:'展厅验收',boards:{}}))
 },wallet)
 await page.reload({waitUntil:'commit',timeout:120000});await ready();await painted()
 assert.equal((await state()).account.wallet,wallet)
 for(const {id,name,price} of [...cars].reverse()){
  await show(id);await painted()
  if(id==='nanfeng')await act('goal')
  assert.equal(await mall('.qz-name h3').innerText(),name)
  await snap('gallery-'+id)
  await act('buy')
  assert.ok(await mall('.qz-pickup input').isChecked())
  assert.equal(await mall('[data-act=pay]').innerText(),'购买并开走')
  if(id==='nanfeng')await snap('garage-pay')
  await act('pay');await drive(id)
  wallet-=price
  const {account,car}=await state()
  assert.equal(account.wallet,wallet)
  assert.equal(account.history[0].amount,-price)
  assert.equal(account.items[id],1)
  assert.equal(account.goal,'')
  assert.equal(car.name,name)
  assert.equal(car.roofClosed,false)
  await page.waitForTimeout(600)
  await snap('drive-'+id)
  await press('b')
  assert.equal((await state()).car.roofClosed,id==='nanfeng')
  if(id==='nanfeng'){
   await page.waitForTimeout(400);await snap('drive-soft-top')
   await press('b')
   assert.equal((await state()).car.roofClosed,false)
  }
  await page.keyboard.down('w')
  try{
   await page.waitForFunction(({x,z})=>{
    const c=window.quanzhou.car
    return c.active&&Math.hypot(c.x-x,c.z-z)>.8
   },car,{polling:60})
   if(id==='nanfeng'){
    await press('b')
    assert.equal((await state()).car.roofClosed,false)
   }
  }finally{await page.keyboard.up('w')}
  await leave();await press('e');await drive(id);await leave()
  console.log(name,'已购买、直接开走、停稳、上下车，剩余',wallet)
  await press('5');await category();await show(id)
  assert.equal(await mall('[data-act=buy]').count(),0)
  assert.ok(await mall('[data-act=use]').isVisible())
 }
 await page.reload({waitUntil:'commit',timeout:120000});await ready()
 await mall('[data-tab=bag]').click();await category();await painted()
 assert.equal(await mall('[data-item]').count(),cars.length)
 for(const {id} of cars)assert.equal((await state()).account.items[id],1)
 await show('nanfeng');await snap('garage-owned');await act('use');await drive('nanfeng')
 const {account}=await state()
 assert.equal(account.wallet,0)
 assert.deepEqual(account.history.map(r=>r.amount),cars.map(c=>-c.price))
 assert.deepEqual(errors,[])
 console.log('刷新后车库持有全部车型，再提车不扣钱，5 笔合计 60,000 金币')
}catch(e){
 console.error(errors,await state().catch(()=>null))
 await snap('garage-error').catch(()=>{})
 throw e
}finally{await browser.close()}
