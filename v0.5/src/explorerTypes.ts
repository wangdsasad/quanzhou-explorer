import type {Pair,Region} from './geometry'
import type {Area} from './area'
import type {StreetCorridor} from './streets'

export type POI={id:string,name:string,category:string,district:string,town:string,x:number,z:number,door:Pair,description:string,kind:'site'|'old'|'place'|'facade'|'street',index?:number,streetId?:string,searchTerms?:string}
export type PathResult={path:Pair[],distance:number,ok:boolean,reason?:string,ferries?:import('./roadRouterFerry').FerryLeg[]}
export type Live={x:number,z:number,yaw:number,air:boolean,ferry?:{id:string,reverse?:boolean,progress?:number,phase?:string},waypoint?:POI,route?:PathResult}
export type Sources={area:Area,old:Region,corridors:StreetCorridor[]}
export type ExplorerOptions=Sources&{pois:POI[],accepted?:Set<string>,live:()=>Live,select:(point:POI)=>PathResult,clear:()=>void,visit:(point:POI,mode:'fly'|'walk')=>void,god:(point:POI)=>void,close:()=>void,
 bus:{points:POI[];browse:(stop?:string)=>void}}
