// Loaded by audit-crowd.mjs --mixed with the production static scene.
import assert from 'node:assert/strict'
const seed=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
const points=[['建设南路',21390.61,-13443.65,.975,.222,6,14154],
 ['金淘镇省道',-23675.96,-22605.75,.288,-.958,8,15860],
 ['中兴街',32420.20,-23666.4,-.063,-.998,6,20252],
 ['体育街信号口',6447.74,-1545.45],['东辅路信号口',5617,-304],['通源街信号口',6155,-1152],
 ['双幅路',-4510.43,15426.65],['快速路接续',-6650,11098],['双进口匝道合流',10393.57,-11373.59],
 ['香蜜湖路',22609.26,-27987.86],['玩家挡在通源街路口',6166,-1140.2],['玩家挡在快速路接续处',-6664.24,11098.21]]
// Stop on the pavement near each junction, as in the offline browser test.
export const cityViews=[
 ['西街与新华路',-720.41,-124.62,-719,-103.2],
 ['东街与南俊路',440.2,97.3,462,95.1],
 ['西湖街与新华路',-982.5,-1313.4,-960,-1323],
 ['义全街与天后路',-42.23,1707.23,-64,1707.4],
 ['迎津街与津坂路',784.84,1779.63,763,1773.7]
]
export async function auditMobility({load,generate,trafficFlow,crowdFlow,footpaths,conflict,walls,platforms,data,region,closestStreet,towns,timing}){
 const rows=[],ticks=[],cold=[],slices=[]
 const urban=process.argv.includes('--city-signals'),city=[]
 if(urban){
  const {oldTownLanes}=await load('src/traffic/lanes'),{outerLanes}=await load('src/traffic/outerLanes')
  const {westSignals}=await load('src/traffic/urbanSignals')
  city.push(...oldTownLanes(data,outerLanes(walls),walls))
  westSignals(city)
 }
 const queues=urban||process.argv.includes('--queues')
 if(queues)towns=[]
 const sites=urban?cityViews:queues?points.filter(p=>p[0].includes('信号口')||p[0].includes('合流')):[...towns,...points]
 for(const [name,ox,oz,a,b,w,branch] of sites){
  const x=urban?a:branch?ox+a*13-b*(w/2+.9):ox,z=urban?b:branch?oz+b*13+a*(w/2+.9):oz
  const key=Math.round(ox*100)+','+Math.round(oz*100)
  const traffic=trafficFlow(city,walls,seed(11))
  const f={player:{x,z},hour:17,low:false,town:!traffic.cityNear(x,z),ride:false,legacy:[],floor:region.floor}
  const begin=performance.now(),build=generate(x,z)
  let next={done:true,value:city}
  if(f.town)do{
   const start=performance.now()
   next=build.next()
   slices.push(performance.now()-start)
  }while(!next.done)
  const lanes=next.value
  if(f.town)traffic.setRoutes(lanes)
  const ms=performance.now()-begin
  cold.push(ms)
  const paths=footpaths({streets:traffic.streets,platforms,alleys:data.roads,floor:region.floor,streetAt:closestStreet},walls)
  const crowd=crowdFlow(paths,walls,seed(83))
  f.vehicles=traffic.active
  const gates=lanes.flatMap(l=>[...(l.gates??[]),...(l.footGates??[])])
  if(urban)assert.ok(gates.some(g=>g.zone===key&&g.phase!==undefined),name+' 无信号路线')
  const turns=lanes.filter(l=>l.kind==='car'&&l.road===branch&&l.gates?.some(g=>g.zone===key&&g.kind==='right')).length
  const junctionWalk=gates.filter(g=>g.zone===key&&g.kind==='crossing').length
  let peak=0,people=0,footRiders=0,conflicts=0,overLine=0,inside=0,departed=0
  const crossed=new Set(),turned=new Set(),exited=new Set()
  const fixed=rows.length>=towns.length
  const fps=fixed?30:15,seconds=queues?180:fixed?60:10
  const watch=[]
  let wait=0,walkWait=0,redEntry=0
  for(let i=0;i<fps*seconds;i++){
   const t=performance.now()
   f.walkers=crowd.tick(1/fps,f)
   f.people=f.walkers.map(p=>p.root)
   const cars=traffic.tick(1/fps,f)
   if(i)ticks.push(performance.now()-t)
   peak=Math.max(peak,cars.length)
   if(queues&&i%(15*fps)===15*fps-1){
    const delayed=cars.filter(c=>c.wait>25).map(c=>({id:c.id,road:c.path.road,wait:+c.wait.toFixed(1),
     at:[+c.x.toFixed(2),+c.z.toFixed(2)],hold:c.hold?.zone,permit:c.permit?.zone,turn:c.permit?.kind}))
    watch.push({second:(i+1)/fps,signals:traffic.totals.signalPasses,merges:traffic.totals.merges,delayed})
   }
   people=Math.max(people,f.walkers.length)
   const permits=f.walkers.flatMap(p=>p.permit?[p.permit]:[])
   for(const p of f.walkers)if(p.permit?.zone===key)crossed.add(p.id)
   for(const p of f.walkers)if(p.request&&!p.permit)walkWait=Math.max(walkWait,p.wait)
   for(const c of cars){
    wait=Math.max(wait,c.wait)
    if(c.permit?.phase!==undefined&&c.s+c.half<=c.permit.enter&&(traffic.seconds+c.permit.phase*25)%50>=20)redEntry++
    if(c.path.kind==='walk')footRiders++
    if(c.hold&&c.s+c.half>c.hold.enter+.001)overLine++
    if(c.permit){
     if(c.hold||permits.some(g=>conflict(g,c.permit)))conflicts++
     permits.push(c.permit)
    }
    if(c.permit?.zone===key){
     inside++
     if(c.car&&c.path.road===branch&&c.permit.kind==='right')turned.add(c.id)
    }
    if(turned.has(c.id)&&!exited.has(c.id)&&c.path.gates.slice(0,c.gateIndex).some(g=>g.zone===key)){
     exited.add(c.id);departed++
    }
   }
  }
  rows.push({name,x,z,seconds,buildMs:+ms.toFixed(3),lanes:lanes.length,
   sidewalks:lanes.filter(l=>l.foot).length,crossings:gates.filter(g=>g.kind==='crossing').length,
   peak,people,footRiders,overLine,conflicts,redEntry,...traffic.totals,...traffic.trips,...(queues?{watch}:{}),
   wait:+wait.toFixed(2),walkWait:+walkWait.toFixed(2),entrances:traffic.demand.entrances,
   fast:lanes.filter(l=>l.trip?.fast).length,lit:gates.filter(g=>g.phase!==undefined).length,
   goals:lanes.reduce((n,l)=>n+(l.goals?.length??0),0),visits:{...crowd.visits},
   ...(branch?{junction:{key,branch,turns,junctionWalk,inside,startedWalk:crossed.size,startedTurns:turned.size,departed}}:{})})
 }
 const summary={towns:towns.length,withPeople:rows.slice(0,towns.length).filter(r=>r.people).length,
  withVehicles:rows.slice(0,towns.length).filter(r=>r.peak).length,
  withCrossings:rows.slice(0,towns.length).filter(r=>r.crossings).length,
  peak:Math.max(...rows.map(r=>r.peak)),buildMs:timing(cold),sliceMs:timing(slices),tickMs:timing(ticks)}
 for(const k of ['turns','through','walked','footRiders','overLine','conflicts','nearEnds','redEntry','signalPasses','signalWalks','paired','merges'])summary[k]=rows.reduce((n,r)=>n+r[k],0)
 summary.withGoals=rows.slice(0,towns.length).filter(r=>r.goals).length
 summary.visits=rows.reduce((n,r)=>n+Object.values(r.visits).reduce((a,b)=>a+b,0),0)
 console.log(JSON.stringify({summary,rows}))
 assert.ok(summary.peak<=(urban?28:14)&&(urban||!summary.footRiders)&&!summary.overLine&&!summary.conflicts&&!summary.redEntry)
 if(queues){
  for(const row of rows){
   if(urban){
    assert.ok(row.signalWaits&&row.signalPasses&&row.signalWalks,row.name+' 无等灯、通行或过街记录')
    assert.ok(row.walkWait<100,row.name+' 行人连续两个信号周期未过街')
   }
   const progress=q=>q.signals+q.merges
   assert.ok(progress(row.watch.at(-1))>progress(row.watch[3]),row.name+' 首分钟后无车通过')
   assert.ok(row.wait<100,row.name+' 连续两个信号周期未移动')
  }
 }else{
  assert.equal(summary.withPeople,summary.towns)
  assert.equal(summary.withVehicles,summary.towns)
  assert.ok(summary.signalPasses&&summary.signalWalks&&summary.paired&&summary.merges&&summary.visits)
  assert.equal(summary.nearEnds,0)
 }
}
