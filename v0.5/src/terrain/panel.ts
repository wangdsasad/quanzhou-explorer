import {relief,terrainY,grade} from './height'
import {mountainRoute} from './route'
import './panel.css'

type Guide=ReturnType<typeof mountainRoute>
type Controls={go:(s:number,dir:number)=>void,hold:()=>void,lake:()=>void,peak:()=>void,resume:(d:number)=>void}

export function trailPanel(guide:Guide,control:Controls){
 const button=document.createElement('button'),dialog=document.createElement('dialog')
 button.className='glass';button.id='terrainMeter';button.title='山地漫游与高程 · L'
 button.innerHTML='<svg viewBox="0 0 24 24"><path d="m2 19 9-15 5 9 2-3 5 9ZM8 9l3 2 2-2"/></svg><span>山地</span><kbd>L</kbd>'
 const label=button.querySelector('span')!
 document.getElementById('streetActivities')!.append(button)
 dialog.id='terrainPanel';dialog.setAttribute('aria-labelledby','terrainTitle')
 dialog.innerHTML=`
 <div class="ridgeRow"><span class="ridgeTag">清源山　/　丰泽区</span><button data-close aria-label="关闭">×</button></div>
 <h2 id="terrainTitle">清源山登高</h2>
 <div id="ridgeRoutes" role="group" aria-label="选择山线">
   <button data-route="0">泉山路出发</button><button data-route="1">老君岩出发</button>
 </div>
 <p id="ridgeLocation"></p>
 <section class="ridgeProfile">
  <div class="ridgeRow"><strong>沿途地形</strong><span id="ridgeGain"></span></div>
  <svg viewBox="0 0 480 92" role="img" aria-label="清源山地形剖面，末段为游戏模拟"></svg>
  <div class="ridgeRow"><span id="ridgeFrom"></span><span>山腰岔口</span><span>峰点·模拟</span></div>
  <div id="ridgePick"></div>
 </section>
 <div id="ridgeStops"></div>
 <div class="ridgeRow ridgeActions"><button data-start>沿路上山</button><button data-down>原路下山</button><button data-peak>俯瞰主峰</button><button data-lake>西湖望山</button></div>
 <div id="ridgeHere"><button data-resume>从这里上山</button><button data-return>从这里下山</button></div>
 <p class="ridgeHint">峰旁公路至峰点为模拟山径，实地路线未核实。石阶与像前绕行为示意。按 WASD 接管，L 暂停或换线。</p>
 <div class="ridgeRow"><small>游戏地形估算，未经现场测量</small><a id="ridgeSwitch"></a></div>
 <details><summary>数据来源</summary><small>© OpenStreetMap contributors · ODbL 1.0<br>局部水面依据 <a href="https://esa-worldcover.org/en/data-access" target="_blank" rel="noopener">ESA WorldCover 2021 v200</a> 的常年水体分类裁切重采样，按当前岸线作游戏地形拟合。<br>© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a><br>produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.<br>The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.</small></details>`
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
  const end=i===guide.stops.length-1
  get<HTMLButtonElement>('[data-start]').disabled=end
  const d=guide.stops[i],point=guide.at(d)
  const target=guide.at(end?0:guide.end),rise=terrainY(target.x,target.z)-terrainY(point.x,point.z)
  get('#ridgePick').textContent=guide.names[i]+' → '+(end?guide.names[0]:'峰点·模拟')+'　'+Math.round(end?d:guide.end-d)+' 米　'+(rise<0?'净降 ':'净升 ')+Math.abs(rise).toFixed(1)+' 米'
  dialog.querySelectorAll('circle').forEach((dot,j)=>{dot.setAttribute('r',i===j?'5':'2.5');dot.setAttribute('fill',i===j?'#fff2b8':'#ca9751')})
  get<HTMLButtonElement>('[data-down]').disabled=i===0
 }
 function here(){
  const {s,offset}=guide.nearest(current.x,current.z)
  get('#ridgeHere').hidden=offset>1.7
  get<HTMLButtonElement>('[data-resume]').disabled=s>guide.end-.3
  get<HTMLButtonElement>('[data-return]').disabled=s<.3
  get('[data-return]').textContent='返回'+(guide.index?'老君岩':'泉山路')
 }
 const selectors=dialog.querySelectorAll<HTMLButtonElement>('[data-route]')
 function draw(i:number){
  guide.select(i)
  get('#ridgeFrom').textContent=guide.names[0]
  stops.replaceChildren()
  selectors.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  const chart=dialog.querySelector('svg')!,points=[]
  const height=(s:number)=>{const p=guide.at(s);return terrainY(p.x,p.z)}
  const gain=height(guide.end)-height(0)
  get('#ridgeGain').textContent=(guide.end/1000).toFixed(2)+' km　净升 '+gain.toFixed(1)+' m'
  const samples=Array.from({length:361},(_,i)=>height(guide.end*i/360))
  const low=Math.min(...samples),scale=76/Math.max(1,Math.max(...samples)-low)
  const X=(s:number)=>6+468*s/guide.end,Y=(h:number)=>85-(h-low)*scale
  for(let i=0;i<samples.length;i++)points.push([X(guide.end*i/360),Y(samples[i])].join(','))
  chart.innerHTML='<path d="M6 91 L'+points.join(' L')+' L474 91Z" fill="#d3ad621e"/>'+
   '<polyline points="'+points.join(' ')+'" stroke="#f6cd84" fill="none" stroke-width="2"/>'+
   '<path d="M'+X(guide.stops.at(-2)!)+' 8 V86" stroke="#f0cf94" stroke-dasharray="2 3"/>'+
   guide.stops.map(s=>'<circle cx="'+X(s)+'" cy="'+Y(height(s))+'" r="3.5" fill="#ffe8b9"/>').join('')
  guide.stops.forEach((s,i)=>{
   const b=document.createElement('button')
   b.innerHTML=guide.names[i]+'<small>'+height(s).toFixed(1)+' m</small>'
   b.onclick=()=>choose(i);stops.append(b)
  })
  choose(i?0:3)
  here()
 }
 if(relief){
  if(!relief.branch)get('#ridgeRoutes').hidden=true
  selectors.forEach((b,j)=>b.onclick=()=>draw(j))
  draw(guide.index)
 }else{
  get('#ridgeRoutes').hidden=true
  get('.ridgeProfile').hidden=true;get('.ridgeActions').hidden=true
  get('.ridgeHint').textContent=new URLSearchParams(location.search).get('terrain')==='0'?'当前已关闭地形，重载后可恢复。':'此版本没有配对的地形包，已保留平地通行。'
 }
 get('[data-start]').onclick=run(()=>control.go(guide.stops[selected],1))
 get('[data-down]').onclick=run(()=>control.go(guide.stops[selected],-1))
 get('[data-lake]').onclick=run(control.lake)
 get('[data-peak]').onclick=run(control.peak)
 get('[data-close]').onclick=run(()=>{})
 get('[data-resume]').onclick=run(()=>control.resume(1))
 get('[data-return]').onclick=run(()=>control.resume(-1))
 function open(){
  if(dialog.open){dialog.close();return}
  const {x,z,heading}=current
  control.hold()
  if(relief&&selectors[guide.index].getAttribute('aria-pressed')!=='true')draw(guide.index)
  get('#ridgeLocation').textContent=relief?'此处地面 '+terrainY(x,z).toFixed(1)+' m　前方坡度 '+(grade(x,z,heading,3)*100).toFixed(1)+'%':'同版平地图'
  here()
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
