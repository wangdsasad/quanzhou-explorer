import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'

const file=process.argv[2]||'../网上泉州·百镇漫游.html'
const shots=process.argv[3]
if(shots)await mkdir(shots,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({offline:true,viewport:{width:1040,height:685},deviceScaleFactor:.75})
const errors=[]
page.on('pageerror',e=>{console.error(e);errors.push(String(e))})
const snap=async name=>{if(shots)await page.screenshot({path:resolve(shots,name+'.jpg'),quality:90})}
const state=()=>page.evaluate(()=>{
 const {market:m,state:{x,z,hour,cruise}}=window.quanzhou
 return {x,z,hour,cruise,run:m.run,wallet:m.wallet,history:m.history}
})
async function start(){
 await page.locator('#openMarket').click()
 await page.locator('.qz-tabs [data-tab=earn]').click()
 await page.locator('[data-act=run]').click()
 await page.waitForFunction(()=>!!window.quanzhou.market.run)
}
try{
 await page.goto(pathToFileURL(resolve(file)).href+'#west',{waitUntil:'commit'})
 await page.waitForFunction(()=>window.quanzhou&&!document.getElementById('loading'),null,{timeout:90000})
 await snap('street')
 await start()
 await page.locator('#cancelParcel').click()
 assert.equal((await state()).run,null)
 assert.equal((await state()).wallet,0)
 for(let i=1;i<=2;i++){
  await start()
  const before=await state()
  console.log('出发',before)
  assert.equal(before.run.from,i===1?-138:-558)
  await snap('ride-'+i)
  await page.waitForFunction(()=>window.quanzhou.market.run?.ready||!window.quanzhou.state.cruise,null,{polling:300,timeout:300000})
  const arrived=await state()
  console.log('到达',arrived,'游戏内秒数',Math.round((arrived.hour-before.hour)*163))
  await snap('arrive-'+i)
  assert.ok(arrived.run.ready)
  assert.equal(arrived.wallet,(i-1)*160)
  if(i===1)await page.keyboard.press('f')
  else await page.locator('#mission').click()
  await page.waitForFunction(i=>window.quanzhou.market.wallet===i*160,i)
  assert.equal((await state()).run,null)
  assert.equal((await state()).history.length,i)
 }
 await page.locator('#qz-balance').click()
 await snap('history')
 await page.locator('.qz-tabs [data-tab=store]').click()
 await page.locator('[data-item=brick]').click()
 await page.locator('[data-act=buy]').click()
 await page.locator('[data-act=pay]').click()
 await page.waitForFunction(()=>window.quanzhou.market.tab==='bag')
 assert.equal((await state()).wallet,80)
 assert.equal(await page.evaluate(()=>window.quanzhou.market.items.brick),1)
 assert.deepEqual(errors,[])
 console.log('双向送货、取消不发奖、到站确认与实收购物通过')
}catch(e){
 console.error(await state().catch(()=>null))
 await snap('delivery-error').catch(()=>{})
 throw e
}finally{await browser.close()}
