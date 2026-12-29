import type {Offer} from './dispatch'
import './delivery.css'

const basket='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 14h24l-2 13H6L4 14Zm6 0 5-10m7 10L17 4M3 18h26M12 21v3m8-3v3"/></svg>'
export const distanceText=(n:number)=>n<1000?Math.round(n)+' 米':(n/1000).toFixed(2)+' 公里'
const duration=(n:number)=>n<60?n+' 秒':Math.floor(n/60)+' 分'+(n%60?' '+n%60+' 秒':'')
const coin='<i class="dl-coin" aria-hidden="true"></i>'
const icon=(s:string)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+s+'"/></svg>'
const refresh=icon('M20 7v5h-5M4 17v-5h5M20 12a8 8 0 0 0-14-5m-2 5a8 8 0 0 0 14 5')
const cross=icon('m6 6 12 12M18 6 6 18')
const pagoda=`<svg class="dl-art" viewBox="0 0 360 106" aria-hidden="true">
<circle cx="257" cy="55" r="43" fill="#ffce85" opacity=".16" stroke="none"/>
<g><path d="M0 96Q50 65 113 81Q148 82 193 61T256 66T360 59M61 98q12-8 31-5t32 6m62-74q6-1 10 4 3-6 9-7m-30-5q4-1 6 2 2-4 7-4"/>
${[157,283].map((x,i)=>`<g transform="translate(${x} ${i?3:20}) scale(${i?1:.84})"><path d="M0 0v19m-3-8h6M-15 26v75h30V26M-20 100h40M-5 98V86a5 5 0 0 1 10 0v12"/>${[0,1,2,3,4].map(j=>`<path d="M${-22-j} ${22+j*14} q8 5 ${22+j} -7 q15 12 ${22+j} 7 l-5 5h${-34-2*j}Z m${17+j} 7 v4 m10-4v4"/>`).join('')}</g>`).join('')}
<path d="M30 104H359M199 104V85h38v19m-47-21q12 4 29-11 20 15 29 10l-5 5h-48ZM208 102V89m9 13V89m10 13V89"/></g></svg>`
function card(o:Offer,i:number,detail=false){
 const {store:s,stop}=o
 return `<section class="dl-ticket">
 <div class="dl-tag"><b>${detail?'我的订单':!i?'最近门店':'可接订单'}</b><span>${s.point.district.slice(0,2)} · ${s.dish}</span></div>
 <div class="dl-itinerary"><div><i>取</i><strong>${s.point.name}</strong><small>${o.pickupM<=1?'已在店旁':'到店 '+distanceText(o.pickupM)}${s.upstairs?' · 二楼柜台':''}</small></div>
 <div><i>送</i><strong>${stop.name}</strong><small>${stop.district.slice(0,2)} · 配送 ${distanceText(o.dropM)}</small></div></div>
 <div class="dl-price"><span>${coin}<b>${o.coins}</b> 金币</span><small>约 ${duration(o.seconds)}</small></div>
 ${detail?'':`<button data-accept="${i}" aria-label="接单 ${s.point.name} 送至 ${stop.name}">接这单 <span>→</span></button>`}
 </section>`
}
type Result={order:Offer,wallet:number,goal:string,local:boolean}
export function orderBoard(action:(key:string,index:number)=>void){
 const dialog=document.createElement('dialog')
 dialog.id='dl-board';dialog.setAttribute('aria-labelledby','dl-heading')
 document.body.append(dialog)
 const trigger=document.getElementById('openDelivery')!
 trigger.innerHTML=basket+'<span>外卖</span><kbd>0</kbd>'
 trigger.onclick=()=>action('open',-1)
 let last=false
 function mark(active:boolean){
  if(last===active)return
  last=active
  trigger.querySelector('span')!.textContent=active?'我的外卖':'外卖'
  trigger.classList.toggle('busy',active)
 }
 function show(title:string,hint:string,body:string,footer:string,compact=false){
  dialog.classList.toggle('dl-narrow',compact)
  dialog.innerHTML=`<div class="dl-head">${pagoda}<div><small>网上泉州　/　鲤城 · 丰泽</small><h2 id="dl-heading">${title}</h2><p>${hint}</p></div>
   <button data-dl="close" aria-label="关闭外卖面板" autofocus>${cross}</button></div>
   <div class="dl-inner">${body}</div><div class="dl-footer">${footer}</div>`
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 dialog.addEventListener('click',e=>{
  const b=(e.target as Element).closest('button')
  if(!b)return
  if(b.dataset.dl==='close')dialog.close()
  else action(b.dataset.dl??'accept',Number(b.dataset.accept))
 })
 dialog.addEventListener('keydown',e=>{
  if(e.code==='Digit0'||e.code==='Numpad0'){e.preventDefault();if(!e.repeat)dialog.close()}
  e.stopPropagation()
 })
 const hint='沿导航到店，步行到柜台按 F 取餐。送到景点后，下车按 F 交餐。'
 return {
  mark,close:()=>dialog.close(),get open(){return dialog.open},
  wait(){show('附近外卖','正在核对街巷和可通行的入口…','<div class="dl-search">正在查找附近的餐饮店</div>','<span>取餐和送达里程均按路网计算</span>')},
  list(offers:Offer[]){
   if(!offers.length){show('附近外卖','暂时没有可通行的订单','<p>请回到丰泽或鲤城的街面再试。也可以按 M 搜索一家老店，步行到店前接单。</p>','<button data-dl="close">回到街上</button>',true);return}
   show('附近外卖','先看离你近的店 · 不限时，接单后报酬固定',
    '<div class="dl-cards">'+offers.map((o,i)=>card(o,i)).join('')+'</div>',
    `<span>${hint}</span><button data-dl="next">${refresh}换一批</button>`)
  },
  detail(o:Offer,picked:boolean){
   show(picked?'送往'+o.stop.name:'到店取餐',picked?'已取'+o.store.dish+' · 抵达后按 F 交餐':'进入指定店铺，走到取餐台按 F',
    card(o,0,true),'<button data-dl="cancel">取消订单</button><button data-dl="close" class="dl-primary">继续配送</button>',true)
  },
  finish({order:o,wallet,goal,local}:Result){
   show('送达成功',o.store.dish+' 已送至'+o.stop.name,
    `<div class="dl-receipt"><small>本单收入</small><strong>${coin}+${o.coins} 金币</strong>
    <p>${o.store.point.name} → ${o.stop.name}</p><p>到店 ${distanceText(o.pickupM)}　·　配送 ${distanceText(o.dropM)}</p>
    <div>余额 ${wallet} 金币　·　${goal}</div>${local?'':'<p>浏览器未允许存档，金币仅在本页有效</p>'}</div>`,
    '<button data-dl="close">在这里逛逛</button><button class="dl-primary" data-dl="open">再接一单 →</button>',true)
  }
 }
}
