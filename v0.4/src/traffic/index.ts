import type * as T from 'three'
import type {Bounds,Region} from '../geometry'
import {oldTownLanes} from './lanes'
import {outerLanes} from './outerLanes'
import {trafficFlow,largeColors,type Context,type Obstacle} from './flow'
import {trafficRenderer} from './render'
import {townLanes,type TownMap} from './towns'

export function createTraffic(scene:T.Scene,camera:T.Camera,data:Region,walls:Bounds,people:T.Group[],bike:T.Group,map?:TownMap){
 const flow=trafficFlow(oldTownLanes(data,outerLanes(walls),walls),walls)
 const view=trafficRenderer(scene)
 const local=map&&townLanes(map,walls)
 let checkX=Infinity,checkZ=Infinity,anchorX=Infinity,anchorZ=Infinity
 let pending:ReturnType<NonNullable<typeof local>>|undefined
 function selectRoads(x:number,z:number){
  if(!local)return
  if((x-checkX)**2+(z-checkZ)**2>18*18){
   checkX=x;checkZ=z
   const town=!flow.cityNear(x,z)
   if(town!==context.town){
    context.town=town
    pending=undefined
    anchorX=anchorZ=Infinity
    if(!town)flow.setRoutes()
   }
  }
  // Re-index only after travelling a block. Vehicles already driving keep
  // their current path until they leave the player's neighbourhood.
  if(!context.town)return
  const distance2=(x-anchorX)**2+(z-anchorZ)**2
  const arrived=distance2>76*76
  if(arrived||!pending&&distance2>46*46){
   pending=local(x,z)
   anchorX=x;anchorZ=z
  }
  if(!pending)return
  // Fetch the landing immediately on a teleport. On foot or behind the
  // wheel, prepare the next roads a direction at a time between frames.
  const until=performance.now()+1
  do{
   const step=pending.next()
   if(step.done){
    flow.setRoutes(step.value)
    pending=undefined
    break
   }
  }while(arrived||performance.now()<until)
 }
 const context:Context={player:{x:0,z:0},people,ride:false,hour:12,low:false,town:false,floor:map?.floor}
 let night=false,slow=0,fast=0
 function update(dt:number,elapsed:number,hour:number,player:{x:number,z:number},ride:boolean,skip:boolean,car?:Obstacle,beforeTraffic?:(low:boolean)=>void){
  night=hour>=18||hour<6
  if(skip){
   if(flow.active.length)flow.clear()
   view.hide();return
  }
  // Hysteresis: a single cold frame or returning from a menu is not a cue
  // to change density. Keep low-power mode until frames are stable again.
  if(elapsed>0&&elapsed<.5){
   if(context.low){
    fast=elapsed<.026?fast+dt:Math.max(0,fast-dt*2)
    if(fast>=5){context.low=false;fast=0}
   }else{
    slow=elapsed>.038?slow+dt:Math.max(0,slow-dt*2)
    if(slow>=2.5){context.low=true;slow=0}
   }
  }
  context.hour=hour;context.player=player;context.car=car;context.ride=ride
  selectRoads(player.x,player.z)
  beforeTraffic?.(context.low)
  context.parked=!ride&&bike.visible?bike.position:undefined
  context.people=people
  view.draw(flow.tick(dt,context),camera,night,context.low)
 }
 function snapshot(){
  let cars=0,sidewalk=0
  const vehicles=flow.active.map(a=>{
   if(a.car)cars++
   if(a.path.kind==='walk')sidewalk++
   return {id:a.id,kind:a.path.kind,x:a.x,y:a.y,z:a.z,speed:a.speed,shape:a.shape,paint:a.paint,
    color:!a.car&&a.shape===1?largeColors[a.paint]:undefined,lod:a.lod}
  })
  return {cars,bikes:vehicles.length-cars,sidewalk,night,town:context.town,low:context.low,visible:view.visible,triangles:view.triangles,vehicles}
 }
 return {update,snapshot,streets:flow.streets,vehicles:flow.active}
}
