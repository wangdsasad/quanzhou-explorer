// Isolate the population, culling and instance updates from the rest of the city.
// The timings are CPU submit preparation, not WebGL frame times or hardware FPS.
import {build} from 'vite'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import data from '../public/west.json' with {type:'json'}
const id=resolve('tools/traffic-bench-entry.ts')
const code=`
 import {createTraffic} from '../src/traffic'
 import {Bounds} from '../src/geometry'
 import * as T from 'three'
 window.simulate=(data)=>{
  const gl=new T.WebGLRenderer()
  gl.setSize(800,450)
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-155,155,155,-155,.075,550)
  const bike=new T.Group();bike.visible=false
  const player={x:16.7,z:8.06}
  scene.add(new T.HemisphereLight(0xffffff,0xffffff,2))
  cam.position.set(16.7,140,10);cam.lookAt(player.x,0,player.z)
  // Synthetic 5 km flat road with continuous sidewalk coverage, far from
  // the real clock tower. This isolates streaming from county map rendering.
  const points=[[4000,8000],[9000,8000]]
  const map={roads:[[10,1,0,points]],corridors:[{points}],offset:0,cuts:new Map(),floor:()=>0}
  const traffic=createTraffic(scene,cam,data,new Bounds(),[],bike,map)
  const measurements=[]
  const tick=(elapsed,hour=15)=>traffic.update(Math.min(.125,elapsed),elapsed,hour,player,true,false)
  for(let i=0;i<300;i++)tick(1/60)
  for(let j=0;j<120;j++){
   const t=performance.now()
   for(let i=0;i<30;i++)tick(1/60)
   measurements.push((performance.now()-t)/30)
  }
  measurements.sort((a,b)=>a-b)
  const snapshot=()=>{
   gl.render(scene,cam)
   const {cars,bikes,sidewalk,low,town,visible,triangles}=traffic.snapshot()
   return {cars,bikes,sidewalk,low,town,visible,triangles,draws:gl.info.render.calls,rendered:gl.info.render.triangles}
  }
  const normal=snapshot()
  for(let i=0;i<160;i++)tick(1/16)
  const reduced=snapshot()
  for(let i=0;i<480;i++)tick(1/60)
  const recovered=snapshot()
  const place=(x,z)=>{
   player.x=x;player.z=z
   cam.position.set(x,140,z+2);cam.lookAt(x,0,z)
   tick(1/60)
  }
  place(4500,8000)
  const landing=snapshot()
  const advance=()=>{
   player.x+=.2;cam.position.x=player.x
   tick(1/60)
  }
  // Check every frame of a 360 m ride, spanning several local lane
  // rebuilds. A reset would wipe out all continuing IDs in a single frame.
  let previous=new Set(traffic.snapshot().vehicles.map(v=>v.id))
  let minShared=Infinity,minCount=Infinity,maxCount=0,maxDistance=0
  for(let i=0;i<1800;i++){
   advance()
   const {town,vehicles,visible}=traffic.snapshot()
   if(!town||vehicles.length!==visible)throw new Error('Lost local road or vehicle at frame '+i)
   const next=new Set()
   let shared=0
   for(const v of vehicles){
    if(previous.has(v.id))shared++
    next.add(v.id)
    maxDistance=Math.max(maxDistance,Math.hypot(v.x-player.x,v.z-player.z))
   }
   minShared=Math.min(minShared,shared)
   minCount=Math.min(minCount,vehicles.length)
   maxCount=Math.max(maxCount,vehicles.length)
   previous=next
  }
  const moving=snapshot()
  // Run another 720 m without snapshots, assertion work or GL commands
  // inside the timed batches. p95 is for 30-frame averages.
  const batches=[]
  for(let j=0;j<120;j++){
   const t=performance.now()
   for(let i=0;i<30;i++)advance()
   batches.push((performance.now()-t)/30)
  }
  batches.sort((a,b)=>a-b)
  const synthetic={checkedMetres:360,timedMetres:720,minCount,maxCount,minShared,maxDistance,
   meanMs:batches.reduce((a,b)=>a+b,0)/batches.length,p95Ms:batches[114]}
  const afterRide=snapshot()
  traffic.update(1/60,1/60,15,player,true,true)
  const aerial=snapshot()
  tick(1/60)
  const landed=snapshot()
  place(6500,9000)
  const empty=snapshot()
  for(let i=0;i<60;i++)tick(1/16)
  place(6800,8000)
  const coldLow=snapshot()
  for(let i=0;i<360;i++)tick(1/60)
  place(16.7,8.06)
  const cityAgain=snapshot()
  return {normal,reduced,recovered,landing,moving,synthetic,afterRide,aerial,landed,empty,coldLow,cityAgain,
   multiDraw:gl.extensions.has('WEBGL_multi_draw'),medianMs:measurements[60],p95Ms:measurements[114]}
 }
`
const out=await build({configFile:false,publicDir:false,logLevel:'error',plugins:[{name:'bench',
 resolveId(name){if(name===id)return id},load(name){if(name===id)return code}
}],build:{write:false,lib:{entry:id,formats:['iife'],name:'Bench'}}})
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addScriptTag({content:out[0].output[0].code})
 const result=await p.evaluate(input=>window.simulate(input),data)
 console.log(result)
 const {normal,reduced,recovered,landing,moving,synthetic,afterRide,aerial,landed,empty,coldLow,cityAgain,multiDraw}=result
 assert.equal(normal.visible,28)
 assert.equal(normal.low,false)
 assert.ok(reduced.low&&reduced.visible<normal.visible)
 assert.equal(recovered.low,false)
 assert.ok(synthetic.minCount>0&&synthetic.maxCount<=14)
 assert.ok(synthetic.maxDistance<=115)
 assert.ok(synthetic.minShared>0)
 for(const s of [landing,moving,afterRide,landed,coldLow]){
  assert.ok(s.town&&s.cars>0&&s.bikes>0&&s.visible<=14)
  assert.equal(s.visible,s.cars+s.bikes)
 }
 assert.ok(!landing.low&&landing.cars===7&&landing.bikes===7&&landing.sidewalk>landing.bikes/2)
 assert.ok(coldLow.low&&coldLow.cars===4&&coldLow.bikes===4)
 assert.ok(!cityAgain.low&&!cityAgain.town)
 assert.equal(cityAgain.visible,28)
 for(const s of [aerial,empty]){
  assert.equal(s.cars+s.bikes,0)
  assert.equal(s.visible,0)
  assert.equal(s.draws,0)
  assert.equal(s.rendered,0)
  assert.equal(s.triangles,0)
 }
 for(const s of [normal,reduced,recovered,landing,moving,afterRide,landed,coldLow,cityAgain]){
  assert.ok(s.draws>0&&s.draws<=(multiDraw?2:s.visible+1))
  assert.ok(s.triangles>0)
  assert.equal(s.triangles,s.rendered)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
