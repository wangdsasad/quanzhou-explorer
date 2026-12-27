// Real pedestrian modules on synthetic level pavements. Only the CPU work
// of updating walkers and preparing geometry is timed, not WebGL or city FPS.
import {build} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

const entry=resolve('tools/crowd-bench-entry.ts')
const code=`
 import * as T from 'three'
 import {Bounds} from '../src/geometry'
 import {crowdFlow} from '../src/crowd/flow'
 import {footpaths} from '../src/crowd/paths'
 import {crowdRenderer} from '../src/crowd/render'
 import {roadIndex} from '../../v0.4/src/traffic/routes'

 window.measureCrowd=()=>{
  let seed=92173
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const gl=new T.WebGLRenderer()
  gl.setSize(640,360)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-90,90,90,-90,.1,300)
  scene.add(new T.HemisphereLight(0xffffff,0xa8acae,2))
  const walls=new Bounds()
  // A straight corridor follows the scenic-zone axis, with a second,
  // unconnected road several kilometres away for the cold-switch check.
  const lanes=[]
  for(const sign of [-1,1]){
   const a=-365-535*sign,b=-365+535*sign
   lanes.push({kind:'walk',points:[[a,.166*a+sign*3],[b,.166*b+sign*3]],speed:1,y:.015})
   lanes.push({kind:'walk',points:[[6200-sign*500,8000+sign*4],[6200+sign*500,8000+sign*4]],speed:1,y:.015})
  }
  const roads=roadIndex(lanes)
  let queries=0
  const paths=footpaths({streets:(x,z)=>{queries++;return roads(x,z,83)},
   alleys:[],floor:()=>0,platforms:[]},walls)
  const flow=crowdFlow(paths,walls,random),view=crowdRenderer(scene)
  const player={x:-86,z:-86*.166}
  const ctx={player,vehicles:[],legacy:[],low:false,hour:10,ride:false}
  let people=[],time=0
  const tick=(dx=0,dt=1/60)=>{
   player.x+=dx
   if(dx)player.z=player.x*.166
   camera.position.set(player.x,110,player.z+1)
   camera.lookAt(player.x,0,player.z)
   people=flow.tick(dt,ctx)
   view.draw(people,camera,time+=dt,ctx.low)
  }
  function shot(){
   gl.render(scene,camera)
   return {place:flow.place,target:flow.target,count:people.length,visible:view.visible,
    triangles:view.triangles,draws:gl.info.render.calls,rendered:gl.info.render.triangles}
  }
  function populate(hour,low=false){
   ctx.hour=hour;ctx.low=low
   for(let i=0;i<60;i++)tick()
   return shot()
  }
  const morning=populate(8),evening=populate(18),night=populate(2),reduced=populate(18,true)
  ctx.legacy=[new T.Group(),new T.Group(),new T.Group()]
  const shared=populate(18)
  ctx.legacy=[]
  const normal=populate(10)
  const near=()=>Math.max(...people.map(a=>Math.hypot(a.position.x-player.x,a.position.z-player.z)))
  const startQueries=queries
  let previous=new Map(people.map(p=>[p.id,p.position.x]))
  let fewest=Infinity,most=0,retained=Infinity,travel=0,farthest=0
  // Check every frame of 180 m of travel before timing a second section.
  for(let f=0;f<1800;f++){
   tick(-.1)
   if(people.length!==view.visible||people.length>flow.target)throw Error('Unexpected population at frame '+f)
   const current=new Map()
   let kept=0
   for(const p of people){
    const x=previous.get(p.id)
    if(x!==undefined){
     kept++
     if(Math.abs(x-p.position.x)>.1)throw Error('Walker jumped at frame '+f)
     travel+=Math.abs(x-p.position.x)
    }
    current.set(p.id,p.position.x)
   }
   fewest=Math.min(fewest,people.length)
   most=Math.max(most,people.length)
   retained=Math.min(retained,kept)
   farthest=Math.max(farthest,near())
   previous=current
  }
  const continuity={fewest,most,retained,farthest,travel,refreshes:queries-startQueries}
  const moving=shot()
  function bench(){
   const samples=[]
   for(let batch=0;batch<120;batch++){
    const t=performance.now()
    for(let i=0;i<30;i++)tick(-.05)
    samples.push((performance.now()-t)/30)
   }
   samples.sort((a,b)=>a-b)
   return {meanMs:samples.reduce((a,b)=>a+b,0)/samples.length,
    medianMs:samples[60],batchP95Ms:samples[114]}
  }
  const fullTiming=bench(),afterRide=shot()
  const slow=populate(10,true),lowTiming=bench()
  const afterLow=shot()
  // The shared traffic controller supplies the low flag. Also sample a
  // genuinely slow simulation step, outside the matched 60 Hz timing runs.
  for(let i=0;i<48;i++)tick(-.1,1/16)
  const slowStep=shot()
  ctx.low=false
  player.x=6200;player.z=8000;tick()
  const town=shot(),townRadius=near()
  camera.position.x+=500
  view.draw(people,camera,time,ctx.low)
  const culled=shot()
  player.x=9000;tick()
  const empty=shot()
  player.x=-86;player.z=player.x*.166;tick()
  const back=shot()
  flow.clear();view.hide()
  const hidden=shot()
  gl.dispose()
  return {morning,evening,night,reduced,shared,normal,moving,continuity,
   fullTiming,afterRide,slow,lowTiming,afterLow,slowStep,town,townRadius,culled,empty,back,hidden}
 }
`
const out=await build({configFile:false,publicDir:false,logLevel:'error',plugins:[{name:'crowd-bench',
 resolveId(name){if(name===entry)return entry},load(name){if(name===entry)return code}
}],build:{write:false,lib:{entry,formats:['iife'],name:'CrowdBench'}}})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addScriptTag({content:out[0].output.find(f=>f.isEntry).code})
 const result=await page.evaluate(()=>window.measureCrowd())
 const {continuity,fullTiming,lowTiming,townRadius,...frames}=result
 console.table(frames)
 console.log('Synthetic flat road, 180 m checked',continuity)
 console.log('CPU update and geometry preparation, 120 batches of 30 frames', {fullTiming,lowTiming})
 assert.deepEqual(errors,[])
 for(const [key,n] of Object.entries({morning:26,evening:32,night:5,reduced:16,normal:32,slow:16,town:6,back:32})){
  assert.equal(frames[key].target,n,key+' budget')
  assert.equal(frames[key].count,n,key+' active')
 }
 assert.equal(frames.town.place,'town')
 assert.equal(frames.slowStep.target,16)
 assert.ok(townRadius<=75.1)
 assert.equal(frames.shared.count+3,frames.shared.target)
 assert.ok(continuity.fewest>0&&continuity.most<=32&&continuity.farthest<=75.1)
 assert.ok(continuity.retained>0&&continuity.travel>180&&continuity.refreshes>=6)
 for(const [name,f] of Object.entries(frames)){
  assert.equal(f.triangles,f.rendered,name+' triangle count')
  if(['culled','empty','hidden'].includes(name)){
   assert.equal(f.visible+f.draws+f.triangles,0,name+' should not draw')
  }else{
   assert.ok(f.visible>0&&f.visible===f.count&&f.visible<=f.target,name+' visibility')
   assert.ok(f.draws>0&&f.draws<=2&&f.triangles>0,name+' crowd draw budget')
  }
 }
 assert.ok(frames.culled.count>0)
 assert.equal(frames.empty.count+frames.hidden.count,0)
}finally{await browser.close()}
