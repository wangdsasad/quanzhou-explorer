export type FootageVideo={id:string,platform:string,title:string,url:string,publisher?:string,date?:string,district?:string,town?:string,street?:string,access:string}
type FrameRef={id:string,videoId:string,time:string,kind:'frame'|'preview',note:string,proof:string,width?:number,height?:number}
export type FootageFrame=FrameRef&{video:FootageVideo}
export type FootageParam={value:string|number|boolean|number[],method:'visible'|'estimate'|'scaled',frameIds:string[],note:string}
type StreetRef={streetId:string,attachmentOnly?:boolean,frameIds:string[],anchors:string[],note:string}
type Pair=[number,number]
export type FootageBuilding=StreetRef&{buildingId:string,name?:string,params:Record<string,FootageParam>,region?:[number,number,number,number],face?:{edge:number}|{toward:Pair},span?:Pair}
export type FootageStreet=StreetRef&{roadFrameIds:string[],buildings:FootageBuilding[]}
export type FootageFile={videos:FootageVideo[],frames:FrameRef[],streets:StreetRef[],buildings:FootageBuilding[]}
const text=(v:unknown):v is string=>typeof v==='string'&&!!v.trim()
const strings=(v:unknown):v is string[]=>Array.isArray(v)&&v.length>0&&v.every(text)&&new Set(v).size===v.length
const vector=(v:unknown,n:number):v is number[]=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const portion=(a:number,b:number)=>0<=a&&a<b&&b<=1
const url=(s:string)=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password}catch{return false}}
export function canonicalVideo(s:string){
 const u=new URL(s)
 u.hash=''
 for(const key of [...u.searchParams.keys()])if(/^(utm_|spm|share_|from$)/.test(key))u.searchParams.delete(key)
 u.searchParams.sort()
 return u.href.replace(/\/$/,'')
}
export function frameKey(t:FootageFrame){
 const ms=Math.round(t.time.split(':').reduce((s,d)=>s*60+Number(d),0)*1000)
 return canonicalVideo(t.video.url)+'|'+ms
}
const validParam=(key:string,p:FootageParam)=>{
 if(!p||!['visible','estimate','scaled'].includes(p.method)||!text(p.note)||!strings(p.frameIds))return false
 const v=p.value
 if(['wall','trim','glass','roof','doorColor'].includes(key))return text(v)&&/^#[\da-f]{6}$/i.test(v)
 if(['floors','bays','windowColumns','panes','windowRows'].includes(key))return typeof v==='number'&&Number.isSafeInteger(v)&&v>0
 if(['windowCenters','bayWidths'].includes(key))return Array.isArray(v)&&v.length>0&&v.every((a,i)=>Number.isFinite(a)&&a>0&&(key==='bayWidths'||a<1&&(!i||a>v[i-1])))
 if(['windowWidthRatio','windowHeightRatio','groundRatio'].includes(key))return typeof v==='number'&&v>0&&v<=1
 return ['ground','eave','material','roofType'].includes(key)&&text(v)
}
// Verified against each original news page's publication line, never inferred from a filename.
const knownDates:Record<string,string>={
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202412/t20241207_3114223.htm": "2024-12-07",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202509/t20250917_3210986.htm": "2025-09-17",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202307/t20230721_2907074.htm": "2023-07-21",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202303/t20230325_2861868.htm": "2023-03-25",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202404/t20240430_3033394.htm": "2024-04-30",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202609/t20260923_3330890.htm": "2026-09-23",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202508/t20250818_3201276.htm": "2025-08-18",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202406/t20240610_3045595.htm": "2024-06-10",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202502/t20250221_3142402.htm": "2025-02-21",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202511/t20251121_3233269.htm": "2025-11-21",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202612/t20261224_3355051.htm": "2026-12-24",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202612/t20261203_3348919.htm": "2026-12-03",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202510/t20251010_3216983.htm": "2025-10-10",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202510/t20251002_3215853.htm": "2025-10-02",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202310/t20231003_2946162.htm": "2023-10-03",
 "https://www.jinjiang.gov.cn/xxgk/jjyw/202604/t20260430_3288374.htm": "2026-04-30"
}
export type LotCorrection={id:string,osm:string,oldEdge:number,parts:Pair[][],setbacks:string[],fronts:{part:number,edge:number,sourceEdge?:number}[]}
export function parseFootage(files:Record<string,string>,corrections:readonly LotCorrection[]=[]){
 const problems:string[]=[],videos=new Map<string,FootageVideo>(),frames=new Map<string,FootageFrame>()
 const streets=new Map<string,FootageStreet>(),buildings=new Map<string,FootageBuilding>()
 const rows:FootageFile[]=[]
 const adjusted=new Map<string,LotCorrection>()
 for(const item of corrections){
  if(!item||!/^base-lot:\d+$/.test(item.id)||adjusted.has(item.id)||!Array.isArray(item.parts)||!item.parts.length||
   !item.parts.every(p=>Array.isArray(p)&&p.length>=3&&p.every(v=>vector(v,2)))||!Array.isArray(item.fronts)||!item.fronts.length||
   item.fronts.some(f=>!Number.isInteger(f.part)||!Number.isInteger(f.edge)||f.edge<0||!(f.edge<item.parts[f.part]?.length))){
    problems.push('底图纠偏范围或贴附面无效 '+item?.id);continue
  }
  adjusted.set(item.id,item)
 }
 for(const [file,raw] of Object.entries(files).sort()){
  try{
   const obj=JSON.parse(raw)
   if(!obj||!['videos','frames','streets','buildings'].every(k=>Array.isArray(obj[k])&&obj[k].every((r:unknown)=>!!r&&typeof r==='object')))throw Error('expected four arrays of records')
   rows.push(obj)
  }catch(err){problems.push(file+' '+String(err))}
 }
 for(const {videos:list} of rows)for(const v of list){
  if(![v.id,v.platform,v.title,v.access].every(text)||!url(v.url)||videos.has(v.id))problems.push('来源无效或重号 '+v.id)
  else {
   const pageDate=knownDates[canonicalVideo(v.url)]
   if(v.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(v.date)||pageDate&&v.date!==pageDate))problems.push('来源日期需复核 '+v.id)
   videos.set(v.id,{...v,date:v.date??pageDate})
  }
 }
 for(const {frames:list} of rows)for(const f of list){
  const video=videos.get(f.videoId)
  if(!video||!text(f.id)||frames.has(f.id)||!text(f.note)||!text(f.proof)||!/^\d{2,}:[0-5]\d:[0-5]\d(?:\.\d{1,3})?$/.test(f.time)||!['frame','preview'].includes(f.kind)){
   problems.push('画面缺出处、复核索引、精确时码或重号 '+f.id);continue
  }
  frames.set(f.id,{...f,video})
 }
 const valid=(row:StreetRef)=>text(row.streetId)&&text(row.note)&&strings(row.anchors)&&strings(row.frameIds)&&row.frameIds.every(id=>frames.get(id)?.kind==='frame')
 for(const {streets:list} of rows)for(const row of list){
  if(!valid(row)||row.attachmentOnly!==undefined&&typeof row.attachmentOnly!=='boolean'){problems.push('街段未核对实拍帧或缺定位依据 '+row.streetId);continue}
  const prior=streets.get(row.streetId)
  if(prior){
   if(!row.attachmentOnly)prior.roadFrameIds=[...new Set([...prior.roadFrameIds,...row.frameIds])]
   prior.attachmentOnly=!prior.roadFrameIds.length
   prior.anchors=[...new Set([...prior.anchors,...row.anchors])]
   prior.frameIds=[...new Set([...prior.frameIds,...row.frameIds])]
   if(prior.note!==row.note)prior.note+=' / '+row.note
  }else streets.set(row.streetId,{...row,attachmentOnly:!!row.attachmentOnly,roadFrameIds:row.attachmentOnly?[]:row.frameIds.slice(),buildings:[]})
 }
 const conflicts=new Set<string>(),sharing=new Map<string,FootageBuilding[]>()
 for(const {buildings:list} of rows)for(const b of list){
  const {buildingId:id,region:r,face,span}=b,street=streets.get(b.streetId)
  const reject=(why:string)=>{conflicts.add(id);problems.push(id+' '+why)}
  if(!text(id)||(b.name!==undefined&&!text(b.name))||!street||!valid(b)||b.anchors.length<2||!b.frameIds.every(f=>street.frameIds.includes(f))){reject('楼栋须有同街实拍帧与两个独立锚点');continue}
  if(r&&(!vector(r,4)||!portion(r[0],r[2])||!portion(r[1],r[3]))||span&&(!vector(span,2)||!portion(...span))||
    face&&(typeof face!=='object'||('edge' in face?(!Number.isInteger(face.edge)||face.edge<0):!vector(face.toward,2)))){reject('可见范围或立面方向无效');continue}
  if(!b.params||!Object.keys(b.params).length||!Object.entries(b.params).every(([key,p])=>validParam(key,p)&&p.frameIds.every(f=>b.frameIds.includes(f)))){reject('参数类型、方法或引用无效');continue}
  for(const fid of b.frameIds){
   const key=frameKey(frames.get(fid)!),others=sharing.get(key)??[]
   for(const prior of others)if(prior.buildingId!==id&&(!r||!prior.region||JSON.stringify(r)===JSON.stringify(prior.region))){
    conflicts.add(prior.buildingId);reject('同帧不同楼须明确区分画面范围 '+fid)
   }
   others.push(b);sharing.set(key,others)
  }
  const prior=buildings.get(id)
  if(!prior){buildings.set(id,b);continue}
  if(prior.streetId!==b.streetId||JSON.stringify(prior.face)!==JSON.stringify(b.face)||JSON.stringify(prior.span)!==JSON.stringify(b.span)){reject('跨来源位置不一致');continue}
  for(const [key,p] of Object.entries(b.params)){
   const q=prior.params[key]
   if(q&&(JSON.stringify(p.value)!==JSON.stringify(q.value)||p.method!==q.method)){reject('跨来源参数冲突 '+key);continue}
   prior.params[key]=q?{...q,frameIds:[...new Set([...q.frameIds,...p.frameIds])],note:[...new Set([q.note,p.note])].join(' / ')}:p
  }
  prior.frameIds=[...new Set([...prior.frameIds,...b.frameIds])]
  prior.anchors=[...new Set([...prior.anchors,...b.anchors])]
  prior.note=[...new Set([prior.note,b.note])].join(' / ')
 }
 for(const id of conflicts)buildings.delete(id)
 for(const b of buildings.values()){
  const warning=describeFootage(b.buildingId,b,adjusted.get(b.buildingId)).warning
  if(warning&&!b.note.includes(warning))b.note=warning+'。'+b.note
  streets.get(b.streetId)!.buildings.push(b)
 }
 for(const s of streets.values())if(s.attachmentOnly&&!s.buildings.length)problems.push(s.streetId+' 仅作为归属但未绑定实机楼体')
 for(const id of adjusted.keys())if(!buildings.has(id))problems.push('纠偏地块未绑定实拍记录 '+id)
 return {videos,frames,streets,buildings,problems,adjusted}
}

