import {type Avatar,initialAvatar,proportions,faceRanges,hairRanges,sizes,eyeShapes,browShapes,beards,
 cuts,fringes,sidelocks,expressions} from './avatar'
import {complexions,strands,irises,sections,replaceSection,rollAppearance} from './appearance'
import './dress.css'

const ranges={...proportions,...faceRanges,...hairRanges,...sizes}
const hex=(v:number)=>'#'+v.toString(16).padStart(6,'0')
const path=(d:string)=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
export const dice=path('M15 3 4 6Q2 7 3 10L6 20Q7 22 10 21L20 18Q22 17 21 14L18 4Q17 2 15 3ZM7 9v.4M12 12v.4M17 15v.4M9 17v.4M15 7v.4')
const icons=[
 'M5 11C3-1 21-1 19 11L18 16Q12 25 6 16ZM9 10v1m6-1v1m-5 4q2 2 4 0',
 'M2 12Q12 0 22 12Q12 24 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 'M4 19C4 14 1 6 8 3Q13 0 18 5C22 9 18 16 20 20L17 18M4 13Q11 11 13 5Q14 10 19 11M7 15Q12 26 17 15',
 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M8 10v1m8-1v1M8 15q4 5 8 0',
 'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M3 9q9 3 18 0M9 11l-2 10m8-10 2 10M8 15h8'
]
function tile(kind:string,i:number){
 const mouth=['M17 28q3 1 6 0','M14 26q6 7 12 0','M14 26q6 10 12 0Z','M16 28h8','M15 29q5-5 10 0','M16 27q4 3 8 0','M15 27q5 5 10 0','M18 28a2 3 0 1 0 4 0a2 3 0 1 0-4 0'][i]
 const eyes=['M13 17v3m14-3v3','M10 20q3-6 6 0m8 0q3-6 6 0','M13 17v3m14-3v3','M10 19h6m8 0h6','M10 15l6 2m8 0 6-2M14 20v1m12 0v-1','M10 18q3 5 6 0m8 0q3 5 6 0','M10 19q3-5 6 0m11-3v3','M13 17v4m14-4v4'][i]
 const cheek=['M7 19Q5 4 20 4T33 19L31 28Q20 42 9 28Z','M8 20Q5 3 20 3T32 20Q30 32 20 36Q10 32 8 20Z','M6 17Q5 5 20 5T34 17L33 28Q20 40 7 28Z','M6 19a14 15 0 1 0 28 0a14 15 0 1 0-28 0','M5 18Q5 5 20 5T35 18L33 29L26 34H14L7 29Z']
 const hair=['M6 22Q0 15 5 11Q4 5 10 6Q12 0 19 4Q26 0 30 6Q38 5 35 12Q41 17 33 22L29 15L24 17L20 13L13 17L10 15Z','M7 21C0 10 11 3 15 6Q8-3 20 0Q33 0 25 6Q38 9 33 21L25 12L15 16L10 14Z','M7 33Q2 27 5 15Q6 3 20 3T35 15L37 32L30 34L30 17Q20 16 13 11L9 23L10 33Z','M7 22Q2 9 10 7L8 3L16 5Q26 0 33 9Q37 12 33 22L29 14L20 16L22 12L10 16Z','M6 22Q0 5 18 5Q33-4 36 10L39 32Q32 30 31 17L24 12L20 15L14 13L8 17Z','M8 20Q7 4 20 4T32 20L27 14L20 16L11 14ZM9 10Q0 1 1 18L0 37Q7 35 8 18ZM31 10Q40 1 39 18L40 37Q33 35 32 18Z','M4 37L5 17Q6 3 20 3T35 17L37 37H28L30 17L20 11L10 17L12 37Z']
 const shape=kind==='expression'?'<circle cx="20" cy="20" r="16"/><path d="'+eyes+mouth+'"/>':
  '<path d="'+cheek[kind==='face'?i:0]+'"/><path d="M14 20v1m12-1v1m-9 6q3 2 6 0"/>'+
  (kind==='cut'?'<path fill="currentColor" stroke-width="1" d="'+hair[i]+'"/>':'')
 return '<svg aria-hidden="true" viewBox="0 0 40 40">'+shape+'</svg>'
}

