import {relief} from './terrain/height'
import {footageCorrections,footageInfo,footageFieldState,footageStreets,footageBuildings,footageFrames,footageVideos,footageForBuilding,footageForStreet,footageFrame,footageProblems} from '../expansion/footage'
import type {Pair} from './geometry'
import {inferredCrossings,surveyedWaterCuts} from '../expansion/world/crossings'

export type StreetBuilding={
 id:string,x:number,z:number,w:number,d:number,yaw:number,h:number,floors:number,kind:string,
 wall:string,roof:string,roofType:'flat'|'pitched'|'minnan',bays:number,style:string,
 basis:'observed'|'footprint'|'inferred',sourceIds:string[],footprintId?:string,door?:Pair,roadPoint?:Pair,doorPath?:Pair[]
}
export type StreetCorridor={
 id:string,district:string,town:string,name:string,roadId:string,points:Pair[],originalPoints?:Pair[],originalEntry?:Pair,originalHeading?:number,detourReason?:string,width:number,
 entry:Pair,heading:number,townBasis?:string,originRoadId?:string,wayId?:number|string,highway?:string,summary:string,sourceIds:string[],buildings:StreetBuilding[]
}
export type StreetEvidence={
 id:string,town:string,street:string,platform:string,title:string,url:string,time:string,
 kind:'frame'|'preview',note:string,params:unknown,locate:unknown,confidence:number|string,buildingIds?:string[]
}
type StreetModule={newTowns?:TownInfo[],corridors?:StreetCorridor[],evidence?:StreetEvidence[],parseProblems?:string[],streetLanding?:(id:string)=>{x:number,z:number,a:number}|undefined}

const worldModules=Object.values(import.meta.glob('../expansion/world/streets.ts',{eager:true})) as StreetModule[]
const streetModule=worldModules[0]
const rawCorridorFiles=import.meta.glob('../expansion/{fz,lc,jn,js}/corridors.json',{eager:true,query:'?raw',import:'default'}) as Record<string,string>
const rawEvidenceFiles=import.meta.glob('../expansion/{fz,lc,jn,js,media,broadcast}/evidence.json',{eager:true,query:'?raw',import:'default'}) as Record<string,string>

