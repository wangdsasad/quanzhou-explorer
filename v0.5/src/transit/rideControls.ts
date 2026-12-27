import {icon} from '../explorerIcons'
import {linesAt,type Leg} from './planner'
import {nearby} from './stationInfo'

type Actions={
 pause:()=>void
 resume:()=>void
 select:(stop:string)=>void
 next:(express:boolean)=>void
 finish:()=>void
 skip:()=>void
 toggle:()=>void
}

export function createRideControls(actions:Actions){
 const screen=document.createElement('div')
 screen.id='busRide';screen.hidden=true
 screen.innerHTML=`<div class="br-ticket"><b></b><span></span><strong></strong><i></i></div>
  <div class="br-sounds">
   <button type="button" data-ride-stops>${icon('pin')} 选站下车 <kbd>X</kbd></button>
   <button type="button" data-sound></button>
   <button type="button" data-skip>跳过 <kbd>空格</kbd></button>
  </div>
  <section class="br-dwell" hidden aria-label="停靠选择">
   <div><small>逐站停靠 · 车门已开</small><strong></strong></div>
   <button type="button" data-alight>${icon('walk')}本站下车</button>
   <button type="button" data-continue>继续乘坐</button>
   <button type="button" data-express></button>
  </section>
  <div class="br-fade"></div>
  <dialog id="brSelect" aria-labelledby="brSelectTitle">
   <div class="br-head"><div><small></small><h2 id="brSelectTitle">选择下车站</h2></div>
    <button type="button" data-resume aria-label="返回车厢">${icon('close')}</button></div>
   <div class="br-list"></div>
   <div class="br-foot"><span>选站时已暂停</span><button type="button" data-resume>继续原行程</button></div>
  </dialog>`
 document.body.append(screen)
 const el=<E extends HTMLElement=HTMLElement>(s:string)=>screen.querySelector<E>(s)!
 const meter=el('i'),fade=el('.br-fade'),caption=el('.br-ticket strong')
 const picker=el<HTMLDialogElement>('dialog'),list=el('.br-list'),stops=el('[data-ride-stops]')
 const controls=el('.br-sounds'),dwell=el('.br-dwell')
 function start(planned:Leg,leg:Leg,local:boolean,sound:boolean){
  screen.style.setProperty('--ticket',leg.line.color)
  el('.br-ticket b').textContent=leg.line.id
  el('.br-ticket span').textContent=leg.from+'  →  '+planned.to
  caption.textContent=local?'逐站停靠 · 下一站 '+leg.to:'开往'+leg.towards
  meter.style.transform='scaleX(0)';fade.style.opacity='1'
  screen.hidden=false;controls.hidden=false;dwell.hidden=true
  stops.hidden=local||!planned.via.length
  if(!stops.hidden){
   el('.br-head small').textContent=leg.line.id+'   ·   '+leg.from+' → '+leg.to
   list.innerHTML=leg.via.map((s,i)=>{
    const other=linesAt(s).filter(l=>l!==leg.line)
    const hint=nearby[s]??(other.length?'可换乘 '+other.slice(0,3).map(l=>l.id).join('、'):'')
    return `<button type="button" data-exit="${s}"><i>${i+1}</i>
     <span>${s}${hint?`<small>${hint}</small>`:''}</span><em>在此下车 ${icon('arrow')}</em></button>`
   }).join('')
  }
  document.body.classList.add('bus-riding')
  document.getElementById('hud')!.inert=true
  showSound(sound)
 }
 function draw(t:number,text:string){
  meter.style.transform='scaleX('+Math.max(0,Math.min(1,(t-1.25)/4.35))+')'
  fade.style.opacity=String(Math.max(0,1-t/.31,(t-6.72)/.28))
  if(caption.textContent!==text)caption.textContent=text
 }
 function hold(planned:Leg){
  const [here,next]=planned.via
  controls.hidden=true;dwell.hidden=false
  el('.br-dwell strong').textContent=here+' 到了'
  el('[data-continue]').textContent='下一站 · '+(next??planned.to)
  const express=el('[data-express]')
  express.hidden=!next
  express.textContent='直达 '+planned.to
  el('[data-alight]').focus({preventScroll:true})
 }
 function ask(){
  if(controls.hidden||stops.hidden||picker.open)return
  actions.pause()
  picker.showModal()
  list.scrollTop=0
  el('[data-exit]').focus({preventScroll:true})
 }
 function resume(){
  if(!picker.open)return
  picker.close();actions.resume()
 }
 function hide(){
  if(picker.open)picker.close()
  screen.hidden=true;document.body.classList.remove('bus-riding')
  document.getElementById('hud')!.inert=false
 }
 function showSound(on:boolean){
  el('[data-sound]').textContent=(on?'声音开':'声音关')+' · K'
 }
 stops.onclick=ask
 el('[data-skip]').onclick=actions.skip
 el('[data-sound]').onclick=actions.toggle
 el('[data-continue]').onclick=()=>actions.next(false)
 el('[data-express]').onclick=()=>actions.next(true)
 el('[data-alight]').onclick=actions.finish
 picker.addEventListener('cancel',e=>{e.preventDefault();resume()})
 picker.addEventListener('click',e=>{
  const target=e.target as Element
  if(target.closest('[data-resume]')){resume();return}
  const stop=target.closest<HTMLElement>('[data-exit]')?.dataset.exit
  if(stop){picker.close();actions.select(stop)}
 })
 function key(e:KeyboardEvent){
  if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return
  if(e.repeat&&(e.code==='Space'||e.key==='Enter')){e.preventDefault();return}
  if(e.key==='Enter'&&screen.contains(e.target as Node))return
  if(picker.open){
   if(e.key==='Escape'||e.code==='KeyX'){e.preventDefault();if(!e.repeat)resume()}
   else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault()
    const buttons=Array.from(list.querySelectorAll('button'))
    const i=buttons.indexOf(document.activeElement as HTMLButtonElement)
    buttons[Math.min(buttons.length-1,Math.max(0,i+(e.key==='ArrowUp'?-1:1)))].focus()
   }else if(e.code==='Space')e.preventDefault()
   return
  }
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyK')actions.toggle()
  if(!dwell.hidden){
   if(e.key==='Escape'||e.key==='Enter')actions.finish()
   if(e.code==='Space')actions.next(false)
   return
  }
  if(e.code==='KeyX')ask()
  if(e.code==='Space'||e.key==='Escape')actions.skip()
 }
 return {start,draw,hold,key,hide,showSound}
}
