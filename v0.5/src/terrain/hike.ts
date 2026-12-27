import type {Scene} from 'three'
import {names,type mountainRoute} from './route'
import {hikePlans,hikeRun,readBook,type HikeFrame,type HikePlan} from './hikeCore'
import {hikeMarkers} from './hikeMarkers'
import {hikePanel} from './hikePanel'
import './hike.css'

export type HikeOptions={
 scene:Scene,ridge:ReturnType<typeof mountainRoute>,groundAt:(x:number,z:number)=>number|null,
 open:()=>void,start:(s:number)=>boolean
}
const bookKey='qz.hike.book.v1'

// Mount after trailPanel. No simulation hook, global keys or scene nodes are
// needed for an ordinary mountain walk. Only the host can move the player.
export function createHike({scene,ridge,groundAt,open,start}:HikeOptions){
 let current:{plan:HikePlan,walk:ReturnType<typeof hikeRun>}|undefined
 let markers:ReturnType<typeof hikeMarkers>|undefined
 let ui:ReturnType<typeof hikePanel>|undefined
 let book:ReturnType<typeof readBook>={},local=true,finished=0,disposed=false
 let last:HikeFrame|undefined
 // The base map exposes station names separately and only includes one guide.
 const guide={index:0,names,stops:ridge.stops,at:ridge.at,nearest:ridge.nearest}
 const dialog=document.querySelector<HTMLDialogElement>('#terrainPanel')
 if(dialog&&hikePlans(guide).length){
  try{book=readBook(localStorage.getItem(bookKey))}catch{local=false}
  ui=hikePanel(dialog,{open,begin,leave,groundAt,sync(){
   if(current&&current.plan.route!==guide.index)leave()
   else refresh()
  }})
  refresh()
 }
 function refresh(){
  ui?.render(hikePlans(guide),book,current?.plan.id,local)
 }
 function leave(){
  if(!current)return
  current=undefined;last=undefined
  markers?.hide();ui?.hide();refresh()
 }
 function begin(plan:HikePlan){
  if(disposed||plan.route!==guide.index)return false
  const walk=hikeRun(plan,book[plan.id])
  // A host that rejects the spawn leaves the old chapter and its save intact.
  if(!start(walk.start))return false
  current={plan,walk};last=undefined;finished=0
  markers??=hikeMarkers(scene,groundAt)
  ui?.hide();refresh()
  return true
 }
 function tick(dt:number,x:number,z:number,yaw:number,onFoot:boolean,manual:boolean){
  if(!current||!ui||!markers)return
  const {plan,walk}=current
  if(ridge.direction||guide.index!==plan.route)return leave()
  if(![dt,x,z,yaw].every(Number.isFinite)||dt<=0)return
  const frame=walk.tick(dt,x,z,yaw,onFoot,manual)
  last=frame
  if(frame.cue==='away')return leave()
  if(!onFoot||frame.cue==='pause'){
   ui.hide();markers.hide()
   if(walk.complete)leave()
   return
  }
  if(frame.stamp){
   book[plan.id]=walk.checkpoint()
   if(local)try{localStorage.setItem(bookKey,JSON.stringify(book))}catch{local=false}
   refresh()
  }
  if(walk.complete){
   markers.hide()
   finished+=dt
   if(finished>=12)return leave()
  }else markers.show(plan,walk.index,frame.s,frame.focus,frame.cue==='return'?walk.verified:undefined)
  ui.show(plan,walk.index,walk.choice,frame,dt)
 }
 function dispose(){
  if(disposed)return
  disposed=true;current=undefined
  markers?.dispose();ui?.dispose()
  ui=undefined;markers=undefined
 }
 return {
  tick,dispose,
  get active(){return !!current},
  get forward(){return ui?.forward??0},get side(){return ui?.side??0},
  get state(){
   const walk=current?.walk,plan=current?.plan,mark=walk&&plan?.marks[walk.index]
   return {
    active:!!walk,id:plan?.id,route:plan?.route,index:walk?.index,verified:walk?.verified,
    cue:last?.cue,focus:last?.focus,complete:walk?.complete??false,
    target:mark&&{x:mark.x,z:mark.z,s:mark.s,look:{...mark.look},other:mark.other&&{...mark.other.look}},
    book:structuredClone(book),local
   }
  }
 }
}
