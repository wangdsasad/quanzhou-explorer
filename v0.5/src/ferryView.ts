import './ferry.css'
import type {Boarding,FerryTrip} from './ferryMotion'
import {metres} from './ridePath'

export function ferryConsole(hud:HTMLElement,actions:{primary:()=>void,turn:()=>void,rate:()=>void,map:()=>void,photo:()=>void}){
 const dock=document.createElement('section')
 dock.id='ferryConsole'
 dock.className='glass'
 dock.hidden=true
 dock.setAttribute('aria-label','游戏渡运')
 dock.innerHTML=`<div class="fc-body">
  <svg viewBox="0 0 40 40" aria-hidden="true"><path d="m4 21 16-6 16 6-5 9M4 21l5 9M20 15v14M10 18V9h20v9M16 9V5h8v4M3 33q5 4 9 0 4 4 8 0 4 4 8 0 4 4 9 0"/></svg>
  <div><b id="ferryName"></b><span id="ferryStatus" role="status"></span></div>
  <button id="ferryBoard" type="button">登船 <kbd>B</kbd></button>
 </div><div class="fc-progress"><i></i></div><div class="fc-actions">
 <button id="ferryRate" title="切换航行倍速 · 空格"></button>
 <button id="ferryReturn" title="原路返航 · R">返航</button>
 <button id="ferryLeave" title="靠岸下船 · B">下船 <kbd>B</kbd></button>
 <button id="ferryMap" title="查看地图 · M">地图</button>
 <button id="ferryPhoto" aria-label="拍照" title="拍照 · P"><svg><use href="#i-camera"/></svg></button>
 </div>`
 hud.append(dock)
 const get=(id:string)=>dock.querySelector<HTMLButtonElement>('#ferry'+id)!
 const board=get('Board'),rate=get('Rate'),turn=get('Return'),leave=get('Leave'),name=get('Name'),status=get('Status')
 const progress=dock.querySelector<HTMLElement>('.fc-progress i')!
 board.onclick=leave.onclick=actions.primary
 rate.onclick=actions.rate;turn.onclick=actions.turn
 get('Map').onclick=actions.map;get('Photo').onclick=actions.photo
 const set=(el:HTMLElement,value:string)=>{if(el.textContent!==value)el.textContent=value}
 return function render(near:Boarding|undefined,trip:FerryTrip|undefined,riding:boolean){
  const route=trip?.route??near?.route
  if(!route){if(!dock.hidden){dock.hidden=true;delete hud.dataset.ferry}return}
  dock.hidden=false
  const phase=trip?.phase??'dock'
  if(hud.dataset.ferry!==phase)hud.dataset.ferry=phase
  const dest=(trip?.reverse??near?.reverse)?'大陆':'离岛'
  set(name,route.name.replace(/游戏渡运[ ·]*/g,'').trim()+' · '+dest+'方向')
  if(!trip){
   set(status,riding?'下车后可登船':'游戏渡运 · 非真实航班')
   board.disabled=riding;return
  }
  const sailing=phase==='sailing',arrived=phase==='arrived'
  const text=arrived?'已靠岸 · 可下船或返航':phase==='leaving'?'沿栈桥下船':phase==='boarding'?'正在登船':phase==='turning'?'正在调头':
   '游戏渡运 · 余 '+metres(trip.remaining)+' · '+Math.floor(100*trip.progress)+'%'
  set(status,text)
  progress.style.transform='scaleX('+trip.progress+')'
  turn.disabled=!sailing&&!arrived
  rate.hidden=!sailing;leave.hidden=!arrived
  set(rate,trip.rate+'× 航速')
 }
}
