import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {products,productById} from '../src/market/catalog.ts'

// node tools/check-market.mjs <离线 HTML> [截图目录]
const [, ,file='../网上泉州·百镇漫游.html',shots]=process.argv
assert.ok(file,'请提供百镇漫游离线 HTML 的路径')
const url=pathToFileURL(resolve(file))
url.hash='market'
if(shots)await mkdir(shots,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true,
 args:['--enable-gpu','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const errors=[]
const desktop={width:1360,height:820}
const counts={all:16,car:5,bike:6,show:3,skin:2}
const numbers=text=>(text.replaceAll(',','').match(/\d+/g)??[]).map(Number)

async function check(legacy,flow){
 const context=await browser.newContext({offline:true,viewport:desktop,acceptDownloads:false,reducedMotion:'reduce'})
 if(legacy)await context.addInitScript(()=>{
  if(location.protocol!=='file:'||window!==top)return
  if(localStorage.getItem('qz-activities-v1')===null&&localStorage.getItem('qz-activities-v2')===null)
   localStorage.setItem('qz-activities-v1',JSON.stringify({wallet:1500,name:'试用街坊',boards:{}}))
 })
 const page=await context.newPage()
 page.setDefaultTimeout(30000)
 page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('联网请求 '+r.url())})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
 const snap=async name=>{
  if(shots)await page.screenshot({path:resolve(shots,name+'.jpg'),quality:92})
 }
 const mall=s=>page.locator('#qz-mall '+s)
 const act=a=>mall('[data-act="'+a+'"]').click()
 const cards=mall('.qz-grid [data-item]')
 const card=id=>mall('.qz-grid [data-item="'+id+'"]')
 const category=c=>mall('[data-category="'+c+'"]').click()
 const selected=async id=>{
  assert.equal(await card(id).getAttribute('aria-pressed'),'true','选中商品 '+id)
  assert.equal(await mall('.qz-name h3').innerText(),productById(id).name)
 }
 const item=async id=>{await card(id).click();await selected(id)}
 const key=k=>page.keyboard.press(k)
 const state=()=>page.evaluate(()=>window.quanzhou.market)
 const balance=async expected=>{
  assert.equal((await state()).wallet,expected)
  assert.deepEqual(numbers(await mall('#qz-wallet').innerText()),[expected])
 }
 const ready=()=>page.waitForFunction(()=>window.quanzhou?.market?.active&&
  window.quanzhou.market.tab==='store'&&!document.querySelector('#loading'),null,{polling:200,timeout:120000})
 const tab=async t=>{
  await mall('.qz-tabs [data-tab="'+t+'"]').click()
  assert.equal((await state()).tab,t)
 }
 const open=async t=>{
  await key(t==='bag'?'6':'5')
  await page.waitForFunction(t=>window.quanzhou.market.active&&window.quanzhou.market.tab===t,t)
 }
 // Read the actual 2D copies of the WebGL frames. A canvas element alone
 // would pass even if the player saw an empty frame or only the SVG sky.
 const painted=async selector=>page.waitForFunction(selector=>{
  const list=document.querySelectorAll(selector)
  return list.length&&Array.from(list).every(c=>{
   const {width:w,height:h}=c
   if(!w||!h)return false
   const rgba=c.getContext('2d').getImageData(0,0,w,h).data
   let solid=0
   for(let i=3;i<rgba.length;i+=44)if(rgba[i]>120&&++solid>40)return true
   return false
  })
 },'#qz-mall '+selector,{polling:200,timeout:45000})
 const gallery=async name=>{
  await painted('.qz-grid canvas')
  await painted('.qz-stage canvas')
  const labelsFit=await cards.evaluateAll(list=>list.every(card=>{
   const cost=card.querySelector('.qz-cost').getBoundingClientRect(),box=card.getBoundingClientRect()
   return cost.width>0&&cost.height>0&&cost.bottom<=box.bottom+1&&cost.left>=box.left-1&&cost.right<=box.right+1
  }))
  assert.ok(labelsFit,name+' 卡片的价格或库存应完整显示')
  await snap(name)
 }
 try{
  await page.goto(url.href,{waitUntil:'commit',timeout:120000})
  await ready()
  await flow({page,snap,mall,act,item,key,state,ready,tab,open,painted,cards,category,selected,balance,gallery})
  assert.deepEqual(errors,[])
 }catch(error){
  console.error('商场检查失败',await state().catch(()=>null))
  await snap(legacy?'failed-purchase':'failed-new').catch(()=>{})
  throw error
 }finally{await context.close()}
}

