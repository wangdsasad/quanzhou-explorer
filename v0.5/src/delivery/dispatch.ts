import type {Pair} from '../geometry'
import type {POI,PathResult} from '../explorerTypes'

// These are the existing walkable POI entrances. Never deliver to a building's centre.
export const destinations:Record<string,string>={
 "old:0": "泉州钟楼",
 "old:1": "西街街口",
 "old:2": "小西埕",
 "old:3": "开元寺山门",
 "old:4": "开元寺东塔",
 "old:5": "开元寺西塔",
 "lc-linjiang-tianhou": "天后宫",
 "lc-linjiang-deji": "德济门遗址",
 "lc-lizhong-yuanhe": "源和1916创意产业园",
 "fz-donghu": "东湖公园二公亭",
 "fz-donghai-wharf": "蟳埔渔人码头",
 "fz-qingyuan": "清源山南麓",
 "fz-quanxiu": "浦西商圈",
 "site:0": "中国闽台缘博物馆",
 "site:1": "泉州博物馆",
 "site:2": "西湖公园刺桐阁",
 "ride:huishi": "惠世楼",
 "ride:weiyuan": "威远楼",
 "ride:park": "中山公园",
 "ride:quanshan": "泉山门",
 "ride:huaqiao": "华侨新村",
 "ride:chaotian": "朝天门",
 "ride:xihu": "西湖公园题名石"
}
export type Restaurant={point:POI,key:string,dish:string,counter:Pair,upstairs:boolean}
export type Offer={
 store:Restaurant,stop:POI,toStore:PathResult,toStop:PathResult,
 pickupM:number,dropM:number,seconds:number,coins:number
}
export type Route=(from:Pair,to:Pair)=>PathResult
export const metresBetween=(a:Pair,b:Pair)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function quote(pickup:number,drop:number,upstairs=false){
 if(!Number.isFinite(pickup+drop)||pickup<0||drop<=0)throw Error('订单里程无效')
 const pickupM=Math.round(pickup),dropM=Math.round(drop)
 // Ordinary difficulty, no compulsory costs. Includes reading, hand-off,
 // crossing the shop twice and mounting the free bike. Lock on acceptance.
 const seconds=Math.round(24+(upstairs?6:0)+(pickupM+dropM)/8)
 return {pickupM,dropM,seconds,coins:10*Math.round(seconds*160/600)}
}
export function scenicStops(points:POI[]){
 return points.filter(p=>Object.hasOwn(destinations,p.id)&&served(p.district))
  .map(p=>({...p,name:destinations[p.id]}))
}
export function served(district:string){return district==='丰泽区'||district==='鲤城区'}
export function pathLink(points:Pair[]):PathResult{
 let distance=0
 for(let i=1;i<points.length;i++)distance+=metresBetween(points[i-1],points[i])
 return {path:points,ok:true,distance}
}
export function dispatch(stores:Restaurant[],stops:POI[],origin:Pair,inside:string|undefined,
 route:Route,turn:number,recent?:string){
 const offers:Offer[]=[]
 const ranked=stores.filter(s=>served(s.point.district)).map(store=>({store,
  lower:store.key===inside?0:metresBetween(origin,store.point.door)})).sort((a,b)=>a.lower-b.lower)
 const reach:{store:Restaurant,toStore:PathResult}[]=[]
 for(const {store,lower} of ranked){
  // Euclidean distance is only a lower bound for pruning. Rank and pay by road.
  if(reach.length>=3&&lower>reach[2].toStore.distance)break
  if(reach.length&&lower>reach[0].toStore.distance+900)break
  const toStore=store.key===inside?pathLink([origin,origin]):route(origin,store.point.door)
  if(!toStore.ok||toStore.ferries?.length)continue
  reach.push({store,toStore})
  reach.sort((a,b)=>a.toStore.distance-b.toStore.distance)
 }
 const near=reach.filter(r=>r.toStore.distance<=reach[0].toStore.distance+900).slice(0,3)
 const used=new Set<string>()
 // Single isolated shops can still offer more than one destination.
 for(let i=0;near.length&&i<near.length*3&&offers.length<3;i++){
  const {store,toStore}=near[i%near.length]
  const options=stops.filter(t=>!used.has(t.id)&&served(t.district))
   .sort((a,b)=>metresBetween(store.point.door,a.door)-metresBetween(store.point.door,b.door))
  if(!options.length)break
  // With 23 destinations, steps of three cover the full list for the nearest shop.
  const page=turn%stops.length
  const shift=(page*3+[0,2,6][offers.length])%options.length
  const candidates=[...options.slice(shift),...options.slice(0,shift)]
  if(recent&&candidates[0]?.id===recent)candidates.push(candidates.shift()!)
  for(const stop of candidates){
   const toStop=route(store.point.door,stop.door)
   if(!toStop.ok||toStop.ferries?.length||toStop.distance<15)continue
   used.add(stop.id)
   offers.push({store,stop,toStore,toStop,...quote(toStore.distance,toStop.distance,store.upstairs)})
   break
  }
 }
 return offers
}
