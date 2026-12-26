import type {Area} from './area'
import type {Pair} from './geometry'

export type Evidence = {
  url: string
  title: string
  kind: 'frame'|'preview'|'photo'|'map'|'text'|'lead'
  time?: string
  note?: string
}

export type LegacySourceRecord={name:string,summary:string,sources:Evidence[]}

export type ExpansionPlace = {
  id:string
  name:string
  district:string
  town:string
  lon:number
  lat:number
  yaw:number
  door:Pair
  radius:number
  summary:string
  style:unknown
  sources:Evidence[]
  x:number
  z:number
}

type Landing={x:number,z:number,a:number}
type SceneWorld={
  mergeArea?:(area:Area)=>Area
  places?:Array<Partial<ExpansionPlace>&{id:string,x?:number,z?:number}>
  base?:Partial<Area>&{
    credit?:string,bounds?:[number,number,number,number],shorelines?:Pair[][],
    boundaries?:{name:string,rings:Pair[][]}[]
  }
  bounds?:[number,number,number,number]
  landing?:(id:string)=>Landing
  placeSurface?:(x:number,z:number)=>number|null|undefined
}

const worldCandidates=Object.values(import.meta.glob('../expansion/world/index.ts',{eager:true})) as SceneWorld[]
export const sceneWorld=worldCandidates[0]
const placeFiles=import.meta.glob('../expansion/*/places.json',{eager:true,query:'?raw',import:'default'}) as Record<string,string>
const worldPlaces=new Map((sceneWorld?.places??[]).map(p=>[p.id,p]))
const originLon=118.5865803,originLat=24.9153194
const projected=(lon:number,lat:number):Pair=>[(lon-originLon)*101020,(originLat-lat)*110770]
function parsePlaceFile(path:string,raw:string):ExpansionPlace[]{
  const values=JSON.parse(raw)
  if(!Array.isArray(values))throw new Error(`${path} 必须是 JSON 数组`)
  return values.map((p:any)=>{
    const world=worldPlaces.get(String(p.id)),[x,z]=projected(Number(p.lon),Number(p.lat))
    return {...p,x:Number(world?.x??p.x??x),z:Number(world?.z??p.z??z)} as ExpansionPlace
  })
}
export const expansionPlaces=Object.entries(placeFiles).flatMap(([path,raw])=>parsePlaceFile(path,raw))
const legacySourceFiles=import.meta.glob('../expansion/lc/legacy-sources.json',{eager:true,query:'?raw',import:'default'}) as Record<string,string>
export const legacySources:LegacySourceRecord[]=(()=>{
  const raw=Object.values(legacySourceFiles)[0]
  if(!raw)return []
  try{
    const parsed=JSON.parse(raw) as unknown
    if(!Array.isArray(parsed))return []
    return parsed.filter((value):value is LegacySourceRecord=>!!value&&typeof value==='object'&&
      typeof (value as LegacySourceRecord).name==='string'&&typeof (value as LegacySourceRecord).summary==='string'&&
      Array.isArray((value as LegacySourceRecord).sources))
  }catch{return []}
})()
export const hasSceneWorld=Boolean(sceneWorld)
export const expansionBase=sceneWorld?.base
/** A bridge or ramp may define its own walking surface. Undefined delegates to the city floor. */
export function placeSurface(x:number,z:number):number|null|undefined{
  return sceneWorld?.placeSurface?.(x,z)
}

export function mergeExpansionBase(area:Area):Area{
  if(sceneWorld?.mergeArea)return sceneWorld.mergeArea(area)
  const b=expansionBase
  if(!b)return area
  return {
    ...area,
    roads:[...area.roads,...(b.roads??[])],
    water:[...area.water,...(b.water??[])],
    parks:[...area.parks,...(b.parks??[])],
    lots:[...area.lots,...(b.lots??[])],
    trees:[...area.trees,...(b.trees??[])]
  }
}

export function worldBounds(area:Area):[number,number,number,number]{
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
  const include=(x:number,z:number)=>{
    if(!Number.isFinite(x)||!Number.isFinite(z))return
    minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z)
  }
  for(const [x,z,w,d] of area.lots){const r=Math.hypot(w,d)/2;include(x-r,z-r);include(x+r,z+r)}
  for(const [x,z] of area.trees)include(x,z)
  for(const [, , ,line] of area.roads)for(const [x,z] of line)include(x,z)
  for(const shape of area.water)for(const ring of shape)for(const [x,z] of ring)include(x,z)
  for(const shape of area.parks)for(const ring of shape)for(const [x,z] of ring)include(x,z)
  for(const p of expansionPlaces)include(p.x,p.z)
  // The administrative envelope extends far offshore and can leave the usable
  // district map and free-flight bounds mostly empty. Traced geometry and place
  // radii already cover the modeled area.
  if(!Number.isFinite(minX))return [-1000,-1000,1000,1000]
  return [minX-300,minZ-300,maxX+300,maxZ+300]
}

export function landingFor(id:string):Landing|undefined{
  const p=expansionPlaces.find(v=>v.id===id),fromWorld=sceneWorld?.landing?.(id)
  if(fromWorld&&Number.isFinite(fromWorld.x)&&Number.isFinite(fromWorld.z)&&Number.isFinite(fromWorld.a))return fromWorld
  if(!p)return undefined
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),[u,v]=p.door
  return {x:p.x+u*c+v*s,z:p.z-u*s+v*c,a:p.yaw+Math.PI}
}

