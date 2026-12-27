// From v0.4: node --max-old-space-size=4096 tools/audit-town-traffic.mjs [--json]
// Exercise the live selection between city and local roads at all 100 destinations,
// and measure the cost of generating local roads in isolation.
// No renderer, live server, whole-world infill pass or output files.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {Scene} from 'three'

const root=new URL('../../',import.meta.url)
const read=async file=>JSON.parse(await readFile(new URL('v0.5/'+file,root),'utf8'))
const entries=Object.entries(await read('src/roadRouterTowns.json'))
assert.equal(entries.length,100,'百镇正式入口数量有变化，请核对入口清单')
const json=process.argv.includes('--json')
const now=()=>performance.now()
const ms=n=>Number(n.toFixed(3))
function timing(rows,key){
 const values=rows.map(r=>r[key]).sort((a,b)=>a-b)
 const q=p=>values[Math.ceil(p*values.length)-1]
 return {mean:ms(values.reduce((a,b)=>a+b,0)/values.length),median:q(.5),p95:q(.95),max:q(1)}
}

// The CPU-only scene uses canvas labels while constructing the static bounds.
// Match the headless canvas in tests/flight/sceneSource.mjs.
const gradient={addColorStop(){}}
globalThis.document={createElement(){
 const canvas={width:256,height:256}
 const ctx=new Proxy({canvas,fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},
 {get:(obj,key)=>key in obj?obj[key]:()=>{}})
 return Object.assign(canvas,{getContext:()=>ctx})
}}