try{
 await check(false,async({page,snap,mall,act,item,state,tab,cards,category,selected,balance,gallery})=>{
  const sort=mall('select#qz-sort')
  const list=()=>cards.evaluateAll(nodes=>nodes.map(b=>({id:b.dataset.item,cost:b.querySelector('.qz-cost').innerText})))
  async function catalog(c){
   assert.equal((await state()).tab,'store')
   assert.equal(await mall('[data-category="'+c+'"]').getAttribute('aria-pressed'),'true')
   const rows=await list(),ids=rows.map(r=>r.id)
   const expected=products.filter(p=>p.price>0&&(c==='all'||p.kind===c))
   assert.equal(rows.length,counts[c],c+' 分类数量')
   assert.deepEqual([...ids].sort(),expected.map(p=>p.id).sort(),c+' 分类商品')
   for(const row of rows)assert.deepEqual(numbers(row.cost),[productById(row.id).price],row.id+' 卡片单价')
   await selected(ids[0])
   return ids
  }
  async function resize(viewport){
   const previous=await mall('.qz-stage canvas').evaluate(c=>c.width)
   await page.setViewportSize(viewport)
   await page.waitForFunction(previous=>{
    const c=document.querySelector('#qz-mall .qz-stage canvas')
    return c?.clientWidth>0&&c.width>0&&c.width!==previous
   },previous)
  }
  await balance(0)
  assert.equal(await sort.inputValue(),'featured')
  const featured=await catalog('all')
  assert.equal(featured[0],'s1')
  assert.equal(await mall('[data-act=buy]').count(),0)
  assert.match((await mall('.qz-action').innerText()).replaceAll(',',''),/还差\s*9600/)
  await gallery('market')
  const model=mall('.qz-stage canvas')
  const original=await model.evaluate(c=>c.toDataURL())
  await model.focus()
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(old=>document.querySelector('.qz-stage canvas').toDataURL()!==old,original)
  await selected('s1')
  await category('all')
  await page.keyboard.press('ArrowRight')
  await selected(featured[1])
  await page.keyboard.press('ArrowLeft')
  await selected('s1')
  await page.locator('#qz-mall').focus()
  await resize({width:390,height:844})
  await selected('s1')
  await gallery('market-mobile')
  await resize(desktop)

  await category('car')
  await catalog('car')
  for(const c of ['bike','show','skin']){
   await category(c)
   const ids=await catalog(c)
   await gallery(c+'s')
   await act('next');await selected(ids[1])
   await act('prev');await selected(ids[0])
  }
  await category('all')
  assert.deepEqual(await catalog('all'),featured)
  const prices=featured.map(id=>productById(id).price).sort((a,b)=>a-b)
  for(const order of ['asc','desc']){
   await sort.selectOption(order)
   assert.equal(await sort.inputValue(),order)
   const sorted=(await list()).map(row=>numbers(row.cost)[0])
   assert.deepEqual(sorted,order==='asc'?prices:[...prices].reverse(),order+' 按售价排序')
  }
  await sort.selectOption('featured')
  assert.deepEqual((await list()).map(row=>row.id),featured)
  await balance(0)

  await tab('bag')
  assert.deepEqual((await list()).map(row=>row.id).sort(),['bike','plain'])
  for(const [c,id] of [['bike','bike'],['skin','plain']]){
   await category(c)
   assert.equal(await cards.count(),1)
   await selected(id)
  }
  for(const c of ['car','show']){
   await tab('bag')
   await category(c)
   assert.equal(await cards.count(),0)
   await act('browse')
   await catalog(c)
  }
  await item('portrait')
  assert.match(await mall('.qz-action').innerText(),/还差\s*80/)
  await act('goal')
  assert.equal((await state()).goal,'portrait')
  await mall('.qz-action [data-tab=earn]').click()
  assert.equal((await state()).tab,'earn')
  assert.ok(await mall('[data-act=dessert]').isVisible())
  assert.ok(await mall('[data-act=run]').isVisible())
  await balance(0)
  await snap('earn')
  console.log('商场分类、排序、商品切换、桌面和手机模型、空分类跳转、目标与免费装备通过')
 })

 await check(true,async({page,snap,mall,act,item,key,state,ready,open,painted,selected,balance,gallery})=>{
  const props=()=>page.evaluate(()=>window.quanzhou.props)
  let wallet=15000
  await balance(wallet)
  async function buy(id,amount,quantity=1){
   await item(id)
   assert.deepEqual(numbers(await mall('[data-item="'+id+'"] .qz-cost').innerText()),[amount/quantity])
   await painted('.qz-stage canvas')
   if(id==='portrait')await painted('.qz-grid canvas')
   if(quantity===2)await act('more')
   await act('buy')
   const total=await mall('.qz-total').innerText()
   assert.deepEqual(numbers(total),[wallet,amount,wallet-amount])
   await balance(wallet)
   if(id==='portrait'){
    await snap('confirm')
    await act('back')
    await balance(wallet)
    assert.equal((await state()).items[id]??0,0)
    await act('buy')
   }
   if(id==='s1'){
    await mall('.qz-pickup input').uncheck()
    assert.equal(await mall('[data-act=pay]').innerText(),'仅放入车库')
   }
   await act('pay')
   await page.waitForFunction(()=>window.quanzhou.market.tab==='bag')
   wallet-=amount
   const account=await state()
   await balance(wallet)
   assert.equal(account.items[id],quantity)
   assert.equal(account.history[0].amount,-amount)
   await selected(id)
   console.log('购买',id,'×',quantity,'余额',wallet)
  }
  async function light(count){
   await open('bag')
   await item('portrait')
   await act('venue')
   await page.waitForFunction(()=>window.quanzhou.props.preparingShow==='portrait'&&window.quanzhou.props.festival.ready)
   assert.equal((await state()).items.portrait,count)
   await key('j')
   await page.waitForFunction(()=>window.quanzhou.props.activeShow==='portrait')
   await key('j')
   assert.equal((await state()).items.portrait??0,count-1)
   assert.equal((await state()).wallet,wallet)
  }
  await buy('portrait',160,2)
  await act('venue')
  await page.waitForFunction(()=>window.quanzhou.props.preparingShow==='portrait')
  await key('x')
  assert.equal((await props()).preparingShow,'')
  assert.equal((await state()).items.portrait,2)
  await light(2)
  await page.waitForFunction(()=>!window.quanzhou.props.activeShow,null,{polling:250,timeout:150000})
  assert.equal((await state()).items.portrait,1)
  assert.ok((await props()).festival.snapshot)
  assert.ok(await page.locator('#propSnapshot').isVisible())
  await key('j')
  assert.equal((await props()).preparingShow,'')
  assert.equal((await props()).activeShow,'')
  await key('x')
  console.log('取消摆放、完成自动烟花秀、单次销券与快照通过')

  await open('store')
  await buy('berry',600)
  await act('use')
  assert.equal((await state()).skin,'berry')
  assert.equal((await props()).skin,'berry')
  assert.equal((await props()).id,1)
  await open('store')
  await item('berry')
  assert.equal(await mall('[data-act=buy]').count(),0,'永久装备不能重复付款')
  await buy('retro',1200)
  await act('use')
  assert.equal((await state()).bike,'retro')
  assert.equal(await page.evaluate(()=>window.quanzhou.car.bike),'retro')
  await open('store')
  await buy('s1',9600)
  await gallery('bag')
  await act('use')
  await page.waitForFunction(()=>window.quanzhou.car.active)
  const start=await page.evaluate(()=>window.quanzhou.car)
  await page.keyboard.down('w')
  try{
   await page.waitForFunction(({x,z})=>{
    const car=window.quanzhou.car
    return car.active&&Math.hypot(car.x-x,car.z-z)>.75
   },start,{polling:50})
  }finally{await page.keyboard.up('w')}
  await key('e')
  await page.waitForFunction(()=>!window.quanzhou.car.active)
  assert.equal((await state()).wallet,3440)
  console.log('发射器、电动车、S1 自驾与停车下车通过')

  // Reload mid-show. The first ticket was spent, the interrupted second one returns.
  await light(1)
  await page.reload({waitUntil:'commit',timeout:120000})
  await ready()
  await page.waitForFunction(()=>window.quanzhou.market.items.portrait===1)
  const saved=await state()
  assert.equal(saved.wallet,3440)
  assert.equal(saved.skin,'berry')
  assert.equal(saved.bike,'retro')
  assert.equal((await props()).skin,'berry')
  for(const id of ['portrait','berry','retro','s1'])assert.equal(saved.items[id],1)
  assert.deepEqual(saved.history.map(r=>r.amount),[-9600,-1200,-600,-160])
  console.log('重载后余额、库存、装备、账本、未完演退券通过')
 })
}finally{await browser.close()}
