import {auditFootage} from './check-footage.mjs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

const groups=['fz','lc','jn','js']
const evidenceGroups=[...groups,'media','broadcast']
const expectedTowns={
 fz:['丰泽街道','泉秀街道','东湖街道','北峰街道','华大街道','城东街道','临海街道'],
 lc:['开元街道','鲤中街道','海滨街道','江南街道','浮桥街道','金龙街道','常泰街道'],
 jn:['青阳街道','西园街道','罗山街道','新塘街道','灵源街道','池店镇','西滨镇','紫帽镇'],
 js:['磁灶镇','内坑镇','东石镇','永和镇','英林镇','龙湖镇']
}
const missingEvidenceFiles=[]
const corridors=[]
const evidence=[]
const readArray=async(path,{optional=false}={})=>{
 try{
  const rows=JSON.parse(await readFile(path,'utf8'))
  if(!Array.isArray(rows))throw new Error('top level must be an array')
  return rows
 }catch(error){
  if(!optional)missingEvidenceFiles.push(`${path}: ${String(error)}`)
  return []
 }
}
for(const group of groups){
 corridors.push(...await readArray(`expansion/${group}/corridors.json`))
 evidence.push(...await readArray(`expansion/${group}/evidence.json`))
}
for(const group of ['media','broadcast'])evidence.push(...await readArray(`expansion/${group}/evidence.json`))

