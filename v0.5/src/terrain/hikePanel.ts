import type {HikeBook,HikeFrame,HikePlan} from './hikeCore'

type Hooks={
 open:()=>void,begin:(plan:HikePlan)=>boolean,leave:()=>void,sync:()=>void,
 groundAt:(x:number,z:number)=>number|null
}

function walkingPad(pad:HTMLButtonElement,signal:AbortSignal){
 const knob=pad.querySelector('b')!
 let pointer=-1,forward=0,side=0
 function reset(){
  if(pointer<0)return
  const id=pointer
  pointer=-1;forward=side=0
  knob.style.transform=''
  if(pad.hasPointerCapture(id))pad.releasePointerCapture(id)
 }
 function steer(e:PointerEvent){
  if(e.pointerId!==pointer)return
  const box=pad.getBoundingClientRect()
  const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2
  const r=Math.hypot(dx,dy),scale=Math.min(r,box.width*.28)
  forward=r>7?-dy/r:0;side=r>7?dx/r:0
  knob.style.transform='translate('+side*scale+'px,'+(-forward*scale)+'px)'
 }
 pad.onpointerdown=e=>{
  if(pointer!==-1||e.button!==0)return
  e.preventDefault();pad.setPointerCapture(e.pointerId);pointer=e.pointerId;steer(e)
 }
 pad.onpointermove=steer
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===pointer)reset()}
 pad.oncontextmenu=e=>e.preventDefault()
 window.addEventListener('blur',reset,{signal})
 document.addEventListener('visibilitychange',reset,{signal})
 document.addEventListener('beforetoggle',reset,{capture:true,signal})
 window.addEventListener('keydown',e=>{
  if(!e.repeat&&!/^(Key[WASDQZ]|ShiftLeft|ShiftRight|Arrow.+)$/.test(e.code))reset()
 },{signal})
 return {reset,get forward(){return forward},get side(){return side}}
}

