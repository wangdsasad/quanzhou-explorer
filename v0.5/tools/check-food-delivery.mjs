// Use the game HUD and normal player movement. No teleporting while on a job.
import {withGame} from './detail-test-host.mjs'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const flag=x=>process.argv.includes('--'+x)
const shops=flag('shops'),west=flag('west'),pack=flag('pack'),offline=west||pack||flag('offline')
const shots=flag('shots'),sweet=flag('sweet'),dir=resolve('验收/丰鲤外卖')
await mkdir(dir,{recursive:true})
const mode=pack?'pack':west?'west':offline?'main':'web'
await withGame(async(p,{hardware})=>{
 const facts=()=>p.evaluate(()=>{
  const q=window.quanzhou,s=q.state
  return {d:q.delivery,x:s.x,z:s.z,left:s.navDistance,path:s.path.slice(0,4),ride:s.ride,
   shop:q.foodShop.shop,held:q.foodShop.held,carrying:q.foodShop.carrying,wallet:q.market.wallet,history:q.market.history.slice(0,2)}
 })
 const click=selector=>p.locator(selector).first().click({timeout:6500})
 const press=key=>p.keyboard.press(key)
 const frames=n=>p.evaluate(n=>window.waitFrames(n),n)
 const shot=async name=>{
  if(shots){await frames(3);await p.screenshot({path:resolve(dir,name+'.jpg'),quality:93})}
 }
 const report={mode,hardware,shops:[]}
 async function list(){
  await p.waitForFunction(()=>window.quanzhou.delivery.open&&document.querySelector('#dl-board [data-accept],#dl-board .dl-inner>p'))
  const {d}=await facts()
  assert.equal(d.registered,20)
  assert.equal(d.stops,23)
  assert.equal(d.offers.length,3)
  assert.equal(new Set(d.offers.map(o=>o.stop)).size,3)
  assert.ok(d.offers.every(o=>o.pickupM>=d.offers[0].pickupM&&o.dropM>=15))
  for(const o of d.offers){
   const seconds=Math.round(24+(o.shop==='qingyouyu'?6:0)+(o.pickupM+o.dropM)/8)
   assert.equal(o.seconds,seconds)
   assert.equal(o.coins,10*Math.round(seconds*160/600))
  }
  return d.offers
 }
 async function cancel(){
  await press('0')
  await click('[data-dl=cancel]')
  const s=await facts()
  assert.ok(!s.d.active&&!s.held&&!s.carrying)
  return s.wallet
 }
 async function walk(){
  await click('#prompt [data-action=pace]')
  await p.waitForFunction(()=>window.quanzhou.delivery.ready,null,{timeout:60000})
  await frames(3)
 }
 async function take(o){
  await walk()
  const at=await facts()
  assert.equal(at.shop?.id,o.shop)
  assert.ok(at.shop.inside&&at.shop.atCounter&&at.d.ready)
  await press('f')
  await p.waitForFunction(()=>window.quanzhou.delivery.picked&&window.quanzhou.foodShop.held,null,{timeout:6000})
  const s=await facts()
  assert.equal(s.d.order.shop,o.shop)
  assert.equal(s.wallet,at.wallet)
  return s
 }
 try{
  if(flag('ride')){
   await frames(4)
   await press('0')
   const [o]=await list()
   console.log('Starting from normal ride',o)
   await click('[data-accept="0"]')
   await frames(4)
   const s=await facts()
   assert.equal(s.d.order.shop,o.shop)
   assert.ok(s.ride)
   await press('f')
   assert.ok(!(await facts()).d.picked)
   await press('e')
   await p.waitForFunction(()=>!window.quanzhou.state.ride)
   await frames(55)
   await take(o)
   assert.equal(await cancel(),s.wallet)
   console.log('Ride, dismount, walk in, pickup, cancel OK')
   return
  }
  if(sweet){
   await click('#openDelivery')
   const [o]=await list()
   assert.equal(o.shop,'bingzhengtang')
   assert.equal(o.stop,'lc-linjiang-deji')
   const before=(await facts()).wallet
   await click('[data-accept="0"]')
   const s=await take(o)
   console.log('picked',o.dish,o.destination,s.left)
   await walk()
   await press('f')
   await p.waitForFunction(()=>window.quanzhou.delivery.lastReceipt&&window.quanzhou.delivery.open)
   const after=await facts()
   assert.equal(after.wallet,before+o.coins)
   assert.equal(after.history.length,1)
   assert.ok(!after.held&&!after.d.active)
   await shot('06-秉正堂送达')
   console.log('settled',after.history[0])
   await writeFile(resolve(dir,'sweet-'+mode+'.json'),JSON.stringify({order:o,before,after:after.wallet,receipt:after.history[0]},null,2)+'\n')
   return
  }
  if(shops){
   const stores=await p.evaluate(()=>window.quanzhou.pois.filter(t=>t.id.startsWith('shop:')).map(t=>({name:t.name,id:t.id})))
   assert.equal(stores.length,20)
   for(const t of stores){
    const id=t.id==='shop:lc-bingzhengtang'?'bingzhengtang':t.id.slice(5)
    await frames(3)
    await click('#map')
    await p.locator('.ex-search input').fill(id==='bingzhengtang'?'秉正堂':t.name)
    await click('[data-id="'+t.id+'"]')
    await click('#explorer [data-action="walk"]')
    await frames(4)
    await press('0')
    const [o]=await list()
    assert.equal(o.shop,id,t.name)
    await click('[data-accept="0"]')
    const s=await take(o)
    assert.equal(await cancel(),s.wallet)
    console.log(t.name,'OK',o.dish,o.destination,o.coins)
    report.shops.push({...o,picked:s.held,cancelled:true})
   }
  }else{
   const [o]=await list()
   console.log('accepted',o)
   assert.equal(o.shop,'lanshi')
   assert.equal(o.stop,'old:0')
   const before=(await facts()).wallet
   await shot('01-附近外卖')
   const start=Date.now()
   await click('[data-accept="0"]')
   await press('f')
   assert.ok(!(await facts()).d.picked)
   const s=await take(o)
   await shot('02-柜台取餐')
   await press('f');await press('x')
   assert.equal((await facts()).wallet,before)
   assert.ok((await facts()).held)
   console.log('picked',s.shop.id,s.left)
   await press('r')
   await click('#map')
   await p.locator('.ex-search input').fill('开元寺')
   await click('[data-id="old:3"]')
   await click('#explorer [data-action="walk"]')
   const fixed=await facts()
   assert.equal(fixed.shop.id,o.shop)
   assert.ok(fixed.d.active&&fixed.d.picked&&fixed.held)
   await walk()
   const at=await facts()
   assert.ok(at.d.ready&&at.held&&at.d.picked&&!at.ride)
   await shot('03-到达钟楼')
   await click('#prompt [data-action=order]')
   await press('f');await press('f')
   await p.waitForFunction(()=>window.quanzhou.delivery.lastReceipt&&window.quanzhou.delivery.open)
   const after=await facts(),elapsed=(Date.now()-start)/1000
   assert.ok(!after.d.active&&!after.carrying&&!after.held)
   assert.deepEqual(after.d.lastReceipt,o)
   assert.equal(after.wallet,before+o.coins)
   assert.equal(after.history[0].amount,o.coins)
   assert.match(after.history[0].label,/外卖.*泉州钟楼/)
   assert.equal(after.history.length,1)
   await shot('04-送达入账')
   await click('[data-dl=open]')
   const repeat=await list()
   assert.notEqual(repeat[0].stop,o.stop)
   await click('[data-dl=next]')
   const refreshed=await list()
   assert.notEqual(refreshed[0].stop,repeat[0].stop)
   await click('[data-accept="0"]')
   assert.equal(await cancel(),after.wallet)
   await press('0')
   await list()
   if(shots){
    await p.setViewportSize({width:390,height:844})
    await shot('05-窄屏接单')
    await p.setViewportSize({width:1280,height:720})
   }
   await press('Escape')
   await frames(4)
   assert.ok(!(await facts()).d.open)
   const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('qz-activities-v2')))
   assert.equal(saved.wallet,after.wallet)
   await press('5')
   await click('#qz-mall .qz-tabs [data-tab=earn]')
   await click('#qz-mall [data-act=delivery]')
   await list()
   Object.assign(report,{order:o,before,after:after.wallet,receipt:after.history[0],elapsed,refresh:true,cancel:true,
    fastTravelBlocked:true,storage:true,market:true})
   console.log('settled',report.receipt,elapsed)
  }
  await writeFile(resolve(dir,(shops?'shops-':'run-')+mode+'.json'),JSON.stringify(report,null,2)+'\n')
 }catch(error){
  console.log('failure',JSON.stringify(await facts().catch(()=>null)))
  if(shots)await shot('调试')
  throw error
 }
},{offline,west,pack,hash:flag('ride')?'ride':sweet?'bingzhengtang':shops?'shop:lanshi':'delivery'})

