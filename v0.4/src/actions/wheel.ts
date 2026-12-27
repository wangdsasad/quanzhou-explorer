import {readLocal,saveLocal} from '../avatar'
import {icon} from './icons'
import {library} from './library'
import {modeNames,type Clip} from './motion'

const $=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
const defaults=['wave','jiahao-medley','clap','cheer','stretch','dance','squat','duel']
const themed=[...library.filter(c=>c.id.startsWith('jiahao-')).map(c=>c.id),'duel']
const get=(id:string)=>library.find(c=>c.id===id)!
const name=(id:string)=>id==='duel'?'闽南划拳':get(id).name
const mode=(id:string)=>id==='duel'?'招呼附近玩家':modeNames[get(id).mode]
const slotKey='wheel.v1'

// Each slice has a curved gap, so its border stays legible on busy streets.
function ring(){
 const polar=(deg:number,r:number)=>[250+r*Math.sin(Math.PI*deg/180),250-r*Math.cos(Math.PI*deg/180)].join(' ')
 return Array.from({length:8},(_,i)=>{
  const a=i*45,b=document.createElementNS('http://www.w3.org/2000/svg','path')
  b.setAttribute('d','M'+polar(a-21.9,242)+' A242 242 0 0 1 '+polar(a+21.9,242)+' L'+polar(a+21.2,116)+' A116 116 0 0 0 '+polar(a-21.2,116)+' Z')
  $('wheelRing').append(b)
  return b
 })
}
export function actionWheel(pause:()=>void,blocked:()=>string,duel:(local?:boolean)=>void,play:(c:Clip)=>void){
 const dialog=$<HTMLDialogElement>('actionDialog'),page=$('wheelPage'),list=$('poseList')
 const stored=readLocal(slotKey)
 const favorites=Array.isArray(stored)&&stored.length===8&&new Set(stored).size===8&&
  stored.every(id=>id==='duel'||get(id))?stored as string[]:[...defaults]
 const arcs=ring(),buttons:HTMLButtonElement[]=[]
 let jia=false,held=false,hover=-1,slot=0,cursor=0,assign=-1,pending='',catalog:string[]=[]
 const items=()=>jia?themed:favorites
 const hint=(text:string)=>{$('wheelHint').textContent=text}
 const normalHint=()=>pending?'选好位置后按空格保存　·　Esc 取消':'1–8 选位　·　空格确认　·　J 翻页　·　Esc 关闭'
 function close(){
  held=false;hover=assign=-1;pending=''
  dialog.close()
 }
 function run(id:string){
  if(id==='duel'){close();duel();return}
  const reason=blocked()
  if(reason){hint(reason);return}
  close();play(get(id))
 }
 function select(i:number){
  slot=i
  const id=items()[slot]
  buttons.forEach((b,n)=>{
   b.setAttribute('aria-pressed',String(n===slot))
   arcs[n].classList.toggle('active',n===slot)
  })
  $('wheelTitle').textContent=name(pending||id).replace('嘉豪·','')
  $('wheelMode').textContent=pending?'放到第 '+(i+1)+' 格':mode(id)+' · '+(i+1)
  $('wheelVerb').textContent=pending?'保存':id==='duel'?'招呼':'确认'
  hint(!pending&&id==='duel'?'空格招呼附近玩家　·　对方按空格加入　·　I 本地划拳':normalHint())
 }
 function save(i:number,id:string){
  const was=favorites.indexOf(id)
  if(was>=0)favorites[was]=favorites[i]
  favorites[i]=id
  const ok=saveLocal(slotKey,favorites)
  slot=i;wheel(false)
  hint((ok?'已保存':'仅本次有效')+'　·　第 '+(i+1)+' 格　'+name(id))
 }
 function confirm(){
  if(pending)save(slot,pending)
  else run(items()[slot])
 }
 function wheel(group:boolean,replace=''){
  assign=hover=-1;pending=replace;jia=group
  page.hidden=false;$('poseLibrary').hidden=true
  $('wheelFav').setAttribute('aria-pressed',String(!jia))
  $('wheelJia').setAttribute('aria-pressed',String(jia))
  $('editSlot').innerHTML='<kbd>F</kbd> '+(pending?'取消替换':jia?'加入常用':'换动作')
  $('wheelSlots').replaceChildren()
  buttons.length=0
  items().forEach((id,i)=>{
   const b=document.createElement('button'),a=i*Math.PI/4
   buttons.push(b)
   b.style.left=(50+Math.sin(a)*35.5)+'%';b.style.top=(50-Math.cos(a)*35.5)+'%'
   b.dataset.clip=id
   b.innerHTML='<small>'+(i+1)+'</small>'+icon(id)
   b.append(name(id).replace('嘉豪·',''));$('wheelSlots').append(b)
   b.onpointermove=()=>{hover=i;select(i)}
   b.onpointerleave=()=>{hover=-1}
   b.onfocus=()=>select(i)
   b.onclick=()=>{select(i);confirm()}
   arcs[i].onpointermove=()=>{hover=i;select(i)}
   arcs[i].onpointerleave=()=>{hover=-1}
   arcs[i].onclick=()=>{select(i);confirm()}
  })
  select(slot)
  if(dialog.open)$('wheelPlay').focus({preventScroll:true})
 }
 function mark(i:number){
  cursor=i
  const next=list.querySelectorAll<HTMLButtonElement>('[data-clip]')[i]
  list.querySelector('.current')?.classList.remove('current')
  next.parentElement!.classList.add('current')
  next.scrollIntoView({block:'nearest'})
 }
 function choose(id:string){
  if(assign>=0)save(assign,id)
  else run(id)
 }
 function browse(target=-1){
  held=false;hover=-1;pending='';assign=target
  page.hidden=true;$('poseLibrary').hidden=false
  $('libraryHeading').textContent=target<0?'动作库':'设置第 '+(target+1)+' 格'
  hint(target<0?'方向键选择　·　空格播放　·　F 加入常用':'方向键选择　·　空格保存　·　Esc 返回')
  list.replaceChildren()
  catalog=[...themed,...library.map(c=>c.id).filter(id=>!themed.includes(id))]
  catalog.forEach((id,i)=>{
   if(i===0||i===themed.length){
    const title=document.createElement('h3')
    title.textContent=i===0?'嘉豪系列与划拳':'日常与舞蹈';list.append(title)
   }
   const row=document.createElement('div'),b=document.createElement('button'),star=document.createElement('button')
   const pos=favorites.indexOf(id)
   b.textContent=name(id);b.dataset.clip=id
   const desc=document.createElement('small');desc.textContent=mode(id);b.append(desc)
   b.onclick=()=>choose(id);b.onfocus=()=>mark(i)
   star.textContent=pos>=0?'★ '+(pos+1):'☆'
   star.title=pos>=0?'已在第 '+(pos+1)+' 格，换位置':'收藏'+name(id)
   star.onclick=()=>target>=0?save(target,id):wheel(false,id)
   row.append(b,star);list.append(row)
  })
  $('toWheel').focus({preventScroll:true})
  mark(Math.max(0,catalog.indexOf(items()[slot])))
 }
 function edit(){
  if(page.hidden)wheel(false,catalog[cursor])
  else if(pending)wheel(false)
  else if(jia)wheel(false,themed[slot])
  else browse(slot)
 }
 function cancel(){
  if(pending||page.hidden)wheel(jia)
  else close()
 }
 $('wheelFav').onclick=()=>wheel(false)
 $('wheelJia').onclick=()=>wheel(true)
 $('wheelPlay').onclick=confirm
 $('editSlot').onclick=edit
 $('allPoses').onclick=()=>browse()
 $('toWheel').onclick=()=>wheel(jia)
 $('closePoses').onclick=close
 $('duelOpen').onclick=()=>run('duel')
 dialog.onclick=e=>{if(e.target===dialog)close()}
 dialog.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.code==='Tab')return
  const k=e.code
  if(k==='Enter'&&e.target instanceof HTMLButtonElement)return
  e.preventDefault();e.stopPropagation()
  if(e.repeat&&!k.startsWith('Arrow'))return
  held=false
  if(k==='Escape'){cancel();return}
  if(k==='KeyY'){close();return}
  if(k==='KeyI'){close();duel(true);return}
  if(k==='KeyL'){if(page.hidden)wheel(jia);else browse();return}
  if(k==='KeyJ'){wheel(!jia);return}
  if(k==='KeyF'){edit();return}
  if(k==='Space'||k==='Enter'){
   if(page.hidden)choose(catalog[cursor]);else confirm()
   return
  }
  if(page.hidden){
   const diff=({ArrowUp:-2,ArrowDown:2,ArrowLeft:-1,ArrowRight:1} as Record<string,number>)[k]
   if(diff)mark(Math.min(catalog.length-1,Math.max(0,cursor+diff)))
   if(k==='Home'||k==='End')mark(k==='Home'?0:catalog.length-1)
  }else if(/^(Digit|Numpad)[1-8]$/.test(k))select(Number(k.at(-1))-1)
  else if(k.startsWith('Arrow'))select((slot+(/Up|Left/.test(k)?7:1))%8)
 }
 window.addEventListener('keyup',e=>{
  if(e.code!=='KeyY'||!held)return
  held=false
  if(dialog.open&&hover>=0&&!page.hidden)confirm()
 })
 window.addEventListener('blur',()=>{if(dialog.open)close()})
 function open(key=false){
  if(dialog.open)return
  const unavailable=blocked()
  pause();held=key
  slot=unavailable?Math.max(0,favorites.indexOf('duel')):0
  wheel(false);dialog.showModal()
  $('wheelPlay').focus({preventScroll:true})
 }
 return {dialog,open,close}
}
