import {readLocal,saveLocal} from '../avatar'
import {library} from './library'
import {channels,duration,frame,modeNames,sample,type ActionPlayer,type Channel,type Clip,type Pose} from './motion'

const slot='clip.v1'
const groups:Record<Channel,string>={
 hip:'重心',chest:'躯干',head:'头部',right:'右手',left:'左手',elbowR:'右肘方向',
 elbowL:'左肘方向',footR:'右脚',footL:'左脚',feet:'脚尖与转身',palms:'手掌姿态',fists:'握拳'
}
type Limit=[number,number]
const point:Limit=[-.99,.99],arm:Limit[]=[point,[-.14,1.04],[-.5,.65]],leg:Limit[]=[[-.25,.25],[0,.45],[-.38,.45]]
const rotation:Limit=[-1.4,1.4],pole:Limit=[-1.5,1.5],unit:Limit=[0,1]
const limits:Record<Channel,Limit[]>={
 hip:[[-.145,.145],[-.765,.26],[-.44,.15]],head:[rotation,rotation,rotation],chest:[rotation,rotation,rotation],
 left:arm,right:arm,footL:leg,footR:leg,elbowL:[pole,pole,pole],elbowR:[pole,pole,pole],
 fists:[unit,unit,rotation],palms:[[-1,1],unit,unit],feet:[rotation,rotation,[-6.29,6.29]]
}
function parse(value:unknown):Clip|undefined{
 const c=value as Clip
 if(!c||!['once','hold','loop'].includes(c.mode)||!Array.isArray(c.frames)||c.frames.length<2||
   c.frames.length>100||c.frames[0]?.at!==0)return
 let last=-1
 for(const f of c.frames){
  if(!f||!Number.isFinite(f.at)||f.at>30||f.at-last<.009||!f.pose||typeof f.pose!=='object')return
  // Accept actions exported before closed hands were available.
  f.pose.fists??=[0,0,0]
  for(const k of channels){
   const v=f.pose[k]
   if(!Array.isArray(v)||v.length!==3||!v.every((x,i)=>Number.isFinite(x)&&x>=limits[k][i][0]&&x<=limits[k][i][1]))return
  }
  last=f.at
 }
 if(last<.1)return
 return {id:'custom',name:'我的动作',mode:c.mode,frames:c.frames}
}
const existing=parse(readLocal(slot))
if(existing)library.push(existing)

