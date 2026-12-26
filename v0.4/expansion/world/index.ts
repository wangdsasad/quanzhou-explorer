export {inferredCrossings} from './crossings'
import type * as T from 'three'
import {county as buildCounty,local,type Area,type BankSegment,type GroupId,type Level,type ModelSet,type WorldPlace} from '../../src/county'
import type {Pair} from '../../../v0.3/src/geometry'
import {auditWorld,districtByGroup,requiredTowns,type AuditInput,type AuditResult,type GroupKey} from './audit'
import {auditStreets,corridors,evidence,footprints,parseProblems as streetParseProblems,requiredSecondRoundTowns,streetLanding,streets,type GeoFootprint,type GeoStreet,type StreetAudit,type StreetBuilding,type Corridor} from './streets'

export type {Area,WorldPlace,GroupId,Level,Corridor,GeoFootprint,GeoStreet,StreetBuilding}
export {auditWorld,requiredTowns,auditStreets,corridors,evidence,footprints,streetLanding,streets as geoStreets,requiredSecondRoundTowns}
export type GeoBase={
 credit:string,origin:[number,number],bounds:[number,number,number,number]
 roads:Area['roads'],water:Area['water'],parks:Area['parks'],lots:Area['lots'],trees:Area['trees']
 banks?:BankSegment[],boundaries?:{name:string,rings:Pair[][]}[],shorelines?:Pair[][]
}
export type Landing={x:number,z:number,a:number}
export type CountyWorldResult=ReturnType<typeof buildCounty>

import surfacePatch from './surfaceWater.json?raw'
type WaterPatch={index:number,signature:[number,Pair],culverts:number[],water:Area['water']}
const surfaceCorrections=JSON.parse(surfacePatch) as {sha256:string,changes:WaterPatch[]}
function aboveGround(water:Area['water']){
 const replacements=new Map<number,Area['water']>()
 for(const item of surfaceCorrections.changes){
  const original=water[item.index]?.[0],[length,[x,z]]=item.signature
  if(!original||original.length!==length||original[0][0]!==x||original[0][1]!==z||!item.culverts.length){
   parseProblems.push('Culvert source mismatch '+item.index);continue
  }
  replacements.set(item.index,item.water)
 }
 return water.flatMap((row,index)=>replacements.get(index)??[row])
}

const groups=['fz','lc','jn','js'] as const satisfies readonly GroupKey[]
const rawPlaces=import.meta.glob<string>('../{fz,lc,jn,js}/places.json',{eager:true,query:'?raw',import:'default'})
const rawBases=import.meta.glob<string>('../../../v0.3/expansion/geo/base.json',{eager:true,query:'?raw',import:'default'})
const modelModules=import.meta.glob<Record<string,unknown>>('../{fz,lc,jn,js}/models.ts',{eager:true})

function keyGroup(path:string):GroupKey|null{
 const match=path.match(/(?:^|\/)(fz|lc|jn|js)\/(?:places\.json|models\.ts)$/)
 return (match?.[1] as GroupKey|undefined)??null
}
const modelFunctions:Partial<Record<GroupKey,Partial<ModelSet>>>={}
for(const [path,module] of Object.entries(modelModules)){
 const group=keyGroup(path)
 if(!group)continue
 const record=modelFunctions[group]??={}
 if(typeof module.build==='function')record.build=module.build as ModelSet['build']
 if(typeof module.blocked==='function')record.blocked=module.blocked as ModelSet['blocked']
 if(typeof module.surface==='function')record.surface=module.surface as ModelSet['surface']
}
const models:Partial<Record<GroupId,ModelSet>>={}
const modelSurfaces:Partial<Record<GroupId,ModelSet['surface']>>={}
for(const group of groups){
 const value=modelFunctions[group]
 if(value?.surface)modelSurfaces[group]=value.surface
 if(value?.build&&value.blocked)models[group]={build:value.build,blocked:value.blocked,surface:value.surface}
}

