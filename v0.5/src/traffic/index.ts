import type * as T from 'three'
import type {Bounds,Region} from '../geometry'
import {oldTownLanes} from './lanes'
import {outerLanes} from './outerLanes'
import {trafficFlow,largeColors,type Context,type Obstacle} from './flow'
import {trafficRenderer,type TrafficGround} from './render'
import {townLanes,type TownMap} from './towns'
import {crosswalks} from './crosswalks'
import {signalRenderer} from './signals'
import {westSignals,westJunction} from './urbanSignals'
import {period} from './destinations'
import type {Person} from '../crowd/types'

export function createTraffic(scene:T.Scene,camera:T.Camera,data:Region,walls:Bounds,people:T.Group[],bike:T.Group,map?:TownMap,ground:TrafficGround='flat'){
 const city=oldTownLanes(data,outerLanes(walls),walls)
 const west=westSignals(city)
 const flow=trafficFlow(city,walls)
 const view=trafficRenderer(scene,ground)
 const local=map&&townLanes(map,walls)
 const paint=crosswalks(scene,ground)
 const lights=signalRenderer(scene,ground),forward={x:0,z:0}
 let stats={fast:0,pairedRoutes:0,merge:0,goals:0,lookAhead:0}
 let prevX=Infinity,prevZ=Infinity
 let revision=0,buildMs=0,networkMs=0,routeCount=0,walkCount=0
 let westVisible=false
 let checkX=Infinity,checkZ=Infinity,anchorX=Infinity,anchorZ=Infinity
 let pending:ReturnType<NonNullable<typeof local>>|undefined
 function selectRoads(x:number,z:number,dt:number){
  if(!local)return
  const dx=x-prevX,dz=z-prevZ,d=Math.hypot(dx,dz),look=d<6&&d>.001&&dt>0?Math.max(0,Math.min(23,(d/dt-5)*1.5)):0
  prevX=x;prevZ=z
  if((x-checkX)**2+(z-checkZ)**2>18*18){
   checkX=x;checkZ=z
   const town=!flow.cityNear(x,z)
   const nearWest=!town&&(x-westJunction.x)**2+(z-westJunction.z)**2<165**2
   if(nearWest!==westVisible){
    westVisible=nearWest
    paint.replace(nearWest?west:[]);lights.replace(nearWest?west:[])
   }
   if(town!==context.town){
    context.town=town
    pending=undefined
    anchorX=anchorZ=Infinity
    if(!town){
     flow.setRoutes();routeCount=walkCount=0;revision++
     if(!nearWest){paint.replace([]);lights.replace([])}
     stats={fast:0,pairedRoutes:0,merge:0,goals:0,lookAhead:0}
    }
   }
  }
  // Re-index only after travelling a block. Vehicles already driving keep
  // their current path until they leave the player's neighbourhood.
  if(!context.town)return
  const distance2=(x-anchorX)**2+(z-anchorZ)**2
  const arrived=distance2>76*76
  if(arrived||!pending&&distance2>46*46){
   pending=look?local(x+dx/d*look,z+dz/d*look):local(x,z)
   stats.lookAhead=look
   buildMs=0
   anchorX=x;anchorZ=z
  }
  if(!pending)return
  // Fetch the landing immediately on a teleport. On foot or behind the
  // wheel, prepare the next roads a direction at a time between frames.
  const start=performance.now(),until=start+1
  do{
   const step=pending.next()
   if(step.done){
    flow.setRoutes(step.value)
    paint.replace(step.value)
    lights.replace(step.value)
    stats.fast=stats.pairedRoutes=stats.merge=stats.goals=0
    for(const lane of step.value){
     if(lane.trip?.fast)stats.fast++
     if(lane.gates?.some(g=>g.paired))stats.pairedRoutes++
     if(lane.gates?.some(g=>g.merge))stats.merge++
     stats.goals+=lane.goals?.length??0
    }
    routeCount=step.value.filter(l=>l.kind==='car').length
    walkCount=step.value.filter(l=>l.foot).length
    revision++
    pending=undefined
    break
   }
  }while(arrived||performance.now()<until)
  buildMs+=performance.now()-start
  if(!pending)networkMs=buildMs
 }
 const context:Context={player:{x:0,z:0},people,ride:false,hour:12,low:false,town:false,floor:map?.floor}
 let night=false,slow=0,fast=0
 function update(dt:number,elapsed:number,hour:number,player:{x:number,z:number},ride:boolean,skip:boolean,car?:Obstacle,beforeTraffic?:(low:boolean,revision:number)=>Person[]){
  night=hour>=18||hour<6
  paint.show(!skip)
  if(skip){
   lights.draw(flow.seconds,false)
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
  forward.x=-camera.matrixWorld.elements[8];forward.z=-camera.matrixWorld.elements[10]
  context.forward=forward
  selectRoads(player.x,player.z,dt)
  context.walkers=beforeTraffic?.(context.low,revision)
  context.parked=!ride&&bike.visible?bike.position:undefined
  context.people=people
  view.draw(flow.tick(dt,context),camera,night,context.low)
  lights.draw(flow.seconds,true)
 }
 function snapshot(){
  let cars=0,sidewalk=0
  const vehicles=flow.active.map(a=>{
   if(a.car)cars++
   if(a.path.kind==='walk')sidewalk++
   return {id:a.id,kind:a.path.kind,x:a.x,y:a.y,z:a.z,speed:a.speed,shape:a.shape,paint:a.paint,
    road:a.path.road,slot:a.path.slot,shared:a.path.shared,waiting:a.hold?.zone,turn:a.permit?.kind,
    destination:a.destination,entry:a.path.trip?.key,nextRoads:a.path.trip?.next,
    fast:a.path.trip?.fast,phase:a.path.gates?.[a.gateIndex]?.phase,
    zone:a.permit?.zone,dx:a.dx,dz:a.dz,next:a.path.gates?.[a.gateIndex]?.kind,
    color:!a.car&&a.shape===1?largeColors[a.paint]:undefined,lod:a.lod}
  })
  return {cars,bikes:vehicles.length-cars,sidewalk,night,town:context.town,low:context.low,visible:view.visible,triangles:view.triangles,vehicles,
   network:{revision,networkMs,routeCount,walkCount,crossings:paint.count,...flow.totals,...stats,...flow.trips,
    seconds:flow.seconds,lights:lights.snapshot(),period:period(context.hour),demand:{...flow.demand}}}
 }
 return {update,snapshot,streets:flow.streets,vehicles:flow.active}
}