export function dressForm(box:HTMLElement,value:Avatar,page:number,onPage:(i:number)=>void,
 change:(a:Avatar,continuous?:string)=>void,replace:(a:Avatar)=>void){
 const a={...value}
 box.replaceChildren()
 const add=<K extends keyof HTMLElementTagNameMap>(parent:HTMLElement,tag:K,cls='',text='')=>{
  const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el
 }
 const tabs=add(box,'div','featureTabs')
 tabs.setAttribute('role','group');tabs.setAttribute('aria-label','设计部位')
 sections.forEach((text,i)=>{
  const b=add(tabs,'button');b.innerHTML=path(icons[i])+text;b.id='lookPage'+i
  b.setAttribute('aria-pressed',String(i===page))
  b.onclick=()=>{if(i!==page)onPage(i)}
 })
 const controls=add(box,'div','features')
 const top=add(controls,'div','featureHead')
 add(top,'h2','',['脸部轮廓','五官细节','发型设计','表情神态','身体比例'][page])
 const shuffle=add(top,'button','rollSection');shuffle.innerHTML=dice+'随机本项'
 shuffle.onclick=()=>replace(rollAppearance(a,page))
 const update=(key?:string)=>change({...a},key)
 const group=(title:string)=>add(controls,'h3','',title)
 function slider(k:keyof typeof ranges,title:string,unit='%'){
  const [min,max]=ranges[k]
  const row=add(controls,'label','adjust'),name=add(row,'span','',title)
  const track=add(row,'input'),num=add(row,'output')
  Object.assign(track,{id:'look-'+k,type:'range',min,max,value:a[k]})
  const sync=()=>{
   num.value=track.value+unit
   track.style.setProperty('--fill',100*(+track.value-min)/(max-min)+'%')
   track.setAttribute('aria-valuetext',num.value)
  }
  track.setAttribute('aria-label',name.textContent!)
  track.oninput=()=>{a[k]=+track.value;sync();update(k)}
  track.onchange=()=>update()
  sync()
 }
 function color(k:'skin'|'hair'|'irisColor'|'tipColor'|'streakColor',title:string,palette:number[]){
  group(title)
  const list=add(controls,'div','tones')
  const buttons=palette.map((c,i)=>{
   const b=add(list,'button')
   b.style.setProperty('--tone',hex(c));b.setAttribute('aria-label',title+' '+(i+1))
   b.onclick=()=>{input.value=hex(c);set(false)}
   return b
  })
  const other=add(list,'label','customTone')
  other.title='自定义'+title;other.innerHTML=path('M12 5v14m-7-7h14')
  const input=add(other,'input')
  Object.assign(input,{type:'color',value:hex(a[k]),id:'look-'+k})
  input.setAttribute('aria-label','自定义'+title)
  function sync(){
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(a[k]===palette[i])))
   other.style.setProperty('--custom',palette.includes(a[k])?'transparent':hex(a[k]))
   other.classList.toggle('customized',!palette.includes(a[k]))
  }
  function set(live:boolean){
   a[k]=parseInt(input.value.slice(1),16)
   if(k==='tipColor'&&!a.tipMix)a.tipMix=45
   if(k==='streakColor'&&!a.streak)a.streak=50
   sync();update(live?k:undefined)
   if(!live&&(k==='tipColor'||k==='streakColor'))replace({...a})
  }
  input.oninput=()=>set(true);input.onchange=()=>set(false)
  sync()
 }
 function tiles(k:'face'|'cut'|'expression',title:string,values:string[]){
  group(title)
  const row=add(controls,'div','tiles '+k);row.id='look-'+k
  const buttons=values.map((text,i)=>{
   const b=add(row,'button');b.innerHTML=tile(k,i)+text
   b.onclick=()=>{a[k]=i;sync();update();if(k==='cut')replace({...a})}
   return b
  })
  const sync=()=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===a[k])))
  sync()
 }
 function choose(k:'eyeShape'|'browShape'|'beard'|'fringe'|'sidelocks'|'gait',title:string,values:string[]){
  const row=add(controls,'label','pick',title)
  const select=add(row,'select');select.id='look-'+k
  values.forEach((v,i)=>select.add(new Option(v,String(i))))
  select.value=String(a[k]);select.onchange=()=>{a[k]=+select.value;update();if(k==='fringe')replace({...a})}
 }
 if(page===0){
  tiles('face','基础脸型',['清秀','鹅蛋','方圆','圆润','宽颌'])
  color('skin','肤色',complexions)
  group('轮廓微调');slider('faceWidth','脸宽');slider('jawWidth','下颌');slider('chin','下巴',' mm')
 }else if(page===1){
  color('irisColor','瞳色',irises)
  choose('eyeShape','眼型',eyeShapes)
  slider('eyeSize','眼宽');slider('eyeHeight','眼高');slider('eyeSpacing','眼距');slider('eyeTilt','眼尾','°')
  choose('browShape','眉形',browShapes);slider('browTilt','眉峰','°')
  group('鼻子与嘴');slider('noseSize','鼻型');slider('mouthWidth','嘴宽');slider('mouthCurve','嘴角','')
  choose('beard','胡须',beards)
 }else if(page===2){
  tiles('cut','后发',cuts);color('hair','发色',strands)
  choose('fringe','刘海',fringes);choose('sidelocks','鬓发',sidelocks)
  if(a.fringe>1)slider('fringeLength','刘海长度')
  if(a.cut>=4){
   group('发束');slider('hairLength','发长',' cm');slider('hairLayers','层数',' 层')
   slider('hairVolume','发量');slider('hairSpread','展开')
   if(a.cut!==6){slider('tailHeight','发束高度',' mm');slider('curl','卷度')}
  }
  color('tipColor','发尾颜色',strands);slider('tipMix','渐变')
  color('streakColor','挑染颜色',strands);slider('streak','挑染')
 }else if(page===3){
  tiles('expression','常用表情',expressions)
  group('神态细节');slider('blush','腮红')
  const row=add(controls,'label','pick','漫游时自动眨眼'),input=add(row,'input')
  input.type='checkbox';input.id='look-blink';input.checked=a.blink
  input.onchange=()=>{a.blink=input.checked;update()}
 }else{
  group('躯干');slider('width','肩宽');slider('waist','腰围');slider('hips','胯宽');slider('torso','上身长度')
  group('四肢');slider('legs','腿长');slider('legWidth','腿围');slider('arms','臂长');slider('armWidth','臂围')
  choose('gait','步态',['自然','轻盈','悠闲','利落','沉稳'])
 }
 const reset=add(controls,'button','resetSection','重置本项')
 reset.onclick=()=>replace(replaceSection(a,initialAvatar(),page))
}
