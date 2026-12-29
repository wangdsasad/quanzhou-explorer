import './market.css'
import {ledger} from '../activities/ledger'
import {products,productById,type Product} from './catalog'
import {icon,coin,sky,emblem} from './art'
import {panorama} from './panorama'
import {showcase} from './preview'
import {cars,carSpec,savingMinutes} from './garage'

type Tab='store'|'bag'|'earn'|'history'
type Hook={
 pause:()=>void
 use:(p:Product,venue:boolean)=>void
 dessert:()=>void
 run:()=>void
 delivery:()=>void
 workshop:()=>void
}
const tabs={store:'商场',bag:'背包',earn:'赚金币',history:'账本'}
const categories={all:'全部',car:'汽车',bike:'电动车',show:'烟花秀',skin:'发射器'}
const departments={car:'汽车',bike:'电动车',show:'烟花秀',skin:'发射器外观'}
type Category=keyof typeof categories
const cash=(n:number)=>n.toLocaleString('zh-CN')
const price=(n:number)=>coin+'<b>'+cash(n)+'</b>'
const ready=(p:Product)=>p.kind==='show'?'选择燃放位置':p.kind==='car'?'去东街提车':p.kind==='bike'?'换上这辆车':'装备发射器'
const showArt=Object.fromEntries(products.filter(p=>p.kind==='show').map(p=>[p.id,sky(p.id)]))
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const order=['s1','retro','portrait','berry','citong','cargo','brick','blue','nanfeng','ice','green','lotus','taohai','tea','swift','jinshui','bike','plain']
const carOrder:readonly string[]=cars.map(c=>c.id)

