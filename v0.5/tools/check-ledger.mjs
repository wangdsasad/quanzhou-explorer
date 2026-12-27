// Pure logic and storage checks. Each module instance represents a fresh tab.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {products} from '../src/market/catalog.ts'
import {cars,savingMinutes} from '../src/market/garage.ts'
import {advance,bowlPrices,evaluate,newDish,nextStep,orderFor,prices,startSnack} from '../src/dessert/game.ts'

// Link every live SKU to its actual row in the project pricing table.
const text=readFileSync(new URL('../../经济规则.md',import.meta.url),'utf8')
const lines=text.split('<!-- economy:prices -->')[1].trim().split(/\r?\n\r?\n/)[0].split(/\r?\n/).slice(2)
const carPrices=[['citong',4800],['s1',9600],['taohai',12000],['jinshui',14400],['nanfeng',19200]]
const tiers=[['portrait'],['brick'],['lotus'],['berry','ice'],['retro','green','blue'],['swift'],['cargo','tea'],...carPrices.map(([id])=>[id])]
const listed=products.filter(p=>p.price)
assert.equal(lines.length,tiers.length)
assert.equal(listed.length,16)
assert.deepEqual(products.filter(p=>p.price===0).map(p=>p.id).sort(),['bike','plain'])
assert.deepEqual(cars.map(({id,price})=>[id,price]),carPrices)
assert.deepEqual(listed.filter(p=>p.kind==='car').map(({id,price})=>[id,price]),carPrices)
assert.deepEqual(cars.map(c=>savingMinutes(c.price)),[30,60,75,90,120])
assert.deepEqual(listed.map(p=>p.id).sort(),tiers.flat().sort())
for(const [i,ids] of tiers.entries())for(const id of ids){
 const [,name,minutes,amount]=lines[i].split('|')
 const product=listed.find(p=>p.id===id)
 assert.equal(product.price,Number(amount),id+' 与经济规则不一致')
 if(product.kind==='car'){
  assert.equal(name.trim(),product.name)
  assert.equal(Number(minutes)*160,product.price)
 }
}
const key='qz-activities-v2',legacy='qz-activities-v1'
const soup='tianhou-soup',store=new Map(),held=new Map()
let page=0,writes=0,blocked=false
const open=async()=> (await import('../src/activities/ledger.ts?tab='+ ++page)).ledger
const saved=()=>JSON.parse(store.get(key))
Object.defineProperty(globalThis,'localStorage',{value:{
 getItem(k){return store.get(k)??null},
 setItem(k,text){if(blocked)throw Error('Storage quota');writes++;store.set(k,text)}
}})
// Model Web Locks, including a non-blocking probe for interrupted shows.
Object.defineProperty(navigator,'locks',{value:{
 async request(k,options,callback=options){
  if(options.ifAvailable&&held.has(k))return callback(null)
  while(held.has(k))await held.get(k)
  const {promise,resolve}=Promise.withResolvers()
  held.set(k,promise)
  try{return await callback({name:k})}
  finally{held.delete(k);resolve()}
 }
}})
const nextTick=()=>new Promise(resolve=>setImmediate(resolve))

const initial=JSON.stringify({wallet:14,name:'阿泉',boards:{
 [soup]:[{name:'阿泉',revenue:14,served:1},{name:'小林',revenue:23,served:2}],
 other:[{name:'阿泉',revenue:30,served:3}]
}})
store.set(legacy,initial)
const ledger=await open(),book=ledger(soup),other=ledger('other')
assert.equal(book.wallet,140)
assert.equal(book.name,'阿泉')
assert.deepEqual(book.top().map(r=>r.revenue),[230,140])
assert.deepEqual(other.top(),[{name:'阿泉',revenue:300,served:3}])
assert.equal(saved().version,2)
assert.equal(store.get(legacy),initial)
assert.equal(book.finish({name:'阿泉',revenue:320,served:3}),1)
assert.equal(saved().wallet,140)
const tab=(await open())(soup)
assert.equal(tab.wallet,140)
assert.equal(tab.top()[0].revenue,320)
assert.equal(other.count('plain'),1)
assert.equal(book.count('bike'),1)
assert.equal(book.count('constructor'),0)
assert.equal(book.equip('s1'),false)
assert.equal(book.skin,'plain');assert.equal(book.bike,'bike')
for(const bad of [-1,.1,NaN,Infinity,Number.MAX_SAFE_INTEGER,'90']){
 assert.throws(()=>book.credit(bad))
 assert.equal(book.buy('portrait',bad),false)
 assert.ok(book.error)
}
assert.equal(book.buy('portrait',0),false)
assert.equal(book.creditOnce(undefined,200,'家书奖励'),false)
assert.equal(book.creditOnce('letter',-200,'家书奖励'),false)
assert.equal(book.claimed('letter'),false)
for(const id of ['unknown','constructor','__proto__','bike','plain','s1'])assert.equal(book.buy(id),false)
assert.equal(book.history.length,0)

