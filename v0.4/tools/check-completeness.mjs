import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'

const auditSource=await readFile('expansion/world/audit.ts','utf8')
const auditJs=ts.transpile(auditSource,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext})
const audit=await import(`data:text/javascript;base64,${Buffer.from(auditJs).toString('base64')}`)
const groups={}
const parseProblems=[]
for(const group of Object.keys(audit.requiredTowns)){
 let places,source
 try{places=JSON.parse(await readFile(`expansion/${group}/places.json`,'utf8'))}
 catch(error){parseProblems.push(`expansion/${group}/places.json: ${String(error)}`)}
 try{source=await readFile(`expansion/${group}/models.ts`,'utf8')}
 catch{}
 groups[group]={
  places,
  hasBuild:/export\s+(?:function|const)\s+build\b/.test(source??''),
  hasBlocked:/export\s+(?:function|const)\s+blocked\b/.test(source??''),
  hasSurface:/export\s+(?:function|const)\s+surface\b/.test(source??'')
 }
}
let base,basePresent=true
try{base=JSON.parse(await readFile('expansion/geo/base.json','utf8'))}
catch(error){basePresent=false;parseProblems.push(`expansion/geo/base.json: ${String(error)}`)}
const report=audit.auditWorld({basePresent,base,groups,parseProblems})
console.log(`World completeness · ${report.placeCount} places · ${report.townCount}/${Object.values(audit.requiredTowns).flat().length} towns`)
if(report.placeCount<43){console.error(`- expected at least 43 places including the Xunpu pier update, found ${report.placeCount}`);process.exitCode=1}
for(const [group,stats] of Object.entries(report.groups))console.log(`${group} · ${stats.places} places · ${stats.towns} towns · missing ${stats.missing.length}`)
if(!report.ok){for(const error of report.errors)console.error(`- ${error}`);process.exitCode=1}
else assert.equal(report.townCount,Object.values(audit.requiredTowns).flat().length)

