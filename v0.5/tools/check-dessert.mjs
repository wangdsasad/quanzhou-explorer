// Run from v0.5 with Node 24. Both distributable files must work with no server.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {basename,resolve} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {ingredients,snacks,advance,newDish,startSnack,orderFor,evaluate,capacity,nextStep,prices,bowlPrices,cookState,heatRate,frySeconds} from '../src/dessert/game.ts'

const preview=process.env.QZ_OFFLINE_PREVIEW
// The screenshots and pre-conversion results in tests/dessert are historical.
const dir=process.env.SHOTS||(preview?resolve(preview,'验收','四果汤'):'dist/test-dessert')
await mkdir(dir,{recursive:true})
const expected='马蹄爆珠 哈密瓜 西米 小丸子 石花膏 布丁 葡萄干 西瓜 带馅芋圆 珍珠 椰果 烧仙草 菠萝 木瓜 芋圆 花生阿达子 薏米 小麦 芒果 火龙果丁 彩色椰果 芋泥 绿豆 红豆'.split(' ')
assert.deepEqual(ingredients,expected)
assert.equal(snacks.length,10);assert.equal(snacks[0],'醋肉')
let seed=9876
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const seen=[new Set(),new Set(),new Set(),new Set()]
let prev
for(let i=1;i<=500;i++){
 const order=orderFor(i,prev,random)
 assert.notEqual(order.guest,prev?.guest)
 assert.equal(new Set(order.items).size,capacity(order.size))
 seen[0].add(order.base);seen[1].add(order.snack);seen[2].add(order.guest)
 for(const id of order.items)seen[3].add(id)
 const d={...newDish(),...order,water:1,doneness:.7,plate:[true,true]}
 assert.equal(nextStep(d),'')
 const result=evaluate(order,d)
 assert.equal(result.score,100)
 assert.equal(result.amount,prices[order.snack]+bowlPrices[order.size])
 assert.ok(evaluate(order,{...d,doneness:1}).amount<result.amount)
 assert.equal(evaluate(order,{...d,ice:-1}).score,91)
 assert.equal(evaluate(order,{...d,spice:-1}).score,90)
 assert.equal(evaluate(order,{...d,snack:-1}).snack,0)
 prev=order
}
assert.deepEqual(seen.map(s=>s.size),[4,10,5,24])
for(let fire=0;fire<3;fire++){
 const d=newDish();startSnack(d,0);d.heat=fire;d.pouring=true
 const time=frySeconds/heatRate[fire]
 advance(d,time*.5)
 assert.equal(d.water,1);assert.equal(cookState(d.doneness),'未熟')
 advance(d,time*.2)
 assert.equal(cookState(d.doneness),'金黄')
 advance(d,time*.22);assert.equal(cookState(d.doneness),'过火')
 advance(d,time*.2);assert.equal(d.frying,false);assert.equal(d.doneness,1)
}
const first=orderFor(1)
const dish={...newDish(),...first,water:1}
startSnack(dish,0);advance(dish,12)
assert.equal(dish.doneness,.6);assert.equal(cookState(dish.doneness),'金黄')
advance(dish,6);dish.frying=false
assert.equal(evaluate(first,dish).score,100)
assert.equal(evaluate(first,dish).amount,140)
assert.match(nextStep(dish),/餐盘/)
dish.plate[1]=true;assert.match(nextStep(dish),/炸物/)
dish.plate[0]=true;assert.equal(nextStep(dish),'')
advance(dish,300);assert.equal(evaluate(first,dish).score,100)