// Two tabs intend to spend 80 each, with only 140 available.
let notifications=0
const stop=other.watch(()=>notifications++)
const before=writes
const purchases=await Promise.all([book,tab].map(b=>b.exclusive(()=>b.buy('portrait'))))
assert.deepEqual(purchases,[true,false])
assert.equal(writes,before+1)
assert.equal(saved().wallet,60);assert.equal(saved().items.portrait,1)
assert.equal(other.wallet,60);assert.equal(other.count('portrait'),1)
assert.equal(notifications,1);stop()
assert.equal(book.history[0].amount,-80)
assert.equal(book.equip('portrait'),false)
const token=book.startShow('portrait')
assert.ok(token)
assert.equal(tab.startShow('portrait'),'')
// Opening a new tab cannot refund a show which is still playing.
const viewer=(await open())('viewer')
await nextTick()
assert.equal(viewer.count('portrait'),0)
book.cancelShow(token);book.cancelShow(token)
assert.equal(book.count('portrait'),1)
const completed=book.startShow('portrait')
book.finishShow(completed);book.cancelShow(completed)
assert.equal(book.consume('portrait'),false)
assert.equal(book.count('portrait'),0)
// If the browser crashed, the old tab no longer holds the token lock.
store.set(key,JSON.stringify({...saved(),shows:{interrupted:'portrait'}}))
const recovered=(await open())('reopened')
await nextTick()
assert.equal(recovered.count('portrait'),1)
assert.equal(recovered.consume('portrait'),true)
assert.equal(recovered.consume('portrait'),false)

book.setGoal('berry')
assert.equal((await open())('market').goal,'berry')
const first=orderFor(1)
const dish={...newDish(),...first,water:1,plate:[true,true]}
startSnack(dish,0);advance(dish,2);dish.frying=false
assert.match(nextStep(dish),/回锅/)
assert.equal(evaluate(first,dish).amount,0)
startSnack(dish,0);advance(dish,10)
assert.equal(dish.doneness,.6)
dish.frying=false;dish.plate[0]=true
assert.equal(nextStep(dish),'')
const perfect=evaluate(first,dish)
assert.deepEqual([perfect.bowl,perfect.snack,perfect.amount],[60,80,140])
assert.equal(evaluate(first,{...dish,spice:0}).amount,110)
const fullPrices=[]
for(const [size,bowl] of bowlPrices.entries())for(const [snack,side] of prices.entries()){
 const order={...first,size,snack,items:first.items.concat([2,3]).slice(0,size+4)}
 const result=evaluate(order,{...dish,...order})
 assert.equal(result.amount,bowl+side)
 fullPrices.push(result.amount)
}
assert.deepEqual([fullPrices.length,Math.min(...fullPrices),Math.max(...fullPrices)],[30,110,180])
book.credit(perfect.amount,'天后路四果汤')
assert.equal(book.creditOnce('letter',200,'家书奖励'),true)
assert.equal(tab.creditOnce('letter',200,'家书奖励'),false)
assert.equal(tab.claimed('letter'),true)
assert.equal(book.wallet,400)
book.credit(200,'测试收入')
assert.equal(tab.buy('berry'),true)
assert.equal(book.buy('berry'),false)
assert.equal(book.wallet,0);assert.equal(book.goal,'')
// Fund all unowned permanent items plus exactly 99 tickets. The final
// successful purchase must use the last coin without an overdraft.
const permanent=listed.filter(p=>p.kind!=='show')
const tickets=listed.find(p=>p.id==='portrait').price*99
book.credit(permanent.reduce((sum,p)=>sum+(book.count(p.id)?0:p.price),tickets))
assert.deepEqual(book.milestones,[25,50,75])
assert.equal(book.buy('retro',2),false)
for(const p of permanent){
 if(p.id!=='berry'){
  const start=book.wallet
  assert.equal(book.buy(p.id),true,p.id)
  assert.equal(book.wallet,start-p.price)
  assert.equal(book.history[0].amount,-p.price)
 }
 const balance=book.wallet
 const receipts=book.history
 assert.equal(book.buy(p.id),false)
 assert.match(book.error,/已经拥有/)
 assert.equal(book.wallet,balance)
 assert.equal(book.count(p.id),1)
 assert.deepEqual(book.history,receipts)
 if(p.kind==='car'){
  const equipped=[book.bike,book.skin]
  assert.equal(book.equip(p.id),false)
  assert.deepEqual([book.bike,book.skin],equipped)
 }else{
  assert.equal(book.equip(p.id),true)
  assert.equal(p.kind==='skin'?book.skin:book.bike,p.id)
 }
 assert.equal(book.consume(p.id),false)
}
assert.equal(book.equip('berry'),true)
const equipped=(await open())('bag')
assert.equal(equipped.skin,'berry');assert.equal(equipped.bike,'tea')
for(const {id} of cars)assert.equal(equipped.count(id),1)
assert.equal(book.equip('plain'),true);assert.equal(book.equip('bike'),true)
assert.equal(book.wallet,tickets)
assert.equal(book.buy('portrait',99),true)
assert.equal(book.wallet,0)
assert.equal(book.buy('portrait'),false)
const last=book.startShow('portrait')
assert.equal(book.buy('portrait'),false)
book.cancelShow(last)
assert.equal(book.count('portrait'),99)
assert.deepEqual(book.milestones,[25,50,75])
assert.equal(book.history[0].amount,-7920)
assert.equal(book.history.reduce((sum,r)=>sum+r.amount,140),book.wallet)
assert.equal(store.get(legacy),initial)

