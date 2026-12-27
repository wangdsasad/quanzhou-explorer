import {relief,terrainY,grade} from './height'
import {mountainRoute,names} from './route'
import './panel.css'

type Guide=ReturnType<typeof mountainRoute>
type Controls={go:(s:number,dir:number)=>void,hold:()=>void,lake:()=>void,resume:(d:number)=>void}

export function trailPanel(guide:Guide,control:Controls){
 const button=document.createElement('button'),dialog=document.createElement('dialog')
 button.className='glass';button.id='terrainMeter';button.title='山地漫游与高程 · L'
 button.innerHTML='<svg viewBox="0 0 24 24"><path d="m2 19 9-15 5 9 2-3 5 9ZM8 9l3 2 2-2"/></svg><span>山地</span><kbd>L</kbd>'
 const label=button.querySelector('span')!
 document.getElementById('streetActivities')!.append(button)
 dialog.id='terrainPanel';dialog.setAttribute('aria-labelledby','terrainTitle')
 dialog.innerHTML=`
 <div class="ridgeRow"><span class="ridgeTag">清源山南麓　/　丰泽区</span><button data-close aria-label="关闭">×</button></div>
 <h2 id="terrainTitle">从泉山路到清源山</h2>
 <p id="ridgeLocation"></p>
 <section class="ridgeProfile">
  <div class="ridgeRow"><strong>沿途地形</strong><span id="ridgeGain"></span></div>
  <svg viewBox="0 0 480 92" role="img" aria-label="泉山路到清源山步道前 220 米高程剖面"></svg>
  <div class="ridgeRow"><span>泉山路</span><span>环岛　　清朋路　　步道</span></div>
 </section>
 <div id="ridgeStops"></div>
 <div class="ridgeRow ridgeActions"><button data-start>沿路上山</button><button data-down>原路下山</button><button data-lake>西湖望山</button></div>
 <div id="ridgeHere"><button data-resume>从这里上山</button><button data-return>从这里下山</button></div>
 <p class="ridgeHint">选一个起点后沿路慢跑。按住 Shift 加速，Z 慢走，按方向键或 WASD 接管。终点在步道前 220 米，可继续自由探索。</p>
 <div class="ridgeRow"><small>游戏地形估算，未经现场测量</small><a id="ridgeSwitch"></a></div>
 <details><summary>数据来源</summary><small>© OpenStreetMap contributors · ODbL 1.0<br>produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.<br>The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</small></details>`
 document.body.append(dialog)
 const get=<E extends HTMLElement=HTMLElement>(query:string)=>dialog.querySelector<E>(query)!
 const url=new URL(location.href)
 if(relief)url.searchParams.set('terrain','0')
 else url.searchParams.delete('terrain')
 const toggle=get<HTMLAnchorElement>('#ridgeSwitch')
 toggle.href=url.href;toggle.textContent=relief?'重载平地图':'重载山地地图'
 let timer=-1,current={x:0,z:0,heading:0},selected=3
 const stops=get('#ridgeStops')
 const run=(f:()=>void)=>()=>{dialog.close();f()}
 const choose=(i:number)=>{
  selected=i
  for(let j=0;j<stops.children.length;j++)stops.children[j].setAttribute('aria-pressed',String(i===j))
  get<HTMLButtonElement>('[data-start]').disabled=i===4
  get<HTMLButtonElement>('[data-down]').disabled=i===0
 }
 if(relief){
  const chart=dialog.querySelector('svg')!,points=[]
  const height=(s:number)=>{const p=guide.at(s);return terrainY(p.x,p.z)}
  const gain=height(guide.end)-height(0)
  get('#ridgeGain').textContent=(guide.end/1000).toFixed(2)+' km　净升 '+gain.toFixed(1)+' m'
  for(let i=0;i<=360;i++)points.push([i*480/360,86-(height(guide.end*i/360)-8)*2.35].join(','))
  chart.innerHTML='<path d="M0 91 L'+points.join(' L')+' L480 91Z" fill="#d3ad621e"/>'+
   '<polyline points="'+points.join(' ')+'" stroke="#f6cd84" fill="none" stroke-width="2"/>'+
   guide.stops.map(s=>'<circle cx="'+s*480/guide.end+'" cy="'+(86-(height(s)-8)*2.35)+'" r="3.5" fill="#ffe8b9"/>').join('')
  guide.stops.forEach((s,i)=>{
   const b=document.createElement('button')
   b.innerHTML=names[i]+'<small>'+height(s).toFixed(1)+' m</small>'
   b.onclick=()=>choose(i);stops.append(b)
  })
  choose(selected)
 }else{
  get('.ridgeProfile').hidden=true;get('.ridgeActions').hidden=true
  get('.ridgeHint').textContent=new URLSearchParams(location.search).get('terrain')==='0'?'当前已关闭地形，重载后可恢复。':'此版本没有配对的地形包，已保留平地通行。'
 }
 get('[data-start]').onclick=run(()=>control.go(guide.stops[selected],1))
 get('[data-down]').onclick=run(()=>control.go(guide.stops[selected],-1))
 get('[data-lake]').onclick=run(control.lake)
 get('[data-close]').onclick=run(()=>{})
 get('[data-resume]').onclick=run(()=>control.resume(1))
 get('[data-return]').onclick=run(()=>control.resume(-1))
 function open(){
  if(dialog.open){dialog.close();return}
  const {x,z,heading}=current,{s,offset}=guide.nearest(x,z)
  control.hold()
  get('#ridgeLocation').textContent=relief?'此处地面 '+terrainY(x,z).toFixed(1)+' m　前方坡度 '+(grade(x,z,heading,3)*100).toFixed(1)+'%':'同版平地图'
  get('#ridgeHere').hidden=offset>1.7
  get<HTMLButtonElement>('[data-resume]').disabled=s>guide.end-.3
  get<HTMLButtonElement>('[data-return]').disabled=s<.3
  dialog.showModal()
 }
 button.onclick=open
 dialog.addEventListener('keydown',e=>{if(e.code==='KeyL'){e.preventDefault();e.stopPropagation();dialog.close()}})
 function tick(t:number,x:number,z:number,heading:number){
  current.x=x;current.z=z;current.heading=heading
  if(t<timer)return
  timer=t+.16
  const y=terrainY(x,z),s=grade(x,z,heading,2)*100
  label.textContent=!relief?'平地':guide.direction?'暂停 · '+y.toFixed(1)+' m':Math.abs(y)<.05?'山地':Math.round(y)+' m'+(Math.abs(s)>=1?'　'+(s>0?'↗':'↘')+Math.abs(s).toFixed(0)+'%':'')
 }
 return {open,tick,get active(){return dialog.open}}
}