const requiredSecondRoundTowns={
 fz:['丰泽街道','泉秀街道','东湖街道','北峰街道','华大街道','城东街道','临海街道'],
 lc:['开元街道','鲤中街道','海滨街道','江南街道','浮桥街道','金龙街道','常泰街道'],
 jn:['青阳街道','西园街道','罗山街道','新塘街道','灵源街道','池店镇','西滨镇','紫帽镇'],
 js:['磁灶镇','内坑镇','东石镇','永和镇','英林镇','龙湖镇']
}
const readArray=async path=>{
 try{const value=JSON.parse(await readFile(path,'utf8'));if(!Array.isArray(value))throw new Error('top level must be an array');return value}
 catch(error){console.error(`- ${path}: ${String(error)}`);process.exitCode=1;return []}
}
const secondCorridors=[],secondEvidence=[]
for(const group of ['fz','lc','jn','js']){
 secondCorridors.push(...await readArray(`expansion/${group}/corridors.json`))
 secondEvidence.push(...await readArray(`expansion/${group}/evidence.json`))
}
for(const group of ['media','broadcast'])secondEvidence.push(...await readArray(`expansion/${group}/evidence.json`))
let roadIds=new Set(),footprintIds=new Set()
try{roadIds=new Set((await readArray('expansion/geo/streets.json')).map(row=>row.roadId))}catch{}
try{footprintIds=new Set((await readArray('expansion/geo/footprints.json')).map(row=>row.buildingId))}catch{}
const corridorIds=new Set(),buildingIds=new Set(),evidenceIds=new Map(),townsByGroup=new Map(),corridorErrors=[]
const evidenceFrames=new Map()
const withdrawnEvidenceId='media-lizhong-tumen-guanyue-cctv-0001'
for(const evidence of secondEvidence){
 if(evidence?.id===withdrawnEvidenceId)corridorErrors.push(`withdrawn evidence ${withdrawnEvidenceId} still appears in source data`)
 if(!evidence?.id)corridorErrors.push('a second-round evidence row has no id')
 else if(evidenceIds.has(evidence.id)&&JSON.stringify(evidenceIds.get(evidence.id))!==JSON.stringify(evidence))corridorErrors.push(`conflicting evidence id ${evidence.id}`)
 else evidenceIds.set(evidence.id,evidence)
 if(evidence?.url){
  let canonicalUrl=String(evidence.url).trim()
  try{const url=new URL(canonicalUrl);url.hash='';canonicalUrl=url.toString().replace(/\/$/,'').toLowerCase()}catch{canonicalUrl=canonicalUrl.replace(/#.*$/,'').toLowerCase()}
  const key=[canonicalUrl,String(evidence.time??'').trim(),String(evidence.kind??'').trim()].join('|'),previous=evidenceFrames.get(key)
  if(previous&&previous!==evidence.id)corridorErrors.push(`duplicate footage evidence ${previous} and ${evidence.id} point to the same URL, time and kind`)
  else evidenceFrames.set(key,evidence.id)
 }
}
for(const corridor of secondCorridors){
 const group=String(corridor?.id??'').split('-',1)[0]
 if(!/^([a-z]{2})-r2-[a-z0-9][a-z0-9-]*$/.test(corridor?.id??''))corridorErrors.push(`invalid corridor id ${String(corridor?.id)}`)
 if(corridorIds.has(corridor.id))corridorErrors.push(`duplicate corridor id ${corridor.id}`);corridorIds.add(corridor.id)
 const towns=townsByGroup.get(group)??new Set();towns.add(corridor.town);townsByGroup.set(group,towns)
 if(!corridor.district||!corridor.town||!corridor.name||!corridor.roadId)corridorErrors.push(`${corridor.id} needs district, town, street name and roadId`)
 if(roadIds.size&&!roadIds.has(corridor.roadId))corridorErrors.push(`${corridor.id} references missing geo road ${corridor.roadId}`)
 if(!Array.isArray(corridor.points)||corridor.points.length<2||corridor.points.some(point=>!Array.isArray(point)||point.length!==2||point.some(value=>!Number.isFinite(value))))corridorErrors.push(`${corridor.id} has invalid path geometry`)
 if(!Array.isArray(corridor.sourceIds))corridorErrors.push(`${corridor.id} needs a sourceIds array`)
 else for(const id of corridor.sourceIds)if(!evidenceIds.has(id))corridorErrors.push(`${corridor.id} references missing evidence ${id}`)
 if(!Array.isArray(corridor.buildings))corridorErrors.push(`${corridor.id} has no building array`)
 for(const building of corridor.buildings??[]){
  if(buildingIds.has(building.id))corridorErrors.push(`duplicate building id ${building.id}`);buildingIds.add(building.id)
  for(const key of ['x','z','w','d','yaw','h','floors','bays'])if(!Number.isFinite(building[key]))corridorErrors.push(`${corridor.id}/${building.id} needs finite ${key}`)
  if(!['observed','footprint','inferred'].includes(building.basis))corridorErrors.push(`${corridor.id}/${building.id} has invalid basis ${building.basis}`)
  if(building.basis==='footprint'&&building.footprintId&&footprintIds.size&&!footprintIds.has(building.footprintId))corridorErrors.push(`${corridor.id}/${building.id} references missing footprint ${building.footprintId}`)
  if(!Array.isArray(building.sourceIds))corridorErrors.push(`${corridor.id}/${building.id} needs a sourceIds array`)
  else for(const id of building.sourceIds)if(!evidenceIds.has(id))corridorErrors.push(`${corridor.id}/${building.id} references missing evidence ${id}`)
  if(building.basis==='observed'){
   const sources=Array.isArray(building.sourceIds)?building.sourceIds:[]
   if(!sources.some(id=>evidenceIds.get(id)?.kind==='frame'&&evidenceIds.get(id)?.locate))corridorErrors.push(`${corridor.id}/${building.id} is marked observed without located frame evidence`)
  }
 }
}
const missingTowns=[]
for(const [group,towns] of Object.entries(requiredSecondRoundTowns))for(const town of towns)if(!townsByGroup.get(group)?.has(town))missingTowns.push(`${group} · ${town}`)
const coveredTownCount=[...townsByGroup.values()].reduce((count,towns)=>count+towns.size,0)
console.log(`Second round · ${corridorIds.size} street segments · ${buildingIds.size} buildings · ${evidenceIds.size} evidence records · ${coveredTownCount}/28 towns`)
const categoryOf=error=>{
 if(error.includes('withdrawn evidence'))return 'withdrawn misidentified footage'
 if(error.includes('references missing evidence'))return 'missing source evidence'
 if(error.includes('needs a sourceIds array'))return 'missing sourceIds array'
 if(error.includes('observed without located frame evidence'))return 'observed building lacks located frame'
 if(error.includes('duplicate building id'))return 'duplicate building id'
 if(error.includes('duplicate corridor id'))return 'duplicate corridor id'
 if(error.includes('duplicate footage evidence'))return 'duplicate footage frame'
 if(error.includes('invalid corridor id'))return 'invalid corridor id'
 if(error.includes('references missing geo road'))return 'unmatched geo road'
 if(error.includes('references missing footprint'))return 'unmatched footprint'
 if(error.includes('needs finite'))return 'non-finite building parameter'
 if(error.includes('invalid path geometry'))return 'invalid street geometry'
 if(error.includes('has no building array'))return 'missing building array'
 if(error.includes('needs district, town'))return 'missing corridor metadata'
 return 'other validation issue'
}
const errorGroups=new Map()
for(const error of corridorErrors){const category=categoryOf(error),group=errorGroups.get(category)??[];group.push(error);errorGroups.set(category,group)}
const validationReport={corridors:corridorIds.size,buildings:buildingIds.size,evidence:evidenceIds.size,coveredTowns:coveredTownCount,missingTowns,corridorErrors,errorsByCategory:Object.fromEntries([...errorGroups].map(([category,items])=>[category,items.length]))}
await (await import('node:fs/promises')).writeFile('tests/completeness-report.json',JSON.stringify(validationReport,null,2))
if(corridorErrors.length||missingTowns.length){
 for(const [category,items] of errorGroups){
  console.error(`- ${category}: ${items.length}`)
  for(const sample of items.slice(0,4))console.error(`  ${sample}`)
  if(items.length>4)console.error(`  … ${items.length-4} more details in tests/completeness-report.json`)
 }
 for(const town of missingTowns)console.error(`- missing corridor coverage ${town}`)
 process.exitCode=1
}
