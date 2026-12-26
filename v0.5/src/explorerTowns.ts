import {townDirectory,type StreetCorridor} from './streets'
import {sceneData,polyLength} from './explorerScene'
import type {Pair} from './geometry'

// Router QA supplies one confirmed downtown-to-entry route per district/town.
const entryFiles=import.meta.glob<string>('./roadRouterTowns.json',{eager:true,query:'?raw',import:'default'})
const verified=new Map<string,string>()
for(const raw of Object.values(entryFiles)){
  for(const [key,id] of Object.entries(JSON.parse(raw) as Record<string,string>))verified.set(key,id)
}
export type Extent=[number,number,number,number]
export const stageNames=['原有','第一步','第二步','第三步']
export const unnamed=(s:string)=>!s||/^(无$|无名|未命名|未标名)/.test(s)
export const townKey=(p:{district:string,town:string})=>p.district+'/'+p.town
export const norm=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\s·（），、。()\-]/g,'')
export const terms=(s:string)=>s.trim().split(/[\s/·,，、]+/).map(norm).filter(Boolean)
export const shortDistrict=(s:string)=>s==='泉州台商投资区'?'台商区':s
export function envelope(items:{bounds:Extent}[]):Extent{
  const b:Extent=[Infinity,Infinity,-Infinity,-Infinity]
  for(const {bounds:[x,y,u,v]} of items){
    b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],u);b[3]=Math.max(b[3],v)
  }
  return b
}
export type Town={
  key:string,district:string,town:string,stage:number,estimated:boolean,verified:boolean,streetIds:string[],buildingIds:string[],
  streets:number,named:number,buildings:number,bounds:Extent,x:number,z:number,entryId:string
}
export type RegionSpot={x:number,z:number,title:string,towns:Town[],count:number,bounds:Extent}
export function districtSpots(rows:Town[]):RegionSpot[]{
  const groups=new Map<string,Town[]>()
  for(const t of rows){
    if(!groups.has(t.district))groups.set(t.district,[])
    groups.get(t.district)!.push(t)
  }
  return [...groups].map(([district,towns])=>{
    const bounds=envelope(towns)
    const midX=towns.reduce((sum,t)=>sum+t.x,0)/towns.length,midZ=towns.reduce((sum,t)=>sum+t.z,0)/towns.length
    const d=(t:Town)=>Math.hypot(t.x-midX,t.z-midZ)
    const {x,z}=towns.reduce((a,b)=>d(a)<d(b)?a:b)
    return {x,z,title:shortDistrict(district),towns,count:towns.length,bounds}
  })
}
export function townSpots(rows:Town[]):RegionSpot[]{
  return rows.map(t=>({x:t.x,z:t.z,title:t.town,towns:[t],count:t.streets,bounds:t.bounds}))
}
// A label always points to a real corridor entry. The camera bounds are the
// union of the street lines, never an inferred administrative polygon.
const cache=new WeakMap<StreetCorridor[],ReturnType<typeof build>>()
export function placesByTown(corridors:StreetCorridor[]){
  let data=cache.get(corridors)
  if(!data)cache.set(corridors,data=build(corridors))
  return data
}
function build(corridors:StreetCorridor[]){
  const rows:Town[]=[],byKey=new Map<string,Town>(),byStreet=new Map<string,Town>()
  const lengths=new Map<string,number>()
  const streets=new Map(corridors.map(c=>[c.id,c]))
  for(const {district,town,stage,streetIds} of townDirectory){
    const members=streetIds.map(id=>streets.get(id)).filter((c):c is StreetCorridor=>!!c)
    if(!members.length)continue
    let x=0,z=0,named=0,estimated=false
    const bounds:Extent=[Infinity,Infinity,-Infinity,-Infinity]
    const buildingIds:string[]=[],withDoor=new Set<string>()
    const include=([u,v]:Pair)=>{
      bounds[0]=Math.min(bounds[0],u);bounds[1]=Math.min(bounds[1],v)
      bounds[2]=Math.max(bounds[2],u);bounds[3]=Math.max(bounds[3],v)
    }
    for(const c of members){
      x+=c.entry[0];z+=c.entry[1]
      if(!unnamed(c.name))named++
      if(['place','settlement','village'].includes((c as StreetCorridor&{townBasis?:string}).townBasis??'')||c.summary?.includes('聚落邻近推定'))estimated=true
      include(c.entry)
      for(const point of c.originalPoints??c.points)include(point)
      lengths.set(c.id,polyLength(c.points))
      for(const b of c.buildings)if(sceneData.links.has(b.id)&&sceneData.rings.has(b.id)){
        buildingIds.push(b.id);withDoor.add(c.id)
      }
    }
    x/=members.length;z/=members.length
    const score=(c:StreetCorridor)=>Math.hypot(c.entry[0]-x,c.entry[1]-z)+(unnamed(c.name)?3000:0)
      +(withDoor.has(c.id)?0:600)+(c.originalPoints?5000:0)-Math.min(400,lengths.get(c.id)!)
    const confirmed=members.find(c=>c.id===verified.get(district+'/'+town))
    const land=members.filter(c=>!(c as StreetCorridor&{island?:boolean}).island&&![1189632841,770978291].includes(Number(c.wayId)))
    const best=confirmed??(land.length?land:members).reduce((a,b)=>score(a)<=score(b)?a:b)
    const t:Town={key:townKey({district,town}),district,town,stage,estimated,verified:!!confirmed,streets:members.length,named,
      buildings:buildingIds.length,bounds,x:best.entry[0],z:best.entry[1],entryId:best.id,
      streetIds:members.map(c=>c.id),buildingIds}
    byKey.set(t.key,t);rows.push(t)
    for(const c of members)byStreet.set(c.id,t)
  }
  return {rows,byKey,byStreet,lengths,streets}
}
