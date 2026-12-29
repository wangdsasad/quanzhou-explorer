import '../activities/shell.css'
import './shop.css'
import './result.css'
import {cast} from '../costumes'
import {guestView} from '../activities/guest'
import {ledger} from '../activities/ledger'
import {productById} from '../market/catalog'
import {feedback,type GameAudio} from '../activities/feedback'
import {kitchen} from './motion'
import './station.css'
import {cookStation} from './station'
import {paintBins} from './food'
import {fillSnack,friedTint} from './snack'
import {icon,layout} from './view'
import {bases,capacity,criteria,evaluate,goldenStart,ice,ingredients,limits,newDish,nextStep,orderFor,
 resetDrink,sizes,snacks,spices,sugar,type Station,type Rating} from './game'

type Sheet='help'|'close'|'pause'
const full=(d:ReturnType<typeof newDish>)=>d.items.length===capacity(d.size)
export function createDessertShop(audio:GameAudio){
 const root=document.createElement('dialog')
 root.id='soupShop';root.className='activity-shell'
 root.setAttribute('aria-label','天后路四果汤')
 document.body.appendChild(root)
 const book=ledger('tianhou-soup')
 const el=(id:string)=>root.querySelector<HTMLElement>('#'+id)!
 const all=(sel:string)=>Array.from(root.querySelectorAll<HTMLButtonElement>(sel))
 const set=(id:string,s:string)=>{const node=el(id);if(node.textContent!==s)node.textContent=s}
 const active=(b:HTMLElement,on:boolean)=>b.setAttribute('aria-pressed',String(on))
 const pressed=(act:string,n:number)=>all('[data-do="'+act+'"]').forEach(b=>active(b,Number(b.dataset.val)===n))
 let guest:ReturnType<typeof guestView>,motion:ReturnType<typeof kitchen>,fx:ReturnType<typeof feedback>
 let scene:Station='prep',ticket=orderFor(1),dish=newDish(),sheet:Sheet|undefined
 let counter:ReturnType<typeof cookStation>
 let last=0,started=false,paying=false,earned=0,served=0,toast=0,lastOrder=0
 let pending:Station|undefined,review:Rating|undefined,tasting=0,pauseAt=0
 let paused:Animation[]=[]
 book.watch(()=>{
  if(!root.open||review||fx.collecting||paying)return
  fx.show(earned,book.wallet);set('qs-wallet',String(book.wallet))
 })
 function notice(message:string){
  clearTimeout(toast);set('shopToast',message);el('shopToast').hidden=false
  toast=window.setTimeout(()=>el('shopToast').hidden=true,2000)
 }
 function open(_player:string,time:string,hour:number){
  if(root.open)return
  if(!root.childElementCount){
   root.innerHTML=layout()
   fx=feedback(root,audio)
   motion=kitchen(root,fx.sound)
   paintBins(root);counter=cookStation(root,fx.sound,notice)
  }
  root.showModal()
  guest??=guestView(el('guestPortrait') as HTMLCanvasElement)
  audio.unlock();book.refresh()
  const night=hour<6||hour>=19
  root.dataset.light=night?'night':hour>=17?'dusk':'day'
  el('streetTime').innerHTML=icon(night?'moon':'sun')+time
  begin()
 }
 function begin(){
  earned=served=lastOrder=0;started=false
  closeSheet();fx.reset();fx.show(0,book.wallet)
  nextOrder()
 }
 function nextOrder(){
  dish=newDish();scene='prep';motion.reset();counter.reset()
  review=pending=undefined;root.dataset.present='';el('bill').replaceChildren()
  ticket=orderFor(served+1,ticket)
  const code=String(served+1).padStart(2,'0')+' 号 · '+cast[ticket.guest].name
  set('ticketGuest',code)
  set('ticketDrink',sizes[ticket.size]+' · '+bases[ticket.base])
  set('ticketIce',(ticket.base===0?sugar[ticket.pumps]+' · ':'')+ice[ticket.ice])
  el('orderSlip').classList.toggle('long',ticket.items.length>4||ticket.items.map(i=>ingredients[i]).join('').length>10)
  el('ticketItems').innerHTML=ticket.items.map(i=>'<span data-id="'+i+'">'+ingredients[i]+'</span>').join('')
  set('ticketSide',snacks[ticket.snack]+' 1 份 · '+spices[ticket.spice])
  el('response').hidden=true
  draw()
  guest.show(ticket.guest,'waiting')
 }
 function close(){
  closeSheet();motion.reset();counter.reset();fx.reset();guest.clear();root.close()
  document.getElementById('openDessert')?.blur()
 }
 function draw(){
  root.dataset.station=scene
  el('shopToast').hidden=true
  const d=dish,isCook=scene==='cook',result=scene==='result'
  const tabs=all('.activity-stations button')
  active(tabs[0],scene==='prep');active(tabs[1],isCook)
  active(el('shopSound'),audio.enabled);el('shopSound').innerHTML=icon(audio.enabled?'speaker':'mute')
  for(const b of all('[data-do="item"]'))active(b,d.items.includes(Number(b.dataset.val)))
  for(const span of root.querySelectorAll<HTMLElement>('#ticketItems span'))span.classList.toggle('matched',d.items.includes(Number(span.dataset.id)))
  el('ticketDrink').classList.toggle('matched',d.base===ticket.base&&d.size===ticket.size&&d.water===1)
  el('ticketIce').classList.toggle('matched',d.ice===ticket.ice&&d.pumps===ticket.pumps)
  el('ticketSide').classList.toggle('matched',d.snack===ticket.snack&&!d.frying&&d.doneness>=goldenStart&&d.spice===ticket.spice)
  pressed('size',d.size)
  set('portionCount','已选 '+d.items.length+' / '+capacity(d.size))
  el('portionCount').classList.toggle('filled',full(d))
  el('soupBowl').style.setProperty('--portion',String([.88,.95,1][d.size]))
  el('soupBowl').setAttribute('aria-label','碗中'+(d.items.map(n=>ingredients[n]).join('、')||'暂无配料'))
  el('goBack').innerHTML='<kbd>Esc</kbd> 回街上'
  el('confirmOrder').innerHTML=(result?'下一位顾客':'前往炸物调饮台')+icon('arrow')
  if(isCook)counter.enter(d,ticket,served+1,book.wallet)
  else motion.render(d,scene)
 }
 function showReceipt(r:Rating){
  const guestName=cast[ticket.guest].name
  const cost=(label:string,price:number)=>'<div class="bill-cost"><span>'+label+'</span><b>'+price+'</b></div>'
  el('bill').innerHTML=`<div class="bill-heading"><span class="seal">泉</span><h2>本单评价</h2><b>${String(served).padStart(2,'0')} 号 · ${guestName}</b></div>
   <div class="bill-grade">${r.score}<small>分</small><span class="seal">${r.grade}</span></div>
   <div class="bill-points">${r.points.map((p,i)=>'<div><span>'+criteria[i]+'</span><i><i style="width:'+p/limits[i]*100+'%"></i></i><b>'+p+'/'+limits[i]+'</b></div>').join('')}</div>
   ${cost(sizes[dish.size]+'四果汤',r.bowl)}${cost(spices[dish.spice]+snacks[dish.snack],r.snack)}
   <div class="receipt-total"><span id="receiptCoin">${icon('coins')}</span>本单金币 <strong>+${r.amount}</strong></div>`
  el('response').hidden=false;set('response',r.comment)
  guest.show(ticket.guest,r.score>=85?'happy':'unsure')
  root.dataset.present='paid';lastOrder=performance.now()
  el('confirmOrder').innerHTML='下一位顾客'+icon('arrow')
  motion.render(dish,'result')
  fx.collect(r.amount,earned,book.wallet)
  const goal=productById(book.goal)
  if(!book.local)notice('本页临时钱包，关闭页面后不会保存')
  else if(goal)notice(book.wallet>=goal.price?'已攒够金币，可以买'+goal.name+'了！':goal.name+'还差 '+(goal.price-book.wallet)+' 金币')
 }
 async function serve(){
  if(scene!=='cook'||paying)return
  const why=nextStep(dish)
  if(why){notice(why);return}
  if(counter.plating){pending='result';return}
  const r=evaluate(ticket,dish)
  paying=true
  try{await book.exclusive(()=>book.credit(r.amount,'天后路四果汤'))}
  catch{notice(book.error||'暂时无法收款，请重新出餐');return}
  finally{paying=false}
  scene='result';served++;earned+=r.amount
  review=r;tasting=0;root.dataset.present='taste'
  fillSnack(el('servedFood'),dish.snack,dish.spice)
  el('servedFood').firstElementChild!.setAttribute('style','filter:'+friedTint(dish.doneness))
  draw();el('confirmOrder').textContent='正在品尝…'
  if(motion.reduced){review=undefined;showReceipt(r)}
  else guest.show(ticket.guest,'tasting')
 }
 function closeSheet(){
  if(sheet){
   fx.defer(performance.now()-pauseAt)
   for(const anim of paused)if(anim.playState==='paused')anim.play()
   paused=[]
  }
  sheet=undefined;el('activityOverlay').hidden=true
  const world=root.querySelector<HTMLElement>('.soup-world')!
  world.inert=false;world.focus({preventScroll:true})
  el('shopSheet').replaceChildren();last=performance.now()
 }
 function openSheet(kind:Sheet){
  counter.cancelDrag();sheet=kind;el('shopToast').hidden=true;pauseAt=performance.now()
  paused=el('kitchenFX').parentElement!.getAnimations({subtree:true}).filter(a=>a.playState==='running')
  for(const anim of paused)anim.pause()
  root.querySelector<HTMLElement>('.soup-world')!.inert=true
  el('activityOverlay').hidden=false
  const titles={help:'接单指南',pause:'暂时歇一歇',close:'结束营业？'}
  const action=(id:string,label:string,main=false)=>'<button data-do="'+id+'" class="'+(main?'activity-primary':'')+'">'+label+'</button>'
  let content='',buttons=action('resume','继续营业',true)
  if(kind==='help'){
   content=`<ol class="shop-guide">
   <li>按订单选碗。小、中、大碗分别装 4、5、6 种料，点整格加料，再点一次取消。</li>
   <li>点炸物下锅，点炸篮可轻晃。中火约 12 秒进入金黄区，在 60% 至 90% 时起锅。未熟可点「回锅」继续炸。起锅前后都能调味。</li>
   <li>点透明桶接奶茶、椰奶或鲜牛奶。蜂蜜水先压泵，少糖 1 泵、半糖 2 泵、全糖 3 泵，再补水。点冰铲或冰量按钮加冰。</li>
   <li>把沥油区的炸物和四果汤分别拖进木餐盘，或点成品装盘。点盘里的食物可以取回。装齐后出餐。</li>
   <li>选料与碗型 40 分、汤底与冰量 30 分、火候 20 分、调味 10 分。按完成度收金币，首单满分可得 140 金币。</li>
   </ol><p>1 / 2 切台，K 切换音效，Esc 返回。营业不限时，切到后台自动暂停。</p>`
  }else if(kind==='pause')content='<p>油锅、调饮和装盘动作已暂停。</p>'
  else{
   content='<div class="shop-tally">已出餐 '+served+' 单　营业额 <b>'+earned+' 金币</b></div><p>收摊后保留已收款项，正在制作的订单会取消。</p>'
   buttons=action('resume','继续营业')+action('leave','收摊回街上',true)
  }
  el('shopSheet').innerHTML='<div class="bill-heading"><span class="seal">泉</span><h2 id="sheetTitle">'+titles[kind]+'</h2></div>'+content+
   (book.local?'':'<p>浏览器限制了本地存储，钱包仅在此页面内保留。</p>')+'<div class="sheet-actions">'+buttons+'</div>'
  el('shopSheet').querySelector('button')!.focus({preventScroll:true})
 }
 function exit(){
  if(paying)return
  if(sheet)closeSheet()
  else if(!started)close()
  else openSheet('close')
 }
 function toStation(target:'prep'|'cook'){
  if(scene==='result'||scene===target){pending=undefined;return}
  if(target==='cook'&&!full(dish)){notice(nextStep(dish));return}
  if(target==='prep'&&dish.frying){notice('先将炸物起锅');return}
  if(motion.busy||scene==='cook'&&counter.busy){pending=target;return}
  const from=el(scene==='prep'?'soupBowl':'qs-bowl').getBoundingClientRect()
  if(target==='prep')dish.plate[1]=false
  scene=target;draw();motion.transfer(from,target)
  root.querySelector<HTMLElement>('.soup-world')!.focus({preventScroll:true})
 }
 function prep(action:string,n:number){
  const d=dish
  if(action==='item'){
   if(d.items.includes(n)){motion.remove(d,n);d.items=d.items.filter(x=>x!==n)}
   else{
    if(full(d)){notice('这碗已满，点已选的料可以换掉');return}
    d.items.push(n)
    motion.scoop(n)
   }
  }else if(action==='size'){
   if(n===d.size)return
   d.size=n;motion.resize()
   d.items=d.items.slice(0,capacity(n))
   if(d.base>=0){resetDrink(d);motion.cancelMissing(d);draw();notice('换碗后请重新接汤底');return}
  }else if(action==='undo'){motion.remove(d,d.items.at(-1)??-1);d.items.pop()}
  else if(action==='clear'){if(d.items.length)motion.tip();d.items=[]}
  else return
  motion.cancelMissing(d)
  if(!started&&(action==='size'||action==='item')){started=true;last=performance.now()}
  draw()
 }
 function act(action:string,n=0,button?:HTMLElement){
  if(paying)return
  if(sheet){
   if(action==='resume')closeSheet()
   if(action==='leave'&&sheet==='close')close()
   return
  }
  if(action==='sound'){
   audio.toggle();el('shopSound').innerHTML=icon(audio.enabled?'speaker':'mute')
   active(el('shopSound'),audio.enabled);return
  }
  audio.unlock()
  if(pending&&action==='primary'||pending==='result')return
  pending=undefined
  if(action!=='boat'&&action!=='bowl')fx.sound('tap')
  if(action==='how'){openSheet('help');return}
  if(action==='back'||action==='menu'){exit();return}
  if(action==='serve'&&scene==='cook'){serve();return}
  if(action==='primary'){
   if(scene==='prep')toStation('cook')
   else if(scene==='result'&&!review&&performance.now()-lastOrder>300){
    fx.reset();fx.show(earned,book.wallet);nextOrder()
   }
   return
  }
  if(action==='prep'||action==='cook'){toStation(action);return}
  if(scene==='prep'&&button)prep(action,n)
  if(scene==='cook'&&button){el('shopToast').hidden=true;counter.act(action,n,button)}
 }
 root.onclick=e=>{
  const b=(e.target as Element).closest<HTMLButtonElement>('button[data-do],button[data-slot]')
  if(!b||!root.open)return
  const before=scene
  frame(performance.now())
  if(before!==scene)return
  act(b.dataset.do??'slot',Number(b.dataset.val??b.dataset.slot),b)
 }
 root.oncancel=e=>{e.preventDefault();exit()}
 root.onkeydown=e=>{
  // A key immediately after Esc can still target the closed dialog in Chromium.
  if(!root.open)return
  e.stopPropagation()
  if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||sheet)return
  const shortcut:Record<string,string>={Digit1:'prep',Digit2:'cook',KeyK:'sound'}
  if(shortcut[e.code]){e.preventDefault();act(shortcut[e.code])}
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&root.open&&!sheet&&started)openSheet('pause')
 })
 function frame(now:number){
  const dt=Math.max(0,(now-last)/1000)
  last=Math.max(last,now)
  if(sheet||paying)return
  const collecting=fx.collecting
  fx.tick(now);guest.draw(dt)
  if(collecting&&!fx.collecting)fx.show(earned,book.wallet)
  if(!started)return
  if(scene==='result'){
   if(review){
    tasting+=dt
    if(tasting>=.92){
     const r=review;review=undefined;showReceipt(r)
    }
   }
   return
  }
  if(scene==='cook')counter.tick(dt)
  else if(motion.busy){motion.tick(dt);motion.render(dish,scene)}
  if(pending&&!motion.busy&&(scene==='prep'||!counter.busy)){
   const target=pending;pending=undefined
   if(target==='result')serve()
   else toStation(target)
  }
 }
 return {open,frame,get active(){return root.open}}
}
