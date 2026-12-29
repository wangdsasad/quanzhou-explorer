import {type Avatar,initialAvatar,cleanName,displayName,hasResident} from './avatar'
import {rollAppearance} from './appearance'
import {print} from './harborPrint'
import {dressForm,dice} from './dress'
import {nameplate,titlePicker,type Title} from './titles'
import {library} from './actions/library'
import {editor} from './actions/editor'
import {ActionPlayer,duration,modeNames,type Clip} from './actions/motion'
import {pruneModels} from './models/asset'
import {modelPanel} from './models/panel'
import {studio,directions,type View} from './wardrobe'
import './characterMenu.css'

const $=<A extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as A
type Page='dress'|'edit'|'titles'|'model'
type Entry='home'|'create'|'edit'|'model'
export function wardrobe(apply:(avatar:Avatar,title:Title)=>Promise<void>){
 const dialog=$<HTMLDialogElement>('wardrobe'),canvas=$<HTMLCanvasElement>('castCanvas')
 const views=[...dialog.querySelectorAll<HTMLButtonElement>('[data-view]')]
 const timeline=$<HTMLInputElement>('previewTime'),clips=$<HTMLSelectElement>('previewClip')
 const speed=$<HTMLSelectElement>('previewSpeed'),preview=new ActionPlayer()
 const dress=$('dress'),keys=$('keyframes'),titles=$('titlePanel'),panel=$('modelPanel')
 const plate=nameplate($('titlePreview')),picker=titlePicker(titles,()=>{label();render()})
 const name=$<HTMLInputElement>('residentName'),confirm=$<HTMLButtonElement>('applyCast')
 const undo=$<HTMLButtonElement>('undoLook'),redo=$<HTMLButtonElement>('redoLook')
 const history:Avatar[]=[],future:Avatar[]=[]
 let page:Page='dress',section=0,home=false,creating=false,fromHome=false,original=initialAvatar(),originalTitle:Title
 let view:View='front',angle=0,magnify=1,start=0,frame=0,last=0,scene:ReturnType<typeof studio>|undefined
 let x0=0,angle0=0,dragging=false,syncEditor:(()=>void)|undefined
 let draft=initialAvatar(),saving=false,refresh=0,dragKey='',active=''
 $('harborPrint').innerHTML=print()
 $('randomLook').innerHTML=dice+'随机角色'
 function sweep(){pruneModels([active,draft.model??''])}
 const models=modelPanel(m=>{
  flush()
  if(m)draft.model=m.id
  else delete draft.model
  scene!.update(draft);panels('model');change('front')
  sweep()
 },()=>{if(models.guide.fixed)magnify=1;render()},()=>change(view==='jump'?'front':'jump'),sweep)
 function label(){
  plate.set(page==='titles'&&!home?picker.value:undefined,draft)
  confirm.textContent=creating?'创建并进入游戏':picker.changed?(picker.value?'佩戴并出发':'卸下并出发'):
   draft.model?'使用模型并出发':'保存并出发'
  undo.disabled=!history.length;redo.disabled=!future.length
  $('customize').textContent=draft.model?'换回初始造型':'角色设计'
 }
 function flush(){
  if(refresh){cancelAnimationFrame(refresh);refresh=0;scene!.update(draft)}
 }
 function edit(next:Avatar,key=''){
  if(!key||key!==dragKey){
   if(JSON.stringify(next)!==JSON.stringify(draft)){
    history.push({...draft});if(history.length>40)history.shift()
    future.length=0
   }
  }
  dragKey=key;draft=next;label()
  if(!refresh)refresh=requestAnimationFrame(()=>{refresh=0;scene!.update(draft);render()})
 }
 function form(keepScroll=false){
  const scroll=keepScroll?dress.querySelector('.features')?.scrollTop??0:0
  dressForm(dress,draft,section,i=>{
   section=i;dragKey='';form();change(section===4?'front':'detail')
  },edit,a=>{edit(a);form(true)})
  dress.querySelector('.features')!.scrollTop=scroll
 }
 function recover(from:Avatar[],to:Avatar[]){
  const a=from.pop();if(!a)return
  to.push(draft);draft=a;dragKey='';label();form(true)
  flush();scene?.update(draft);render()
 }
 undo.onclick=()=>recover(history,future)
 redo.onclick=()=>recover(future,history)
 $('randomLook').onclick=()=>{edit(rollAppearance(draft));form(true)}
 $('resetLook').onclick=()=>{edit({...initialAvatar(),nickname:draft.nickname});form();change('front')}
 function zoomFace(){return page==='dress'&&[0,1,3].includes(section)}
 function render(dt=0){
  if(!dialog.open||!scene)return
  const action=view==='action'
  const pose=action?preview.tick(dt*+speed.value,true):undefined
  if(action&&preview.clip){
   timeline.max=String(duration(preview.clip));timeline.value=String(preview.time)
   $('previewClock').textContent=preview.time.toFixed(2)+' s'
   $('previewPlay').textContent=preview.paused?'播放':'暂停'
  }
  scene.draw(view,angle,(performance.now()-start)*.001,magnify,pose,page==='titles'&&!home?plate:undefined,zoomFace(),models.guide)
 }
 function animate(now:number){
  if(!dialog.open||!['walk','run','action','jump'].includes(view))return
  if(view!=='action'||!preview.paused)render(Math.max(0,Math.min(.125,(now-last)*.001)))
  last=now;frame=requestAnimationFrame(animate)
 }
 function populate(clip:Clip){
  clips.replaceChildren()
  library.forEach(c=>clips.add(new Option(c.name+' · '+modeNames[c.mode],c.id)))
  clips.value=clip.id
 }
 function panels(next:Page){
  flush();dragKey='';models.cancel();page=next
  dress.hidden=home||page!=='dress';keys.hidden=home||page!=='edit'
  titles.hidden=home||page!=='titles';panel.hidden=home||page!=='model'
  dialog.dataset.page=home?'home':page
  $('designTools').hidden=dress.hidden
  $('customize').setAttribute('aria-pressed',String(!dress.hidden))
  $('importLook').setAttribute('aria-pressed',String(!panel.hidden))
  $('manageTitles').setAttribute('aria-pressed',String(!titles.hidden))
  $('editClip').textContent=keys.hidden?'编辑动作':'结束编辑'
  syncEditor=keys.hidden?undefined:editor(keys,preview,()=>render(),populate)
  if(!panel.hidden)models.show(draft.model)
  if(!dress.hidden)form()
  label();render()
 }
 function change(v:View){
  cancelAnimationFrame(frame);flush()
  view=v;angle=directions[v];magnify=1;start=last=performance.now()
  views.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)))
  $('modelJump').setAttribute('aria-pressed',String(v==='jump'))
  $('previewBar').hidden=v!=='action'
  if(page==='edit'&&v!=='action')panels(draft.model?'model':'dress')
  if(v==='action')preview.play(library.find(c=>c.id===clips.value)??library[0])
  render();frame=requestAnimationFrame(animate)
 }
 function begin(mode:Entry){
  cancelAnimationFrame(refresh);refresh=0;dragKey='';history.length=future.length=0;section=0
  home=mode==='home';creating=mode==='create'
  draft={...original};name.value=displayName(original);name.setCustomValidity('')
  if(creating)delete draft.model
  models.reset();picker.reset(originalTitle)
  dialog.classList.toggle('creating',creating);dialog.classList.toggle('welcome',home)
  $('castTitle').textContent=home?'网上泉州':creating?'创建角色':'我的角色'
  $('leaveDesign').textContent=fromHome||creating?'返回首页':'取消修改'
  $('cancelCast').setAttribute('aria-label',$('leaveDesign').textContent!)
  const returning=hasResident(original)
  $('homeCaption').textContent=returning?'欢迎回来，'+displayName(original):'登录后创建你的第一位泉州旅人。'
  $('enterWorld').querySelector('span')!.textContent=returning?'继续游戏':'登录游戏'
  $('homeEdit').hidden=!returning
  populate(library[0]);scene!.update(draft)
  panels(mode==='model'||draft.model?'model':'dress');change('front')
  if(home){angle=-.22;render()}
  ;(home?$('enterWorld'):canvas).focus({preventScroll:true})
  sweep()
 }
 function open(a:Avatar,title:Title,entry:Entry='edit'){
  if(dialog.open)return
  original={...a};originalTitle=title;active=a.model??'';fromHome=entry==='home'||entry==='create'
  dialog.showModal();scene??=studio(canvas)
  begin(entry)
 }
 $('enterWorld').onclick=()=>{if(hasResident(original))dialog.close();else begin('create')}
 $('homeEdit').onclick=()=>begin('edit')
 for(const b of views)b.onclick=()=>change(b.dataset.view as View)
 $('customize').onclick=()=>{
  if(draft.model){delete draft.model;scene!.update(draft);sweep()}
  panels('dress');change('front')
 }
 $('importLook').onclick=()=>{panels('model');if(view==='jump')change('front')}
 $('manageTitles').onclick=()=>{panels('titles');if(view==='jump')change('front')}
 $('editClip').onclick=()=>{
  if(keys.hidden)panels('edit')
  else{panels(draft.model?'model':'dress');change('action')}
 }
 clips.onchange=()=>change('action')
 timeline.oninput=()=>{preview.seek(+timeline.value);syncEditor?.();render()}
 $('previewPlay').onclick=()=>{
  if(preview.paused&&preview.clip&&preview.time>=duration(preview.clip))preview.seek(0)
  preview.paused=!preview.paused;syncEditor?.();render()
 }
 name.oninput=()=>name.setCustomValidity('')
 confirm.onclick=async ()=>{
  if(saving||home||confirm.disabled)return
  const nickname=cleanName(name.value)
  if(!nickname||nickname!==name.value.trim()){
   name.setCustomValidity('请用 1 至 12 个汉字、字母、数字或 · _ - 命名');name.reportValidity();return
  }
  flush();saving=true;dialog.inert=true
  const next={...draft,nickname}
  try{
   await apply(next,picker.value);active=next.model??'';dialog.close()
  }finally{saving=false;dialog.inert=false}
 }
 function leave(){
  if(saving||home)return
  if(fromHome||creating)begin('home')
  else dialog.close()
 }
 $('cancelCast').onclick=$('leaveDesign').onclick=leave
 dialog.oncancel=e=>{e.preventDefault();leave()}
 dialog.onclose=()=>{
  if(dialog.open)return
  cancelAnimationFrame(frame);cancelAnimationFrame(refresh);refresh=0;dragging=false
  models.cancel();scene?.clearModels();draft=initialAvatar();sweep()
 }
 dialog.onkeydown=e=>{
  // Chromium may still target a button of the previous dialog before paint.
  if(!dialog.open||saving||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
  if((e.ctrlKey||e.metaKey)&&page==='dress'&&!home&&['KeyZ','KeyY'].includes(e.code)){
   e.preventDefault();(e.code==='KeyY'||e.shiftKey?redo:undo).click();return
  }
  if(home||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='KeyC'&&!e.repeat){e.preventDefault();leave()}
  if(e.target===canvas&&['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();angle+=e.key==='ArrowRight'?.16:-.16;render()
  }
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);x0=e.clientX;angle0=angle;dragging=true
 }
 canvas.onpointermove=e=>{if(dragging){angle=angle0+(e.clientX-x0)*.018;render()}}
 canvas.onpointerup=canvas.onlostpointercapture=()=>{dragging=false}
 canvas.onwheel=e=>{
  e.preventDefault()
  if(home||models.guide.fixed)return
  magnify=Math.max(.72,Math.min(view==='detail'?1.8:2.6,magnify*Math.exp(-e.deltaY*.001)))
  render()
 }
 new ResizeObserver(()=>render()).observe(canvas)
 return {open,get active(){return dialog.open}}
}
