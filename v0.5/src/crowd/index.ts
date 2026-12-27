import {vehicleView} from '../terrain/traffic'
import {terrainY,relief} from '../terrain/height'
import type {Camera,Group,Scene} from 'three'
import type {Bounds,Region} from '../geometry'
import {createTraffic} from '../../../v0.4/src/traffic'
import type {Obstacle} from '../../../v0.4/src/traffic/flow'
import type {TownMap} from '../../../v0.4/src/traffic/towns'
import {footpaths,type WalkMap} from './paths'
import {crowdFlow,density} from './flow'
import {crowdRenderer} from './render'
import type {CrowdContext,Person,Point} from './types'

type Legacy={neighbors:Group[],splash:(person:Group,t:number)=>void}

// Both editions share the active road index, frame-time hysteresis and the
// combined list used for vehicle yielding and the player's throwable props.
export function createCrowd(scene:Scene,camera:Camera,data:Region,walls:Bounds,bike:Group,
 life:Legacy,platforms:WalkMap['platforms'],map:TownMap,streetAt?:WalkMap['streetAt']){
 const people:Group[]=[]
 const batch=vehicleView(camera)
 const traffic=createTraffic(scene,batch.camera,data,walls,people,bike,map)
 const paths=footpaths({streets:traffic.streets,platforms,floor:map.floor,alleys:data.roads,streetAt},walls)
 const flow=crowdFlow(paths,walls),view=crowdRenderer(scene)
 const legacy=life.neighbors
 const context:CrowdContext={player:{x:0,z:0},vehicles:traffic.vehicles,legacy,low:false,hour:12,ride:false}
 let active:Person[]=[],dt=0,time=0
 function splash(root:Group,t:number){
  const a=active.find(p=>p.root===root)
  if(a){a.reaction=1.1;a.think=0}
  else life.splash(root,t)
 }
 function beforeTraffic(low:boolean){
  context.low=low
  // Keep the hand-authored, interactive characters in the budget. Never
  // register simplified models as articulated actors in the driving game.
  const limit=Math.ceil(density('scenic',context.hour,low)*(low?.63:1))
  if(legacy.length>limit){
   const {x,z}=context.player
   const d=(n:Group)=>(n.position.x-x)**2+(n.position.z-z)**2
   legacy.sort((a,b)=>d(a)-d(b))
   while(legacy.length>limit)legacy.pop()!.visible=false
  }
  if(relief)for(const {position:p} of active)p.y-=terrainY(p.x,p.z)
  active=flow.tick(dt,context)
  if(relief)for(const {position:p} of active)p.y+=terrainY(p.x,p.z)
  for(const root of legacy)people.push(root)
  for(const a of active)people.push(a.root)
  view.draw(active,camera,time,low)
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
  batch.prepare(player.x,player.z)
  traffic.update(dt,elapsed,hour,player,ride,skip,car,beforeTraffic)
  if(!skip)batch.finish(scene)
  return flow.clearance
 }
 function snapshot(){
  return {target:flow.target,place:flow.place,low:context.low,legacy:legacy.length,
   count:active.length,visible:view.visible,triangles:view.triangles,
   people:active.map(({id,position:{x,y,z},style,act,speed,route})=>({id,x,y,z,style,act,speed,kind:route.kind}))}
 }
 return {update,people,splash,snapshot,traffic,get low(){return context.low}}
}
