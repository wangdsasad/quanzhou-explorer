// From v0.5: node --max-old-space-size=4096 tools/audit-crowd.mjs [--json]
// One shared static world, one seeded arrival per official town destination.
// No browser, network listener, dynamic infill pass or file output.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {Scene} from 'three'

const root=new URL('../../',import.meta.url)
const read=async file=>JSON.parse(await readFile(new URL('v0.5/'+file,root),'utf8'))
const entries=Object.entries(await read('src/roadRouterTowns.json'))
assert.equal(entries.length,100,'请核对百镇入口清单')
const now=()=>performance.now(),ms=n=>Number(n.toFixed(4))
const dt=1/60,frames=180
function timing(samples){
 if(!samples.length)return null
 const sorted=samples.slice().sort((a,b)=>a-b)
 const q=p=>ms(sorted[Math.ceil(sorted.length*p)-1])
 return {n:sorted.length,mean:ms(sorted.reduce((a,b)=>a+b,0)/sorted.length),median:q(.5),p95:q(.95),max:q(1)}
}
function record(people,styles,actions){
 for(const {style,act} of people){
  styles[style]=(styles[style]??0)+1
  actions[act]=(actions[act]??0)+1
 }
}

// As in tests/flight/sceneSource.mjs, expose only a read-only terrain query
// to the private SSR scene. A null floor alone can also mean a building.
function inspect(source,id){
 if(id.endsWith('/v0.5/src/county.ts'))return source.replace('stream,blocked,stats:','waterBlocked,stream,blocked,stats:')
 if(id.endsWith('/v0.5/src/views.ts'))return source.replace('return {floor,spawn,','return {waterBlocked:terrain.waterBlocked,floor,spawn,')
}
const vite=await createServer({
 root:fileURLToPath(root),configFile:false,appType:'custom',logLevel:'error',
 server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},
 plugins:[{name:'inspect-crowd-ground',enforce:'pre',transform:inspect}]
})
const gradient={addColorStop(){}}
globalThis.document={createElement(){
 const canvas={width:256,height:256}
 const ctx=new Proxy({canvas,fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},
 {get:(obj,key)=>key in obj?obj[key]:()=>{}})
 return Object.assign(canvas,{getContext:()=>ctx})
}}

