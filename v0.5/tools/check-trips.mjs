// Deterministic tests of the production trip planner and controller. Node 24.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {Scene} from 'three'
const hook=registerHooks({
 resolve(name,ctx,next){return next(name.startsWith('.')&&!/\.\w+(\?raw)?$/.test(name)?name+'.ts':name,ctx)},
 load(url,ctx,next){
  if(!url.endsWith('?raw'))return next(url,ctx)
  return {shortCircuit:true,format:'module',source:'export default '+JSON.stringify(readFileSync(new URL(url),'utf8'))}
 }
})
const {townLanes}=await import('../src/traffic/towns.ts')
const {trafficFlow}=await import('../src/traffic/flow.ts')
const {roadIndex,locate}=await import('../src/traffic/routes.ts')
const {departures,preference,canLeave}=await import('../src/traffic/departures.ts')
const {signalState,pedestrianGreen}=await import('../src/traffic/lights.ts')
const {signalRenderer}=await import('../src/traffic/signals.ts')
const {junctionControl,conflict}=await import('../src/traffic/priority.ts')
const {expressRoads,signalDirections}=await import('../src/traffic/survey.ts')
const {signalSites,westJunction,westSignals,zoneOf}=await import('../src/traffic/urbanSignals.ts')
const {oldTownLanes}=await import('../src/traffic/lanes.ts')
const {outerLanes}=await import('../src/traffic/outerLanes.ts')
const {roadSlices}=await import('../expansion/world/crossings.ts')
const {crowdFlow}=await import('../src/crowd/flow.ts')
const {footpaths}=await import('../src/crowd/paths.ts')
hook.deregister()
const read=p=>JSON.parse(readFileSync(p+'.json','utf8'))
const roads=['public/region','../v0.3/expansion/geo/base','expansion/region5/base'].flatMap(p=>read(p).roads)
const {offset,table,data}=read('src/roads/roadIndex'),bytes=Buffer.from(data,'base64')
const tags=i=>i<offset?undefined:table[bytes.readUInt16LE((i-offset)*2)]
const rules=read('src/roadRouterAccess'),extra=read('expansion/region5/roadMeta')
const access=new Uint8Array(roads.length),directions=new Int8Array(roads.length)
for(const i of [...rules.ban,...rules.trunk])access[i]|=1
for(const i of rules.raised)access[i]|=2
for(let i=offset;i<roads.length;i++){
 const m=extra[i-rules.end]
 if(m&&!m.walkable)access[i]|=1
 if(m&&(m.bridge||m.tunnel||Number(m.layer)))access[i]|=2
 directions[i]=m?(m.oneway==='yes'?1:m.oneway==='-1'?-1:0):tags(i)?.direction??0
}
const walls={obstructed:()=>false},floor=()=>0
const seed=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
const corridors=['fz','lc','jn','js','region5'].flatMap(f=>read('expansion/'+f+'/corridors'))
const cuts=roadSlices(roads,offset,true)
const local=townLanes({roads,offset,tags,access,directions,cuts,corridors,floor},walls)
function routes(x,z,generate=local){
 const next=generate(x,z)
 let a
 do{a=next.next()}while(!a.done)
 return a.value
}
const blank={home:0,work:0,shop:0,station:0}
function arrivals(){
 const inlet=departures(seed(11))
 const home={...blank,home:9},work={...blank,work:9},shop={...blank,shop:9}
 const way=(key,from,to,kind='straight')=>({path:{trip:{key,from,to,rank:2},gates:[{kind}],points:[[0,0],[170,0]]}})
 const cars=[way('auto',home,work),way('auto',home,shop,'right')]
 const riders=[way('bike',home,shop)]
 assert.ok(preference(cars[0].path.trip,true,8)>preference(cars[1].path.trip,true,8))
 assert.ok(preference(cars[1].path.trip,false,12)>preference(cars[0].path.trip,false,12))
 assert.ok(preference({from:work,to:home},true,18)>preference({from:home,to:work},true,18))
 const tick=dt=>{inlet.tick(dt);return inlet.sample(0,0,8,false,1,cars,riders)}
 tick(0)
 assert.equal(inlet.metrics.entrances,2)
 for(let i=0;i<80;i++){
  tick(1)
  inlet.emit('car',false,14,()=>false)
 }
 const ok=()=>true
 const budget=tick(2)
 inlet.emit('car',false,14,ok)
 for(let i=0;i<10;i++){tick(.03);inlet.emit('car',false,14,ok)}
 inlet.emit('edge',false,14,ok)
 assert.ok(inlet.metrics.blocked>0&&inlet.metrics.peakCredit===1)
 assert.equal(inlet.metrics.releasedCars,1)
 assert.equal(inlet.metrics.releasedRiders,1)
 assert.ok(budget.cars+budget.riders<=14)
 return {...inlet.metrics}
}
function lights(){
 const x=6468.6,z=-1536.7,lanes=routes(x,z)
 const controlled=lanes.filter(l=>l.kind==='car').flatMap(l=>l.gates).filter(g=>g.phase!==undefined)
 assert.equal(new Set(controlled.map(g=>g.zone)).size,1)
 const approaches=new Set(controlled.map(g=>g.approach))
 assert.equal(approaches.size,4)
 const continuous=lanes.filter(l=>l.foot).flatMap(l=>l.gates).filter(g=>g.phase!==undefined&&g.leave-g.enter>16)
 assert.ok(continuous.length>=2)
 for(const g of continuous)assert.ok(pedestrianGreen(g,g.phase*25))
 const scene=new Scene(),lamps=signalRenderer(scene,'flat')
 lamps.replace(lanes)
 const groups=roadIndex(lanes)(x,z,92)
 const path=groups.car.map(q=>q.path).find(p=>p.gates[0]?.phase===0)
 const g=path.gates[0],walk=lanes.flatMap(l=>l.gates).find(a=>a.kind==='crossing'&&a.phase===1&&conflict(g,a))
 assert.ok(walk)
 const ctl=junctionControl(),v={id:1,path,s:g.enter-2.65,half:2.28,width:.96,wait:0,gateIndex:0,speed:1,car:true}
 locate(path,v.s,v)
 const p={id:1,request:walk,sign:1,s:walk.enter-.4,timer:0,reaction:0}
 const phases=[]
 for(const t of [0,19.99,20,22.99,23,25,44.99,45,48,49.99,50]){
  lamps.draw(t,true)
  const faces=lamps.snapshot()
  assert.ok(faces.some(a=>a.foot)&&faces.some(a=>!a.foot))
  assert.ok(faces.every(a=>a.state===(a.foot?(pedestrianGreen({...walk,phase:a.axis},t)?'green':'red'):signalState(a.axis,t))))
  phases.push([t,signalState(0,t),signalState(1,t)])
 }
 assert.deepEqual(phases.map(p=>p[1]),['green','green','amber','amber','red','red','red','red','red','red','green'])
 assert.ok(!pedestrianGreen(walk,44)&&pedestrianGreen(walk,25))
 ctl.step([v],[p],undefined,22)
 assert.equal(v.hold,g);assert.ok(!p.permit)
 ctl.step([v],[p],undefined,25)
 assert.equal(p.permit,walk);assert.equal(v.hold,g)
 ctl.step([v],[p],undefined,50)
 assert.equal(v.hold,g) // A slow pedestrian is still clearing the crossing.
 p.request=undefined;p.s=walk.leave+.1
 ctl.step([v],[p],undefined,51)
 assert.equal(v.permit,g)
 v.s=g.enter-1.9
 ctl.step([v],[],undefined,70.1)
 assert.equal(v.permit,g)
 v.s=g.leave+3
 ctl.step([v],[],undefined,72)
 assert.equal(ctl.totals.signalPasses,1);assert.equal(ctl.totals.signalWalks,1)
 const faces=lamps.snapshot().length
 assert.equal(scene.children.length,2)
 lamps.replace([]);lamps.draw(90,true)
 assert.ok(scene.children.every(m=>!m.visible&&m.count===0))
 return {phases,faces,approaches:[...approaches],continuous:continuous.length,
  cleared:ctl.totals.signalPasses,crossed:ctl.totals.signalWalks}
}
function westLights(){
 const lanes=oldTownLanes(read('public/west'),outerLanes(walls),walls)
 const lamps=signalRenderer(new Scene(),'flat')
 lamps.replace(westSignals(lanes))
 lamps.draw(25,true)
 const faces=lamps.snapshot()
 assert.equal(faces.filter(l=>l.foot).length,4)
 assert.equal(faces.filter(l=>!l.foot).length,2)
 assert.ok(faces.every(l=>l.zone===zoneOf(westJunction)&&l.state===(l.foot?'green':'red')))
 const groups=roadIndex(lanes)(westJunction.x,westJunction.z,92)
 const path=groups.walk.find(s=>s.path.footGates).path
 const rider=path.gates[0],pedestrian=path.footGates[0]
 assert.ok(!conflict(rider,pedestrian))
 assert.ok(groups.car.every(s=>conflict(s.path.gates[0],pedestrian)))
 const ctl=junctionControl(),v={id:1,path,s:rider.enter-1.4,half:1,width:.4,wait:0,gateIndex:0,speed:1,car:false}
 locate(path,v.s,v)
 ctl.step([v],[],undefined,25)
 assert.equal(v.permit,rider)
 ctl.step([v],[],undefined,38)
 assert.equal(v.hold,rider)
 assert.ok(!v.permit)
}
function divided(){
 const make=(gap,direction=1,grade=false)=>{
  const d=(9+gap)/2
  const g=townLanes({roads:[[9,1,0,[[-220,d],[220,d]]],[9,1,0,[[220,-d],[-220,-d]]],
   [8,1,grade?1:0,[[0,-220],[0,220]]]],tags:i=>({highway:'primary',direction:i===0?1:i===1?direction:0}),
   offset:0,corridors:[],cuts:new Map(),floor},walls)
  return routes(0,0,g)
 }
 const all=make(4.5),paired=all.flatMap(l=>l.gates).filter(g=>g.paired)
 assert.equal(new Set(paired.map(g=>g.zone)).size,1)
 assert.ok(paired.some(g=>g.kind==='right')&&!paired.some(g=>g.kind==='left'))
 const islands=ls=>ls.filter(l=>l.road===2&&l.foot&&l.gates.length===2)
 assert.equal(islands(all).length,2)
 assert.equal(islands(make(2)).length,0)
 assert.ok(!make(4.5,-1).some(l=>l.gates.some(g=>g.paired)))
 assert.ok(!make(4.5,1,true).some(l=>l.gates.length))
 const half=townLanes({roads:[[6,1,0,[[-28,0],[28,0]]]],floor,offset:0,corridors:[],cuts:new Map()},walls)
 const t=trafficFlow([],walls,seed(1))
 t.setRoutes(routes(0,0,half))
 const f={player:{x:0,z:0},people:[],hour:8,low:false,town:true,ride:false,floor}
 for(let i=0;i<300;i++)assert.ok(!t.tick(.1,f).some(v=>v.car))
 return {sharedZone:paired[0].zone,twoStage:islands(all).length,noIsland:islands(make(2)).length,deadEndCars:0}
}
function simulate(x,z,h,slow=false){
 const lanes=routes(x,z)
 const flow=trafficFlow([],walls,seed(11))
 flow.setRoutes(lanes)
 const paths=footpaths({streets:flow.streets,platforms:[],alleys:[],floor,
  streetAt:()=>({street:{district:'其他',town:'乡',width:13,buildings:Array(5)}})},walls)
 const crowd=crowdFlow(paths,walls,seed(83))
 const f={player:{x,z},hour:h,low:slow,town:true,floor,vehicles:flow.active,legacy:[],ride:false}
 const hz=slow?8:30,n=hz*60
 let cars=0,bikes=0,active=0,peak=0,queue=0,conflicts=0
 const goals={},ids=new Set()
 for(let i=0;i<n;i++){
  f.walkers=crowd.tick(1/hz,f)
  f.people=f.walkers.map(q=>q.root)
  const vs=flow.tick(1/hz,f)
  peak=Math.max(peak,vs.length)
  const claimed=[]
  for(const p of f.walkers){
   if(p.trip)active++
   if(p.permit)claimed.push(p.permit)
  }
  for(const v of vs){
   if(v.car)cars++
   else bikes++
   if(!ids.has(v.id)){goals[v.destination]=(goals[v.destination]??0)+1;ids.add(v.id)}
   if(v.hold)assert.ok(v.s+v.half<=v.hold.enter+.001)
   if(v.permit){
    if(claimed.some(g=>conflict(g,v.permit)))conflicts++
    claimed.push(v.permit)
    const g=v.permit
    if(g.phase!==undefined&&v.s+v.half<=g.enter)assert.equal(signalState(g.phase,flow.seconds),'green')
   }
   queue=Math.max(queue,v.wait)
  }
 }
 assert.equal(conflicts,0)
 assert.ok(peak<=(slow?8:14))
 const avg=a=>+(a/n).toFixed(2)
 return {x,z,h,slow,hz,peak,cars:avg(cars),riders:avg(bikes),aiming:avg(active),
  queueMax:+queue.toFixed(2),conflicts,goals,visits:crowd.visits,entrances:flow.demand.entrances,
  ...flow.totals,...flow.trips}
}
function moving(){
 const g=townLanes({roads:[[13,1,0,[[-2000,0],[2000,0]]]],floor,cuts:new Map(),offset:0,corridors:[]},walls)
 const flow=trafficFlow([],walls,seed(37))
 const f={player:{x:0,z:8},people:[],hour:8,low:false,town:true,ride:false,floor}
 let kept=0,peak=0
 for(let i=0;i<1800;i++){
  f.player.x=i*.37
  if(i%130===0)flow.setRoutes(routes(f.player.x+10,8,g))
  const prev=new Map(flow.active.map(v=>[v.id,[v.x,v.z]]))
  for(const v of flow.tick(1/30,f)){
   if(!prev.has(v.id))continue
   const [x,z]=prev.get(v.id)
   assert.ok(Math.hypot(x-v.x,z-v.z)<.7)
   if(i%130===0)kept++
  }
  peak=Math.max(peak,flow.active.length)
 }
 assert.ok(kept&&flow.trips.continued&&peak<=14)
 return {peak,kept,...flow.trips}
}
function stations(){
 const stops=[-25,25].map(x=>({x,z:5.5,y:0,heading:0,door:[x,5.5]}))
 const lines=townLanes({roads:[[8,1,0,[[-220,0],[220,0]]]],floor,cuts:new Map(),offset:0,corridors:[],stops},walls)
 const lanes=routes(0,0,lines),flow=trafficFlow([],walls,seed(9))
 flow.setRoutes(lanes)
 const targets=lanes.filter(l=>l.goals?.some(g=>g.kind==='station'))
 assert.equal(targets.length,1)
 assert.ok(targets[0].points.every(q=>q[1]>0))
 const paths=footpaths({streets:flow.streets,platforms:stops,alleys:[],floor,streetAt:()=>undefined},walls)
 const counts=[]
 let arrivals=0
 for(const hour of [8,12,23.5]){
  const crowd=crowdFlow(paths,walls,seed(83))
  const f={player:{x:0,z:7},hour,low:false,town:true,ride:false,legacy:[],vehicles:[],floor}
  const people=crowd.tick(.05,f).filter(q=>q.act==='stop')
  counts.push(people.length)
  for(const p of people)for(const stop of stops)assert.ok(Math.hypot(p.position.x-stop.door[0],p.position.z-stop.door[1])>1.6)
  for(let i=0;i<1200;i++)crowd.tick(.05,f)
  arrivals+=crowd.visits.station
 }
 assert.deepEqual(counts,[2,1,0])
 assert.ok(arrivals>0)
 return {waitingAtStart:counts,arrivals}
}
westLights()
const report={arrivals:arrivals(),stations:stations(),signals:lights(),divided:divided(),moving:moving()}
report.profiles=[]
for(const [x,z] of [[-23675.96,-22605.75],[22609.26,-27991.76]]){
 const [rush,meal,night]=[8,12,23.5].map(h=>simulate(x,z,h))
 assert.ok(rush.cars>meal.cars&&meal.riders>rush.riders&&night.cars+night.riders<meal.cars+meal.riders)
 report.profiles.push(rush,meal,night)
}
assert.ok(report.profiles[1].visits.shop>0&&report.profiles[3].visits.home>0)
assert.ok(report.profiles[1].riders>report.profiles[4].riders)
report.junctions=[simulate(6447.74,-1545.45,8),simulate(6468.6,-1536.7,8,true),
 simulate(-4510.43,15426.65,8),simulate(-6650,11098,8),simulate(10393.57,-11373.59,8)]