export const streetDataProblems:string[]=[...(streetModule?.parseProblems??[])]
function readArrays<T>(files:Record<string,string>,label:string):T[]{
 const result:T[]=[]
 for(const [path,raw] of Object.entries(files)){
  try{
   const parsed=JSON.parse(raw) as unknown
   if(!Array.isArray(parsed))throw new Error('expected a top-level array')
   result.push(...parsed as T[])
  }catch(error){streetDataProblems.push(`${label} ${path}: ${String(error)}`)}
 }
 return result
}
const fileCorridors=readArrays<StreetCorridor>(rawCorridorFiles,'corridors')
// The world module owns runtime detours. Keep the untouched survey separately
// so QA never needs to reconstruct an original line from the corrected one.
const surveyById=new Map(fileCorridors.map(s=>[s.id,s]))
const fileEvidence=readArrays<StreetEvidence>(rawEvidenceFiles,'evidence')
const candidateCorridors=Array.isArray(streetModule?.corridors)&&streetModule.corridors.length?streetModule.corridors:fileCorridors
const candidateEvidence=Array.isArray(streetModule?.evidence)&&streetModule.evidence.length?streetModule.evidence:fileEvidence
const corridorById=new Map<string,StreetCorridor>()
for(const corridor of candidateCorridors){
 if(!corridor||typeof corridor.id!=='string'||!corridor.id){streetDataProblems.push('街段缺少唯一字符串 id');continue}
 if(corridorById.has(corridor.id)){streetDataProblems.push(`街段 id 重复 ${corridor.id}`);continue}
 corridorById.set(corridor.id,corridor)
}
export const corridors=[...corridorById.values()]
const evidenceById=new Map<string,StreetEvidence>()
const referencedEvidenceIds=new Set<string>()
for(const corridor of corridors){
 for(const id of corridor.sourceIds??[])referencedEvidenceIds.add(id)
 for(const building of corridor.buildings??[])for(const id of building.sourceIds??[])referencedEvidenceIds.add(id)
}
const evidenceByFrame=new Map<string,StreetEvidence>()
const canonicalEvidenceKey=(item:StreetEvidence)=>{
 let url=item.url??''
 try{const parsed=new URL(url);parsed.hash='';url=parsed.toString().replace(/\/$/,'').toLowerCase()}catch{url=String(url).trim().replace(/#.*$/,'').replace(/\/$/,'').toLowerCase()}
 const parts=String(item.time??'').trim().split(':').map(Number)
 const seconds=parts.length&&parts.every(Number.isFinite)?parts.reduce((total,part)=>total*60+part,0).toFixed(3):String(item.time??'').trim()
 return url?`${url}|${seconds}|${item.kind}`:`id:${item.id}`
}
const evidenceScore=(item:StreetEvidence)=>(referencedEvidenceIds.has(item.id)?100:0)+((item.buildingIds?.length??0)?10:0)+(item.locate?1:0)
const footageByFrame=new Map<string,typeof footageStreets>()
for(const street of footageStreets){
 if(!corridorById.has(street.streetId))footageProblems.push('实拍帧引用了不存在的街段 '+street.streetId)
 for(const id of street.frameIds){
  const rows=footageByFrame.get(id)??[]
  rows.push(street);footageByFrame.set(id,rows)
 }
}
const additions:StreetEvidence[]=footageFrames.map(frame=>{
 const {id,time,kind,note,video:{platform,title,url,town,street}}=frame
 const affiliations=footageByFrame.get(id)??[]
 const entry=corridorById.get(affiliations[0]?.streetId)
 const models=affiliations.flatMap(r=>r.buildings).filter(b=>b.frameIds.includes(id))
 return {id,time,kind,note,platform,title,url,town:entry?.town??town??'',street:entry?.name??street??'待定位',
  buildingIds:models.map(b=>b.buildingId),locate:[...new Set(affiliations.flatMap(r=>r.anchors))].join('、'),
  params:models.map(b=>b.buildingId+' · '+Object.entries(b.params).filter(([,p])=>p.frameIds.includes(id)).map(([key,p])=>key+' '+p.value).join('，')).join(' / '),
  confidence:models.length?'建筑已定位，参数分项注明依据':entry?'仅核对街段':'仅查阅原片，尚未绑定实机位置'}
})
for(const item of [...candidateEvidence,...additions]){
 if(!item||typeof item.id!=='string'||!item.id){streetDataProblems.push('影像证据缺少唯一字符串 id');continue}
 if(evidenceById.has(item.id))continue
 const key=canonicalEvidenceKey(item),existing=evidenceByFrame.get(key)
 if(!existing){evidenceByFrame.set(key,item);evidenceById.set(item.id,item);continue}
 const winner=evidenceScore(item)>evidenceScore(existing)?item:existing
 for(const [id,value] of evidenceById)if(value===existing)evidenceById.set(id,winner)
 evidenceByFrame.set(key,winner);evidenceById.set(item.id,winner)
}
export const streetEvidence=[...new Set(evidenceById.values())]
export const streetIds=corridors.map(corridor=>corridor.id)

type TownInfo={district:string,town:string,stage:number}
type TownEntry=TownInfo&{streetIds:string[],buildings:number,estimated:boolean}
const townKey=(row:Pick<TownInfo,'district'|'town'>)=>row.district+'/'+row.town
const registered=new Map((streetModule?.newTowns??[]).map(row=>[townKey(row),row.stage]))
const towns=new Map<string,TownEntry>()
for(const c of corridors){
 const key=townKey(c),added=c.id.startsWith('q5-')
 const stage=added?registered.get(key)??-1:0
 if(added){
  // The world module already parsed the large increment. Preserve the survey
  // coordinates for new streets without loading another copy of all models.
  surveyById.set(c.id,c.originalPoints?{...c,points:c.originalPoints,entry:c.originalEntry??c.entry,heading:c.originalHeading??c.heading}:c)
 }
 let item=towns.get(key)
 if(!item){
  item={district:c.district,town:c.town,stage,streetIds:[],buildings:0,estimated:false}
  towns.set(key,item)
  if(stage<0)streetDataProblems.push('镇街未登记 '+key)
 }
 if(c.townBasis==='place')item.estimated=true
 item.streetIds.push(c.id)
 item.buildings+=c.buildings?.length??0
}
export const townDirectory=[...towns.values()].sort((a,b)=>a.stage-b.stage||townKey(a).localeCompare(townKey(b),'zh-CN'))
export const townCoverage=[0,1,2,3].map(stage=>{
 const entries=townDirectory.filter(row=>row.stage===stage)
 return {stage,expected:[28,8,19,45][stage],towns:entries.length,streets:entries.reduce((n,row)=>n+row.streetIds.length,0),buildings:entries.reduce((n,row)=>n+row.buildings,0)}
})
// A street is indexed by the cells crossed by each line segment. Long
// outlying roads must not force the HUD to scan the entire province.
const grid=new Map<number,Set<StreetCorridor>>(),cell=320
const gridKey=(u:number,v:number)=>u*65536+v
for(const c of corridors){
 for(let i=1;i<c.points.length;i++){
  const [x,z]=c.points[i-1],[u,v]=c.points[i]
  for(let a=Math.floor(Math.min(x,u)/cell);a<=Math.floor(Math.max(x,u)/cell);a++)
   for(let b=Math.floor(Math.min(z,v)/cell);b<=Math.floor(Math.max(z,v)/cell);b++){
    const key=gridKey(a,b)
    let group=grid.get(key)
    if(!group)grid.set(key,group=new Set())
    group.add(c)
   }
 }
}
export function streetDistanceAt(c:StreetCorridor,x:number,z:number){
 let best=Infinity
 for(let i=1;i<c.points.length;i++){
  const [a,b]=c.points[i-1],[u,v]=c.points[i],dx=u-a,dz=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  best=Math.min(best,(x-a-t*dx)**2+(z-b-t*dz)**2)
 }
 return Math.sqrt(best)
}
export function closestStreet(x:number,z:number,limit=320){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>1e7||Math.abs(z)>1e7)return
 let street:StreetCorridor|undefined,distance=limit
 const seen=new Set<StreetCorridor>()
 for(let u=Math.floor((x-limit)/cell);u<=Math.floor((x+limit)/cell);u++)
  for(let v=Math.floor((z-limit)/cell);v<=Math.floor((z+limit)/cell);v++){
   const group=grid.get(gridKey(u,v))
   if(group)for(const c of group){
    if(seen.has(c))continue
    seen.add(c)
    const d=streetDistanceAt(c,x,z)
    if(d<distance){street=c;distance=d}
   }
  }
 if(street)return {street,distance}
}
let modelIndex:Map<string,{streetId:string,building:StreetBuilding}>|undefined
function model(id:string){
 if(!modelIndex){
  modelIndex=new Map()
  for(const c of corridors)for(const building of c.buildings??[])modelIndex.set(building.id,{streetId:c.id,building})
 }
 return modelIndex.get(id)
}

export function streetLanding(id:string):{x:number,z:number,a:number}|undefined{
 let fromWorld:{x:number,z:number,a:number}|undefined
 try{fromWorld=streetModule?.streetLanding?.(id)}catch{}
 if(fromWorld&&Number.isFinite(fromWorld.x)&&Number.isFinite(fromWorld.z)&&Number.isFinite(fromWorld.a))return fromWorld
 const corridor=corridorById.get(id)
 if(!corridor||!Array.isArray(corridor.entry)||corridor.entry.length!==2||!Number.isFinite(corridor.heading))return undefined
 return {x:corridor.entry[0],z:corridor.entry[1],a:corridor.heading}
}

export function streetById(id:string){return corridorById.get(id)}
export function evidenceByIdForStreet(id:string){
 const corridor=corridorById.get(id)
 if(!corridor)return []
 const sourceIds=new Set([...(corridor.sourceIds??[]),...footageForStreet(id)?.frameIds??[]])
 for(const building of corridor.buildings??[])for(const sourceId of building.sourceIds??[])sourceIds.add(sourceId)
 return [...new Set([...sourceIds].map(sourceId=>evidenceById.get(sourceId)).filter((item):item is StreetEvidence=>!!item))]
}

export type BuildingLink={id:string,path:Pair[],roadId:string,streetId?:string,sceneRoadId?:string,inferred?:boolean,source?:string}
export type SceneGeometry={
 buildings:{id:string,ring:Pair[]}[]
 roads:{id:string,points:Pair[],width:number,kind?:string,heights?:number[]}[]
}
type Detour={id:string,points:Pair[],entry?:Pair,reason:string}
const alignmentFiles=import.meta.glob<string>('../expansion/world/{buildingLinks,sceneGeometry,siteDetours,waterDetours,cornerDetours,waterCuts}.json',{eager:true,query:'?raw',import:'default'})
function alignment<T>(name:string,empty:T):T{
 const raw=alignmentFiles['../expansion/world/'+name+'.json']
 return raw===undefined?empty:JSON.parse(raw)
}
const extraLinkFiles=import.meta.glob<string>('./sceneLinks5.json',{eager:true,query:'?raw',import:'default'})
const oldLinks=alignment<BuildingLink[]>('buildingLinks',[])
const campus=relief?.campus
if(campus){
 const gate=oldLinks.find(q=>q.id===campus.id)
 if(gate&&sameLine(gate.path,campus.path.slice(1))){
  gate.path=campus.path
  gate.inferred=true
  gate.source='据 OSM '+campus.source+' 建筑外轮廓，将原道路接点经庭院连到墙前。入口为游戏推定。'
 }
}
export const buildingLinks=oldLinks.concat(readArrays<BuildingLink>(extraLinkFiles,'sceneLinks5'))
const courtyardLinks=buildingLinks.slice(oldLinks.length).filter(row=>row.id==='base-lot:1542'||row.id==='base-lot:1543')
const byBuilding=new Map<string,BuildingLink>()
for(const link of buildingLinks){
 if(byBuilding.has(link.id))streetDataProblems.push('楼前接路线编号重复 '+link.id)
 else byBuilding.set(link.id,link)
}
export function buildingLink(id:string){return byBuilding.get(id)}
let geometry:SceneGeometry|undefined
export function sceneGeometry(){
 if(!geometry){
  geometry=alignment<SceneGeometry>('sceneGeometry',{buildings:[],roads:[]})
  if(campus){
   const building=geometry.buildings.find(b=>b.id===campus.id)
   if(building&&sameLine(building.ring,campus.former))building.ring=campus.ring
  }
 }
 return geometry
}
// Single-item QA lookups are frequent during a full town audit. Do not
// rescan all footprints or road fragments for every clicked building.
function indexParts<T extends {id:string}>(items:T[]){
 const index=new Map<string,T[]>()
 for(const part of items){
  const list=index.get(part.id)
  if(list)list.push(part)
  else index.set(part.id,[part])
 }
 return index
}
let sceneBuildings:Map<string,SceneGeometry['buildings']>|undefined
let sceneRoads:Map<string,SceneGeometry['roads']>|undefined
const buildingsFor=(id:string)=>(sceneBuildings??=indexParts(sceneGeometry().buildings)).get(id)??[]
const roadsFor=(id:string)=>(sceneRoads??=indexParts(sceneGeometry().roads)).get(id)??[]
const adjustments=new Map<string,Detour&{source:string}>()
for(const name of ['siteDetours','waterDetours','cornerDetours']){
 for(const change of alignment<Detour[]>(name,[])){
  if(adjustments.has(change.id))streetDataProblems.push('街段纠偏编号重复 '+change.id)
  if(!corridorById.has(change.id))streetDataProblems.push('纠偏未找到街段 '+change.id)
  adjustments.set(change.id,{...change,source:name+'.json'})
 }
}
function sameLine(a:Pair[],b:Pair[]){
 return a.length===b.length&&a.every(([x,z],i)=>x===b[i][0]&&z===b[i][1])
}
export function streetChange(id:string){
 const original=surveyById.get(id),current=corridorById.get(id),adjustment=adjustments.get(id)
 if(!original||!current)return undefined
 const changed=!sameLine(original.points,current.points)||!sameLine([original.entry],[current.entry])
 return {id,roadId:current.roadId,changed,source:adjustment?.source,reason:current.detourReason??adjustment?.reason,
  originalPoints:original.points,points:current.points,originalEntry:original.entry,entry:current.entry,
  originalHeading:original.heading,heading:current.heading}
}
export function streetChanges(){
 return streetIds.map(streetChange).filter(row=>row&&(row.changed||adjustments.has(row.id)))
}
// Only detached data crosses the browser QA boundary. Heavy geometry is parsed
// on demand and can also be queried one building or road at a time.
export const alignmentQA={
 get townDirectory(){return structuredClone(townDirectory)},
 get townCoverage(){return structuredClone(townCoverage)},
 getTown:(district:string,town:string)=>structuredClone(towns.get(district+'/'+town)),
 getStreetModel:(id:string)=>structuredClone(model(id)),
 nearestStreet:(x:number,z:number)=>{
  const hit=closestStreet(x,z)
  if(!hit)return
  const {id,district,town,name}=hit.street
  return {id,district,town,name,distance:hit.distance}
 },
 get waterCrossings(){return structuredClone(inferredCrossings)},
 getWaterCrossing:(id:string|number)=>structuredClone(typeof id==='number'?inferredCrossings[id]:inferredCrossings.find(c=>c.id===id)),
 getWaterCrossings:(key?:string)=>structuredClone(key===undefined?inferredCrossings:inferredCrossings.filter(c=>c.id===key||c.roadId===key||c.streets.includes(key))),
 get waterCuts5(){return structuredClone(surveyedWaterCuts)},
 get waterCuts(){return alignment('waterCuts',[])},
 getOriginalStreet:(id:string)=>structuredClone(surveyById.get(id)),
 streetDeclaredLanding:(id:string)=>{
  const row=surveyById.get(id)
  return row?{x:row.entry[0],z:row.entry[1],a:row.heading}:undefined
 },
 getStreetChange:(id:string)=>structuredClone(streetChange(id)),
 getBuildingLink:(id:string)=>structuredClone(buildingLink(id)),
 getSceneBuilding:(id:string)=>structuredClone(buildingsFor(id)[0]),
 getSceneBuildings:(id:string)=>structuredClone(buildingsFor(id)),
 getSceneRoads:(id:string)=>structuredClone(roadsFor(id)),
 get streetChanges(){return structuredClone(streetChanges())},
 get buildingLinks(){return structuredClone(buildingLinks)},
 get footage(){return structuredClone({videos:footageVideos,frames:footageFrames,streets:footageStreets,buildings:footageBuildings,problems:footageProblems})},
 footageForBuilding:(id:string)=>structuredClone(footageForBuilding(id)),
 footageForStreet:(id:string)=>structuredClone(footageForStreet(id)),
 get footageCorrections(){return footageCorrections()},
 footageInfo,footageFieldState,
 footageFrame:(id:string)=>structuredClone(footageFrame(id)),
 get linkCounts(){return {legacy:oldLinks.length,added:buildingLinks.length-oldLinks.length,regional:buildingLinks.length-oldLinks.length-courtyardLinks.length,courtyard:courtyardLinks.length,total:buildingLinks.length}},
 get courtyardLinks(){return structuredClone(courtyardLinks)},
 get sceneGeometry(){return structuredClone(sceneGeometry())},
 get alignmentFiles(){return [...[...Object.keys(alignmentFiles),...Object.keys(extraLinkFiles)].map(path=>path.split('/').at(-1)),'waterCrossings.json','waterCuts5.json']},
 get alignmentProblems(){return [...streetDataProblems]}
}