const parseProblems=[...streetParseProblems]
const groupRows:Partial<Record<GroupKey,unknown[]>>={}
for(const [path,raw] of Object.entries(rawPlaces)){
 const group=keyGroup(path)
 if(!group)continue
 try{
  const value=JSON.parse(raw) as unknown
  if(!Array.isArray(value))throw new Error('top level must be an array')
  groupRows[group]=value
 }catch(error){parseProblems.push(`v0.3 expansion/${group}/places.json: ${String(error)}`)}
}
let basePresent=Object.keys(rawBases).length===1
let geoBase:GeoBase|undefined
let rawGeoBase:unknown
if(basePresent){
 try{
  rawGeoBase=JSON.parse(Object.values(rawBases)[0]) as unknown
  const parsed=rawGeoBase&&typeof rawGeoBase==='object'&&!Array.isArray(rawGeoBase)?rawGeoBase as Record<string,unknown>:{ }
  const fallbackBounds:[number,number,number,number]=[-2380,-5650,13900,3000]
  geoBase={
   credit:typeof parsed.credit==='string'?parsed.credit:'',
   origin:Array.isArray(parsed.origin)&&parsed.origin.length===2?parsed.origin as [number,number]:[118.5865803,24.9153194],
   bounds:Array.isArray(parsed.bounds)&&parsed.bounds.length===4?parsed.bounds as [number,number,number,number]:fallbackBounds,
   roads:Array.isArray(parsed.roads)?parsed.roads as Area['roads']:[],
   water:Array.isArray(parsed.water)?aboveGround(parsed.water as Area['water']):[],
   parks:Array.isArray(parsed.parks)?parsed.parks as Area['parks']:[],
   lots:Array.isArray(parsed.lots)?parsed.lots as Area['lots']:[],
   trees:Array.isArray(parsed.trees)?parsed.trees as Area['trees']:[],
   banks:Array.isArray(parsed.banks)?parsed.banks as BankSegment[]:undefined,
   boundaries:Array.isArray(parsed.boundaries)?parsed.boundaries as GeoBase['boundaries']:undefined,
   shorelines:Array.isArray(parsed.shorelines)?parsed.shorelines as Pair[][]:[]
  }
 }catch(error){parseProblems.push(`v0.3 expansion/geo/base.json: ${String(error)}`);basePresent=false}
}
const emptyBase:GeoBase={credit:'',origin:[118.5865803,24.9153194],bounds:[-2380,-5650,13900,3000],roads:[],water:[],parks:[],lots:[],trees:[]}
export const base:GeoBase=geoBase??{...emptyBase,shorelines:[]}

/** Shared local frame from the first-round OSM source. */
export function localXY(lon:number,lat:number){
 return {x:(lon-118.5865803)*101020,z:(24.9153194-lat)*110770}
}
function asPlace(value:unknown):WorldPlace|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null
 const p=value as Record<string,unknown>
 if(typeof p.lon!=='number'||typeof p.lat!=='number')return null
 const {x,z}=localXY(p.lon,p.lat)
 return {...p,x,z} as WorldPlace
}
export const places:WorldPlace[]=groups.flatMap(group=>(groupRows[group]??[])
 .map(asPlace).filter((p):p is WorldPlace=>p!==null))