assert.ok(report.junctions.some(r=>r.signalWaits&&r.signalPasses)&&report.junctions.some(r=>r.signalWalks))
assert.ok(report.junctions[2].paired&&report.junctions[3].merges&&report.junctions[4].merges)
const save=(name,d)=>writeFileSync('验收/交通三四期/'+name+'.json',JSON.stringify(d,null,2)+'\n')
console.log('Functional checks',report.moving,'junctions',report.junctions.map(q=>[q.signalPasses,q.paired,q.merges]))
if(process.argv.includes('--record'))save('出行与信号',report)

// This pass intentionally removes scenery and uses real road cuts/layers.
// Audit the graph itself separately from audit-crowd's obstacle tests.
function sweep(){
 const generate=townLanes({roads,offset,tags,access,directions,cuts,corridors:[],floor},walls)
 const centres=new Map(),used=new Set(),fast=new Set(),paired=new Set(),lit=new Set(),merges=new Set()
 const stats={roads:roads.length,cells:0,journeys:0,turns:0,lookAhead:0,excludedNearbyEnds:0,
  reverse:0,crossLevel:0,acrossDivider:0,withoutExit:0,unverifiedFast:0,wrongLight:0}
 const examples=[]
 for(const [road,[,,bridge,p]] of roads.entries()){
  if(bridge||access[road]&2)continue
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z
   const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/114))
   for(let j=0;j<=n;j++){
    const a=x+j*dx/n,b=z+j*dz/n,key=Math.round(a/112)*65536+Math.round(b/112)
    if(!centres.has(key))centres.set(key,[a,b])
   }
  }
 }
 for(const [x,z] of centres.values()){
  stats.cells++
  for(const l of routes(x,z,generate)){
   if(!l.trip)continue
   stats.journeys++
   const sections=l.trip.sections
   if(l.trip.next.length>=2)stats.lookAhead++
   if(!canLeave(l,x,z,96))stats.excludedNearbyEnds++
   for(const {road,side} of sections){
    used.add(road)
    const d=signalDirections.get(road)??directions[road]
    if(d&&side!==d)stats.reverse++
    if(roads[road][2]||access[road]&2||tags(road)?.separated)stats.crossLevel++
    if(/^(trunk|motorway)/.test(tags(road)?.highway??'')){
     if(!expressRoads.has(road)||l.kind!=='car')stats.unverifiedFast++
     fast.add(road)
    }
   }
   for(const g of l.gates){
    if(g.kind!=='straight')stats.turns++
    if(g.paired)paired.add(g.zone)
    if(g.merge)merges.add(g.zone)
    if(g.phase!==undefined){
     lit.add(g.zone)
     if(!signalSites.has(g.zone))stats.wrongLight++
    }
    if(g.kind==='left'&&(g.paired||roads[g.approach][0]>=9.5||roads[g.exit][0]>=9.5))stats.acrossDivider++
    const next=sections.find(q=>q.road===g.exit&&Math.abs(q.from-g.leave)<.002)
    const tail=next?next.to-next.from:0
    if(tail<(l.kind==='car'?5.4:2.85)-.001){
     stats.withoutExit++
     if(examples.length<6)examples.push([x,z,g.zone,g.approach,g.exit,tail])
    }
   }
  }
 }
 Object.assign(stats,{usedRoads:used.size,express:fast.size,signalSites:lit.size,pairedSites:paired.size,mergeSites:merges.size})
 console.log(stats,examples)
 for(const k of ['reverse','crossLevel','acrossDivider','withoutExit','unverifiedFast','wrongLight'])assert.equal(stats[k],0,k)
 assert.equal(lit.size,signalSites.size)
 assert.ok(paired.size&&merges.size&&fast.size&&stats.lookAhead)
 return stats
}
if(process.argv.includes('--map')){
 const stats=sweep()
 if(process.argv.includes('--record'))save('全图拓扑',stats)
}
