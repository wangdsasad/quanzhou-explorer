import './hud.css'
import {starts} from './drive'
import {boostKmh,lock,type SedanMotion} from './motion'

const wheel='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M3 10Q12 6 21 10M3 11q8 1 8 10m10-10q-8 1-8 10"/><circle cx="12" cy="12" r="1"/></svg>'
const pin='<svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>'
const el=(id:string)=>document.getElementById(id)!
const write=(id:string,s:string)=>{if(el(id).textContent!==s)el(id).textContent=s}

export function drivingUI(open:()=>void,go:(i:number)=>void,leave:()=>void){
 const hud=el('hud')
 el('cityActions').insertAdjacentHTML('afterbegin','<button id="tryCar">'+wheel+'试驾</button>')
 hud.insertAdjacentHTML('beforeend',`
 <button class="glass" id="driveSites" title="切换试驾点 (F)">${pin}<span>试驾点</span><kbd>F</kbd></button>
 <div id="carSpeed" aria-label="汽车仪表">
  <svg viewBox="0 0 160 160" id="carDial">
   <path d="M32 133 A71.5 71.5 0 1 1 128 133" pathLength="100" stroke="#6d998c" stroke-opacity=".45"/>
   <path d="M32 133 A71.5 71.5 0 1 1 128 133" pathLength="100" id="carArc"/>
   <path d="M38 126 A62.3 62.3 0 1 1 122 126" pathLength="100" stroke-dasharray=".4 2.1" stroke-width="4" stroke-linecap="butt" stroke="#afd1c1"/>
  </svg>
  <div id="carGear">D</div><strong id="carKmh">0</strong><small>km/h</small>
  <span id="carWheel">${wheel}</span>
 </div>
 <div id="carStatus" role="status" hidden></div>
 <div id="driveKeys" class="glass"><button id="parkCar"><kbd>E</kbd>下车</button></div>`)
 document.body.insertAdjacentHTML('beforeend',`<dialog id="carMenu" aria-label="轿车试驾点">
  <div class="driveTitle">${wheel}<strong>泉州自驾</strong><button id="carClose" aria-label="关闭">×</button></div>
  <div id="carPlaces">${starts.map((s,i)=>`<button data-site="${i}"><b>0${i+1}</b><span>${s.name}<small>${s.note}</small></span></button>`).join('')}</div>
  <button id="backToCar">${pin} 回到上次停车处</button>
 </dialog>`)
 const dialog=el('carMenu') as HTMLDialogElement
 el('tryCar').onclick=el('driveSites').onclick=open
 el('parkCar').onclick=leave
 el('carClose').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 for(const button of dialog.querySelectorAll<HTMLButtonElement>('button[data-site]')){
  button.onclick=()=>{dialog.close();go(Number(button.dataset.site))}
 }
 el('backToCar').onclick=()=>{dialog.close();go(-1)}
 function show(parked:boolean){
  el('backToCar').hidden=!parked
  dialog.showModal()
 }
 function mode(on:boolean){hud.classList.toggle('driving',on)}
 function update(p:SedanMotion,waypoint:boolean,gap:number,cue:string){
  const speed=Math.abs(p.speed)*3.6
  hud.classList.toggle('carNav',waypoint)
  write('carKmh',speed>0&&speed<9.95?speed.toFixed(1):String(Math.round(speed)))
  write('carGear',p.gear)
  el('carGear').classList.toggle('reverse',p.reverse)
  el('carSpeed').classList.toggle('braking',p.brake)
  el('carArc').style.strokeDasharray=(speed*100/boostKmh).toFixed(1)+' 100'
  el('carWheel').style.transform='rotate('+(-p.steer/lock*115).toFixed(1)+'deg)'
  const note=p.parking?'正在停车　再按 E 取消':p.jam||
    (gap<=2?(p.reverse?'倒车':'前进')+'余量约 '+gap.toFixed(1)+' 米':'')||
    (p.slow?p.reverse?'低速倒车':'低速挪车':p.reverse?'倒车':p.brake?'制动':cue)
  write('carStatus',note);el('carStatus').hidden=!note
 }
 return {show,mode,update,get open(){return dialog.open}}
}
