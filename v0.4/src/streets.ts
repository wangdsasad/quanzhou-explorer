import type {Pair} from './geometry'
import {inferredCrossings} from '../expansion/world/crossings'

export type StreetBuilding={
 id:string,x:number,z:number,w:number,d:number,yaw:number,h:number,floors:number,kind:string,
 wall:string,roof:string,roofType:'flat'|'pitched'|'minnan',bays:number,style:string,
 basis:'observed'|'footprint'|'inferred',sourceIds:string[],footprintId?:string
}
export type StreetCorridor={
 id:string,district:string,town:string,name:string,roadId:string,points:Pair[],originalPoints?:Pair[],originalEntry?:Pair,originalHeading?:number,detourReason?:string,width:number,
 entry:Pair,heading:number,summary:string,sourceIds:string[],buildings:StreetBuilding[]
}
export type StreetEvidence={
 id:string,town:string,street:string,platform:string,title:string,url:string,time:string,
 kind:'frame'|'preview',note:string,params:unknown,locate:unknown,confidence:number|string,buildingIds?:string[]
}
type StreetModule={corridors?:StreetCorridor[],evidence?:StreetEvidence[],parseProblems?:string[],streetLanding?:(id:string)=>{x:number,z:number,a:number}|undefined}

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
for(const item of candidateEvidence){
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
 const sourceIds=new Set(corridor.sourceIds??[])
 for(const building of corridor.buildings??[])for(const sourceId of building.sourceIds??[])sourceIds.add(sourceId)
 return [...new Set([...sourceIds].map(sourceId=>evidenceById.get(sourceId)).filter((item):item is StreetEvidence=>!!item))]
}

export type BuildingLink={id:string,path:Pair[],roadId:string}
export type SceneGeometry={
 buildings:{id:string,ring:Pair[]}[]
 roads:{id:string,points:Pair[],width:number}[]
}
type Detour={id:string,points:Pair[],entry?:Pair,reason:string}
const alignmentFiles=import.meta.glob<string>('../expansion/world/{buildingLinks,sceneGeometry,siteDetours,waterDetours,cornerDetours,waterCuts}.json',{eager:true,query:'?raw',import:'default'})
function alignment<T>(name:string,empty:T):T{
 const raw=alignmentFiles['../expansion/world/'+name+'.json']
 return raw===undefined?empty:JSON.parse(raw)
}
export const buildingLinks=alignment<BuildingLink[]>('buildingLinks',[])
const byBuilding=new Map<string,BuildingLink>()
for(const link of buildingLinks){
 if(byBuilding.has(link.id))streetDataProblems.push('楼前接路线编号重复 '+link.id)
 else byBuilding.set(link.id,link)
}
export function buildingLink(id:string){return byBuilding.get(id)}
let geometry:SceneGeometry|undefined
export function sceneGeometry(){
 return geometry??=alignment<SceneGeometry>('sceneGeometry',{buildings:[],roads:[]})
}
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
 get waterCrossings(){return structuredClone(inferredCrossings)},
 getWaterCrossing:(id:string|number)=>structuredClone(typeof id==='number'?inferredCrossings[id]:inferredCrossings.find(c=>c.id===id)),
 getWaterCrossings:(key?:string)=>structuredClone(key===undefined?inferredCrossings:inferredCrossings.filter(c=>c.id===key||c.roadId===key||c.streets.includes(key))),
 get waterCuts(){return alignment('waterCuts',[])},
 getOriginalStreet:(id:string)=>structuredClone(surveyById.get(id)),
 streetDeclaredLanding:(id:string)=>{
  const row=surveyById.get(id)
  return row?{x:row.entry[0],z:row.entry[1],a:row.heading}:undefined
 },
 getStreetChange:(id:string)=>structuredClone(streetChange(id)),
 getBuildingLink:(id:string)=>structuredClone(buildingLink(id)),
 getSceneBuilding:(id:string)=>structuredClone(sceneGeometry().buildings.find(b=>b.id===id)),
 getSceneBuildings:(id:string)=>structuredClone(sceneGeometry().buildings.filter(b=>b.id===id)),
 getSceneRoads:(id:string)=>structuredClone(sceneGeometry().roads.filter(r=>r.id===id)),
 get streetChanges(){return structuredClone(streetChanges())},
 get buildingLinks(){return structuredClone(buildingLinks)},
 get sceneGeometry(){return structuredClone(sceneGeometry())},
 get alignmentFiles(){return [...Object.keys(alignmentFiles).map(path=>path.split('/').at(-1)),'waterCrossings.json']},
 get alignmentProblems(){return [...streetDataProblems]}
}
