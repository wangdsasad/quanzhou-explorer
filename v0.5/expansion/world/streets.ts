import {applyDetours,type Detour} from './detours'
import type {Pair} from '../../../v0.3/src/geometry'

export type FacadeProfile='js-dongpu-cultural'|'js-longxi-school'|'js-dongpu-minnan-house'|'js-fulin-overseas-house'|'fz-tongyuan-night-market'
export type StreetBuilding={
 id:string,x:number,z:number,w:number,d:number,yaw:number,h:number,floors:number,kind:string
 wall:string,roof:string,roofType:'flat'|'pitched'|'minnan',bays:number,style:string
 basis:'observed'|'footprint'|'inferred',sourceIds:string[],footprintId?:string,observedFacade?:ObservedFacade,facadeProfile?:FacadeProfile,facadeStyleScope?:string
 [key:string]:unknown
}
export type ObservedFacade={
 scope:string,sourceIds:string[],front:'positive-local-z',doorMaterial:'dark-timber'
 fasciaColor:string,sign:{text:string,readingDirection:'ltr'|'rtl',boardColor:string,textColor:string}
 roundTimberOrnaments:{count:number,color:string}
 frontageOffsetX?:number,frontagePositionBasis?:string
}
export type Corridor={
 id:string,district:string,town:string,name:string,roadId:string,points:Pair[],width:number
 originalPoints?:Pair[],originalEntry?:Pair,originalHeading?:number,detourReason?:string
 entry:Pair,heading:number,summary:string,sourceIds:string[],buildings:StreetBuilding[]
 [key:string]:unknown
}
export type StreetEvidence={
 id:string,town:string,street:string,platform:string,title:string,url:string,time:string
 kind:'frame'|'preview',note:string,params:unknown,locate:unknown,confidence:number|string
 [key:string]:unknown
}
export type GeoStreet={originalPoints?:Pair[],detourReason?:string,town:string,roadId:string,name:string,points:Pair[],width:number,[key:string]:unknown}
export type GeoFootprint={town:string,buildingId:string,x:number,z:number,w:number,d:number,yaw:number,h:number,ring:Pair[],source:string,[key:string]:unknown}

const extraFiles=import.meta.glob<string>('../region5/{corridors,streets,footprints,towns}.json',{eager:true,query:'?raw',import:'default'})
const extras=<T>(name:string):T[]=>rows<T>(Object.fromEntries(Object.entries(extraFiles).filter(([p])=>p.endsWith('/'+name+'.json'))),'region5/'+name)
const rawCorridors=import.meta.glob<string>('../{fz,lc,jn,js}/corridors.json',{eager:true,query:'?raw',import:'default'})
const rawEvidence=import.meta.glob<string>('../{fz,lc,jn,js,media,broadcast}/evidence.json',{eager:true,query:'?raw',import:'default'})
const rawStreets=import.meta.glob<string>('../geo/streets.json',{eager:true,query:'?raw',import:'default'})
const rawFootprints=import.meta.glob<string>('../geo/footprints.json',{eager:true,query:'?raw',import:'default'})
export const streetFilePresence={
 corridors:Object.keys(rawCorridors),evidence:Object.keys(rawEvidence),streets:Object.keys(rawStreets),footprints:Object.keys(rawFootprints)
}

export const parseProblems:string[]=[]
function rows<T>(files:Record<string,string>,label:string):T[]{
 const output:T[]=[]
 for(const [path,raw] of Object.entries(files).sort(([a],[b])=>a.localeCompare(b))){
  try{
   const parsed=JSON.parse(raw) as unknown
   if(!Array.isArray(parsed))throw new Error('top level must be an array')
   output.push(...parsed as T[])
  }catch(error){parseProblems.push(`${label} ${path}: ${String(error)}`)}
 }
 return output
}

export const corridors:Corridor[]=rows<Corridor>(rawCorridors,'corridors.json')
 .sort((a,b)=>String(a.id).localeCompare(String(b.id)))
