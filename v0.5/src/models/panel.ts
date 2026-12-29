import {localModel,readModel,type Model} from './asset'
import './panel.css'
const el=<A extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as A
export function modelPanel(accept:(m?:Model)=>void,redraw:()=>void,jump:()=>void,sweep:()=>void){
 const pick=el<HTMLButtonElement>('chooseModel'),file=el<HTMLInputElement>('modelFile'),status=el('modelMessage')
 const bones=el('inspectBones'),bounds=el('inspectBounds'),box=el('modelPanel')
 const fixed=el('fixedFrame'),lock=el<HTMLInputElement>('lockProportions')
 const apply=el<HTMLButtonElement>('applyCast')
 let generation=0
 const active=(b:HTMLElement)=>b.getAttribute('aria-pressed')==='true'
 function message(text:string,error=false){
  status.textContent=text;status.classList.toggle('error',error);status.hidden=!text
 }
 function cancel(){
  generation++
  lock.disabled=pick.disabled=apply.disabled=false
  pick.classList.remove('over')
 }
 async function open(f:File){
  const ticket=++generation
  lock.disabled=pick.disabled=apply.disabled=true
  message('正在检查骨架、蒙皮与尺寸…')
  try{
   const m=await readModel(f,lock.checked)
   if(ticket!==generation){sweep();return}
   accept(m)
  }catch(e){
   if(ticket===generation){
    const reason=e instanceof Error&&/[\u4e00-\u9fa5]/.test(e.message)?e.message:'文件无法解析，请用模板重新导出 GLB'
    message('未导入。'+reason+'。原造型已保留。',true)
   }
  }finally{if(ticket===generation)cancel()}
 }
 pick.onclick=()=>file.click()
 file.onchange=()=>{
  const f=file.files?.[0]
  file.value=''
  if(f)void open(f)
 }
 box.ondragover=e=>{e.preventDefault();pick.classList.add('over')}
 box.ondragleave=e=>{if(!box.contains(e.relatedTarget as Node|null))pick.classList.remove('over')}
 box.ondrop=e=>{
  e.preventDefault();pick.classList.remove('over')
  const f=e.dataTransfer?.files[0]
  if(f&&!pick.disabled)void open(f)
 }
 el('removeModel').onclick=()=>accept()
 el('modelJump').onclick=jump
 for(const b of [bones,bounds,fixed])b.onclick=()=>{
  b.setAttribute('aria-pressed',String(!active(b)))
  el('modelLegend').hidden=!active(bounds)
  redraw()
 }
 function show(key?:string){
  cancel()
  const m=localModel(key)
  el('modelInfo').hidden=!m
  el('modelName').textContent=m?.name??'选择或拖入 GLB 文件'
  el('modelSize').textContent=m?(m.data.byteLength/1048576).toFixed(2)+' MB  ·  点击更换文件':'单个文件不超过 15 MB'
  if(!m){message('');return}
  const s=m.stats,stats=el('modelStats')
  message('检查通过  ·  母骨架 v2  ·  '+(s.rest.locked?'原比例锁定':'已调比例'))
  stats.replaceChildren()
  for(const [name,value] of [
   ['身高',s.height.toFixed(2)+' m'],['躯干半径',s.radius.toFixed(2)+' m'],['头宽',s.headWidth.toFixed(2)+' m'],
   ['髋高',Math.round(1000*s.hips)/10+' cm'],['肩宽',Math.round(2000*s.rig.shoulder)/10+' cm'],['髋宽',Math.round(2000*s.rig.hip)/10+' cm'],
   ['三角面',s.tris.toLocaleString('zh-CN')],['骨骼与定位点',s.bones],['材质',s.materials]
  ]){
   const item=document.createElement('span'),num=document.createElement('b')
   num.textContent=String(value);item.append(String(name),num);stats.append(item)
  }
  const warn=el('modelWarnings')
  warn.hidden=!s.warnings.length;warn.textContent=s.warnings.join(' ')
 }
 function reset(){
  cancel()
  for(const b of [bones,bounds,fixed])b.setAttribute('aria-pressed','false')
  lock.checked=false
  el('modelLegend').hidden=true;box.scrollTop=0
 }
 return {show,reset,cancel,get guide(){return {bones:!box.hidden&&active(bones),bounds:!box.hidden&&active(bounds),fixed:!box.hidden&&active(fixed)}}}
}
