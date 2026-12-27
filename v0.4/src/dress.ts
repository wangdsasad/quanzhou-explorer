import {cast,template,wardrobeColors,accessoryColors,proportions,defaultBody,cuts,bottoms,sizes,
 sleeveStyles,earStyles,neckStyles,lookPresets,type Avatar,type Shape} from './avatar'
const colors={skin:'肤色',hair:'发色',shirt:'上衣',accent:'绲边',denim:'下装',boot:'鞋子',helmet:'头盔',
 sleeveColor:'袖子',earColor:'耳机',tieColor:'领饰'}
const sizeNames={width:'肩宽',waist:'腰宽',hips:'胯宽',torso:'上身',legs:'腿长',arms:'臂长',armWidth:'臂粗',legWidth:'腿粗'}
const selects={
 cut:cuts,trousers:bottoms,
 hat:['无','簪花围','棒球帽','发夹','斗笠'],
 jacket:['信使短衫','斜襟衫','摄影马甲','连帽衫','盘扣衫'],
 face:['清秀','鹅蛋脸','方圆脸','圆脸','蓄须'],
 gait:cast.map(c=>c.name+' · '+c.role)
}
const labels={face:'脸型',cut:'发型',hat:'头饰',jacket:'上衣',trousers:'下装',gait:'步态',
 sleeveLeft:'左袖',sleeveRight:'右袖',neckwear:'领饰',headphones:'耳机'}