export function createMarket(book:ReturnType<typeof ledger>,hook:Hook){
 const dock=document.createElement('div')
 dock.id='qz-dock';dock.className='glass'
 dock.innerHTML=`<button id="openMarket" title="刺桐商场 (5)" aria-haspopup="dialog">${icon('shop')}商场<kbd>5</kbd></button><button id="openBag" title="我的背包 (6)" aria-haspopup="dialog">${icon('bag')}背包<kbd>6</kbd></button><button id="qz-balance" title="我的金币与收支" aria-haspopup="dialog"></button>`
 document.getElementById('streetActivities')!.append(dock)
 const dialog=document.createElement('dialog')
 dialog.id='qz-mall';dialog.setAttribute('aria-labelledby','qz-title')
 document.body.append(dialog)
 dialog.innerHTML=`<div class="qz-top">
  <div class="qz-brand">${emblem}<div><h2 id="qz-title">刺桐商行</h2><span lang="en">CITONG MARKET</span></div></div>
  <div class="qz-tabs" role="group" aria-label="商行功能">${(Object.keys(tabs) as Tab[]).map(t=>`<button data-tab="${t}">${icon(t==='earn'?'money':t==='store'?'shop':t)}${tabs[t]}</button>`).join('')}</div>
  <button id="qz-wallet" data-tab="history" title="查看金币收支"></button>
  <button data-act="close" class="qz-close" aria-label="返回街上" title="返回街上 (Esc)">${icon('close')}</button>
 </div>
 <div class="qz-ephemeral" hidden>浏览器未能保存本次记录，新增金币与物品仅在本页有效。</div>
 <div class="qz-main">
  <aside class="qz-rail">
   <div class="qz-rail-title">分类浏览</div>
   <div class="qz-filters" role="group" aria-label="物品分类"></div>
   <div class="qz-foot"></div>
  </aside>
  <div class="qz-catalog">
   <div class="qz-detail" role="region" aria-label="商品详情"></div>
   <div class="qz-bar">
    <h3></h3><span id="qz-count"></span>
    <label class="qz-sort">${icon('sort')}<select id="qz-sort" aria-label="商品排序"><option value="featured">推荐排序</option><option value="asc">价格从低到高</option><option value="desc">价格从高到低</option></select>${icon('chevron')}</label>
   </div>
   <div class="qz-grid" role="group" aria-label="商品列表"></div>
  </div>
 </div>
 <div class="qz-other" hidden></div>
 <div class="qz-message" role="status" hidden></div>
 <div class="qz-overlay" hidden>
  <section role="alertdialog" aria-modal="true" aria-labelledby="qz-question">
   <span class="qz-kicker">刺桐商行 · 确认订单</span>
   <h3 id="qz-question"></h3>
   <div class="qz-total"></div>
   <label class="qz-pickup" hidden><input type="checkbox">付款后直接到东街驾驶，结束当前导航</label>
   <div class="qz-buttons"><button data-act="back">再想想</button><button class="qz-primary" data-act="pay">确认购买</button></div>
  </section>
 </div>`
 const $=<E extends HTMLElement=HTMLElement>(s:string)=>dialog.querySelector<E>(s)!
 const grid=$('.qz-grid'),detail=$('.qz-detail'),main=$('.qz-main'),other=$('.qz-other'),overlay=$('.qz-overlay')
 const preview=showcase(),balance=dock.querySelector('button#qz-balance')!
 const pickup=$<HTMLInputElement>('.qz-pickup input')
 function paymentLabel(){
  $('[data-act=pay]').textContent=selected.kind==='car'?(pickup.checked?'购买并开走':'仅放入车库'):'确认购买'
 }
 pickup.onchange=paymentLabel
 let tab:Tab='store',filter:Category='all',selected=products[0],qty=1,toast=0,busy=false
 let confirmation:{id:string,quantity:number,balance:number}|undefined
 function message(text:string){
  window.clearTimeout(toast)
  const line=$('.qz-message');line.textContent=text;line.hidden=false
  toast=window.setTimeout(()=>line.hidden=true,3200)
 }
 function wallet(){
  for(const node of [balance,$('#qz-wallet')]){
   node.innerHTML=price(book.wallet)
   node.setAttribute('aria-label','金币余额 '+book.wallet+'，查看收支')
  }
  $('.qz-ephemeral').hidden=book.local
 }
 function goalLine(p:Product){
  const left=Math.max(0,p.price-book.wallet)
  const effort=p.kind==='car'?savingMinutes(left)+' 分钟':Math.ceil(left/120)+' 单四果汤或 '+Math.ceil(left/160)+' 次跑腿'
  return `<div class="qz-progress"><i style="width:${Math.min(100,book.wallet*100/p.price)}%"></i></div>${left?'还差 '+cash(left)+' 金币 · 约 '+effort:'已攒够，可以购买了'}`
 }
 function footer(){
  const goal=productById(book.goal),node=$('.qz-foot')
  node.innerHTML=goal?.price
   ?`<button class="qz-savings" data-act="locate">
     <span>${icon('star')}储蓄目标 ${icon('next')}</span><strong>${goal.name}</strong>
     <b>${cash(book.wallet)} / ${cash(goal.price)}</b>
     <span class="qz-target">${goalLine(goal)}</span>
    </button>`
   :''
  node.innerHTML+=`<button class="qz-free" data-act="workshop">${icon('spark')}<span>免费烟花工坊<small>34 款单件烟花</small></span>${icon('next')}</button>`
 }
 function equipped(p:Product){return p.kind==='bike'?p.id===book.bike:p.kind==='skin'&&p.id===book.skin}
 function owned(p:Product){return !p.price||book.count(p.id)>0}
 const sort=$<HTMLSelectElement>('#qz-sort')
 let shown:Product[]=[]
 const captions=(k:Category)=>k==='all'?(tab==='store'?'全部商品':'全部物品'):categories[k]
 function cards(first=false){
  const list=products.filter(p=>tab==='store'?p.price>0:owned(p))
  const countOf=(k:Category)=>k==='all'?list.length:list.filter(p=>p.kind===k).length
  shown=list.filter(p=>filter==='all'||p.kind===filter)
  const sign=sort.value==='asc'?1:sort.value==='desc'?-1:0
  const rank=filter==='car'?carOrder:order
  shown.sort((a,b)=>sign*(a.price-b.price)||rank.indexOf(a.id)-rank.indexOf(b.id))
  grid.dataset.section=filter
  $('.qz-filters').innerHTML=(Object.keys(categories) as Category[]).map(k=>
   `<button data-category="${k}" aria-pressed="${k===filter}">${icon(k)}
     <span>${k==='all'?'全部':categories[k]}</span><b>${countOf(k)}</b></button>`).join('')
  $('.qz-bar h3').textContent=filter==='car'?(tab==='store'?'汽车展厅':'我的车库'):captions(filter)
  $('#qz-count').textContent=String(shown.length).padStart(2,'0')
  $('.qz-sort').hidden=shown.length<2
  sort.options[0].text=tab==='store'?'推荐排序':'默认排序'
  preview.resetQueue()
  const old=grid.scrollTop
  grid.innerHTML=''
  for(const p of shown){
   const b=document.createElement('button')
   b.dataset.item=p.id;b.dataset.kind=p.kind
   const count=book.count(p.id)
   const estimate=filter==='car'&&tab==='store'&&!owned(p)
    ?`<small class="qz-time" title="从零按每分钟 160 金币估算">约 ${savingMinutes(p.price)} 分钟</small>`:''
   const text=tab==='bag'?p.kind==='show'?'余 '+count+' 张':equipped(p)?icon('done')+'已装备':p.price?'已拥有':'初始装备':
    p.kind!=='show'&&owned(p)?icon('done')+'已拥有':price(p.price)
   b.innerHTML=`<span class="qz-picture">${showArt[p.id]||''}<canvas width="400" height="230" aria-hidden="true"></canvas>
     <span class="qz-type">${filter==='car'?carSpec(p.id)!.tier:categories[p.kind]}</span>
     ${book.goal===p.id?'<span class="qz-pin">'+icon('star')+'</span>':''}</span>
    <span class="qz-cardline"><span class="qz-caption">${p.name}</span><span class="qz-cost">${text}</span>${estimate}</span>`
   grid.append(b);preview.card(p,b.querySelector('canvas')!)
  }
  grid.scrollTop=first?0:old
  detail.hidden=!shown.length
  if(shown.length){
   select(!first&&shown.includes(selected)?selected:shown[0])
  }else{
   preview.clear();detail.replaceChildren()
   grid.innerHTML=`<div class="qz-empty">${icon(filter)}<strong>背包里还没有${captions(filter)}</strong>
    <p>在商场购入后，可以在这里${filter==='show'?'选择燃放位置。':filter==='car'?'前往东街提车。':'更换装备。'}</p>
    <button class="qz-primary" data-act="browse">去商场看看 ${icon('go')}</button></div>`
  }
  footer()
 }
 sort.onchange=()=>cards(true)
 function reveal(){
  // Scrolling the whole dialog would push the large preview off a short screen.
  const item=grid.querySelector('[aria-pressed=true]')?.getBoundingClientRect()
  if(!item)return
  const box=grid.getBoundingClientRect()
  if(item.top<box.top)grid.scrollTop+=item.top-box.top-3
  else if(item.bottom>box.bottom)grid.scrollTop+=item.bottom-box.bottom+3
 }
 function step(dir:number){
  if(shown.length<2)return
  const n=shown.indexOf(selected)
  select(shown[(n+dir+shown.length)%shown.length])
  reveal()
  detail.querySelector<HTMLButtonElement>(dir<0?'[data-act=prev]':'[data-act=next]')?.focus({preventScroll:true})
 }
 function select(p:Product){
  selected=p;qty=1
  for(const b of grid.querySelectorAll<HTMLElement>('[data-item]'))b.setAttribute('aria-pressed',String(b.dataset.item===p.id))
  const show=p.kind==='show',inBag=tab==='bag'
  const number=(n:number)=>String(n).padStart(2,'0')
  const pager=shown.length<2?'':`<div class="qz-pager">
   <button data-act="prev" title="上一件" aria-label="上一件">${icon('prev')}</button>
   <span><b>${number(shown.indexOf(p)+1)}</b> / ${number(shown.length)}</span>
   <button data-act="next" title="下一件" aria-label="下一件">${icon('next')}</button></div>`
  const state=show?'背包余 '+book.count(p.id)+' 张':equipped(p)?'已装备':inBag||owned(p)?'已拥有':'永久持有'
  const car=carSpec(p.id),badges=car?book.badges(p.id):[]
  const stamps=car?`<div class="qz-miles" aria-label="储蓄纪念章">${[25,50,75].map((n,i)=>
   `<span class="${badges.includes(n)?'earned':''}" title="存到 ${cash(p.price*n/100)} 金币可永久获得">${badges.includes(n)?'★ ':n+'% '}${['车友','领航员','收藏家'][i]}</span>`).join('')}</div>`:''
  detail.dataset.kind=p.kind;detail.dataset.sku=p.id
  detail.innerHTML=`<div class="qz-stage">
   ${panorama(p.kind)}<canvas tabindex="0" aria-label="${p.name}三维预览，拖动或按左右方向键旋转"></canvas>
   ${car?`<div class="qz-inspect"><button data-act="rear">看车尾</button>${p.id==='nanfeng'?'<button data-act="roof">合篷</button>':''}</div>`:''}
   <span class="qz-turn">${icon('rotate')}拖动旋转</span></div>
   <div class="qz-description">
    <div class="qz-tags"><strong>${departments[p.kind]}</strong><span>${p.tag}</span><span>${state}</span></div>
    <div class="qz-name"><h3>${car?p.name.replace(/ (.+)$/, ' <i>$1</i>'):p.name}</h3></div>
    <p>${p.copy}</p>${stamps}
   </div>
   <div class="qz-action"></div>${pager}`
  preview.select(p,$('.qz-stage canvas'))
  action()
 }
 function action(){
  const p=selected,show=p.kind==='show',stock=book.count(p.id)
  const use=`<button class="qz-primary" data-act="use">${ready(p)}${icon('go')}</button>`
  if(tab==='bag'||(!show&&owned(p))){
   $('.qz-action').innerHTML=`<div class="qz-tip">${show?'绿圈时按 J 点燃，取消摆放不耗券。':p.kind==='car'?'W / S 前进与倒车 · A / D 转向 · 空格刹车':equipped(p)?'当前装备 · 可在背包中切换':'已放入背包 · 永久可用'}</div>
    <div class="qz-buttons">${show?'<button data-act="venue">去夜景广场</button>':''}${use}</div>`
   return
  }
  const total=qty*p.price,missing=total-book.wallet
  const goal=`<button class="qz-star" data-act="goal" aria-pressed="${book.goal===p.id}">${icon('star')}${book.goal===p.id?'已设目标':'设为目标'}</button>`
  const link=stock>0&&show?'<button class="qz-link" data-act="toBag">使用已有券</button>':''
  const controls=show&&stock<99?`<div class="qz-step"><button data-act="less" aria-label="减少一张" ${qty===1?'disabled':''}>${icon('minus')}</button><span>${qty} 张</span><button data-act="more" aria-label="增加一张" ${qty+stock>=99?'disabled':''}>${icon('plus')}</button></div>`:''
  const effort=p.kind==='car'?savingMinutes(missing)+' 分钟':Math.ceil(missing/120)+' 单四果汤'
  const tip=stock>=99?'背包已满，先使用一张券':missing>0?'还差 '+cash(missing)+' 金币 · 约 '+effort:'购买后余额 '+cash(book.wallet-total)+' 金币'
  $('.qz-action').innerHTML=`<div class="qz-row"><span class="qz-amount">${price(total)}</span>${controls}${link}</div>
   <div class="qz-tip">${tip}</div>
   <div class="qz-buttons">${stock>=99?'<button data-act="toBag">查看背包</button>':missing>0?'<button data-tab="earn" class="qz-primary">去赚金币 '+icon('go')+'</button>':'<button class="qz-primary" data-act="buy">'+icon(p.kind==='car'?'car':'bag')+'购买'+(show?'演出券':p.kind==='car'?'车辆':'并放入背包')+'</button>'}${goal}</div>`
 }
 function earnings(){
  const goal=productById(book.goal)
  other.innerHTML=`<div class="qz-heading"><h3>街坊委托</h3><span>免费开工 · 收入按完成结果结算</span></div>
   ${goal?'<div class="qz-summary"><strong>正在攒 · '+goal.name+'</strong>'+goalLine(goal)+'</div>':''}
   <div class="qz-jobs">
    <article class="dl-job">${icon('bike')}<h3>丰鲤外卖</h3><p>在附近老店取餐，送到主城景点。按路程付金币，不限时。</p><button class="qz-primary" data-act="delivery">看附近订单 ${icon('go')}</button></article>
    <article>${icon('soup')}<h3>天后路四果汤</h3><strong>约 45 秒 · 满分 110–180 金币</strong><p>照着订单选料调汤，在金黄区起锅。出餐马上收钱，收摊回到原处。</p><button class="qz-primary" data-act="dessert">去店里接单 ${icon('go')}</button></article>
    <article>${icon('bike')}<h3>西街跑腿</h3><strong>约 1 分钟 · 每次 160 金币</strong><p>在茶铺和开元寺街口间骑车送货。接单即出发，按 F 暂停巡航，到达后按 F 交货。出发将结束当前导航。</p><button class="qz-primary" data-act="run">前往西街接单 ${icon('go')}</button></article>
   </div>
   <div class="qz-summary">西街家书 · ${book.claimed('west-letter')?'已获得西街信使纪念章和 200 金币':'在漫游中从茶铺取信，送至开元寺山门，首次送达另得 200 金币。'}</div>`
 }
 function history(){
  const rows=book.history
  other.innerHTML=`<div class="qz-heading"><h3>金币账本</h3><span>${book.local?'保存在当前浏览器':'仅本页有效'} · 最近 ${rows.length} 笔</span></div>
   <div class="qz-ledger">${rows.map(r=>`<div><span>${esc(r.label)}</span><time>${new Date(r.time).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}</time><b class="${r.amount>0?'plus':''}">${r.amount>0?'+':''}${cash(r.amount)}</b></div>`).join('')||
   '<div class="qz-empty">'+icon('history')+'<strong>还没有收支记录</strong><button data-tab="earn">去赚第一笔金币</button></div>'}</div>`
 }
 function render(){
  wallet()
  for(const b of dialog.querySelectorAll<HTMLButtonElement>('.qz-tabs button'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
  main.hidden=tab==='history'||tab==='earn';other.hidden=!main.hidden
  if(main.hidden){preview.clear();if(tab==='history')history();else earnings()}
  else cards()
 }
 function go(t:Tab,p?:Product,c:Category='all'){
  tab=t;filter=c;sort.value='featured'
  selected=p??(t==='bag'?products.find(p=>p.kind==='show'&&owned(p))??productById(book.bike)!:productById(c==='car'?carOrder[0]:'s1')!)
  grid.scrollTop=other.scrollTop=main.scrollTop=$('.qz-catalog').scrollTop=0;render()
  if(!main.hidden&&(p||t==='bag'))reveal()
 }
 function confirm(){
  book.refresh()
  const p=selected,total=p.price*qty
  if(book.wallet<total){render();message('余额有变化，请重新确认');return}
  confirmation={id:p.id,quantity:qty,balance:book.wallet}
  $('.qz-pickup').hidden=p.kind!=='car'
  pickup.checked=p.kind==='car';paymentLabel()
  overlay.hidden=false;main.inert=$('.qz-top').inert=true
  $('#qz-question').textContent=p.name+(p.kind==='show'?' × '+qty+' 张':' · 永久')
  $('.qz-total').innerHTML=`<div>当前余额<span>${price(book.wallet)}</span></div><div>本次花费<span>−${cash(total)}</span></div><div>购买后剩余<span>${price(book.wallet-total)}</span></div>`
  $('[data-act=back]').focus()
 }
 function back(){
  confirmation=undefined;overlay.hidden=true;main.inert=$('.qz-top').inert=false
  dialog.querySelector<HTMLElement>('[data-act=buy]')?.focus()
 }
 async function pay(){
  if(!confirmation||busy)return
  const record=confirmation,p=productById(record.id)!
  const drive=p.kind==='car'&&pickup.checked
  busy=true
  let changed=false,ok=false
  try{
   ok=await book.exclusive(()=>{
    book.refresh()
    if(book.wallet!==record.balance){changed=true;return false}
    return book.buy(record.id,record.quantity)
   })
  }finally{busy=false;back()}
  if(!ok){render();message(changed?'余额已变化，请重新确认':book.error||'购买未完成');return}
  if(drive){close();hook.use(p,false);return}
  go('bag',p,p.kind==='car'?'car':'all')
  message(p.name+'已放入背包 · 剩余 '+cash(book.wallet)+' 金币')
  $('[data-act=use]').focus({preventScroll:true})
 }
 function close(){
  if(busy)return
  if(confirmation){back();return}
  preview.clear();dialog.close();$('.qz-message').hidden=true
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
 }
 function open(t:Tab|'garage'){
  if(dialog.open)return
  book.refresh();hook.pause();dialog.showModal()
  if(t==='garage')go('store',productById('nanfeng'),'car')
  else go(t)
  dialog.focus({preventScroll:true})
 }
 dialog.oncancel=e=>{e.preventDefault();close()}
 dialog.onkeydown=e=>{
  if(!dialog.open)return
  e.stopPropagation()
  if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()
  if(main.hidden||confirmation||e.target===sort||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   e.preventDefault();if(!e.repeat)step(e.code==='ArrowLeft'?-1:1)
  }
 }
 dialog.onclick=e=>{
  const b=(e.target as Element).closest('button')
  if(!b||busy)return
  const {act,item,category:cat,tab:t}=b.dataset
  if(confirmation){if(act==='back')back();else if(act==='pay')void pay();return}
  $('.qz-message').hidden=true
  if(t){go(t as Tab);return}
  if(cat){
   filter=cat as Category;$('.qz-catalog').scrollTop=0;cards(true)
   dialog.querySelector<HTMLElement>('[data-category][aria-pressed=true]')?.focus({preventScroll:true});return
  }
  if(item){select(productById(item)!);$('.qz-catalog').scrollTop=0;return}
  switch(act){
   case 'rear':case 'roof':{
    const on=b.toggleAttribute('data-on')
    preview[act](on)
    b.textContent=act==='rear'?(on?'看车头':'看车尾'):(on?'开篷':'合篷')
    break
   }
   case 'prev':step(-1);break
   case 'next':step(1);break
   case 'close':close();break
   case 'buy':confirm();break
   case 'less':case 'more':qty=Math.max(1,Math.min(99-book.count(selected.id),qty+(act==='less'?-1:1)));action();break
   case 'goal':book.setGoal(book.goal===selected.id?'':selected.id);break
   case 'locate':go('store',productById(book.goal));break
   case 'toBag':go('bag',selected);break
   case 'browse':go('store',undefined,filter);break
   case 'use':case 'venue':{
    book.refresh()
    if(!owned(selected)){render();message('物品已用完');return}
    if(selected.kind!=='show'&&selected.kind!=='car'&&!book.equip(selected.id)){message(book.error);return}
    close();hook.use(selected,act==='venue');break
   }
   case 'delivery':close();hook.delivery();break
   case 'run':close();hook.run();break
   case 'dessert':close();hook.dessert();break
   case 'workshop':close();hook.workshop();break
  }
 }
 book.watch(()=>{
  wallet()
  if(!dialog.open||confirmation||busy)return
  const n=qty,current=selected
  render()
  if(tab==='store'&&n>1&&selected===current&&shown.includes(selected)){
   qty=Math.max(1,Math.min(n,99-book.count(selected.id)));action()
  }
 })
 wallet()
 return {open,frame:preview.frame,get active(){return dialog.open},get tab(){return tab}}
}
