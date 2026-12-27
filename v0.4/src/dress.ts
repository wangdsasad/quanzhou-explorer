import {cast,template,paletteKeys,proportions,type Avatar,type Shape} from './avatar'
const colors={skin:'肤色',hair:'发色',shirt:'上衣',accent:'绲边',denim:'裤子',boot:'鞋子',helmet:'头盔'}
const sizeNames={width:'肩宽',torso:'上身',legs:'腿长',arms:'臂长'}
const selects={
 face:['清秀','鹅蛋脸','方圆脸','圆脸','蓄须'],
 cut:['短卷发','挽发','短发','利落短发'],
 hat:['无','簪花围','棒球帽','发夹','斗笠'],
 jacket:['信使短衫','斜襟衫','摄影马甲','连帽衫','盘扣衫'],
 trousers:['直筒裤','阔腿裤','工装裤','运动裤','宽脚裤'],
 gait:cast.map(c=>c.name+' · '+c.role)
}
const labels={face:'脸型',cut:'发型',hat:'头饰',jacket:'上衣',trousers:'裤型',gait:'步态'}
export function dressForm(box:HTMLElement,a:Avatar,onChange:(value:Avatar)=>void){
 const base=a.template
 box.innerHTML='<div class="poseHeading"><h2>我的造型</h2><button id="resetLook">恢复模板</button></div>'
 const add=(title:string,kind:string)=>{
  const group=document.createElement('div')
  group.className=kind
  const heading=document.createElement('h3')
  heading.textContent=title;box.append(heading,group)
  return group
 }
 function field(parent:HTMLElement,key:keyof Avatar,text:string,control:HTMLElement){
  const label=document.createElement('label')
  control.id='look-'+key;label.append(text,control);parent.append(label)
  return label
 }
 const items=add('面容与穿搭','lookItems')
 for(const k of Object.keys(selects) as (keyof typeof selects)[]){
  const select=document.createElement('select')
  selects[k].forEach((text,i)=>select.add(new Option(text,String(i))))
  select.value=String(a[k]);field(items,k,labels[k],select)
  select.onchange=()=>{a[k]=+select.value;onChange(a)}
 }
 for(const k of ['glasses','bag'] as const){
  const input=document.createElement('input')
  input.type='checkbox';input.checked=a[k];field(items,k,k==='glasses'?'眼镜':'背包',input)
  input.onchange=()=>{a[k]=input.checked;onChange(a)}
 }
 const swatches=add('自由配色','lookColors')
 for(const k of paletteKeys){
  const input=document.createElement('input')
  input.type='color';input.value='#'+a[k].toString(16).padStart(6,'0')
  field(swatches,k,colors[k],input)
  input.oninput=()=>{a[k]=parseInt(input.value.slice(1),16);onChange(a)}
 }
 const sliders=add('身体比例','sliders')
 for(const k of Object.keys(proportions) as (keyof Shape)[]){
  const input=document.createElement('input'),out=document.createElement('output')
  const [lo,hi]=proportions[k]
  Object.assign(input,{type:'range',min:lo,max:hi,value:a[k]})
  out.value=a[k]+'%';field(sliders,k,sizeNames[k],input).append(out)
  input.oninput=()=>{out.value=input.value+'%';a[k]=+input.value;onChange(a)}
 }
 box.querySelector('button')!.onclick=()=>{
  const value=template(base)
  dressForm(box,value,onChange);onChange(value)
 }
}