/** Human-readable names identify the pictured part, not new interactive POIs. */
const names:Record<string,string>={
 'fz-r2-b-63f06c04c6d820f4':'泉州汽车站（2020 年停运前旧貌）',
 'fz-r2-b-1c7c40a41fb914d3':'运通大厦','fz-r2-b-dec216bccbfc936e':'洛江外贸大厦',
 'js-neikeng-station':'晋江站 · 站房','base-lot:373':'安海石井书院',
 'jn-r2-building-osm-way-1217925579-p01-jn':'梧林戏台 · 燕尾瓦檐',
 'base-lot:162':'泉州科技与规划馆','base-lot:163':'泉州大剧院',
 'base-lot:164':'泉州图书馆东海馆','base-lot:165':'泉州工人文化宫',
 'lc-bld-osm-way-1315123275-p01-lc':'花巷傅宅 · 北面双层圆廊',
 'lc-bld-osm-way-463338027-p01-lc':'清净寺 · 新礼拜堂五拱柱廊',
 'lc-bld-osm-way-1309514759-p01-lc':'清净寺 · 明善堂',
 'lc-bld-osm-way-1558341680-p01-lc':'福建师范大学泉州附属中学 · 球场西侧弧墙',
 'lc-bld-osm-way-1558341681-p01-lc':'福建师范大学泉州附属中学 · 球场南侧蓝白楼',
 'osm-way-1558341682-p01-lc':'福建师范大学泉州附属中学 · 北排平顶楼',
 'osm-way-1558341683-p01-lc':'福建师范大学泉州附属中学 · 东南角红白楼',
 'osm-way-1558341684-p01-lc':'福建师范大学泉州附属中学 · 中排橙顶楼',
 'osm-way-1558341685-p01-lc':'福建师范大学泉州附属中学 · 南排长楼',
 'lc-bld-osm-way-1553601480-p01-lc':'九一街中国银行 · 首层横檐',
 'lc-bld-osm-way-1309514760-p01-lc':'清净寺 · 涂门街端面',
 'base-lot:236':'匹克国际中心','lc-bld-osm-way-1315123272-p01-lc':'锡兰侨民旧居 · 锡兰世家门楼',
 'lc-bld-osm-way-294973996-p01-lc':'泉西堂 · 屋面及尖顶',
 'front:S02':'西街南排 · 转角山花宽窗','front:S03':'西街南排 · 转角成对窄窗',
 'front:S05':'西街南排 · 方砖柱廊东段','front:S06':'西街南排 · 方砖柱廊西段',
 'front:N03':'西街北排 · 茶空间折面','front:N06':'西街北排 · 开敞露台','front:P01':'钟楼西北侧岗亭',
 'front:E01':'钟楼百货 · 北翼','front:E02':'钟楼百货 · 转角窗组',
 'front:E05':'东街东南角 · 斜向折面','front:E06':'中山中路 · 近钟楼圆柱廊',
 'jn-r2-building-osm-way-1217925592-p01-jn':'梧林朝东楼 · 主楼',
 'jn-r2-building-osm-way-1217925593-p01-jn':'梧林朝东楼 · 西南窄翼',
 'jn-r2-building-osm-way-1352092086-p01-jn':'池店山姆会员商店',
 'jn-r2-building-osm-way-1355176874-p01-jn':'梧林修养楼（枪楼）',
 'jn-r2-building-osm-way-129207259-p01-jn':'晋江 SM 国际广场',
 'base-lot:262':'福建晋江国际鞋纺城一期','q5-i-13b1b31ef62d5122':'安海三里街入口左翼',
 'base-lot:477':'水心禅寺 · 瓦檐与山墙','base-lot:1996':'安海大润发 · 通道外墙',
 'old:0':'泉州钟楼','old:3':'开元寺','old:4':'开元寺东塔','old:5':'开元寺西塔'
}
export function describeFootage(id:string,row?:FootageBuilding,change?:LotCorrection){
 const kind=id.startsWith('front:')?(id.startsWith('front:P')?'专模构件':'专模立面'):
  /^(old|site):/.test(id)?'旧城专模':/^(js|jn|fz|lc)-[a-z]+(?:-[a-z]+)*$/.test(id)?'地标专模':/^(base|region)-lot:/.test(id)?'底图楼局部':
  /^q5-i-/.test(id)?'推估楼局部':/^(fz-r2-b-|lc-bld-|jn-r2-building-|q5-f-)/.test(id)?'沿街轮廓局部':'独立轮廓局部'
 const name=id==='fz-r2-b-63f06c04c6d820f4'?names[id]:row?.name??names[id]??row?.note.split(/[。，；]/)[0]?.slice(0,30)??id
 const adjusted=!!change
 const retreat=change?.setbacks?.length?(id==='base-lot:657'?'。按相邻楼体 656 边缘退让约 9.6 厘米':id==='base-lot:262'?'。按既有地面道路分成两翼，仍属同一底图对象':'。为既有路面保留退让空间'):''
 const warning=adjusted?'底图按 OSM 外环纠偏，街侧局部取样，高度和装饰比例为估计'+retreat:id.startsWith('base-lot:')?'原底图朝向/体量有偏差，仅局部示意':''
 return {name,kind,warning,adjusted,osm:change?.osm,setbacks:change?.setbacks?.slice(),fronts:change?.fronts?.map(f=>({...f}))}
}