export const originalCorridorCount=corridors.length
export type ExpansionTown={town:string,district:string,stage:number}
export const newTowns=extras<ExpansionTown>('towns')
for(const c of extras<Corridor>('corridors'))corridors.push(c)
const rawStreetEvidence=rows<StreetEvidence>(rawEvidence,'evidence.json')
const ceylonEvidenceId='media-lizhong-tumen-xilan-cctv-0001'
const sourceRows=[...rawStreetEvidence]
const evidenceAlias=new Map<string,string>()
const normalizedEvidenceTime=(value:unknown)=>{
 const raw=String(value??'').trim(),parts=raw.split(':')
 if(parts.length>=2&&parts.length<=3&&parts.every(part=>/^\d+(?:\.\d+)?$/.test(part)))
  return String(parts.reduce((seconds,part)=>seconds*60+Number(part),0))
 return raw.toLowerCase()
}
const evidenceIdentity=(row:StreetEvidence)=>{
 const url=String(row.url??'').split('#')[0].split('?')[0].trim().toLowerCase()
 return url?`${url}|${normalizedEvidenceTime(row.time)}`:`id:${row.id}`
}
const evidenceRank=(row:StreetEvidence)=>Number(row.kind==='frame')*1e9+String(row.locate??'').length*1e3+String(row.note??'').length+JSON.stringify(row.params??'').length*.01
const ceylonIdentity=sourceRows.find(row=>row?.id===ceylonEvidenceId)
 ?evidenceIdentity(sourceRows.find(row=>row?.id===ceylonEvidenceId)!)
 :undefined
const canonicalByIdentity=new Map<string,StreetEvidence>(),evidenceById=new Map<string,StreetEvidence>()
for(const row of sourceRows.sort((a,b)=>Number(b.id===ceylonEvidenceId)-Number(a.id===ceylonEvidenceId)||String(a.id).localeCompare(String(b.id)))){
 if(typeof row?.id!=='string'||!row.id.trim()){parseProblems.push('evidence.json contains a row without id');continue}
 const priorById=evidenceById.get(row.id)
 if(priorById&&JSON.stringify(priorById)!==JSON.stringify(row))parseProblems.push(`conflicting duplicate evidence id ${row.id}`)
 const identity=evidenceIdentity(row),old=canonicalByIdentity.get(identity)
 if(old){
  const keep=identity===ceylonIdentity?(row.id===ceylonEvidenceId?row:old.id===ceylonEvidenceId?old:evidenceRank(row)>evidenceRank(old)?row:old)
   :evidenceRank(row)>evidenceRank(old)?row:old,alias=keep===row?old.id:row.id
  canonicalByIdentity.set(identity,keep);evidenceAlias.set(alias,keep.id);evidenceAlias.set(row.id,keep.id);evidenceAlias.set(old.id,keep.id)
 }else canonicalByIdentity.set(identity,row)
 if(!priorById)evidenceById.set(row.id,row)
}
const identityCanonicals=new Map([...canonicalByIdentity.values()].map(row=>[evidenceIdentity(row),row.id]))
for(const row of sourceRows){const canonical=identityCanonicals.get(evidenceIdentity(row));if(canonical&&row.id!==canonical)evidenceAlias.set(row.id,canonical)}
export const evidence:StreetEvidence[]=[...canonicalByIdentity.values()].sort((a,b)=>a.id.localeCompare(b.id))
const evidenceBackedProfiles:{buildingId:string,evidenceIds:string[],profile:FacadeProfile,styleTerms:string[]}[]=[
 {buildingId:'js-r2-e-0c18e90b0f112c28',evidenceIds:['jn-yinglin-20250830-0160'],profile:'js-dongpu-cultural',styleTerms:['弧形转角','竖向玻璃窗带','圆形展示牌']},
 {buildingId:'js-r2-e-b350671daab1b30e',evidenceIds:['jn-yinglin-20250917-0080'],profile:'js-longxi-school',styleTerms:['浅粉','深红横向檐带','中央蓝色竖向窗带','连廊']},
 {buildingId:'js-r2-e-12f518082f371ec7',evidenceIds:['jn-yinglin-20250830-0120'],profile:'js-dongpu-minnan-house',styleTerms:['低层红瓦屋顶']},
 {buildingId:'js-r2-e-5aa03c6f391de373',evidenceIds:['jn-longhu-20231124-0100'],profile:'js-fulin-overseas-house',styleTerms:['两排窗','绿色釉面镂空女儿墙']}
]
function canonicalIds(ids:unknown):string[]{
 if(!Array.isArray(ids))return []
 const output:string[]=[],seen=new Set<string>()
 for(const value of ids){if(typeof value!=='string')continue;const canonical=evidenceAlias.get(value)??value
  if(!seen.has(canonical)){seen.add(canonical);output.push(canonical)}}
 return output
}
for(const corridor of corridors){
 corridor.sourceIds=canonicalIds(corridor.sourceIds)
 for(const building of corridor.buildings??[]){
  building.sourceIds=canonicalIds(building.sourceIds)
  const supportedProfile=evidenceBackedProfiles.find(row=>row.buildingId===building.id&&row.evidenceIds.every(id=>evidenceById.has(id)&&building.sourceIds.includes(id))&&row.styleTerms.every(term=>building.style.includes(term)))
  if(supportedProfile){building.facadeProfile=supportedProfile.profile;building.facadeStyleScope='仅按关联来源支持的街区样式近中景呈现；单体位置、尺寸和楼层仍按数据 basis 标注'}
  if(corridor.town==='城东街道'&&corridor.name==='通源街'&&corridor.sourceIds.includes('fz-chengdong-20261117-0615')&&corridor.sourceIds.includes('fz-chengdong-20261117-0630')&&
   building.kind==='retail-shopfront'&&String(building.styleEvidenceScope??'').includes('只支持通源街夜市的总体样式')){
   building.facadeProfile='fz-tongyuan-night-market';building.facadeStyleScope='街段级夜市样式，不对应单栋影像证据，不生成店名'
  }
  if(building.footprintId==='osm-way-1315123272-p01-lc'&&evidenceById.has(ceylonEvidenceId)){
   building.sourceIds=canonicalIds([...building.sourceIds,ceylonEvidenceId])
   building.observedFacade={scope:'门头局部，建筑整体尺度和其余立面仍按轮廓推估',sourceIds:[ceylonEvidenceId],front:'positive-local-z',
    doorMaterial:'dark-timber',fasciaColor:'#241710',sign:{text:'锡兰世家',readingDirection:'rtl',boardColor:'#a42a24',textColor:'#d6b35c'},
    roundTimberOrnaments:{count:2,color:'#4a2d1e'}}
  }else if(building.footprintId==='osm-way-1315123272-p01-lc')delete building.observedFacade
 }
}
export const streetEvidence:StreetEvidence[]=evidence
export const streets:GeoStreet[]=rows<GeoStreet>(rawStreets,'geo/streets.json')
 .map(road=>({...road,name:road.name==='无'?'':road.name}))
 .sort((a,b)=>String(a.roadId).localeCompare(String(b.roadId)))
