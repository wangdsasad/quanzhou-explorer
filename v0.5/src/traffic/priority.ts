import type {Person} from '../crowd/types'
import type {Context,Vehicle} from './flow'
import type {Movement} from './junctions'
import {locate,pose} from './routes'
import {motorGreen,pedestrianGreen} from './lights'

// Geometry is compared once per local pair, then cached weakly. A moving
// window can retain old paths until the last vehicle has cleared a junction.
const pairs=new WeakMap<Movement,WeakMap<Movement,boolean>>()
export function conflict(a:Movement,b:Movement){
 if(a.zone!==b.zone||a.kind==='crossing'&&b.kind==='crossing')return false
 if(a===b)return true
 let peers=pairs.get(a)
 if(!peers){peers=new WeakMap();pairs.set(a,peers)}
 const saved=peers.get(b)
 if(saved!==undefined)return saved
 const clearance=(a.radius+b.radius+.19)**2
 for(const p of a.points)for(const q of b.points){
  if((p[0]-q[0])**2+(p[1]-q[1])**2<clearance){peers.set(b,true);return true}
 }
 peers.set(b,false)
 return false
}
type Arrival={v:Vehicle,g:Movement,gap:number,priority:number}
export function junctionControl(){
 const occupied:Movement[]=[],arrivals:Arrival[]=[],test=pose()
 const totals={turns:0,right:0,left:0,through:0,walked:0,yields:0,queued:0,walking:0,
  signalWaits:0,signalPasses:0,signalWalks:0,merges:0,paired:0}
 const walkers=new Map<number,Movement>()
 const reserved=new Set<string>()
 function clear(){
  walkers.clear()
  for(const k of Object.keys(totals) as (keyof typeof totals)[])totals[k]=0
 }
 function emptyExit(v:Vehicle,g:Movement,cars:Vehicle[],frame?:Context){
  locate(v.path,g.leave+v.half+.75,test)
  const player=frame?.car
  if(player){
   const c=Math.abs(Math.sin(player.a)*test.dx+Math.cos(player.a)*test.dz)
   const s=Math.abs(Math.sin(player.a)*test.dz-Math.cos(player.a)*test.dx)
   const x=player.x-test.x,z=player.z-test.z
   if(Math.abs(x*test.dx+z*test.dz)<v.half+2.32*c+.95*s+.75&&
    Math.abs(x*test.dz-z*test.dx)<v.width+.95*c+2.32*s+.22)return false
  }
  for(const b of cars){
   if(v===b||b.speed>2.1)continue
   const dx=b.x-test.x,dz=b.z-test.z
   if(Math.abs(dx*test.dx+dz*test.dz)<b.half+v.half+.75&&
    Math.abs(dx*test.dz-dz*test.dx)<b.width+v.width+.22)return false
  }
  return true
 }
 function step(active:Vehicle[],people:Person[],frame?:Context,time=0){
  occupied.length=arrivals.length=0
  totals.queued=totals.walking=0
  for(const v of active){
   const gates=v.path.gates
   if(!gates?.length)continue
   while(v.gateIndex<gates.length&&v.s-v.half>gates[v.gateIndex].leave){
    const move=gates[v.gateIndex++],kind=move.kind
    if(move.phase!==undefined)totals.signalPasses++
    if(move.merge)totals.merges++
    if(move.paired)totals.paired++
    if(kind==='straight')totals.through++
    else if(kind==='right'||kind==='left'){totals.turns++;totals[kind]++}
    v.permit=undefined
   }
   const g=gates[v.gateIndex]
   if(!g)continue
   const gap=g.enter-v.s-v.half
   if(gap>Math.max(16,v.speed*2.3))continue
   // Slow riders crossing from the pedestrian street see the same two
   // lamps as walkers. The kerbside lanes use the main vehicle heads.
   const shared=v.path.kind==='walk'&&v.path.footGates?.[v.gateIndex]
   if(gap>=0&&!(shared?pedestrianGreen(shared,time):motorGreen(g,time))){
    if(!v.hold){totals.signalWaits++;totals.yields++}
    v.permit=undefined;v.hold=g;totals.queued++
    continue
   }
   if(v.permit===g&&v.wait>1&&gap>.25)v.permit=undefined
   if(v.permit===g||gap<-.05){
    v.permit=g;occupied.push(g);continue
   }
   arrivals.push({v,g,gap,priority:g.priority+v.wait*2.8-gap/Math.max(1,v.speed)})
  }
  // A pedestrian at the kerb requests the crossing. Vehicles already
  // committed finish first. New conflicting reservations wait for the far kerb.
  for(const [id,g] of walkers){
   const p=people.find(q=>q.id===id)
   if(!p||p.request!==g){
    if(p&&(p.sign>0?p.s>g.leave:p.s<g.enter)){
     totals.walked++
     if(g.phase!==undefined)totals.signalWalks++
    }
    walkers.delete(id)
   }
  }
  for(const p of people){
   const g=p.request
   if(!g||p.timer>0||p.reaction>0&&!p.permit)continue
   if(p.permit!==g&&!pedestrianGreen(g,time))continue
   if(p.permit!==g&&occupied.some(m=>conflict(g,m)))continue
   // Close a long continuous wave to newcomers. Everyone on the crossing
   // finishes before a waiting vehicle can take the next clear gap.
   // A vehicle waiting on *another* movement cannot use this gap. Do
   // not hold the pavement indefinitely on its behalf.
   if(!p.permit&&!(p.wait>=7.5)&&arrivals.some(a=>a.gap<1.5&&a.v.wait>7.5&&conflict(g,a.g)&&
    !occupied.some(m=>conflict(a.g,m))&&emptyExit(a.v,a.g,active,frame)))continue
   if(p.permit!==g)p.think=0
   p.permit=g;walkers.set(p.id,g);occupied.push(g);totals.walking++
  }
  arrivals.sort((a,b)=>b.priority-a.priority||a.v.id-b.v.id)
  reserved.clear()
  for(const {v,g,gap} of arrivals){
   const blocked=occupied.some(m=>conflict(g,m))||!emptyExit(v,g,active,frame)
   if(blocked){
    if(!v.hold)totals.yields++
    v.hold=g;totals.queued++
    // Close only conflicting approaches to new reservations while the
    // current wave clears. Never give the waiting vehicle a permit early.
    if(!reserved.has(g.zone)&&v.wait>=7.5&&gap<1.5&&emptyExit(v,g,active,frame)){
     reserved.add(g.zone);occupied.push(g)
    }
   }else{
    if(v.hold)v.think=0
    v.hold=undefined
    // Reserve at braking distance. Same-lane followers continue to use
    // the ordinary headway check upstream of the stop line.
    if(gap<=Math.max(1.45,v.speed*v.speed/(v.car?8.4:5.8)+v.speed*.28+.65)){
     v.permit=g;occupied.push(g)
    }
   }
  }
 }
 return {step,totals,clear}
}
