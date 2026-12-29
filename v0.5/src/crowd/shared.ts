import type {TrafficGround} from '../traffic/render'
import type {Camera,Group,Scene} from 'three'
import type {Bounds,Region} from '../geometry'
import {createTraffic} from '../traffic'
import type {Obstacle} from '../traffic/flow'
import type {TownMap} from '../traffic/towns'
import {footpaths,type WalkMap} from './paths'
import {courtyardWalks} from './xinhuaWalks'
import {crowdFlow,density} from './flow'
import {crowdRenderer} from './render'
import type {CrowdContext,Person,Point} from './types'

type Legacy={neighbors:Group[],splash:(person:Group,t:number)=>void}

// Both editions share the active road index, frame-time hysteresis and the
// combined list used for vehicle yielding and the player's throwable props.
export function createCrowd(ground:TrafficGround,scene:Scene,camera:Camera,data:Region,walls:Bounds,bike:Group,
 life:Legacy,platforms:WalkMap['platforms'],map:TownMap,streetAt?:WalkMap['streetAt']){
 const people:Group[]=[]
 const traffic=createTraffic(scene,camera,data,walls,people,bike,{...map,stops:platforms},ground)
 const paths=footpaths({streets:traffic.streets,platforms,floor:map.floor,alleys:data.roads,streetAt},walls)
 const routes=import.meta.env.VITE_REAL_WORLD==='on'?courtyardWalks(paths,()=>!!scene.userData.xinhua?.active):paths
 const flow=crowdFlow(routes,walls),view=crowdRenderer(scene)
 const legacy=life.neighbors
 const context:CrowdContext={player:{x:0,z:0},vehicles:traffic.vehicles,legacy,low:false,hour:12,ride:false}
 let active:Person[]=[],dt=0,time=0
 function splash(root:Group,t:number){
  const a=active.find(p=>p.root===root)
  if(a){a.reaction=1.1;a.think=0}
  else life.splash(root,t)
 }
 function beforeTraffic(low:boolean,revision:number){
  context.low=low
  context.revision=revision
  // Keep the hand-authored, interactive characters in the budget. Never
  // register simplified models as articulated actors in the driving game.
  const limit=Math.ceil(density('scenic',context.hour,low)*(low?.63:1))
  if(legacy.length>limit){
   const {x,z}=context.player
   const d=(n:Group)=>(n.position.x-x)**2+(n.position.z-z)**2
   legacy.sort((a,b)=>d(a)-d(b))
   while(legacy.length>limit)legacy.pop()!.visible=false
  }
  active=flow.tick(dt,context)
  // Idle walkers keep their last path level. Never accumulate a previous lift.
  if(ground!=='flat')for(const {position:p,level} of active)p.y=level+ground.height(p.x,p.z)
  for(const root of legacy)people.push(root)
  for(const a of active)people.push(a.root)
  view.draw(active,camera,time,low)
  return active
 }
 function update(delta:number,elapsed:number,hour:number,clock:number,player:Point,heading:number,
  ride:boolean,skip:boolean,car?:Obstacle,playing=false){
  dt=delta;time=clock;people.length=0
  if(skip){
   flow.clear();view.hide();legacy.length=0
  }else{
   context.hour=hour;context.player=player;context.ride=ride;context.heading=heading
   context.parked=!ride&&bike.visible?bike.position:undefined
   context.car=car;context.playing=playing
  }
  traffic.update(dt,elapsed,hour,player,ride,skip,car,beforeTraffic)
  return flow.clearance
 }
 function snapshot(){
  return {target:flow.target,place:flow.place,low:context.low,legacy:legacy.length,
   count:active.length,visible:view.visible,triangles:view.triangles,visits:{...flow.visits},
   people:active.map(({id,position:{x,y,z},level,style,act,speed,route,request,permit,trip})=>({id,x,y,z,level,style,act,speed,
    destination:trip?.goal.kind,destinationId:trip?.goal.id,
    kind:permit?'crossing':route.kind,request:request?.zone,permit:permit?.zone,road:route.path.road}))}
 }
 return {update,people,splash,snapshot,traffic,get low(){return context.low},
  ...(import.meta.env.VITE_CLOCKREAL==='on'?{walkers:()=>active as readonly Person[]}:undefined)}
}
