import {footageFieldState,footageInfo,footageStreets,footageBuildings,footageFrame,type FootageStreet,type FootageBuilding,type FootageFrame} from '../expansion/footage'
import {buildingID,compactName} from './explorerScene'
import {norm,unnamed} from './explorerTowns'
import type {POI} from './explorerTypes'
import {icon} from './explorerIcons'
import './explorerFootage.css'

const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const method={visible:'直接可见',estimate:'图像估算',scaled:'比例尺测量'}
const fields:Record<string,string>={floors:'完整层数',bays:'首层开间',windowColumns:'窗列',panes:'窗竖分格',windowRows:'窗横分格',windowCenters:'窗中心比例',bayWidths:'开间相对宽',windowWidthRatio:'窗宽占比',windowHeightRatio:'窗高占比',groundRatio:'首层高度占比',wall:'墙面',trim:'饰边',glass:'玻璃',roof:'屋面',doorColor:'门色',material:'材质',ground:'首层',eave:'檐口',roofType:'屋顶形式'}
import {footageName,footageValue,station} from './explorerFootageNames'
import {frameKey,canonicalVideo} from '../expansion/footage/catalog'
type Drawn={status?:string,applied?:string[],pending?:string[]}
function renderStatus(id:string){
 const api=(window as Window&{quanzhouFootage3D?:{building:(id:string)=>Drawn|undefined}}).quanzhouFootage3D
 const snap=api?.building(id)
 return new Set(snap?.status==='drawn'?snap.applied:[])
}
function classify(id:string,basis?:string){
 return basis==='inferred'?'推估楼局部':footageInfo(id).kind
}
type Source=FootageStreet|FootageBuilding
type Item={id:string,p:POI,source:Source,kind:'街段'|'单栋',scope:string,district:string,town:string,words:string,frames:FootageFrame[],title:string}
// 短定位词仅用于区分同名实拍片段，保留原街名及导航入口。
const positions:Record<string,string>={
 'jn-r2-road-196e60614919035d':'跃进村 · 跃进南路口',
 'jn-r2-road-707aae8cd207a5ae':'双龙路 · 版筑天桥另一幅',
 'jn-r2-road-0689b8f3c29d1d53':'紫帽山盘山路折返段',
 'jn-r2-road-5e52bfc4914bfef7':'福兴路 · 东西三路口北',
 'jn-r2-road-d1c3a560306ae42a':'梧林步道 · 朝东楼旁',
 'jn-r2-road-17adef58bf548598':'山姆商店西侧街口',
 'q5-c-05fb86ef2d017726':'清源 · 环岛路段',
 'fz-r2-79bb7bc82f04dc':'华大校门内侧中轴',
 'fz-r2-de69a35ed95afb':'承露泉 · 绿地环路',
 'fz-r2-5f3d1065401aef':'华大草坪西端横路',
 'fz-r2-919d8d798104a4':'承露泉北角开口',
 'fz-r2-a4478d86fa0c70':'东湖 · 国际商厦附近巷口',
 'q5-c-bf34f746c5aceefc':'五店市 · 水池南巷',
 'q5-c-d960d77b217ab1d6':'五店市 · 东侧弯道',
 'q5-c-e8c9364a35613e25':'安海白塔旁步道',
 'q5-c-80ddefe32abb4ae1':'三里街 · 兴安路旁通道',
 'js-r2-4574e9bcb1bb46':'白沙港沿岸路',
 'q5-c-ba83bbe5d417152f':'围头港堆场外通路',
 'q5-c-e3d463be63c372df':'围头港接岸弯道',
 'js-r2-8f2aed58b3abf4':'邵厝村 · 学校旁直路',
 'js-r2-13855488ec2649':'邵厝采石区南侧岔口',
 'js-r2-d900460faeb778':'岭畔村 · 桥头临溪段',
 'js-r2-ea245b3a580163':'苏垵普光寺前溪边路',
 'q5-c-780a9c05933f40ae':'龙山寺西南侧支路',
 'js-r2-2b96f4c9184de0':'龙西村 · 跑道旁支路',
 'js-r2-a3bbedc00df962':'龙西村 · 幼儿园侧门',
 'q5-c-083e0d658325f6fc':'海星街口北',
 'q5-c-8582667efa34b75c':'海星街南行',
 'q5-c-7b069dcce230e669':'府东路口',
 'q5-c-cc9d61c6dbff3dfb':'西向路口',
 'q5-c-14e256abc7e98c47':'文化中心侧',
 'q5-c-f843ccdc41382f48':'东端向西',
 'q5-c-327c15e9a8ab3019':'文化中心外',
 'q5-c-b577659c0a336676':'丰海路口',
 'q5-c-1f1eb84fd662d82a':'四馆旁',
 'lc-r2-osm-road-lc-2c0352f6f0647b4d':'钟楼西侧',
 'lc-r2-osm-road-lc-0bc4a611091a815f':'开元寺段',
 'lc-r2-osm-road-lc-f0ae8558439630e2':'泉西堂侧',
 'q5-c-1bc293fafcad54dc':'西端',
 'q5-c-d8f7ee77b14d8808':'车桥头',
 'q5-c-16f2345975d11e7d':'深沪渔港北堤段',
 'q5-c-4f2d553542d0c2a1':'深沪渔港南堤段',
 'fz-r2-d1ac9c146e515f':'通源街 · 铁路桥东侧支路',
 'fz-r2-6bf2b79345c49f':'公交大厦东侧支路',
 'fz-r2-52593ec28427a7':'汽车站旧址接入段',
 'fz-r2-a987af6e697cce':'泉秀街南侧',
 'fz-r2-3ff5720edfe2bb':'泉秀街北侧',
 'q5-c-c492cb62b035688f':'邮电公寓',
 'q5-c-673ad554606abcfb':'城西路口',
 'q5-c-5b0b875128d172f7':'建南花园站南侧支路',
 'q5-c-67755d0bb674db68':'西湖街对面支路',
 'fz-r2-5ffbcd14d7416d':'坑尾路口',
 'fz-r2-9ff55459d7e6e8':'凤山村',
 'jn-r2-road-ba46a3efa03c2aff':'紫帽高架桥下 · 北侧',
 'jn-r2-road-726c6de33315b80e':'紫帽高架桥下 · 南侧',
 'js-r2-b5c14bca1d4bde':'苏垵路口 · 北口',
 'jn-r2-road-ee542da1432c5a4a':'和平南路口',
 'jn-r2-road-307cdc38a3765566':'世纪大道口',
 'jn-r2-road-242580c36a4210cc':'福兴路口',
 'jn-r2-road-962dc5c082572e10':'长兴路口',
 'q5-c-6796bc64ba180a10':'湖光路口南'
}
const titleOf=(p:POI,r:Source)=>{
 if('buildingId' in r)return footageName(r.buildingId,compactName(p.name))
 const location=positions[r.streetId]
 if(location)return unnamed(p.name)?location:compactName(p.name)+' · '+location
 if(unnamed(p.name)){
   const loc=r.note.match(/^([^，。；·]{2,10}(?:大道|路|街|巷))\s*·/)
   if(loc)return loc[1]+' · '+r.streetId.slice(-5)
 }
 return compactName(p.name)
}
const captureTime=(frame:FootageFrame)=>{
 const u=new URL(frame.video.url)
 if(/(^|\.)bilibili\.com$|(^|\.)youtube\.com$|^youtu\.be$/.test(u.hostname))
   u.searchParams.set('t',String(Math.floor(frame.time.split(':').reduce((n,s)=>n*60+Number(s),0))))
 return esc(u.href)
}
export function footageDirectory(points:POI[],streets:Map<string,POI>,building:(id:string)=>POI|undefined,basis:Map<string,string>){
 const fixed=new Map(points.filter(p=>p.kind!=='street').map(p=>[p.id,p]))
 const items:Item[]=[],byID=new Map<string,Item>(),missing:string[]=[]
 const add=(r:Source)=>{
   const street=streets.get(r.streetId),house='buildingId' in r,id=house?r.buildingId:r.streetId
   const p=house?fixed.get(id)??building(id):street
   const sourceFrames=r.frameIds.map(footageFrame).filter((f):f is FootageFrame=>f?.kind==='frame')
   const frames=[...new Map(sourceFrames.map(f=>[frameKey(f),f])).values()]
   if(!p||!street||!frames.length||sourceFrames.length!==r.frameIds.length){missing.push(id);return}
   const district=street.district,town=street.town,title=titleOf(p,r)
   const scope=house?classify(id,basis.get(id)):r.attachmentOnly?'仅楼体归属':'实见街段'
   const words=norm([scope,id,p.name,title,district,town,street.name,r.streetId,r.note,...r.anchors,...frames.map(f=>f.video.title+' '+f.video.platform+' '+f.time+' '+f.id)].join(' '))
   const item:Item={id,p,scope,source:r,kind:house?'单栋':'街段',district,town,words,frames,title}
   byID.set(id,item);items.push(item)
 }
 footageStreets.forEach(add)
 footageBuildings.forEach(add)
 const get=(p:POI)=>byID.get(buildingID(p)||(p.kind==='street'?p.streetId:p.id)||'')
 const count=(kind:string)=>items.filter(i=>i.kind===kind).length
 const linkedStreets=count('街段'),attachmentOnly=items.filter(i=>'attachmentOnly' in i.source&&i.source.attachmentOnly).length
 const summary=()=>({linkedStreets,visibleStreets:linkedStreets-attachmentOnly,attachmentOnly,frames:new Set(items.flatMap(i=>i.frames.map(frameKey))).size,streets:count('街段'),buildings:count('单栋'),unit:'楼体或局部记录，非独立栋数',scopes:Object.fromEntries([...new Set(items.map(i=>i.scope))].map(s=>[s,items.filter(i=>i.scope===s).length])),missing:missing.slice(),ids:items.map(i=>i.id)})
 const sourceButton=(id:string,label:string)=>byID.has(id)?`<button type="button" data-source-id="${esc(id)}">${icon('target')}${esc(label)}${icon('arrow')}</button>`:''
 function card(i:Item,open:boolean){
   const r=i.source,house='buildingId' in r
   const roadFrames=new Set((house?[]:r.roadFrameIds).map(footageFrame).filter((f):f is FootageFrame=>!!f).map(frameKey))
   const groups=new Map<string,FootageFrame[]>()
   for(const f of i.frames){
     const url=canonicalVideo(f.video.url),list=groups.get(url)??[]
     if(!list.some(g=>g.time===f.time))list.push(f)
     groups.set(url,list)
   }
   const sources=[...groups.values()].map(list=>{
     const v=list[0].video
     return `<section><small>${esc([v.platform,v.publisher,v.date].filter(Boolean).join(' · '))}</small>
       <a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.title)} ↗</a>
       <small>${esc(v.access)}</small>
       ${list.sort((a,b)=>a.time.localeCompare(b.time)).map(f=>`<div class="ex-shot" data-shot="${esc(f.id)}"><a href="${captureTime(f)}" target="_blank" rel="noopener noreferrer">${esc(f.time)} ↗</a>${house?'':roadFrames.has(frameKey(f))?'【实见街段】':'【仅楼体归属】'}${esc(f.note)}</div>`).join('')}</section>`
   }).join('')
   const applied=house?renderStatus(i.id):new Set<string>()
   const measures=house?Object.entries(r.params).map(([k,param])=>{
     const value=Array.isArray(param.value)?param.value.join(' / '):String(param.value)
     const times=[...new Set(param.frameIds.map(id=>footageFrame(id)?.time))].join('、')
     const swatch=/^#[0-9a-f]{6}$/i.test(value)?`<i style="background:${value}"></i>`:''
     return `<details data-param="${esc(k)}" data-method="${param.method}" data-applied="${applied.has(k)}"><summary>${esc(fields[k]??k)} <b>${swatch}${esc(footageValue(value))}</b> <em>${method[param.method]}<br>${footageFieldState(i.id,k)}</em></summary><small>${esc(times)} · ${esc(param.note)}</small></details>`
   }).join(''):''
   const related=house?sourceButton(r.streetId,'查看所属街段'):r.buildings.map(b=>sourceButton(b.buildingId,(byID.get(b.buildingId)?.scope??'局部')+' · '+(byID.get(b.buildingId)?.title??b.buildingId))).join('')
   return `<details class="ex-proof" data-proof="${esc(i.id)}" data-attachment-only="${!house&&!!r.attachmentOnly}" ${open?'open':''}>
    <summary>${icon('camera')}${house?i.scope+' · 实拍':i.scope}<span>${groups.size} 个来源 · ${i.frames.length} 帧</span></summary>
    <div class="ex-proof-body">
    <a class="ex-source-time" href="${captureTime(i.frames[0])}" target="_blank" rel="noopener noreferrer">${esc(i.frames[0].video.platform)} · ${esc(i.frames[0].time)} 原片 ↗</a>
    <div class="ex-proof-scope">${house?(i.id===station?'2020 年停运前旧貌 · ':'')+'多锚定位 · '+applied.size+'/'+Object.keys(r.params).length+' 项已绘制，未核部分为示意':r.attachmentOnly?'仅楼体归属，路面未核。此处用于查找关联楼体。':'实见街段 '+roadFrames.size+' 帧，仅核镜头内路面，沿街楼需逐处核对。'}</div>
    ${related}
    ${measures}
    <p>${esc(r.note)}</p>
    <b>定位依据</b><ul>${r.anchors.map(a=>'<li>'+esc(a)+'</li>').join('')}</ul>
    ${house&&r.region?'<small>画面范围（左、上、右、下） '+r.region.map(n=>+(n*100).toFixed(1)+'%').join(' / ')+'</small>':''}
    ${sources}</div></details>`
 }
 return {items,byID,get,summary,card,renderStatus}
}