export function hikePanel(dialog:HTMLDialogElement,hooks:Hooks){
 const events=new AbortController(),{signal}=events
 const hud=document.getElementById('hud')!
 const details=document.createElement('details')
 details.id='hikeBook'
 details.innerHTML=`<summary><strong>山色印谱</strong><span></span></summary>
  <div class="hikeIntro">沿金叶走进圈，松手后拖动画面，朝提示方向停稳约 1 秒。第二处任选前望或回望，能收不同景句。</div>
  <div class="hikeInput">键盘 WASD 或方向键行走，手机拖左下摇杆。点右上角可暂停。</div>
  <div class="hikeShelf"></div><div class="hikeNote" role="status"></div><div class="hikeExit"></div>`
 // panel.ts owns its first SVG and every circle. Use CSS and text here.
 dialog.querySelector('#ridgeLocation')!.after(details)
 const summary=details.querySelector('summary span')!,shelf=details.querySelector<HTMLElement>('.hikeShelf')!
 const note=details.querySelector('.hikeNote')!,exit=details.querySelector('.hikeExit')!
 const badge=document.createElement('button')
 badge.id='hikeCue';badge.className='glass';badge.hidden=true
 badge.title='打开山色印谱 · L';badge.setAttribute('aria-haspopup','dialog')
 badge.innerHTML='<i></i><span><small></small><strong></strong></span><em></em>'
 const dial=badge.querySelector('i')!,top=badge.querySelector('small')!,bottom=badge.querySelector('strong')!,bar=badge.querySelector('em')!
 hud.append(badge)
 const pad=document.createElement('button')
 pad.id='hikeStick';pad.hidden=true;pad.tabIndex=-1
 pad.setAttribute('aria-label','拖动摇杆行走，松手停步')
 pad.innerHTML='<b>走</b>'
 hud.querySelector('#mini')!.append(pad)
 const stick=walkingPad(pad,signal)
 const reveal=()=>{
  details.open=true
  dialog.scrollTop=0
 }
 badge.onclick=()=>{stick.reset();hooks.open();reveal()}
 dialog.addEventListener('beforetoggle',()=>{if(!dialog.open)hooks.sync()},{signal})
 dialog.addEventListener('click',e=>{
  const el=e.target
  if(!(el instanceof Element))return
  if(el.closest('[data-route]'))hooks.sync()
  // The host body itself has data-start="ride". Match trail controls only.
  if(el.closest('button:is([data-start],[data-down],[data-peak],[data-lake],[data-resume],[data-return])')){
   hooks.leave();details.open=false
  }
 },{signal})
 function action(text:string,run:()=>void){
  const b=document.createElement('button')
  b.type='button';b.textContent=text;b.onclick=run
  return b
 }
 function render(plans:HikePlan[],book:HikeBook,active:string|undefined,local:boolean){
  const count=plans.reduce((total,p)=>{
   const mask=book[p.id]?.seen??0
   return total+(mask&1)+(mask>>1)
  },0)
  summary.textContent=(active?'取景中':count===plans.length*2?'景句已集齐':'手动取景')+' · '+count+'/'+(plans.length*2)+' 句'
  shelf.replaceChildren();exit.replaceChildren()
  for(const plan of plans){
   const {id,title,start,marks,place}=plan,r=book[id],n=r?.index??0,seen=r?.seen??0
   const card=document.createElement('section')
   card.className='hikeCard';card.dataset.hike=id
   const a=plan.at(start),b=marks[2],lo=hooks.groundAt(a.x,a.z),hi=hooks.groundAt(b.x,b.z)
   const rise=hi===null||lo===null?'':' · ↑'+(hi-lo).toFixed(1)+' 米'
   const seconds=Math.round(((b.s-start)/1.56+20)/10)*10
   const print=marks.map((m,j)=>{
    const glyph=j===1&&r?.choice?m.other!.glyph:m.glyph
    return '<i class="'+(j<n||seen?'ink':'')+'">'+glyph+'</i>'
   }).join('')
   card.innerHTML=`<div class="hikeLabel"><strong>${title}</strong><span>${print}</span></div>
    <small>${id==='peak'?'模拟山径':place} · ${Math.round(b.s-start)} 米${rise} · 约 ${seconds} 秒</small>`
   const play=()=>{
    if(!hooks.begin(plan)){
     const warning=card.querySelector('.hikeWarning')??document.createElement('small')
     warning.className='hikeWarning';warning.setAttribute('role','alert')
     warning.textContent='这里暂时不能出发，请换一段山路。'
     card.append(warning);warning.scrollIntoView({block:'nearest'})
     return
    }
    dialog.close()
   }
   const bttn=action(active===id&&!n&&!seen?'回到起点':n?'续走 '+n+'/3':seen?'再走一次':'手动出发',play)
   bttn.setAttribute('aria-label',title+' · '+bttn.textContent)
   card.append(bttn)
   plan.lines.forEach((line,i)=>{
    if(!(seen&(1<<i)))return
    const text=document.createElement('div')
    text.className='hikeLine';text.textContent=(i?'回望':'前望')+'　'+line
    card.append(text)
   })
   if(seen===1||seen===2){
    const tip=document.createElement('small')
    tip.textContent='再走到第二圈，试试'+(seen===1?'回望来路':'朝前看')+'。'
    card.append(tip)
   }
   shelf.append(card)
  }
  note.textContent=(local?'每印自动保存在本机。':'仅在本次页面内保存。')+'免费体验，印谱仅作纪念。'
  if(active){
   details.open=true
   exit.append(action('原地继续',()=>dialog.close()),action('退出取景',()=>{hooks.leave();details.open=false;dialog.close()}))
  }
 }
 let flash='',time=0
 function hide(){
  stick.reset()
  if(!badge.hidden){
   badge.hidden=pad.hidden=true;hud.removeAttribute('data-hiking')
  }
  time=0
 }
 function show(plan:HikePlan,index:number,choice:number,f:HikeFrame,dt:number){
  if(badge.hidden){
   badge.hidden=pad.hidden=false;hud.setAttribute('data-hiking','')
  }
  if(f.stamp){flash='收下「'+f.stamp+'」印';time=2.4}
  time=Math.max(0,time-dt)
  const done=f.cue==='done',looking=f.cue==='look'||f.cue==='hold'
  const label=done?plan.title+' · 三印齐了':time?flash:plan.title+' · '+index+'/3'
  let message:string
  if(done)message=(choice?'回望':'前望')+'成句 · 点此翻阅'
  else if(f.cue==='return')message='回到金叶 · '+Math.ceil(f.metres)+' 米'
  else if(looking){
   const dir=f.turn>0?'向左转':'向右转'
   message=f.cue==='hold'?f.view.hint+' · 保持不动':f.view.hint+' · '+(Math.abs(f.turn)>.42?dir:'松手停稳')
  }else{
   const hint=index===1?'前望或回望':f.view.hint
   message=hint+' · '+Math.ceil(f.metres)+' 米'
  }
  if(top.textContent!==label)top.textContent=label
  if(bottom.textContent!==message)bottom.textContent=message
  const glyph=done?'印':f.cue==='hold'?'◎':'↑'
  if(dial.textContent!==glyph)dial.textContent=glyph
  dial.style.transform=glyph==='↑'?'rotate('+(-f.turn).toFixed(2)+'rad)':''
  bar.style.transform='scaleX('+(done?1:f.focus).toFixed(2)+')'
 }
 function dispose(){
  hide();events.abort();details.remove();badge.remove();pad.remove()
 }
 return {render,show,hide,dispose,get forward(){return stick.forward},get side(){return stick.side}}
}
