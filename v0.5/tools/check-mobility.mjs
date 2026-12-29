// Repeatable geometry and right-of-way tests for the two production flows.
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {Scene} from 'three'
const hook=registerHooks({resolve(name,ctx,next){
 return next(name.startsWith('.')&&!/\.\w+$/.test(name)?name+'.ts':name,ctx)
}})
const {townLanes}=await import('../src/traffic/towns.ts')
const {trafficFlow}=await import('../src/traffic/flow.ts')
const {travelBands}=await import('../src/traffic/bands.ts')
const {expressRoads,signalDirections}=await import('../src/traffic/survey.ts')
const {footpaths}=await import('../src/crowd/paths.ts')
const {crowdFlow}=await import('../src/crowd/flow.ts')
const {conflict,junctionControl}=await import('../src/traffic/priority.ts')
const {pose,locate}=await import('../src/traffic/routes.ts')
const {crosswalks}=await import('../src/traffic/crosswalks.ts')
hook.deregister()
const floor=()=>0,walls={obstructed:()=>false},x=4000,z=3000,t=[x,z]
const h=[[x-220,z],[x+220,z]],v=[[x,z-240],t],through=[[x,z-240],[x,z+240]]
const seed=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
const {abs,hypot,min,max}=Math
const round=n=>+n.toFixed(4)
function survey(){
 const read=p=>JSON.parse(readFileSync(p+'.json','utf8'))
 const roads=['public/region','../v0.3/expansion/geo/base','expansion/region5/base'].flatMap(p=>read(p).roads)
 const access=read('src/roadRouterAccess'),extra=read('expansion/region5/roadMeta')
 const {offset,table,data}=read('src/roads/roadIndex'),bytes=Buffer.from(data,'base64')
 assert.equal(bytes.length/2+offset,roads.length)
 const flags=new Uint8Array(roads.length)
 for(const i of [...access.ban,...access.trunk])flags[i]|=1
 for(const i of access.raised)flags[i]|=2
 const stats={roads:roads.length,car:0,bike:0,foot:0,multi:0,shared:0,oneWay:0,expressHeld:0,expressEligible:0,pedestrian:0,
  badSideBySide:0,motorOnPedestrian:0}
 for(const [i,[w,k,bridge]] of roads.entries()){
  const tags=i<offset?undefined:table[bytes.readUInt16LE((i-offset)*2)],m=extra[i-access.end]
  if(m&&!m.walkable)flags[i]|=1
  if(bridge||m&&(m.bridge||m.tunnel||Number(m.layer)))flags[i]|=2
  const direction=signalDirections.get(i)??tags?.direction??0
  const bands=travelBands(w,k,flags[i],tags,direction,expressRoads.has(i))
  const cars=bands.filter(a=>a.kind==='car'),riders=bands.filter(a=>a.kind==='edge'),foot=bands.filter(a=>a.kind==='foot')
  if(flags[i]&2||tags?.restricted||tags?.separated)assert.equal(bands.length,0)
  if(flags[i]&1||tags?.noFoot)assert.equal(foot.length,0)
  if(tags?.noMotor)assert.equal(cars.length,0)
  if(tags?.noBike)assert.equal(riders.length,0)
  if(/^((motorway|trunk)(_link)?)$/.test(tags?.highway)){
   if(cars.length){
    stats.expressEligible++
    assert.ok(expressRoads.has(i)&&direction&&cars.length===bands.length)
   }else{stats.expressHeld++;assert.equal(bands.length,0)}
  }
  if(tags?.highway==='pedestrian'){
   stats.pedestrian++;if(cars.length||riders.length)stats.motorOnPedestrian++
  }
  if(direction){
   stats.oneWay++
   for(const a of [...cars,...riders])assert.equal(a.sign,direction)
  }
  for(const c of cars){
   assert.ok(abs(c.offset)+.96<=w/2)
   for(const b of cars)if(c!==b)assert.ok(abs(c.offset-b.offset)>1.92)
   for(const r of riders){
    const gap=abs(c.offset-r.offset)
    if(gap<1.63&&!(r.shared&&gap<.001&&r.sign===c.sign))stats.badSideBySide++
   }
  }
  if(cars.length)stats.car++
  if(riders.length)stats.bike++
  if(foot.length)stats.foot++
  if(cars.some(c=>c.slot>0))stats.multi++
  if(riders.some(b=>b.shared))stats.shared++
 }
 assert.equal(stats.badSideBySide,0)
 assert.equal(stats.motorOnPedestrian,0)
 return stats
}
function generate(roads,options={},solid=walls){
 const data={roads,cuts:new Map(),offset:0,corridors:[],floor,...options}
 const source=townLanes(data,solid)(x,z)
 let next
 do{next=source.next()}while(!next.done)
 return next.value
}
function topology(){
 const alley=generate([[4,1,0,[[x-12,z],[x+12,z]]]])
 assert.equal(alley.filter(p=>p.foot).length,1)
 assert.equal(alley.filter(p=>p.kind==='car').length,0)
 for(const direction of [-1,0,1]){
  const broad=generate([[13,1,0,h]],{directions:Int8Array.of(direction)})
  assert.equal(broad.filter(p=>p.foot).length,2)
  assert.equal(new Set(broad.filter(p=>p.kind==='car').map(p=>p.points[0][1])).size,4)
 }
 const ways=[[13,1,0,h],[6,1,0,v]]
 const scene=new Scene(),markings=crosswalks(scene,'flat')
 const group=generate(ways)
 markings.replace(group)
 assert.equal(markings.count,1)
 assert.equal(scene.children.length,1)
 const mesh=scene.children[0],geo=mesh.geometry,buffer=geo.attributes.position
 for(let i=0;i<geo.drawRange.count;i+=3){
  const x=buffer.getX(i),z=buffer.getZ(i)
  const up=(buffer.getZ(i+1)-z)*(buffer.getX(i+2)-x)-(buffer.getX(i+1)-x)*(buffer.getZ(i+2)-z)
  assert.ok(up>0,'路口两侧三角面都须朝上')
 }
 markings.show(false)
 assert.ok(!mesh.visible)
 markings.replace(group)
 assert.ok(mesh.visible&&buffer===geo.attributes.position)
 const bridge=generate(ways,{access:Uint8Array.of(0,2)})
 assert.ok(bridge.every(p=>!p.gates.length&&p.road===0))
 const reverse=generate(ways,{directions:Int8Array.of(0,-1)})
 assert.ok(!reverse.some(p=>p.road===1&&p.kind==='car'&&p.gates.some(g=>g.exit===0)))
 const cut=generate(ways,{cuts:new Map([[1,new Map([[0,[{start:192,end:240}]]])]])})
 assert.ok(cut.every(p=>!p.gates.length))
 const closed=generate(ways,{}, {obstructed:(u,w)=>abs(u-x)<.52&&abs(w-z+7.3)<.57})
 assert.ok(!closed.some(p=>p.gates.some(g=>g.kind==='crossing')))
 const one=generate([[13,1,0,h],[13,1,0,h.map(([x,z])=>[x,z-16])]],{directions:Int8Array.of(1,-1)})
 assert.equal(one.filter(r=>r.foot).length,2)
 const two=generate([[13,1,0,h],[8,1,0,v],[6,1,0,[[x+21.6,z],[x+21.6,z+200]]]])
 const zones=new Set(two.filter(p=>p.foot).flatMap(p=>p.gates.map(g=>g.zone)))
 assert.equal(zones.size,2)
 for(const road of [1,2]){
  assert.ok(two.some(p=>p.kind==='car'&&p.road===road&&p.gates[0]?.kind==='right'&&p.gates[0]?.exit===0))
 }
 assert.ok(two.some(p=>p.gates.length===2&&p.gates[1].enter-p.gates[0].leave>=6.1))
 return {narrowFoot:1,broadCar:4,outerPavements:2,staggered:zones.size,negativeCases:['不同层','反向单行','水面切口','受阻过街']}
}
function setUp(width,cross,low=false,random=11){
 const local=generate([[13,1,0,h],[width,1,0,cross?through:v]])
 const traffic=trafficFlow([],walls,seed(random))
 traffic.setRoutes(local)
 const paths=footpaths({streets:traffic.streets,platforms:[],alleys:[],floor,
  streetAt:()=>({street:{district:'南安',town:'乡',width:13,buildings:Array(5)}})},walls)
 const crowd=crowdFlow(paths,walls,seed(random===11?83:random))
 const f={player:{x:x+20,z:z+15},people:[],legacy:[],hour:17,low,ride:false,town:true,floor,vehicles:traffic.active}
 return {traffic,crowd,paths,f}
}
function exitTest(){
 const {traffic,paths}=setUp(6,false)
 const cars=traffic.streets(x,z).car.map(q=>q.path)
 const path=cars.find(p=>p.road===1&&p.gates[0]?.kind==='right')
 const g=path.gates[0],exit=pose()
 const v={path,s:g.enter-3,half:2.28,width:.96,speed:1.2,gateIndex:0,wait:0,car:true,id:1}
 locate(path,v.s,v)
 locate(path,g.leave+3,exit)
 const ctl=junctionControl(),other={...exit,id:2,half:2.28,width:.96,speed:0,path:{gates:[]}}
 ctl.step([v,other],[])
 assert.equal(v.hold,g)
 ctl.step([v],[],{car:{...exit,a:Math.atan2(exit.dx,exit.dz)}})
 assert.equal(v.hold,g)
 const gate=paths(x,z).flatMap(r=>r.path.gates).find(g=>g?.kind==='crossing')
 const walker={id:3,request:gate,timer:0,reaction:0}
 ctl.step([v],[walker])
 assert.equal(walker.permit,gate)
 assert.equal(v.hold,g)
 ctl.step([v],[])
 assert.equal(v.permit,g)
 const second={id:4,request:gate,timer:0,reaction:0}
 ctl.step([v],[second])
 assert.equal(second.permit,undefined)
 const bent=paths(x,z).filter(p=>p.path.road===1&&p.bends?.length)
 assert.equal(bent.length,2)
 return {blockedByQueue:true,blockedByPlayer:true,pedestrianFirst:true,committedTurnFirst:true,corners:bent.length}
}
function movingWindow(){
 const roads=[[13,1,0,[[x-1000,z],[x+1400,z]]]]
 for(let i=-3;i<=4;i++)roads.push([6,1,0,[[x+i*80,z-180],[x+i*80,z]]])
 const local=townLanes({roads,cuts:new Map(),floor},walls)
 const flow=trafficFlow([],walls,seed(98))
 const routes=footpaths({streets:flow.streets,platforms:[],alleys:[],floor},walls)
 const people=crowdFlow(routes,walls,seed(63))
 const frame={hour:17,low:false,town:true,floor,ride:true,legacy:[],revision:0,vehicles:flow.active}
 let anchor=Infinity,before=new Set(),continued=0
 for(let k=0;k<=500;k++){
  const px=k===500?x+890:x-272+k*1.2
  frame.player={x:px,z:z+7.5}
  const reload=abs(px-anchor)>46
  if(reload){
   anchor=px
   const build=local(px,z+7.5)
   let step
   do{step=build.next()}while(!step.done)
   flow.setRoutes(step.value)
   frame.revision++
  }
  frame.walkers=people.tick(1/15,frame)
  frame.people=frame.walkers.map(p=>p.root)
  const vs=flow.tick(1/15,frame)
  assert.ok(vs.length<=14&&vs.length>0)
  if(reload&&k>0){
   const retained=vs.some(p=>before.has(p.id))
   if(k===500)assert.ok(!retained&&vs.every(v=>abs(v.x-px)<100))
   else if(retained)continued++
  }
  before=new Set(vs.map(q=>q.id))
 }
 assert.equal(continued,frame.revision-2)
 return {speedMps:18,continued,teleportCleared:true}
}
function simulate(width,cross,dt,low=false,random=11){
 const {traffic,crowd,f}=setUp(width,cross,low,random)
 const samples=[],turns=new Set(),inTransit=new Set(),walks=new Map()
 let peak=0,removed=0,denied=0,wait=0,crossWait=0,violations=0,near=0,overlap=0,corners=0,parallel=0
 let prev=new Map()
 for(let i=0;i<Math.round(60/dt);i++){
  const begin=performance.now()
  f.walkers=crowd.tick(dt,f)
  f.people=f.walkers.map(q=>q.root)
  const vs=traffic.tick(dt,f)
  samples.push(performance.now()-begin)
  const current=new Map()
  peak=max(peak,vs.length)
  const granted=f.walkers.flatMap(p=>p.permit?[p.permit]:[])
  for(const p of f.walkers){
   const history=walks.get(p.id)
   if(history&&history.road!==p.route.path.road)corners++
   const delay=p.request&&!p.permit?(history?.delay??0)+dt:0
   crossWait=max(crossWait,delay)
   walks.set(p.id,{road:p.route.path.road,delay})
  }
  for(const a of vs){
   if(a.hold){
    wait=max(wait,a.wait)
    if(a.s+a.half>a.hold.enter+.001)denied++
   }
   if(a.permit){
    if(granted.some(g=>conflict(g,a.permit)))violations++
    if(a.permit.kind==='straight'&&granted.some(g=>g.kind==='crossing')&&a.speed>.5)parallel++
    granted.push(a.permit)
   }
   if(a.car&&a.path.road===1&&a.path.gates[0]?.kind==='right'&&a.path.gates[0].exit===0){
    if(a.permit)inTransit.add(a.id)
    if(a.gateIndex>0&&inTransit.has(a.id)&&a.x<x-11)turns.add(a.id)
   }
   assert.notEqual(a.path.kind,'walk')
   const d=hypot(a.x-x,a.z-z)
   if(d<13)current.set(a.id,d)
   for(const p of f.walkers){
    const u=p.position.x-a.x,w=p.position.z-a.z
    if(abs(u*a.dx+w*a.dz)<a.half+.16&&abs(u*a.dz-w*a.dx)<a.width+.21)near++
   }
   for(const b of vs){
    if(b.id>=a.id)continue
    const u=b.x-a.x,w=b.z-a.z
    if(abs(a.dx*b.dx+a.dz*b.dz)>.98&&abs(u*a.dx+w*a.dz)<a.half+b.half-.15&&
     abs(u*a.dz-w*a.dx)<a.width+b.width-.08)overlap++
   }
  }
  for(const id of prev.keys())if(!vs.some(a=>a.id===id))removed++
  prev=current
 }
 samples.sort((a,b)=>a-b)
 const q=p=>round(samples[Math.ceil(samples.length*p)-1])
 const result={width,cross,low,seed:random,hz:1/dt,seconds:60,peak,fromBranch:turns.size,removed,
  overLine:denied,conflicts:violations,walkerOverlap:near,parallelOverlap:overlap,corners,unblockedFrames:parallel,
  longestStop:round(wait),longestWalkWait:round(crossWait),...traffic.totals,cpuMedianMs:q(.5),cpuP95Ms:q(.95)}
 if(random===11)console.log(JSON.stringify(result))
 return result
}
const report={map:survey(),geometry:topology(),priority:exitTest(),moving:movingWindow(),runs:[
 simulate(8,false,1/30),simulate(6,false,1/30),simulate(6,false,1/8,true),simulate(8,true,1/30)
]}
console.log(report.map)
for(const r of report.runs){
 assert.ok(r.peak<=(r.low?8:14))
 for(const k of ['removed','overLine','conflicts','walkerOverlap','parallelOverlap'])assert.equal(r[k],0,k)
 assert.ok(r.walked>0&&r.yields>0)
 if(!r.cross&&!r.low)assert.ok(r.fromBranch&&r.unblockedFrames)
}
if(process.argv.includes('--stress')||process.argv.includes('--record')){
 const stats={cases:0,seconds:0,turns:0,corners:0,walked:0,removed:0,overLine:0,conflicts:0,
  walkerOverlap:0,parallelOverlap:0,longestWalkWait:0,longestStop:0}
 for(const width of [6,8])for(const cross of [false,true])for(const dt of [1/8,1/30])for(let s=1;s<=10;s++){
  const r=simulate(width,cross,dt,false,s)
  stats.cases++
  for(const k of ['seconds','turns','corners','walked','removed','overLine','conflicts','walkerOverlap','parallelOverlap'])
   stats[k]+=r[k]
  for(const k of ['longestWalkWait','longestStop'])stats[k]=max(stats[k],r[k])
 }
 console.log(stats)
 for(const k of ['removed','overLine','conflicts','walkerOverlap','parallelOverlap'])assert.equal(stats[k],0,k)
 assert.ok(stats.corners>0&&stats.longestWalkWait<30&&stats.longestStop<35)
 report.stress=stats
}
if(process.argv.includes('--record')){
 const out=process.argv.find(a=>a.startsWith('--out='))?.slice(6)||'验收/人车交通'
 mkdirSync(out,{recursive:true})
 writeFileSync(out+'/交通规则.json',JSON.stringify(report,null,2)+'\n')
}