function mirror(p:Pose){
 for(const [a,b] of [['left','right'],['footL','footR'],['elbowL','elbowR']] as const){
  const v=p[a];p[a]=p[b];p[b]=v
  p[a][0]*=-1;p[b][0]*=-1
 }
 p.fists=[p.fists[1],p.fists[0],-p.fists[2]]
 p.hip[0]*=-1;p.palms[0]*=-1
 for(const k of ['chest','head'] as const){p[k][1]*=-1;p[k][2]*=-1}
 p.feet=[p.feet[1],p.feet[0],-p.feet[2]]
}
export function editor(box:HTMLElement,player:ActionPlayer,refresh:()=>void,save:(clip:Clip)=>void){
 const draft={...player.clip!}
 // Never mutate shared poses in the built-in library, even when two keys
 // were constructed from the same pose for an intentional pause.
 draft.frames=draft.frames.map(f=>structuredClone(f))
 box.innerHTML=`
 <div class="poseHeading"><h2>关键帧</h2><button id="newClip">新建</button></div>
 <div class="editRow"><select id="frameMode" aria-label="播放方式"></select><select id="joints" aria-label="控制部位"></select></div>
 <div id="axes" class="sliders"></div>
 <div class="editRow"><button id="mirror">左右镜像</button><button id="plant">脚底归位</button></div>
 <h3>时间轴 · 秒</h3><div id="marks"></div>
 <div class="editRow"><button id="insert">插入当前帧</button><button id="extend">延长 0.5 秒</button><button id="drop">删除帧</button></div>
 <p id="editHint" role="status"></p>
 <div class="editRow"><button id="saveClip">保存到动作库</button><button id="exportClip">导出</button><button id="importClip">导入</button></div>
 <input type="file" id="clipFile" accept=".json,application/json" hidden>`
 const $=<E extends HTMLElement=HTMLElement>(id:string)=>box.querySelector<E>('#'+id)!
 const mode=$<HTMLSelectElement>('frameMode'),joint=$<HTMLSelectElement>('joints')
 for(const [k,v] of Object.entries(modeNames))mode.add(new Option(v,k))
 for(const k of channels)joint.add(new Option(groups[k],k))
 joint.value='right'
 const hint=(msg:string)=>$('editHint').textContent=msg
 const buttons=(id:string,run:()=>void)=>$(id).onclick=run
 const axes=['横向','高度','前后'].map(label=>{
  const el=document.createElement('label'),slider=document.createElement('input'),out=document.createElement('output')
  slider.type='range';slider.step='.001';el.append(label,slider,out);$('axes').append(el)
  return {el,slider,out}
 })
 const exact=()=>draft.frames.find(f=>Math.abs(f.at-player.time)<.005)
 function sync(){
  if(player.clip!==draft||!player.paused)return
  const k=joint.value as Channel,p=sample(draft,player.time)
  const names=k==='fists'?['右拳','左拳','旋转']:k==='feet'?['右脚','左脚','转身']:k==='palms'?['挥手','拍合','垂腕']:
   k==='head'||k==='chest'?['俯仰','转向','侧倾']:['横向','高度','前后']
  axes.forEach(({el,slider,out},i)=>{
   el.firstChild!.textContent=names[i]
   const [min,max]=limits[k][i]
   Object.assign(slider,{min,max,value:p[k][i]});out.value=p[k][i].toFixed(2)
  })
  for(const mark of $('marks').querySelectorAll('button'))mark.setAttribute('aria-pressed',String(Number(mark.dataset.at)===exact()?.at))
 }
 function marks(){
  const parent=$('marks');parent.replaceChildren()
  for(const {at} of draft.frames){
   const b=document.createElement('button')
   b.textContent=String(+at.toFixed(2));b.dataset.at=String(at)
   b.onclick=()=>{player.seek(at);sync();refresh()};parent.append(b)
  }
 }
 function edit(fn:(pose:Pose)=>void){
  const t=+player.time.toFixed(2)
  let key=exact()
  if(!key){
   if(draft.frames.length>=100){hint('最多可添加 100 帧');return}
   key=frame(t,sample(draft,t));draft.frames.push(key)
   draft.frames.sort((a,b)=>a.at-b.at);marks()
  }
  fn(key.pose);player.seek(key.at);sync();refresh()
 }
 axes.forEach(({slider},i)=>slider.oninput=()=>edit(p=>p[joint.value as Channel][i]=+slider.value))
 joint.onchange=()=>{player.seek(player.time);sync();refresh()}
 mode.onchange=()=>draft.mode=mode.value as Clip['mode']
 function load(c:Clip,t=0){
  Object.assign(draft,c);mode.value=draft.mode
  player.play(draft);player.seek(t);marks();sync();refresh()
  hint('拖动进度条选时间，调整滑杆自动插帧。保存将更新「我的动作」。')
 }
 buttons('newClip',()=>load({...draft,mode:'once',frames:[structuredClone(frame(0)),structuredClone(frame(2))]},1))
 buttons('mirror',()=>edit(mirror))
 buttons('plant',()=>edit(p=>{p.footL=[0,0,0];p.footR=[0,0,0];p.feet=[0,0,0]}))
 buttons('insert',()=>edit(()=>{}))
 buttons('extend',()=>{
  const at=+(duration(draft)+.5).toFixed(2)
  if(at>30||draft.frames.length>=100){hint('上限为 30 秒或 100 帧');return}
  draft.frames.push(frame(at,structuredClone(draft.frames.at(-1)!.pose)))
  player.seek(at);marks();sync();refresh()
 })
 buttons('drop',()=>{
  const key=exact()
  if(!key||key.at===0||draft.frames.length===2){hint('请选中非首帧，并保留至少两帧');return}
  draft.frames.splice(draft.frames.indexOf(key),1);player.seek(player.time);marks();sync();refresh()
 })
 buttons('saveClip',()=>{
  const clip=parse(structuredClone(draft))
  if(!clip){hint('无法保存，请检查时间和关节范围');return}
  const i=library.findIndex(v=>v.id==='custom')
  if(i<0)library.push(clip);else library[i]=clip
  const persisted=saveLocal(slot,clip)
  save(clip)
  hint(persisted?'已保存。按 7 打开全部动作，选择「我的动作」。':'仅本次可用，浏览器未允许保存。可导出文件留存。')
 })
 buttons('exportClip',()=>{
  const a=document.createElement('a')
  a.download='网上泉州-我的动作.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(draft)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 })
 const file=$<HTMLInputElement>('clipFile')
 buttons('importClip',()=>file.click())
 file.onchange=async()=>{
  const input=file.files?.[0];if(!input)return
  file.value=''
  try{
   const clip=input.size<=250000&&parse(JSON.parse(await input.text()))
   if(!clip)throw Error()
   if(file.isConnected&&player.clip===draft)load(clip)
  }catch{hint('导入失败。请选择本编辑器导出的动作 JSON 文件。')}
 }
 load(draft,player.time)
 return sync
}