export const footprints:GeoFootprint[]=rows<GeoFootprint>(rawFootprints,'geo/footprints.json')
 .sort((a,b)=>String(a.buildingId).localeCompare(String(b.buildingId)))

for(const r of extras<GeoStreet>('streets'))streets.push(r)
for(const f of extras<GeoFootprint>('footprints'))footprints.push(f)
const correctionFiles=import.meta.glob<string>('./{siteDetours,waterDetours,cornerDetours}.json',{eager:true,query:'?raw',import:'default'})
export const correctedStreetIds=applyDetours(corridors,streets,rows<Detour>(correctionFiles,'street detours'),parseProblems)

const landingIndex=new Map(corridors.map(c=>[c.id,c]))
export type StreetLanding={x:number,z:number,a:number}
export function streetLanding(id:string):StreetLanding{
 const row=landingIndex.get(id)
 if(!row)throw new Error(`unknown v0.5 street corridor id: ${id}`)
 return {x:row.entry[0],z:row.entry[1],a:row.heading}
}

const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)
const point=(p:unknown):p is Pair=>Array.isArray(p)&&p.length===2&&p.every(finite)
export const requiredSecondRoundTowns={
 fz:['丰泽街道','泉秀街道','东湖街道','北峰街道','华大街道','城东街道','临海街道'],
 lc:['开元街道','鲤中街道','海滨街道','江南街道','浮桥街道','金龙街道','常泰街道'],
 jn:['青阳街道','西园街道','罗山街道','新塘街道','灵源街道','池店镇','西滨镇','紫帽镇'],
 js:['磁灶镇','内坑镇','东石镇','永和镇','英林镇','龙湖镇']
} as const
export type StreetAudit={ok:boolean,errors:string[],warnings:string[],corridors:number,buildings:number,evidence:number,roads:number,footprints:number,observedBuildings:number,footprintBuildings:number,inferredBuildings:number}
export function auditStreets():StreetAudit{
 const errors=[...parseProblems],warnings:string[]=[],corridorIds=new Set<string>(),buildingIds=new Set<string>(),evidenceIds=new Set(evidence.map(e=>e.id))
 const evidenceById=new Map(evidence.map(row=>[row.id,row]))
 const roadIds=new Set(streets.map(s=>s.roadId)),footprintIds=new Set(footprints.map(f=>f.buildingId))
 const townKey=(row:{district:string,town:string})=>row.district+'/'+row.town
 const validTowns=new Set(newTowns.map(townKey)),newRoads=new Map(streets.filter(r=>r.roadId.startsWith('q5-')).map(r=>[r.roadId,r]))
 const additions=new Map<string,number>()
 const townsByGroup=new Map<string,Set<string>>()
 for(const group of ['fz','lc','jn','js'])if(!streetFilePresence.corridors.some(path=>path.includes(`/${group}/corridors.json`)))warnings.push(`missing v0.5/expansion/${group}/corridors.json`)
 if(!streetFilePresence.streets.length)warnings.push('missing v0.5/expansion/geo/streets.json')
 if(!streetFilePresence.footprints.length)warnings.push('missing v0.5/expansion/geo/footprints.json')
 if(!streetFilePresence.evidence.length)warnings.push('missing second-round evidence.json files')
 for(const row of evidence){
  if(!row.town||!row.street||!row.platform||!row.title||!row.url||!['frame','preview'].includes(row.kind))warnings.push(`evidence ${row.id} has incomplete source metadata`)
 }
 let buildingCount=0,observedBuildings=0,footprintBuildings=0,inferredBuildings=0
 for(const c of corridors){
  const group=String(c.id??'').split('-',1)[0]
  const groupTowns=townsByGroup.get(group)??new Set<string>();if(typeof c.town==='string')groupTowns.add(c.town);townsByGroup.set(group,groupTowns)
  if(typeof c.id!=='string'||!/^(?:(?:fz|lc|jn|js)-r2-[a-z0-9][a-z0-9-]*|q5-[a-zA-Z0-9][a-zA-Z0-9_:.-]*)$/.test(c.id))errors.push(`invalid second-round corridor id ${String(c.id)}`)
  if(group==='q5'){
   const key=townKey(c),road=newRoads.get(c.roadId)
   additions.set(key,(additions.get(key)??0)+1)
   if(validTowns.size&&!validTowns.has(key))errors.push(c.id+' has unregistered town '+key)
   if(!road||road.town!==c.town||road.district!==c.district||road.points.length!==c.points.length||
    road.points.some(([x,z],i)=>x!==c.points[i][0]||z!==c.points[i][1]))errors.push(c.id+' has no matching survey trace')
  }
  if(corridorIds.has(c.id))errors.push(`duplicate corridor id ${c.id}`);corridorIds.add(c.id)
  if(!['fz','lc','jn','js','q5'].includes(group))errors.push(`${c.id} uses an unknown group prefix`)
  if(typeof c.district!=='string'||!c.district.trim()||typeof c.town!=='string'||!c.town.trim()||typeof c.name!=='string'||!c.name.trim())errors.push(`${c.id} needs district, town and a readable street name`)
  if(typeof c.roadId!=='string'||!c.roadId.trim())errors.push(`${c.id} needs a traceable roadId`)
  if(streets.length&&!roadIds.has(c.roadId))errors.push(`${c.id} references missing geo roadId ${c.roadId}`)
  if(!Array.isArray(c.points)||c.points.length<2||!c.points.every(point))errors.push(`${c.id} needs a finite polyline with two or more points`)
  if(!finite(c.width)||c.width<1.2||c.width>60)errors.push(`${c.id} width must be between 1.2 and 60 metres`)
  if(!point(c.entry)||!finite(c.heading)||typeof c.summary!=='string'||!c.summary.trim())errors.push(`${c.id} needs an entry, heading and summary`)
  if(!Array.isArray(c.sourceIds)||c.sourceIds.length===0)warnings.push(`${c.id} has no segment-level video evidence yet`)
  else for(const sourceId of c.sourceIds)if(!evidenceIds.has(sourceId))warnings.push(`${c.id} references missing evidence ${sourceId}`)
  if(!Array.isArray(c.buildings)){errors.push(`${c.id} buildings must be an array`);continue}
  for(const b of c.buildings){
   buildingCount++
   if(typeof b.id!=='string'||!b.id.trim())errors.push(`${c.id} contains a building without a global id`)
   else if(buildingIds.has(b.id))errors.push(`duplicate global street building id ${b.id}`)
   else buildingIds.add(b.id)
   for(const key of ['x','z','w','d','yaw','h','floors','bays'])if(!finite(b[key]))errors.push(`${c.id}/${b.id} needs finite ${key}`)
   if(!(b.w>1&&b.w<=1000&&b.d>1&&b.d<=1000&&b.h>1&&b.h<=500&&b.floors>=1&&b.floors<=100&&b.bays>=1&&b.bays<=120))errors.push(`${c.id}/${b.id} has implausible dimensions, floors or bays`)
   if(typeof b.kind!=='string'||!b.kind.trim()||!/^#[0-9a-f]{6}$/i.test(b.wall)||!/^#[0-9a-f]{6}$/i.test(b.roof))errors.push(`${c.id}/${b.id} needs kind and #rrggbb wall/roof colors`)
   if(!['flat','pitched','minnan'].includes(b.roofType))errors.push(`${c.id}/${b.id} has invalid roofType`)
   if(!['observed','footprint','inferred'].includes(b.basis))errors.push(`${c.id}/${b.id} has invalid evidence basis`)
   if(typeof b.style!=='string'||!b.style.trim())errors.push(`${c.id}/${b.id} needs a style note`)
   if(!Array.isArray(b.sourceIds)||b.sourceIds.length===0)warnings.push(`${c.id}/${b.id} has no building-level video evidence yet`)
   else for(const sourceId of b.sourceIds)if(!evidenceIds.has(sourceId))warnings.push(`${c.id}/${b.id} references missing evidence ${sourceId}`)
   const observedSources=Array.isArray(b.sourceIds)?b.sourceIds.map(id=>evidenceById.get(id)).filter((row):row is StreetEvidence=>!!row):[]
   const locatedFrame=observedSources.some(row=>row.kind==='frame'&&row.town===c.town&&row.locate!==undefined&&row.locate!==null&&(typeof row.locate!=='string'||row.locate.trim().length>0))
   if(b.basis==='observed'&&!locatedFrame)errors.push(`${c.id}/${b.id} is observed but has no valid located full-frame evidence for ${c.town}`)
   if(b.footprintId&&footprints.length&&!footprintIds.has(b.footprintId))errors.push(`${c.id}/${b.id} references missing footprint ${b.footprintId}`)
   if(b.basis==='observed')observedBuildings++
   else if(b.basis==='footprint')footprintBuildings++
   else if(b.basis==='inferred')inferredBuildings++
  }
 }
 for(const [group,required] of Object.entries(requiredSecondRoundTowns)){
  const available=townsByGroup.get(group)??new Set<string>()
  for(const town of required)if(!available.has(town))warnings.push(`${group} has no second-round corridor for ${town}`)
 }
 if(additions.size){
  if(validTowns.size!==72)errors.push('region5 requires 72 registered towns')
  for(const t of validTowns)if((additions.get(t)??0)<2)errors.push(t+' needs multiple street traces')
 }
 const uniqueRoadIds=new Set<string>()
 for(const road of streets){
  if(typeof road.roadId!=='string'||!road.roadId.trim()||uniqueRoadIds.has(road.roadId))errors.push(`geo street has an invalid or duplicate roadId ${String(road.roadId)}`)
  uniqueRoadIds.add(road.roadId)
  if(typeof road.town!=='string'||!road.town.trim()||!finite(road.width)||road.width<1.2||road.width>80||!Array.isArray(road.points)||road.points.length<2||!road.points.every(point))errors.push(`geo street ${String(road.roadId)} has invalid town, width or geometry`)
 }
 const seenFootprints=new Set<string>()
 for(const f of footprints){
  if(!f.buildingId||seenFootprints.has(f.buildingId))errors.push(`invalid or duplicate geo footprint id ${String(f.buildingId)}`)
  seenFootprints.add(f.buildingId)
  if(!finite(f.x)||!finite(f.z)||!finite(f.w)||!finite(f.d)||!finite(f.yaw)||!finite(f.h)||!Array.isArray(f.ring)||f.ring.length<4||!f.ring.every(point))errors.push(`geo footprint ${String(f.buildingId)} has invalid geometry`)
 }
 return {ok:errors.length===0,errors,warnings,corridors:corridors.length,buildings:buildingCount,evidence:evidence.length,roads:streets.length,footprints:footprints.length,observedBuildings,footprintBuildings,inferredBuildings}
}