const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[],results={orders:500,heatSettings:3,payments:[]}
async function play(sample,perfect){
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
 p.on('pageerror',e=>{errors.push(String(e));console.log(e)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network: '+r.url())})
 const file=preview?resolve(preview,sample?'west100-v05.html':'网上泉州·百镇漫游.html'):
  sample?'tests/integration/west100-v05.html':'../网上泉州·百镇漫游.html'
 const url=pathToFileURL(resolve(file)).href
 const digest=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
 const sha256=await digest()
 const loaded=()=>p.waitForFunction(()=>!!window.quanzhou&&document.querySelector('#loading')===null,null,{timeout:45000})
 await p.clock.install()
 await p.goto(url);await loaded()
 const text=id=>p.locator('#'+id).innerText()
 const key=code=>p.keyboard.press(code)
 const shot=async name=>{await p.waitForTimeout(280);await p.screenshot({path:dir+'/'+(sample?'west-':'towns-')+name+'.jpg',quality:94})}
 const size=(width=1440,height=810)=>p.setViewportSize({width,height})
 const btn=(action,num)=>p.locator('[data-do="'+action+'"]'+(num===undefined?'':'[data-val="'+num+'"]')).first()
 const click=(action,num)=>btn(action,num).click({timeout:4500})
 const station=()=>p.locator('#soupShop').getAttribute('data-station')
 const waitStation=id=>p.locator('#soupShop[data-station="'+id+'"]').waitFor({timeout:5000})
 const paid=()=>p.locator('#soupShop[data-present="paid"] #bill').waitFor({timeout:6000})
 const location=()=>p.evaluate(()=>{const {x,z,stage,look,ride,street}=window.quanzhou.state;return {x,z,stage,look,ride,street}})
 const before=await location()
 if(sample)await shot('street')
 if(!sample&&perfect)await key('y')
 else await p.locator('#openDessert').click()
 await p.locator('#soupShop[open]').waitFor()
 assert.equal(await text('cashValue'),'0')
 await p.waitForTimeout(350)
 assert.equal(await station(),'prep')
 assert.deepEqual(await p.locator('.food-pan b').allTextContents(),expected)
 assert.equal(await p.locator('.qs-rack button').count(),10)
 assert.equal(await p.locator('#timeLeft,#roundClock,#localRanks,[data-do="board"]').count(),0)
 assert.match(await text('ticketSide'),/醋肉 1 份/)
 assert.match(await text('ticketItems'),/带馅芋圆/)
 // A click reserves a slot, but nothing appears in the bowl before the spoon lands.
 const sampleFrame=()=>p.evaluate(()=>{
  const bowl=document.querySelector('#soupBowl canvas'),first=document.querySelector('[data-do="item"][data-val="4"]')
  const empty=bowl.toDataURL()
  first.click()
  return {same:empty===bowl.toDataURL(),empty,chosen:first.getAttribute('aria-pressed')}
 })
 const input=await sampleFrame()
 assert.ok(input.same);assert.equal(input.chosen,'true')
 await click('undo');await p.clock.fastForward(900)
 const image=()=>p.locator('#soupBowl canvas').evaluate(c=>c.toDataURL())
 assert.equal(await image(),input.empty,'undo must also cancel a scoop still in the air')
 await key('2');assert.equal(await station(),'prep')
 await click('size',2);await click('item',23);await click('undo')
 assert.match(await text('portionCount'),/0\s*\/\s*6/)
 await click('size',0)
 for(const i of first.items)await click('item',i)
 const fast=async ms=>{await p.clock.fastForward(ms);await p.waitForTimeout(100)}
 const drag=async (id,destination='.qs-tray',x=.5)=>{
  const start=await p.locator(id).boundingBox(),end=await p.locator(destination).boundingBox()
  await p.mouse.move(start.x+start.width/2,start.y+start.height/2)
  await p.mouse.down();await p.mouse.move(end.x+end.width*x,end.y+end.height/2,{steps:8})
  await p.mouse.up();await p.waitForTimeout(340)
 }
 if(!perfect){
  await key('2');await waitStation('cook')
  await click('water');assert.match(await text('shopToast'),/蜂蜜/)
  await click('honey');await click('honey');assert.match(await text('qs-pumphint'),/半糖/)
  await click('water');await fast(3400);assert.match(await text('qs-drinkinfo'),/蜂蜜水/)
  await click('snack',9);await click('heat',2);await fast(18000);await fast(1500)
  assert.equal(await text('qs-heatstate'),'焦了')
  assert.equal(await text('qs-lift'),'重炸')
  await click('take');await fast(2000);assert.equal(await text('qs-lift'),'起锅')
  await click('take');await fast(1200)
  assert.equal(await text('qs-lift'),'回锅')
  assert.equal(await btn('boat').isDisabled(),true)
  const beforeReheat=parseInt(await text('qs-percent'))
  await click('take');await fast(10000)
  assert.ok(parseInt(await text('qs-percent'))>beforeReheat+50)
  await click('take');await click('ice',3);await click('spice',0);await fast(1700)
  await click('boat');await click('bowl');await click('serve');await waitStation('result');await paid()
  assert.doesNotMatch(await text('bill'),/100\s*分/)
  await shot('other-order')
  await key('Escape');await click('leave')
  assert.deepEqual(await location(),before)
  results.ridePreserved=before.ride
  assert.equal(results.ridePreserved,true)
  assert.equal(await digest(),sha256)
  await p.close();return
 }
 await p.waitForTimeout(1300);await shot('prep')
 assert.notEqual(await image(),input.empty)
 await size(390,844);await shot('phone-prep')
 await size();await key('2');await waitStation('cook')
 await fast(181000);assert.equal(await station(),'cook')
 assert.equal(await text('qs-heatstate'),'待下锅')
 await click('snack',0);await click('heat',0);await click('spice',1)
 await click('urn',1);await p.waitForTimeout(550);await shot('pour')
 await click('menu')
 const paused=await text('qs-percent')
 await fast(35000);assert.equal(await text('qs-percent'),paused)
 await click('resume');await click('shake');await click('ice',1);await fast(1800)
 assert.match(await text('qs-drinkinfo'),/奶茶.*少冰/)
 await size(390,844);await shot('phone-cook');await size(844,390);await shot('landscape-cook')
 await size();await click('heat',1)
 await drag('#qs-bowl','.qs-rack')
 assert.equal(await p.locator('#qs-bowl').isVisible(),true)
 await p.waitForFunction(()=>document.getElementById('qs-heatstate').textContent.includes('金黄'),null,{timeout:20000})
 await shot('cook');await click('take')
 const stopped=await text('qs-percent')
 assert.ok(parseInt(stopped)>=60&&parseInt(stopped)<=90)
 await fast(1800);await shot('drain')
 await drag('#qs-boat','.qs-tray',.93)
 assert.match(await text('qs-tip'),/1 \/ 2/)
 await p.locator('[data-slot="0"]').click()
 await p.waitForTimeout(340);assert.ok(await btn('boat').isVisible())
 await drag('#qs-bowl','.qs-tray',.1)
 await drag('#qs-boat')
 await fast(183000);assert.equal(await text('qs-percent'),stopped)
 assert.match(await text('qs-tip'),/2 \/ 2/)
 await shot('plated')
 await click('serve');await waitStation('result')
 await p.waitForTimeout(490);await shot('tasting')
 await paid();assert.match(await text('bill'),/100/)
 await p.waitForTimeout(440);await shot('paying')
 await p.waitForTimeout(930);await shot('result')
 assert.equal(await text('dailySales'),'140');assert.equal(await text('cashValue'),'140')
 const payment=await p.evaluate(()=>{
  const {wallet,history}=window.quanzhou.market
  return {score:parseInt(document.querySelector('.bill-grade').textContent),
   receipt:Number(document.querySelector('.receipt-total strong').textContent),
   dailySales:Number(document.querySelector('#dailySales').textContent),wallet,
   records:history.map(({label,amount})=>({label,amount}))}
 })
 assert.deepEqual(payment,{score:100,receipt:140,dailySales:140,wallet:140,records:[{label:'天后路四果汤',amount:140}]})
 await size(390,844);await shot('phone-result');await size()
 await click('primary');assert.equal(await station(),'prep')
 assert.match(await text('ticketGuest'),/02/)
 const count=await p.locator('#ticketItems span').count()
 await click('size',count-4)
 for(const elt of await p.locator('#ticketItems span').all())await click('item',Number(await elt.getAttribute('data-id')))
 await click('primary');await waitStation('cook')
 assert.equal(await text('qs-wallet'),'140');assert.equal(await text('qs-percent'),'0%')
 assert.equal(await text('qs-tip'),'拖到餐盘')
 for(const n of [1,2,3]){
  await click('urn',n);await fast(3200)
  assert.match(await text('qs-drinkinfo'),/选冰量/)
  if(n===3)await shot('urn')
  await click('resetDrink')
 }
 await p.locator('.qs-brand').click();await waitStation('prep')
 await fast(181000);assert.equal(await station(),'prep')
 await key('Escape');await click('leave')
 assert.deepEqual(await location(),before)
 results.dragAndReturn=true;results.noTimeLimit=true
 if(sample){
  await key('1')
  await p.waitForFunction(()=>window.quanzhou.props.id===1,null,{timeout:5000})
  await key('x')
 }
 await p.reload();await loaded();await key('y')
 assert.equal(await text('cashValue'),'140');assert.equal(await text('dailySales'),'0')
 results.savedWallet=Number(await text('cashValue'))
 assert.deepEqual(await p.evaluate(()=>window.quanzhou.market.history.map(({label,amount})=>({label,amount}))),payment.records)
 await key('Escape');await key('Escape')
 assert.equal(await p.locator('#soupShop').isVisible(),false)
 assert.equal(await digest(),sha256)
 results.payments.push({file:basename(file),sha256,...payment,savedWallet:results.savedWallet})
 await p.close()
}
try{
 await play(true,true);await play(false,false);await play(false,true);assert.deepEqual(errors,[])
 await writeFile(dir+'/results.json',JSON.stringify({results,errors},null,2)+'\n')
 console.log('Offline dessert shop OK',results)
}finally{await browser.close()}
