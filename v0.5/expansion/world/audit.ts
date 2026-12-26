export const requiredTowns={
 fz:['泉秀街道','东湖街道','清源街道','北峰街道','华大街道','城东街道','东海街道','临海街道','丰泽街道'],
 lc:['开元街道','鲤中街道','海滨街道','临江街道','江南街道','浮桥街道','金龙街道','常泰街道'],
 jn:['青阳街道','梅岭街道','西园街道','罗山街道','新塘街道','灵源街道','池店镇','陈埭镇','西滨镇','紫帽镇'],
 js:['磁灶镇','内坑镇','安海镇','东石镇','永和镇','英林镇','龙湖镇','深沪镇','金井镇']
} as const
export const districtByGroup={fz:'丰泽区',lc:'鲤城区',jn:'晋江市',js:'晋江市'} as const
export const extraAreas:Partial<Record<GroupKey,string[]>>={
 lc:['鲤城高新区'],jn:['晋江经济开发区（五里园，跨镇片区）'],js:['晋江经济开发区（五里园，跨镇片区）']
}
export const sourceKinds=['frame','preview','photo','map','text','lead'] as const
export type GroupKey=keyof typeof requiredTowns
export type AuditInput={
 basePresent:boolean
 base:unknown
 groups:Partial<Record<GroupKey,{places:unknown,hasBuild:boolean,hasBlocked:boolean,hasSurface?:boolean}>>
 parseProblems?:string[]
}
export type AuditResult={ok:boolean,errors:string[],placeCount:number,townCount:number,groups:Record<GroupKey,{places:number,towns:number,missing:string[]}>}
const record=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const finite=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)

/** Check structural readiness and explicit town coverage before final acceptance. */
export function auditWorld(input:AuditInput):AuditResult{
 const errors=[...(input.parseProblems??[])],groupStats={} as AuditResult['groups']
 let placeCount=0,townCount=0
 if(!input.basePresent)errors.push('missing v0.3/expansion/geo/base.json')
 else if(!record(input.base))errors.push('geo/base.json is not an object')
 else{
  const base=input.base
  if(!Array.isArray(base.origin)||base.origin.length!==2||!base.origin.every(finite))errors.push('geo/base.json origin must be a [lon,lat] pair')
  if(!Array.isArray(base.bounds)||base.bounds.length!==4||!base.bounds.every(finite))errors.push('geo/base.json bounds must be four finite numbers')
  for(const name of ['roads','water','parks','lots','trees','shorelines'])if(!Array.isArray(base[name]))errors.push(`geo/base.json ${name} must be an array`)
  if(Array.isArray(base.roads)&&base.roads.length===0)errors.push('geo/base.json has no road features')
  if(Array.isArray(base.shorelines)&&base.shorelines.length===0)errors.push('geo/base.json has no traced shoreline features')
  if(Array.isArray(base.boundaries)&&!base.boundaries.every((row:unknown)=>record(row)&&typeof row.name==='string'&&Array.isArray(row.rings)))errors.push('geo/base.json boundaries must contain named ring sets')
 }
 for(const group of Object.keys(requiredTowns) as GroupKey[]){
  const data=input.groups[group]
  if(!data){
   errors.push(`missing expansion/${group}/places.json`)
   errors.push(`missing expansion/${group}/models.ts`)
   groupStats[group]={places:0,towns:0,missing:[...requiredTowns[group]]}
   continue
  }
  const rows=Array.isArray(data.places)?data.places:[]
  if(!Array.isArray(data.places))errors.push(`expansion/${group}/places.json must be an array`)
  if(!data.hasBuild)errors.push(`expansion/${group}/models.ts does not export build(id,lod)`)
  if(!data.hasBlocked)errors.push(`expansion/${group}/models.ts does not export blocked(id,u,v)`)
  if(group==='js'&&!data.hasSurface)errors.push('expansion/js/models.ts does not export surface(id,u,v)')
  if(group==='fz'&&rows.some(p=>record(p)&&p.id==='fz-donghai-wharf')&&!data.hasSurface)errors.push('expansion/fz/models.ts does not export surface(id,u,v) required by fz-donghai-wharf')
  const townSet=new Set<string>(),ids=new Set<string>()
  for(let i=0;i<rows.length;i++){
   const p=rows[i]
   if(!record(p)){errors.push(`${group} places[${i}] is not an object`);continue}
   placeCount++
   const id=p.id,name=p.name,town=p.town
   if(typeof id!=='string'||!id.startsWith(`${group}-`)||!/^([a-z0-9]+-)+[a-z0-9]+$/.test(id))errors.push(`${group} places[${i}] has an invalid prefixed id`)
   else if(ids.has(id))errors.push(`${group} duplicate place id ${id}`)
   else ids.add(id)
   if(typeof name!=='string'||!name.trim())errors.push(`${group} places[${i}] has no name`)
   if(typeof town!=='string'||(!requiredTowns[group].includes(town as never)&&!extraAreas[group]?.includes(town)))errors.push(`${group} places[${i}] has unknown town ${String(town)}`)
   else if(requiredTowns[group].includes(town as never))townSet.add(town)
   if(p.district!==districtByGroup[group])errors.push(`${group} ${String(id)} district must be ${districtByGroup[group]}`)
   if(!finite(p.lon)||!finite(p.lat)||!finite(p.yaw)||!finite(p.radius)||p.radius<=0)errors.push(`${group} ${String(id)} needs finite lon/lat/yaw and positive radius`)
   if(!Array.isArray(p.door)||p.door.length!==2||!p.door.every(finite))errors.push(`${group} ${String(id)} door must be a local [u,v] pair`)
   if(typeof p.summary!=='string'||!p.summary.trim())errors.push(`${group} ${String(id)} has no summary`)
   if(!record(p.style))errors.push(`${group} ${String(id)} style must be an object`)
   if(!Array.isArray(p.sources)||p.sources.length===0)errors.push(`${group} ${String(id)} needs at least one source`)
   else for(const s of p.sources){
    if(!record(s)||typeof s.url!=='string'||typeof s.title!=='string'||!sourceKinds.includes(s.kind as never))errors.push(`${group} ${String(id)} has an invalid source entry`)
   }
  }
  const missing=requiredTowns[group].filter(t=>!townSet.has(t))
  if(missing.length)errors.push(`${group} has no places for ${missing.join(', ')}`)
  townCount+=townSet.size
  groupStats[group]={places:rows.length,towns:townSet.size,missing:[...missing]}
 }
 return {ok:errors.length===0,errors,placeCount,townCount,groups:groupStats}
}
