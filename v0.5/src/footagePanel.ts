import {footageView,footageInfo,footageFieldState,footageForStreet,footageFrame,type FootageBuilding} from '../expansion/footage'
import './footagePanel.css'

const labels:Record<string,string>={floors:'总层数',bays:'开间',windowColumns:'窗列',windowRows:'横分格',panes:'竖分格',windowWidthRatio:'窗宽 / 开间',
 windowHeightRatio:'窗高 / 层高',groundRatio:'首层占比',bayWidths:'开间相对宽度',windowCenters:'窗中心相对位置',wall:'墙面色',trim:'饰线色',
 glass:'玻璃色',roof:'屋面色',doorColor:'门色',roofType:'屋面形制',material:'表面材质',ground:'首层',eave:'檐口'}
const methods={visible:'直接可见',estimate:'图像估计',scaled:'比例尺量取'}
const enumText:Record<string,string>={flat:'平顶',pitched:'坡顶',minnan:'闽南式',band:'水平带状',brick:'砖',tile:'瓦 / 贴砖',stone:'石',plaster:'抹灰',glass:'玻璃',metal:'金属',wood:'木饰面',concrete:'混凝土',shop:'铺面',shutter:'卷帘',arcade:'骑楼',door:'单门',wall:'实墙',columns:'柱列',projecting:'外挑',arc:'弧形',none:'无',parapet:'女儿墙'}
function node<K extends keyof HTMLElementTagNameMap>(tag:K,title?:string){
 const el=document.createElement(tag)
 if(title)el.textContent=title
 return el
}
function describe(b:FootageBuilding,name:string){
 const card=node('details')
 card.className='fp-building'
 card.dataset.building=b.buildingId
 card.append(node('summary',name+' · '+footageInfo(b.buildingId).kind+' · '+Object.keys(b.params).length+' 项'),node('p','定位依据 · '+b.anchors.join('；')),node('p',b.note))
 if(footageView(b.buildingId)){
  const view=node('button','看立面')
  view.className='fp-view';view.type='button'
  view.onclick=()=>document.dispatchEvent(new CustomEvent('viewFootage',{detail:{id:b.buildingId,from:'street'}}))
  card.append(view)
 }
 if(name!==b.buildingId)card.append(node('small',b.buildingId))
 for(const [key,p] of Object.entries(b.params)){
  const frameTimes=p.frameIds.map(id=>footageFrame(id)?.time).filter(Boolean)
  const value=Array.isArray(p.value)?p.value.join(' / '):String(p.value)
  const row=node('div')
  row.className='fp-param'
  row.dataset.key=key
  const state=node('span',footageFieldState(b.buildingId,key))
  state.className='fp-state'
  row.append(state)
  const title=node('b',(labels[key]??key)+' · '+(enumText[value]??value))
  if(/^#[0-9a-f]{6}$/i.test(value)){
   const sample=node('i');sample.style.backgroundColor=value;title.prepend(sample)
  }
  row.append(title,node('small',methods[p.method]+' · '+frameTimes.join('，')),node('p',p.note))
  card.append(row)
 }
 card.addEventListener('toggle',()=>{
  if(!card.open)return
  for(const row of card.querySelectorAll<HTMLElement>('.fp-param'))row.querySelector('.fp-state')!.textContent=footageFieldState(b.buildingId,row.dataset.key!)
 })
 return card
}
export function addFootagePanel(host:HTMLElement,id:string,names:ReadonlyMap<string,string>){
 const street=footageForStreet(id)
 if(!street)return
 const wrap=node('section')
 wrap.className='fp-review'
 wrap.dataset.street=id
 wrap.append(node('h4','实拍复核 · '+street.frameIds.length+' 个时点 · '+street.buildings.length+' 项楼体或局部'),node('p',street.attachmentOnly?'仅楼体归属 · 未核对应路面':'画面可见街段局部'),node('p',street.note),
  node('p','街段锚点 · '+street.anchors.join('；')))
 if(!street.buildings.length)wrap.append(node('small','只确认道路位置，周边建筑仍沿用原场景。'))
 for(const b of street.buildings)wrap.append(describe(b,names.get(b.buildingId)??b.buildingId))
 for(const id of street.frameIds){
  const f=footageFrame(id)
  if(!f)continue
  const row=node('details')
  row.className='fp-frame'
  row.dataset.frame=id
  const link=node('a','在原网页复查 ↗')
  link.href=f.video.url;link.target='_blank';link.rel='noopener noreferrer'
  const namesHere=street.buildings.filter(b=>b.frameIds.includes(id)).map(b=>names.get(b.buildingId)??b.buildingId)
  row.append(node('summary',f.time+' · '+f.video.platform),node('b',f.video.title),node('small',[f.video.publisher,f.video.date?'来源日期 '+f.video.date:'来源日期待核'].filter(Boolean).join(' · ')),node('p',f.note),
   node('p',namesHere.length?'对应楼体或局部 · '+namesHere.join('、'):street.roadFrameIds.includes(id)?'街段画面':'仅楼体归属 · 路面未核'),node('p',f.video.access),link)
  wrap.append(row)
 }
 wrap.append(node('small','本地仅含观察记录。打开原片需联网，未核参数保留原场景推估。'))
 host.append(wrap)
}