const legacyBounds:[number,number,number,number]=[-2380,-5650,13900,3000]
export const bounds:[number,number,number,number]=(()=>{
 const values:[number,number,number,number][]=[legacyBounds,base.bounds]
 const add=(x:number,z:number,r=0)=>values.push([x-r,z-r,x+r,z+r])
 for(const p of places)add(p.x,p.z,p.radius)
 for(const c of corridors){for(const [x,z] of c.points??[])if(Number.isFinite(x)&&Number.isFinite(z))add(x,z,Number.isFinite(c.width)?c.width/2:1)
  for(const b of c.buildings??[])if([b.x,b.z,b.w,b.d].every(Number.isFinite))add(b.x,b.z,Math.hypot(b.w,b.d)/2)}
 for(const f of footprints)for(const [x,z] of f.ring??[])if(Number.isFinite(x)&&Number.isFinite(z))add(x,z)
 return [Math.min(...values.map(v=>v[0])),Math.min(...values.map(v=>v[1])),Math.max(...values.map(v=>v[2])),Math.max(...values.map(v=>v[3]))]
})()
export function landing(id:string):Landing{
 const place=places.find(p=>p.id===id)
 if(!place)throw new Error(`unknown v0.4 place id: ${id}`)
 const c=Math.cos(place.yaw),s=Math.sin(place.yaw),[u,v]=place.door
 return {x:place.x+u*c+v*s,z:place.z-u*s+v*c,a:place.yaw+Math.PI}
}
const hypot2=(x:number,z:number)=>Math.hypot(x,z)
/** Query first-round model floors in actual model-local coordinates. */
export function placeSurface(x:number,z:number):number|null|undefined{
 const candidates=places.filter(p=>{
  const group=p.id.split('-',1)[0] as GroupId
  return modelSurfaces[group]&&hypot2(x-p.x,z-p.z)<=p.radius+4
 }).sort((a,b)=>hypot2(x-a.x,z-a.z)-hypot2(x-b.x,z-b.z))
 for(const p of candidates){
  const provider=modelSurfaces[p.id.split('-',1)[0] as GroupId]
  if(!provider)continue
  const [u,v]=local([p.x,p.z,p.yaw],x,z),height=provider(p.id,u,v)
  if(height!==undefined)return height
 }
 return undefined
}
export function validateWorldData():AuditResult{
 const input:AuditInput['groups']={}
 for(const group of groups)if(groupRows[group]||modelFunctions[group])input[group]={places:groupRows[group],hasBuild:!!modelFunctions[group]?.build,hasBlocked:!!modelFunctions[group]?.blocked,hasSurface:!!modelFunctions[group]?.surface}
 return auditWorld({basePresent,base:rawGeoBase??base,groups:input,parseProblems})
}
export function assertWorldComplete(){
 const world=validateWorldData(),street:StreetAudit=auditStreets(),errors=[...world.errors,...street.errors]
 if(errors.length)throw new Error(`Incomplete v0.4 expansion\n${errors.map(e=>`- ${e}`).join('\n')}`)
 return {world,street}
}
export function assertSecondRoundComplete(){
 const street=auditStreets(),gaps=[...street.errors,...street.warnings]
 if(gaps.length)throw new Error(`Second-round street coverage has unresolved issues\n${gaps.map(e=>`- ${e}`).join('\n')}`)
 return street
}

/** Append the preserved v0.3 OSM increment to the raw v0.2 Area exactly once. */
export function mergeArea(data:Area,increment:GeoBase=base):Area{
 return {
  ...data,
  roads:[...data.roads,...increment.roads],water:[...data.water,...increment.water],parks:[...data.parks,...increment.parks],
  lots:[...data.lots,...increment.lots],trees:[...data.trees,...increment.trees]
 }
}
export function county(scene:T.Scene,walls:Parameters<typeof buildCounty>[1],data:Area,reservedLots:Area['lots']=[]):CountyWorldResult{
 return buildCounty(scene,walls,mergeArea(data),{
  baseRoadOffset:data.roads.length,bounds,places,models,bankSegments:base.banks,shorelines:base.shorelines,
  boundaries:base.boundaries?.filter(boundary=>['丰泽区','鲤城区','晋江市'].includes(boundary.name)),
  corridors,geoStreets:streets,footprints,reservedLots
 })
}
export function readiness(){
 const world=validateWorldData(),street=auditStreets()
 return {ok:world.ok&&street.ok,streetDataComplete:street.warnings.length===0,placeCount:world.placeCount,townCount:world.townCount,geoLoaded:basePresent,modelsLoaded:Object.keys(models).length,
  corridorCount:street.corridors,streetBuildingCount:street.buildings,evidenceCount:street.evidence,streetErrors:street.errors,streetWarnings:street.warnings,
  groups:world.groups,errors:[...world.errors,...street.errors]}
}
export const expectedDistricts=districtByGroup