const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0')
export function dressForm(box:HTMLElement,a:Avatar,onChange:(value:Avatar)=>void,page=0,onPage?:(index:number)=>void){
 box.innerHTML='<div class="poseHeading"><h2>我的造型</h2><button id="resetLook">恢复模板</button></div>'
 function group(parent:HTMLElement,title:string,kind:string){
  const div=document.createElement('div')
  div.className=kind
  if(title){
   const heading=document.createElement('h3')
   heading.textContent=title;parent.append(heading)
  }
  parent.append(div)
  return div
 }
 function field(parent:HTMLElement,key:string,text:string,control:HTMLElement){
  const label=document.createElement('label')
  control.id='look-'+key;label.append(text,control);parent.append(label)
  return label
 }
 function slider(parent:HTMLElement,key:keyof Shape|keyof typeof sizes,title:string,unit='%'){
  const input=document.createElement('input'),out=document.createElement('output')
  const range=key in sizes?sizes[key as keyof typeof sizes]:proportions[key as keyof Shape]
  Object.assign(input,{type:'range',min:range[0],max:range[1],value:a[key]})
  const row=field(parent,key,title,input)
  out.value=input.value+unit;row.append(out)
  input.oninput=()=>{out.value=input.value+unit;a[key]=+input.value;update()}
  return row
 }
 function choice(parent:HTMLElement,key:keyof typeof labels,values:string[]){
  const select=document.createElement('select')
  values.forEach((text,i)=>select.add(new Option(text,String(i))))
  select.value=String(a[key]);field(parent,key,labels[key],select)
  select.onchange=()=>{
   a[key]=+select.value
   if((key==='sleeveLeft'||key==='sleeveRight')&&linked.checked){
    a.sleeveLeft=a.sleeveRight=a[key];left.value=right.value=select.value
   }
   update()
  }
  return select
 }
 function swatches(parent:HTMLElement,keys:readonly (keyof typeof colors)[]){
  const row=group(parent,'自由配色','lookColors')
  row.style.gridTemplateColumns='repeat('+keys.length+',1fr)'
  for(const k of keys){
   const input=document.createElement('input')
   input.type='color';input.value=hex(a[k])
   field(row,k,colors[k],input)
   input.oninput=()=>{a[k]=parseInt(input.value.slice(1),16);update()}
  }
 }
 function replace(next:Avatar){
  dressForm(box,next,onChange,page,onPage);onChange(next)
 }
 box.querySelector<HTMLButtonElement>('#resetLook')!.onclick=()=>replace(template(a.template))
 const presets=group(box,'','')
 presets.id='lookPresets';presets.setAttribute('role','group');presets.setAttribute('aria-label','试穿搭配')
 const buttons=lookPresets.map(({name,style})=>{
  const b=document.createElement('button')
  b.textContent=name
  b.style.setProperty('--top-color',hex(style.shirt))
  b.style.setProperty('--bottom-color',hex(style.denim))
  b.onclick=()=>replace({...a,...style})
  presets.append(b)
  return b
 })
 const tabs=group(box,'','lookTabs')
 const pages=['发型穿搭','袖子配饰','身材比例'].map((text,i)=>{
  const panel=group(box,'','lookPage'),b=document.createElement('button')
  b.textContent=text;b.id='lookPage'+i;b.onclick=()=>switchPage(i)
  panel.id='lookGroup'+i;b.setAttribute('aria-controls',panel.id)
  tabs.append(b)
  return {panel,b}
 })
 function switchPage(i:number){
  page=i;onPage?.(i)
  pages.forEach(({panel,b},j)=>{panel.hidden=j!==i;b.setAttribute('aria-pressed',String(j===i))})
  box.scrollTop=0
 }
 const [outfit,accessories,shape]=pages.map(p=>p.panel)
 const items=group(outfit,'','lookItems')
 for(const k of Object.keys(selects) as (keyof typeof selects)[])choice(items,k,selects[k])
 for(const k of ['glasses','bag'] as const){
  const input=document.createElement('input')
  input.type='checkbox';input.checked=a[k];field(items,k,k==='glasses'?'眼镜':'背包',input)
  input.onchange=()=>{a[k]=input.checked;update()}
 }
 const lengths=group(outfit,'','sliders lookLengths')
 const hair=slider(lengths,'hairLength','发长',' cm')
 const layers=slider(lengths,'hairLayers','分层',' 层')
 const volume=slider(lengths,'hairVolume','发量')
 const spread=slider(lengths,'hairSpread','开合')
 const skirt=slider(lengths,'skirtLength','裙长',' cm')
 swatches(outfit,wardrobeColors)

 const sleeveRow=group(accessories,'独立袖型','lookItems')
 const left=choice(sleeveRow,'sleeveLeft',sleeveStyles),right=choice(sleeveRow,'sleeveRight',sleeveStyles)
 const linked=document.createElement('input')
 linked.type='checkbox';linked.checked=a.sleeveLeft===a.sleeveRight
 field(sleeveRow,'linkSleeves','左右同步',linked)
 linked.onchange=()=>{
  if(linked.checked){a.sleeveRight=a.sleeveLeft;right.value=left.value;update()}
 }
 const cuff=slider(group(accessories,'','sliders lookLengths'),'cuffWidth','袖口')
 const extras=group(accessories,'领饰与耳机','lookItems')
 choice(extras,'neckwear',neckStyles);choice(extras,'headphones',earStyles)
 swatches(accessories,accessoryColors)
 const body=group(shape,'','sliders bodySliders')
 for(const k of Object.keys(proportions) as (keyof Shape)[])slider(body,k,sizeNames[k])
 const reset=document.createElement('button')
 reset.textContent='恢复标准比例';reset.className='resetBody'
 reset.onclick=()=>replace({...a,...defaultBody})
 shape.append(reset)

 function sync(){
  hair.hidden=a.cut<4;skirt.hidden=a.trousers<5
  layers.hidden=volume.hidden=a.cut!==4&&a.cut!==5
  spread.hidden=a.cut!==5
  lengths.hidden=hair.hidden&&skirt.hidden
  cuff.hidden=a.sleeveLeft<2&&a.sleeveRight<2
  lookPresets.forEach(({style},i)=>{
   const match=Object.entries(style).every(([key,value])=>a[key as keyof Avatar]===value)
   buttons[i].setAttribute('aria-pressed',String(match))
  })
 }
 function update(){sync();onChange(a)}
 sync();switchPage(page)
}