// Failed persistence degrades to a shared, page-only account. Disk stays intact.
const onDisk=store.get(key)
blocked=true
book.credit(1200)
assert.equal(other.local,false)
assert.equal(book.buy('lotus'),true)
assert.equal(other.count('lotus'),1)
assert.equal(store.get(key),onDisk)
blocked=false
store.set(key,'incomplete JSON')
const isolated=(await open())('bad-file')
assert.equal(isolated.local,false)
isolated.credit(100)
assert.equal(isolated.wallet,100)
assert.equal(store.get(key),'incomplete JSON')

// A v2 save from the single-car catalogue may only have S1 milestones.
// Prior spending must not erase badges or award them on unrelated cars.
store.set(key,JSON.stringify({version:2,wallet:320,goal:'s1',milestones:[25,50]}))
const oldGoal=(await open())('old-goal')
assert.equal(oldGoal.goal,'s1')
assert.deepEqual(oldGoal.badges('s1'),[25,50])
for(const {id} of cars)if(id!=='s1')assert.deepEqual(oldGoal.badges(id),[])
oldGoal.credit(10)
assert.equal(saved().wallet,330)
assert.deepEqual(saved().carBadges.s1,[25,50])
assert.deepEqual(saved().milestones,[25,50])
store.set(key,JSON.stringify({version:2,wallet:80,bike:'s1',items:{s1:1,retro:1},milestones:[25,50,75]}))
const oldOwner=(await open())('old-garage')
assert.equal(oldOwner.count('s1'),1)
assert.equal(oldOwner.bike,'bike')
assert.equal(oldOwner.buy('s1'),false)
assert.match(oldOwner.error,/已经拥有/)
assert.equal(oldOwner.wallet,80)
assert.equal(oldOwner.equip('retro'),true)
assert.deepEqual(saved().carBadges.s1,[25,50,75])
assert.equal(saved().items.s1,1)

// Verify both sides of each threshold, including amounts shared across cars.
store.clear()
const savings=(await open())('garage')
savings.setGoal('s1')
const marks=[25,50,75]
const thresholds=new Set(cars.flatMap(c=>marks.map(n=>c.price*n/100)))
function verifyBadges(b,peak){
 for(const {id,price} of cars)assert.deepEqual(b.badges(id),marks.filter(n=>peak>=price*n/100),id)
 assert.deepEqual(b.milestones,b.badges('s1'))
 assert.deepEqual(b.badges('bike'),[])
}
for(const threshold of [...thresholds].sort((a,b)=>a-b)){
 savings.credit(threshold-savings.wallet-1)
 verifyBadges(savings,threshold-1)
 savings.credit(1)
 verifyBadges(savings,threshold)
 if(threshold===4800){
  assert.equal(savings.buy('s1'),false)
  assert.equal(savings.error,'还差 4800 金币')
  assert.equal(savings.buy('citong',2),false)
  assert.equal(savings.buy('citong'),true)
  assert.equal(savings.wallet,0)
  assert.equal(savings.goal,'s1')
  verifyBadges((await open())('after-purchase'),4800)
 }
}
const peak=savings.wallet
assert.equal(savings.buy('s1'),true)
assert.equal(savings.goal,'')
const garage=(await open())('garage')
assert.equal(garage.wallet,peak-9600)
verifyBadges(garage,peak)
assert.equal(garage.count('s1'),1)
assert.equal(garage.count('citong'),1)
assert.equal(garage.count('nanfeng'),0)
store.clear()
const fresh=(await open())('new')
assert.equal(fresh.wallet,0)
assert.deepEqual(fresh.history,[])
assert.equal(fresh.local,true)
for(let i=0;i<55;i++)fresh.credit(10,'记录 '+i)
assert.equal(fresh.history.length,50)
assert.equal(fresh.history[0].label,'记录 54')
assert.equal(fresh.history.at(-1).label,'记录 5')
assert.equal(fresh.wallet,550)
console.log('Ledger, 16 paid items, 2 defaults, 5 car milestones, legacy S1, cross-tab checkout, show recovery and dessert payouts OK')