try{
 const load=name=>vite.ssrLoadModule('/v0.5/'+name+'.ts')
 const {footpaths}=await load('src/crowd/paths')
 const {townLanes}=await vite.ssrLoadModule('/v0.5/src/traffic/towns.ts')
 const {roadIndex}=await vite.ssrLoadModule('/v0.5/src/traffic/routes.ts')
 const {closestStreet}=await load('src/streets')
 const {crowdFlow}=await load('src/crowd/flow')
 const start=now()
 const {random,Bounds}=await load('src/geometry')
 const {regionWorld}=await load('src/views')
 const {arcadeLots}=await load('src/arcadePlan')
 const {mergeArea,corridors}=await load('expansion/world/index')
 const {roadSlices}=await load('expansion/world/crossings')
 const {roadAccess,roadDirections}=await load('src/roadRouterData')
 const {createStations}=await load('src/transit/stations')
 const {city}=await load('src/city')
 const {clockTower,monastery}=await load('src/landmarks')
 const data=await read('public/west.json'),area=await read('public/region.json')
 const merged=mergeArea(area),{roads}=merged,offset=area.roads.length
 const scene=new Scene(),quarter=new Scene(),walls=new Bounds()
 scene.add(quarter)
 city(quarter,data,walls)
 clockTower(quarter,walls)
 monastery(quarter,data,walls)
 const region=regionWorld(scene,walls,area,arcadeLots(data))
 assert.equal(typeof region.waterBlocked,'function','请核对场景水面查询接口')
 for(const name of ['rideStreet','rideOld','rideNorth']){
  const m=await load('src/'+name)
  m[name](data,merged,walls,scene)
 }
 const {platforms}=createStations(scene,walls,region.floor,data,merged)
 const byId=new Map(corridors.map(c=>[c.id,c]))
 const {roadTags}=await load('src/roads/catalog')
 const map={roads,offset,corridors,stops:platforms,tags:roadTags,cuts:roadSlices(roads,offset,true),
  access:roadAccess(roads.length),directions:roadDirections(roads.length),floor:region.floor}
 const terrainMs=ms(now()-start)
 const building=now()
 const generate=townLanes(map,walls)
 let local
 const paths=footpaths({streets:(x,z)=>local(x,z,92),platforms,alleys:data.roads,floor:region.floor,streetAt:closestStreet},walls)
 const indexMs=ms(now()-building)
 if(process.argv.includes('--mixed')||process.argv.includes('--city-signals')){
  const {trafficFlow}=await load('src/traffic/flow')
  const {conflict}=await load('src/traffic/priority')
  const {auditMobility}=await import('./audit-mobility.mjs')
  await auditMobility({load,generate,trafficFlow,crowdFlow,footpaths,conflict,walls,platforms,data,region,closestStreet,
   towns:entries.map(([name,id])=>[name,...byId.get(id).entry]),timing})
 }else{
 const rows=[],queries=[],ticks=[]
 const styles0={},styles3={},acts0={},acts3={},townsByIssue={}
 for(const [name,id] of entries){
  const street=byId.get(id)
  assert.ok(street&&street.district+'/'+street.town===name,'未找到对应入口 '+name+' '+id)
  const [x,z]=street.entry
  const lanes=generate(x,z)
  let step
  do{step=lanes.next()}while(!step.done)
  local=roadIndex(step.value)
  const ctx={player:{x,z},heading:street.heading,hour:17,low:false,legacy:[],vehicles:[],ride:false}
  let routes=0,query=0,peak=0
  function measuredPaths(u,w){
   const t=now(),walks=paths(u,w),elapsed=now()-t
   queries.push(elapsed)
   query+=elapsed
   routes=walks.length
   return walks
  }
  const begin=now()
  const flow=crowdFlow(measuredPaths,walls,random(8051+rows.length))
  let people=flow.tick(dt,ctx)
  const spawnMs=ms(now()-begin),first=people.length
  record(people,styles0,acts0)
  // Copy coordinates before the simulation mutates its pooled Person objects.
  const origin=new Map(people.map(p=>[p.id,[p.position.x,p.position.z]]))
  const issues=new Map()
  function report(reason,frame,p){
   if(issues.has(reason))return
   townsByIssue[reason]=(townsByIssue[reason]??0)+1
   const where=p?' #'+p.id+' ('+p.position.x.toFixed(2)+','+p.position.z.toFixed(2)+')':''
   issues.set(reason,reason+' @'+frame+where)
  }
  function check(frame){
   peak=Math.max(peak,people.length)
   if(!Number.isFinite(flow.target))report('人数上限异常',frame)
   else if(people.length>flow.target)report('超过上限',frame)
   const seen=new Set()
   for(const p of people){
    if(seen.has(p.id))report('重复编号',frame,p)
    seen.add(p.id)
    if(!Number.isInteger(p.style)||p.style<0||!p.act)report('造型或动作异常',frame,p)
    const {x:u,y,z:w}=p.position
    if(![u,y,w,p.speed,p.dist2].every(Number.isFinite)){report('无效数值',frame,p);continue}
    const h=region.floor(u,w)
    if(h===null)report(region.waterBlocked(u,w)?'水面':'地形禁区',frame,p)
    else if(!Number.isFinite(h)||Math.abs(h-y)>.3)report('高度异常',frame,p)
    if(walls.obstructed(u,w,y,.18))report('墙体重叠',frame,p)
   }
  }
  check(0)
  let elapsed=0
  for(let k=1;k<=frames;k++){
   const t=now()
   people=flow.tick(dt,ctx)
   const cost=now()-t
   ticks.push(cost)
   elapsed+=cost
   check(k)
  }
  record(people,styles3,acts3)
  const retained=people.filter(p=>origin.has(p.id))
  const moved=retained.filter(p=>{
   const [u,w]=origin.get(p.id)
   return Math.hypot(p.position.x-u,p.position.z-w)>.1
  }).length
  if(!first)report('初次无人',0)
  if(!people.length)report('三秒后无人',frames)
  if(first&&people.length&&!moved)report('初始行人无可见位移',frames)
  rows.push({name,id,x,z,routes,target:flow.target,first,after:people.length,peak,retained:retained.length,
   moved,queryMs:ms(query),spawnMs,tickMs:ms(elapsed/frames),issues:[...issues.values()].join('、')})
 }
 const count=test=>rows.filter(test).length
 const sum=key=>rows.reduce((n,r)=>n+r[key],0)
 const summary={
  scope:'百镇入口 17 时静态场景。仅新增行人，无车流、旧行人、动态补景和 GPU 绘制。首帧含选路，逐帧校验在计时外。移动按同编号行人三秒净位移超过 0.1 米统计。',
  entries:rows.length,coveredFirst:count(r=>r.first),coveredAfter:count(r=>r.after),moving:count(r=>r.moved),
  first:sum('first'),after:sum('after'),retained:sum('retained'),moved:sum('moved'),maxPeople:Math.max(...rows.map(r=>r.peak)),
  styles0,styles3,acts0,acts3,invalidTowns:count(r=>r.issues),townsByIssue,terrainMs,indexMs,
  queryMs:timing(queries),spawnMs:timing(rows.map(r=>r.spawnMs)),tickMs:timing(ticks)
 }
 if(process.argv.includes('--json'))console.log(JSON.stringify({summary,rows}))
 else{
  console.table(rows.map(({id,x,z,issues,...row})=>row))
  console.log(summary)
  const issues=rows.filter(r=>r.issues)
  if(issues.length)console.table(issues.map(({name,id,x,z,issues})=>({name,id,x,z,issues})))
 }
 if(summary.invalidTowns)process.exitCode=1
 }
}finally{await vite.close()}