const registered=await readArray('expansion/region5/towns.json')
const added=await readArray('expansion/region5/corridors.json')
for(const row of added)corridors.push(row)
const evidenceById=new Map()
for(const row of evidence)if(row&&typeof row.id==='string'&&!evidenceById.has(row.id))evidenceById.set(row.id,row)
const referencedEvidenceIds=new Set()
const townStats=new Map()
const ensureTown=(district,town)=>{
 const key=`${district} · ${town}`
 let stats=townStats.get(key)
 if(!stats){stats={district,town,corridors:0,corridorsWithEvidence:0,corridorsWithFrame:0,corridorsWithPreview:0,buildings:0,buildingsWithEvidence:0,buildingsWithFrameReference:0,inferredBuildingsWithFrameReference:0,footprintBuildingsWithPreviewReference:0,observedBuildings:0,observedWithUniqueLocatedFrame:0};townStats.set(key,stats)}
 return stats
}
let corridorsWithEvidence=0,corridorsWithFrame=0,corridorsWithPreview=0
let buildings=0,buildingsWithEvidence=0,buildingsWithFrameReference=0,inferredBuildingsWithFrameReference=0,footprintBuildingsWithPreviewReference=0,observedBuildings=0,observedWithUniqueLocatedFrame=0
let invalidSourceIdCount=0
const idsOf=row=>Array.isArray(row?.sourceIds)?row.sourceIds.filter(id=>typeof id==='string'):[]
const sourceRowsFor=ids=>ids.map(id=>evidenceById.get(id)).filter(Boolean)
for(const corridor of corridors){
 const town=ensureTown(String(corridor?.district??'未知区'),String(corridor?.town??'未知镇街'))
 town.corridors++
 const corridorIds=idsOf(corridor)
 const buildingRows=Array.isArray(corridor?.buildings)?corridor.buildings:[]
 const buildingSourceIds=buildingRows.flatMap(idsOf)
 for(const id of [...corridorIds,...buildingSourceIds])if(!evidenceById.has(id))invalidSourceIdCount++
 const allIds=[...new Set([...corridorIds,...buildingSourceIds])]
 for(const id of allIds)if(evidenceById.has(id))referencedEvidenceIds.add(id)
 const routeEvidence=sourceRowsFor(allIds)
 const hasFrame=routeEvidence.some(row=>row.kind==='frame')
 const hasPreview=routeEvidence.some(row=>row.kind==='preview')
 if(routeEvidence.length){corridorsWithEvidence++;town.corridorsWithEvidence++}
 if(hasFrame){corridorsWithFrame++;town.corridorsWithFrame++}
 if(hasPreview){corridorsWithPreview++;town.corridorsWithPreview++}
 for(const building of buildingRows){
  buildings++;town.buildings++
  if(building?.basis==='observed')observedBuildings++,town.observedBuildings++
  const sources=sourceRowsFor(idsOf(building))
  if(sources.length){buildingsWithEvidence++;town.buildingsWithEvidence++}
  const frameSources=sources.filter(row=>row.kind==='frame')
  const previewSources=sources.filter(row=>row.kind==='preview')
  if(frameSources.length){buildingsWithFrameReference++;town.buildingsWithFrameReference++}
  if(building?.basis==='inferred'&&frameSources.length){inferredBuildingsWithFrameReference++;town.inferredBuildingsWithFrameReference++}
  if(building?.basis==='footprint'&&previewSources.length){footprintBuildingsWithPreviewReference++;town.footprintBuildingsWithPreviewReference++}
  const observedSource=frameSources.find(row=>row.locate&&(row.buildingIds?.length===1&&row.buildingIds.includes(building.id)||row.buildingId===building.id))
  if(building?.basis==='observed'&&observedSource){observedWithUniqueLocatedFrame++;town.observedWithUniqueLocatedFrame++}
 }
}
const evidenceCount=evidenceById.size
const frameEvidenceCount=[...evidenceById.values()].filter(row=>row.kind==='frame').length
const previewEvidenceCount=[...evidenceById.values()].filter(row=>row.kind==='preview').length
const unlinkedEvidenceCount=[...evidenceById.keys()].filter(id=>!referencedEvidenceIds.has(id)).length
const townRows=[...townStats.values()].sort((a,b)=>a.district.localeCompare(b.district,'zh-CN')||a.town.localeCompare(b.town,'zh-CN'))
const missingTowns=[]
for(const [group,towns] of Object.entries(expectedTowns)){
 const covered=new Set(corridors.filter(row=>String(row?.id??'').startsWith(`${group}-r2-`)).map(row=>row.town))
 for(const town of towns)if(!covered.has(town))missingTowns.push(`${group} · ${town}`)
}
for(const {district,town} of registered)if(!townStats.has(district+' · '+town))missingTowns.push(district+' · '+town)
if(registered.length!==72)missingTowns.push('新增镇街清册不完整')
const fullFrameCoverage=corridors.length>0&&corridorsWithFrame===corridors.length&&buildings>0&&observedWithUniqueLocatedFrame===buildings
const passed=fullFrameCoverage&&missingEvidenceFiles.length===0&&missingTowns.length===0
const reviewed=await auditFootage({save:true})
const report={
 reviewed,
 technicalData:{townCount:townRows.length,legacyCorridors:corridors.length-added.length,newCorridors:added.length,corridors:corridors.length,buildings,evidenceRecords:evidenceCount,missingEvidenceFiles,missingTowns,sourceLinkedCorridors:corridorsWithEvidence,invalidSourceIdCount},
 realFootage:{status:passed?'pass':'not-passed',fullFrameCoverage:fullFrameCoverage,frameEvidence:frameEvidenceCount,previewEvidence:previewEvidenceCount,unlinkedEvidence:unlinkedEvidenceCount,corridorsWithEvidence,corridorsWithoutEvidence:corridors.length-corridorsWithEvidence,corridorsWithFrameReference:corridorsWithFrame,corridorsWithoutFrameReference:corridors.length-corridorsWithFrame,corridorsWithPreviewReference:corridorsWithPreview,buildings,buildingsWithEvidence,buildingsWithoutEvidence:buildings-buildingsWithEvidence,buildingsWithFrameReference,inferredBuildingsWithFrameReference,footprintBuildingsWithPreviewReference,observedBuildings,observedWithUniqueLocatedFrame,buildingsWithoutUniqueObservedFrame:buildings-observedWithUniqueLocatedFrame},
 towns:townRows
}
await mkdir('tests',{recursive:true})
await writeFile('tests/coverage-report.json',JSON.stringify(report,null,2))
console.log('Three-district reviewed footage',reviewed)
console.log('Legacy evidence metrics follow. The new per-parameter audit is reported separately.')
console.log(`Real footage coverage · ${passed?'PASS':'NOT PASSED'}`)
console.log(`Technical data · ${corridors.length} corridors · ${buildings} buildings · ${evidenceCount} unique evidence records · ${missingEvidenceFiles.length} missing evidence files · ${missingTowns.length} missing towns`)
console.log(`Footage · ${corridorsWithEvidence}/${corridors.length} corridors with any linked source · ${corridorsWithFrame}/${corridors.length} corridors with a frame reference · ${buildingsWithFrameReference}/${buildings} buildings with a frame reference (${inferredBuildingsWithFrameReference} inferred) · ${footprintBuildingsWithPreviewReference} footprint models with a local preview · ${observedWithUniqueLocatedFrame}/${buildings} uniquely bound observed buildings · ${frameEvidenceCount} frames · ${previewEvidenceCount} previews · ${unlinkedEvidenceCount} unlinked records`)
if(missingEvidenceFiles.length)for(const item of missingEvidenceFiles)console.error(`- missing evidence file ${item}`)
if(missingTowns.length)for(const item of missingTowns)console.error(`- missing corridor coverage ${item}`)
if(!fullFrameCoverage){
 console.error(`- full real-footage coverage remains incomplete · ${corridors.length-corridorsWithFrame} corridors lack frame references and ${buildings-observedWithUniqueLocatedFrame} buildings lack a unique located observed frame`)
}
if(!passed)process.exitCode=1
