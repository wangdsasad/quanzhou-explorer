import type {House,Pair,V} from '../geometry'
import {mixSeed} from '../shopPlan'
import data from './towerSurvey.json'
import {tower,Office,Hotel} from './towerPlan'

type Survey=[House,string,number,number,string,Pair[],V|[]]
const uses=data.uses as Record<string,(string|number)[]>
// Index by the original metre coordinates, then compare dimensions and yaw.
// A second lot in the same county batch must never inherit its neighbour's plan.
const key=(x:number,z:number)=>Math.round(x*100)*16777216+Math.round(z*100)
export function footprintUse(id:string){
 const v=uses[id]
 return {use:String(v?.[0]??''),floors:Number(v?.[1]??0)}
}

export function towerSurvey(lots:House[],regionSize:number){
 const mapped=new Map<number,Survey>(),fillers=new Map<number,House>()
 for(const row of data.records as Survey[])mapped.set(key(row[0][0],row[0][1]),row)
 if(regionSize===data.regionSize)for(const [i,x,z,h] of data.synthetic){
  const lot=lots[i]
  if(i>=data.firstSynthetic&&lot&&lot[0]===x&&lot[1]===z&&lot[5]===h)fillers.set(key(x,z),lot)
 }
 function plan(x:number,z:number,w:number,d:number,a:number,h:number){
  const k=key(x,z),record=mapped.get(k),lot=record?.[0]??fillers.get(k)
  if(!lot||Math.abs(w-lot[2])>.018||Math.abs(d-lot[3])>.018||
    Math.abs(h-lot[5])>.012||Math.abs(Math.sin(a-lot[4]))>.003)return
  if(record){
   const [,source,tag,levels,use,ring,pad]=record
   const height=tag||(levels?levels*3.2:h)
   const floors=levels&&height/levels>=2.1&&height/levels<=6?levels:0
   const b=tower(x,z,w,d,a,height,use,floors)
   if(pad.length===3)b.roofPad=pad
   return {b,ring,source,basis:tag?'height':levels?'levels':'original'}
  }
  // Only the confirmed procedural 39/48 m boxes take this path. Use a
  // neighbourhood scale plus a smaller change per plot, always whole floors.
  const b=tower(x,z,w,d,a,h)
  const block=mixSeed(Math.imul(Math.floor(x/152),7547)^Math.imul(Math.floor(z/152),4409))
  const step=b.style===Office?3.66:b.style===Hotel?3.39:3.12
  const size=Math.min(w,d)<13?-1:Math.max(w,d)>22?1:0
  const variation=block%5-2+(mixSeed(b.seed^0x715f)%5-2)+size
  const count=Math.max(7,Math.min(19,Math.round((h-b.base)/step)+variation))
  const floorHeight=step+((block>>>9)%6-2)*.045
  const height=Math.round((b.base+count*floorHeight)*100)/100
  // Preserve the use category when a height crosses an inference threshold.
  return {b:tower(x,z,w,d,a,height,'',count+1,false,b.style),ring:undefined,source:'',basis:'synthetic'}
 }
 return {plan,templates:fillers.size}
}
