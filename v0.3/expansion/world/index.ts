import type * as T from 'three'
import {county as buildCounty,local,type Area,type BankSegment,type GroupId,type Level,type ModelSet,type WorldPlace} from '../../src/county'
import type {Pair} from '../../src/geometry'
import {auditWorld,districtByGroup,requiredTowns,type AuditInput,type AuditResult,type GroupKey} from './audit'

export type {Area,WorldPlace,GroupId,Level}
export {auditWorld,requiredTowns}
export type GeoBase={
 credit:string,origin:[number,number],bounds:[number,number,number,number]
 roads:Area['roads'],water:Area['water'],parks:Area['parks'],lots:Area['lots'],trees:Area['trees']
 banks?:BankSegment[],boundaries?:{name:string,rings:Pair[][]}[],shorelines?:Pair[][]
}
export type Landing={x:number,z:number,a:number}
export type CountyWorldResult=ReturnType<typeof buildCounty>

const groups=['fz','lc','jn','js'] as const satisfies readonly GroupKey[]
const rawPlaces=import.meta.glob<string>('../{fz,lc,jn,js}/places.json',{eager:true,query:'?raw',import:'default'})
const rawBases=import.meta.glob<string>('../geo/base.json',{eager:true,query:'?raw',import:'default'})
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

const parseProblems:string[]=[]
const groupRows:Partial<Record<GroupKey,unknown[]>>={}
for(const [path,raw] of Object.entries(rawPlaces)){
 const group=keyGroup(path)
 if(!group)continue
 try{
  const value=JSON.parse(raw) as unknown
  if(!Array.isArray(value))throw new Error('top level must be an array')
  groupRows[group]=value
 }catch(error){parseProblems.push(`expansion/${group}/places.json: ${String(error)}`)}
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
   water:Array.isArray(parsed.water)?parsed.water as Area['water']:[],
   parks:Array.isArray(parsed.parks)?parsed.parks as Area['parks']:[],
   lots:Array.isArray(parsed.lots)?parsed.lots as Area['lots']:[],
   trees:Array.isArray(parsed.trees)?parsed.trees as Area['trees']:[],
   banks:Array.isArray(parsed.banks)?parsed.banks as BankSegment[]:undefined,
   boundaries:Array.isArray(parsed.boundaries)?parsed.boundaries as GeoBase['boundaries']:undefined,
   shorelines:Array.isArray(parsed.shorelines)?parsed.shorelines as Pair[][]:[]
  }
 }catch(error){parseProblems.push(`expansion/geo/base.json: ${String(error)}`);basePresent=false}
}

const emptyBase:GeoBase={credit:'',origin:[118.5865803,24.9153194],bounds:[-2380,-5650,13900,3000],roads:[],water:[],parks:[],lots:[],trees:[]}
export const base:GeoBase=geoBase??{...emptyBase,shorelines:[]}

/** Coordinate conversion required by the v0.3 handoff contract. */
export function localXY(lon:number,lat:number){
 return {x:(lon-118.5865803)*101020,z:(24.9153194-lat)*110770}
}
function asPlace(value:unknown,group:GroupKey):WorldPlace|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null
 const p=value as Record<string,unknown>
 if(typeof p.lon!=='number'||typeof p.lat!=='number')return null
 const {x,z}=localXY(p.lon,p.lat)
 return {...p,x,z} as WorldPlace
}
export const places:WorldPlace[]=groups.flatMap(group=>(groupRows[group]??[])
 .map(value=>asPlace(value,group)).filter((p):p is WorldPlace=>p!==null))

// v0.2 road coverage plus the large coastal water outline. Final map bounds extend
// across the new geo increments and all model reference radii.
const legacyBounds:[number,number,number,number]=[-2380,-5650,13900,3000]
export const bounds:[number,number,number,number]=(()=>{
 const values=[legacyBounds]
 if(Array.isArray(base.bounds)&&base.bounds.length===4&&base.bounds.every(Number.isFinite))values.push(base.bounds)
 for(const p of places)values.push([p.x-p.radius,p.z-p.radius,p.x+p.radius,p.z+p.radius])
 return [Math.min(...values.map(v=>v[0])),Math.min(...values.map(v=>v[1])),Math.max(...values.map(v=>v[2])),Math.max(...values.map(v=>v[3]))]
})()

export function landing(id:string):Landing{
 const place=places.find(p=>p.id===id)
 if(!place)throw new Error(`unknown v0.3 place id: ${id}`)
 const c=Math.cos(place.yaw),s=Math.sin(place.yaw),[u,v]=place.door
 return {x:place.x+u*c+v*s,z:place.z-u*s+v*c,a:place.yaw+Math.PI}
}

/** Query a modeled floor after converting a world point to model-local metres. */
export function surfaceAt(x:number,z:number,sourcePlaces:WorldPlace[],provider?:ModelSet['surface']):number|null|undefined{
 const candidates=sourcePlaces.filter(p=>{
  const group=p.id.split('-',1)[0] as GroupId
  return (provider||modelSurfaces[group])&&hypot2(x-p.x,z-p.z)<=p.radius+4
 }).sort((a,b)=>hypot2(x-a.x,z-a.z)-hypot2(x-b.x,z-b.z))
 for(const place of candidates){
  const group=place.id.split('-',1)[0] as GroupId
  const sample=provider??modelSurfaces[group]
  if(!sample)continue
  const [u,v]=local([place.x,place.z,place.yaw],x,z)
  const height=sample(place.id,u,v)
  if(height!==undefined)return height
 }
 return undefined
}
const hypot2=(x:number,z:number)=>Math.hypot(x,z)
export function placeSurface(x:number,z:number):number|null|undefined{
 return surfaceAt(x,z,places)
}

function auditInput():AuditInput{
 const groupInput:AuditInput['groups']={}
 for(const group of groups){
  if(groupRows[group]||modelFunctions[group])groupInput[group]={places:groupRows[group],hasBuild:!!modelFunctions[group]?.build,hasBlocked:!!modelFunctions[group]?.blocked,hasSurface:!!modelFunctions[group]?.surface}
 }
 return {basePresent,base:rawGeoBase??base,groups:groupInput,parseProblems}
}
export function validateWorldData():AuditResult{return auditWorld(auditInput())}
export function assertWorldComplete(){
 const result=validateWorldData()
 if(!result.ok)throw new Error(`Incomplete v0.3 world data\n${result.errors.map(e=>`- ${e}`).join('\n')}`)
 return result
}

/** Append one geo increment to the raw baseline exactly once. */
export function mergeArea(data:Area,increment:GeoBase=base):Area{
 return {
  ...data,
  roads:[...data.roads,...increment.roads],water:[...data.water,...increment.water],parks:[...data.parks,...increment.parks],
  lots:[...data.lots,...increment.lots],trees:[...data.trees,...increment.trees]
 }
}

/** Static, eager imports keep JSON and model code inside the offline Vite build. */
export function county(scene:T.Scene,walls:Parameters<typeof buildCounty>[1],data:Area):CountyWorldResult{
 return buildCounty(scene,walls,mergeArea(data),{
  bounds,places,models,
  bankSegments:base.banks,shorelines:base.shorelines,
  boundaries:base.boundaries?.filter(boundary=>['丰泽区','鲤城区','晋江市'].includes(boundary.name))
 })
}

export function readiness(){
 const result=validateWorldData()
 return {
  ok:result.ok,placeCount:result.placeCount,townCount:result.townCount,
  geoLoaded:basePresent,modelsLoaded:Object.keys(models).length,groups:result.groups,errors:result.errors
 }
}

export const expectedDistricts=districtByGroup
