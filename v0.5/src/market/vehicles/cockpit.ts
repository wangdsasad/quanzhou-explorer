import type {SedanMotion} from '../../car/motion'
import './driving.css'

export function cockpit(onExit:()=>void,onRoof:()=>void,onSites:()=>void){
 const root=document.createElement('section')
 root.id='s1-cockpit'
 root.innerHTML=`
  <button type="button" id="driveSites" hidden>切换试驾点　F</button>
  <div class="s1-meter">
   <strong></strong>
   <b class="s1-transmission">D</b>
   <output>0</output><small>km/h</small>
   <button type="button" class="s1-roof" title="停车开合软顶 (B)" hidden></button>
   <button type="button" class="s1-exit">停车下车</button>
  </div>
  <span class="s1-readout"></span>
  <div class="s1-arrows">
   <button type="button" aria-label="左转" data-key="KeyA">◀</button>
   <button type="button" aria-label="右转" data-key="KeyD">▶</button>
  </div>
  <div class="s1-pedals">
   <button type="button" data-key="KeyS">倒车</button>
   <button type="button" data-key="Space">刹车</button>
   <button type="button" data-key="KeyW">前进</button>
  </div>`
 const sites=root.querySelector<HTMLButtonElement>('#driveSites')!
 sites.onclick=()=>{sites.blur();onSites()}
 const exit=root.querySelector<HTMLButtonElement>('.s1-exit')!
 const top=root.querySelector<HTMLButtonElement>('.s1-roof')!
 top.onclick=()=>{top.blur();onRoof()}
 function roof(closed:boolean){top.textContent=(closed?'开篷':'合篷')+(touch.matches?'':' B')}
 const speed=root.querySelector('output')!
 const gear=root.querySelector<HTMLElement>('.s1-transmission')!
 const hint=root.querySelector<HTMLElement>('.s1-readout')!
 const held=new Map<number,string>()
 const touch=matchMedia('(any-pointer: coarse)')
 exit.onclick=()=>{exit.blur();onExit()}
 for(const button of root.querySelectorAll<HTMLButtonElement>('button[data-key]')){
  button.onpointerdown=e=>{
   if(e.button!==0)return
   e.preventDefault()
   button.setPointerCapture(e.pointerId)
   held.set(e.pointerId,button.dataset.key!)
   button.classList.add('pressed')
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
   held.delete(e.pointerId)
   button.classList.remove('pressed')
  }
  button.oncontextmenu=e=>e.preventDefault()
 }
 function clear(){
  held.clear()
  for(const button of root.querySelectorAll('.pressed'))button.classList.remove('pressed')
 }
 function show(active:boolean,name='',canOpen=false,trial=false){
  sites.hidden=!trial
  clear()
  root.setAttribute('aria-label',name+' 驾驶')
  root.querySelector('strong')!.textContent=name
  top.hidden=!canOpen
  document.body.classList.toggle('s1-driving',active)
  if(active)document.body.append(root)
  else root.remove()
 }
 function set(el:HTMLElement,msg:string){if(el.textContent!==msg)el.textContent=msg}
 function update(car:SedanMotion,gap=Infinity){
  set(speed,String(Math.round(Math.abs(car.speed)*3.6)))
  set(gear,car.gear)
  set(exit,car.parking?'取消停车':touch.matches?'停车下车':'停车下车  E')
  set(hint,car.jam||(car.parking?'正在减速，请稍候':Number.isFinite(gap)?'注意障碍 · 约 '+gap.toFixed(1)+' 米':touch.matches?'':'W 前进　S 倒车　A D 转向　空格 刹车　Z 慢行'))
 }
 function pressed(code:string){
  for(const key of held.values())if(key===code)return true
  return false
 }
 return {show,update,pressed,clear,roof}
}