const vite=await createServer({
 root:fileURLToPath(root),configFile:false,appType:'custom',logLevel:'error',
 server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}
})
try{
 const load=name=>vite.ssrLoadModule('/v0.5/'+name+'.ts')
 const {townLanes}=await vite.ssrLoadModule('/v0.4/src/traffic/towns.ts')
 const {trafficFlow}=await vite.ssrLoadModule('/v0.4/src/traffic/flow.ts')
 const {oldTownLanes}=await vite.ssrLoadModule('/v0.4/src/traffic/lanes.ts')
 const {outerLanes}=await vite.ssrLoadModule('/v0.4/src/traffic/outerLanes.ts')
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
 const merged=mergeArea(area),offset=area.roads.length,roads=merged.roads
 const scene=new Scene(),quarter=new Scene(),walls=new Bounds()
 scene.add(quarter)
 city(quarter,data,walls)
 clockTower(quarter,walls)
 monastery(quarter,data,walls)
 const region=regionWorld(scene,walls,area,arcadeLots(data))
 for(const name of ['rideStreet','rideOld','rideNorth']){
  const m=await load('src/'+name)
  m[name](data,merged,walls,scene)
 }
 createStations(scene,walls,region.floor,data,merged)
 const byId=new Map(corridors.map(c=>[c.id,c]))
 const terrainMs=ms(now()-start)
 const building=now()
 const query=townLanes({roads,offset,corridors,cuts:roadSlices(roads,offset,true),
  access:roadAccess(roads.length),directions:roadDirections(roads.length),floor:region.floor},walls)
 function generate(x,z){
  const work=query(x,z)
  let step
  do{step=work.next()}while(!step.done)
  return step.value
 }
 const indexMs=ms(now()-building)
 const cityLanes=oldTownLanes(data,outerLanes(walls),walls)
 const cityFlow=trafficFlow(cityLanes,walls,random(406))
 const rows=[]
 for(const [name,id] of entries){
  const street=byId.get(id)
  assert.ok(street&&street.district+'/'+street.town===name,'未找到对应入口 '+name+' '+id)
  const [x,z]=street.entry
  const t=now()
  const lanes=generate(x,z)
  const queryMs=ms(now()-t)
  const warm=now()
  const cached=generate(x,z)
  const warmMs=ms(now()-warm)
  assert.equal(cached.length,lanes.length,'同一地点查询结果不稳定 '+id)
  const town=!cityFlow.cityNear(x,z)
  const ctx={town,player:{x,z},people:[],ride:false,hour:12,low:false,floor:region.floor}
  const spawn=now()
  const flow=town?trafficFlow(lanes,walls,random(1082+rows.length)):cityFlow
  flow.clear()
  const vehicles=flow.tick(1/60,ctx)
  const spawnMs=ms(now()-spawn)
  const cars=vehicles.filter(v=>v.car).length,bikes=vehicles.length-cars
  const walk=vehicles.filter(v=>v.path.kind==='walk').length
  const initial=new Map(vehicles.map(v=>[v.id,[v.x,v.z]]))
  const issues=[]
  if(town&&!lanes.length)issues.push('无车道')
  if(vehicles.length>(town?14:28))issues.push('超出密度上限')
  if(!cars&&lanes.some(l=>l.kind==='car'&&l.points.some(([u,v])=>Math.hypot(x-u,z-v)<76)))issues.push('可通车但无汽车')
  if(!bikes)issues.push('无电动车')
  function check(){
   for(const v of flow.active){
    const {x:u,z:w,y,width}=v
    if(![u,w,y,v.speed].every(Number.isFinite))return '无效数值'
    const h=region.floor(u,w)
    if(h===null||Math.abs(h-y)>.3||walls.obstructed(u,w,y,width-.01))
     return v.path.kind+' 净空不足或无支撑 ('+u.toFixed(1)+','+w.toFixed(1)+')'
   }
  }
  const fault=check()
  const drive=now()
  for(let k=0;k<30;k++)flow.tick(1/60,ctx)
  const tickMs=ms((now()-drive)/30)
  const hazard=fault||check()
  if(hazard)issues.push(hazard)
  const moved=flow.active.filter(v=>{
   const p=initial.get(v.id)
   return p&&Math.hypot(v.x-p[0],v.z-p[1])>.1
  })
  if(cars&&!moved.some(v=>v.car))issues.push('汽车未移动')
  if(bikes&&!moved.some(v=>!v.car))issues.push('电动车未移动')
  rows.push({name,id,town,x,z,lanes:lanes.length,cars,bikes,walk,moved:moved.length,queryMs,warmMs,spawnMs,tickMs,
   issues:issues.join('、')})
 }
 const count=test=>rows.filter(test).length
 const sum=key=>rows.reduce((n,row)=>n+row[key],0)
 const summary={
  scope:'v0.5 百镇入口，按实机方式选用城市或乡镇车流。静态场景，无动态补景、行人和 GPU 绘制。选路单独测量完整乡镇查询。',
  townMode:count(r=>r.town),
  entries:rows.length,withVehicles:count(r=>r.cars+r.bikes>0),both:count(r=>r.cars&&r.bikes),
  paired:count(r=>r.cars&&r.cars===r.bikes),withSidewalk:count(r=>r.walk>0),
  clearAndMoving:count(r=>!r.issues),vehicles:sum('cars')+sum('bikes'),
  cars:sum('cars'),bikes:sum('bikes'),sidewalk:sum('walk'),
  terrainMs,indexMs,queryMs:timing(rows,'queryMs'),warmMs:timing(rows,'warmMs'),
  spawnMs:timing(rows,'spawnMs'),tickMs:timing(rows,'tickMs')
 }
 if(json)console.log(JSON.stringify({summary,rows}))
 else{
  console.table(rows.map(({name,lanes,cars,bikes,walk,moved,queryMs,warmMs,spawnMs})=>
   ({name,lanes,cars,bikes,walk,moved,queryMs,warmMs,spawnMs})))
  console.log(summary)
  const issues=rows.filter(r=>r.issues)
  if(issues.length)console.table(issues.map(({name,id,x,z,issues})=>({name,id,x,z,issues})))
 }
 assert.equal(summary.withVehicles,entries.length)
 assert.equal(summary.clearAndMoving,entries.length)
 assert.ok(summary.sidewalk>summary.bikes/2)
}finally{await vite.close()}
