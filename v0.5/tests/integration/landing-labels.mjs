import {game,fixTrial,trialDir} from '../../tools/footage-candidate.mjs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const offline=process.argv.includes('--offline'),path=(fixTrial?trialDir+'/':'tests/integration/')+(offline?'offline-':'')+'landings'
const server=offline?null:await createServer({server:{host:'127.0.0.1',port:5196,strictPort:true,hmr:false,watch:null}})
let browser
const results=[],errors=[]
try{
 await server?.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline,viewport:{width:1280,height:800}})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto((offline?pathToFileURL(resolve(game)).href:'http://127.0.0.1:5196/')+'#west',{waitUntil:'commit'})
 await p.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:90000})
 const ramps=await p.evaluate(()=>{
  const q=window.quanzhou,traces=[
   ['rw11-666',[21381.49,-12394.31],[21394.59,-12396.2]],
   ['rw11-579',[14389.16142857143,-4343.048571428571],[14377.85,-4425.13]],
   ['rw12-632',[23199.916666666668,-18210.93],[23264.11,-18201.42]],
   ['rw12-632',[23352.78,-18193.88],[23277.97,-18199.27]]
  ]
  const lower=traces.flatMap(([id,a,b])=>[[a,b],[b,a]].map(line=>({id,line,...q.inspectPath(line,.05)})))
  const upper=q.layers.filter(row=>traces.some(([id])=>row.id==='network:'+id)).map(layer=>{
   const {id,deck,heights}=layer
   const same=q.getSceneRoads(id).some(r=>JSON.stringify(r.heights)===JSON.stringify(heights)&&JSON.stringify(r.points)===JSON.stringify(deck))
   const route=q.getRoadLink(id)
   const paired=JSON.stringify(route.points)===JSON.stringify(layer.points)
   return {id,same,paired,checks:[route.points,route.points.slice().reverse(),deck,deck.slice().reverse()].map(path=>q.inspectPath(path,.05))}
  })
  const links=q.buildingLinks
  let samples=0,checked=0
  const failed=[]
  for(const {id,path} of links){
   const check=q.inspectPath(path,.2)
   checked++;samples+=check.samples
   if(!check.ok)failed.push({id,check})
  }
  const affected=q.getBuildingLink('q5-i-292c048ddb71c742')
  const door=affected.path[0]
  const approach=[affected.path,affected.path.slice().reverse()].map(path=>q.inspectPath(path,.05))
  const clearance=q.probePoint(...door)
  return {lower,upper,buildings:{checked,samples,failed},affected:{...affected,approach,clearance}}
 })
 await writeFile(path+'-ramps.json',JSON.stringify(ramps,null,2))
 assert.equal(ramps.buildings.checked,37087)
 assert.deepEqual(ramps.buildings.failed,[])
 assert.ok(ramps.affected.approach.every(t=>t.ok)&&!ramps.affected.clearance.blocked&&ramps.affected.clearance.floor!==null)
 assert.equal(ramps.lower.length,8)
 assert.equal(ramps.upper.length,3)
 assert.ok(ramps.lower.every(t=>t.ok)&&ramps.upper.every(t=>t.same&&t.paired&&t.checks.every(c=>c.ok)),JSON.stringify(ramps))
 console.log('Ramp and original street checks passed',ramps.lower.length,ramps.upper.length)
 const ids=await p.evaluate(()=>['base-lot:1542','base-lot:1543',...window.quanzhou.ferryRoutes.flatMap(r=>['dock:'+r.id+':0','dock:'+r.id+':1'])])
 for(const id of ids){
  await p.keyboard.press('m')
  await p.locator('#explorer[open]').waitFor()
  assert.ok(await p.evaluate(id=>window.quanzhouMap.focus(id),id),id)
  const point=await p.evaluate(()=>window.quanzhouMap.visible().selected)
  await p.locator('#explorer [data-action="walk"]').click()
  await p.waitForFunction(()=>!window.quanzhou.state.explorer)
  const test=await p.evaluate(({id,door,name})=>{
   const q=window.quanzhou,s=q.state,el=document.querySelector('#location-name')
   const service=q.ferryRoutes.find(r=>id.startsWith('dock:'+r.id+':'))
   const water=service?.water.at(id.endsWith(':1')?-1:0)
   const yawError=water?Math.abs(Math.atan2(Math.sin(s.yaw-Math.atan2(water[0]-s.x,water[1]-s.z)),Math.cos(s.yaw-Math.atan2(water[0]-s.x,water[1]-s.z)))):0
   const ship=water&&q.inspectGround(...water).some(h=>h.kind==='ferry'&&h.flags.ferryId===service.id)
   return {id,name,shown:el.textContent,district:document.querySelector('#location small').textContent,overflow:el.scrollWidth>el.clientWidth,metres:Math.hypot(s.x-door[0],s.z-door[1]),yawError,ship}
  },point)
  console.log(test)
  results.push(test)
  await p.screenshot({path:path+'-'+id.replaceAll(':','-')+'.jpg',quality:90})
  assert.equal(test.shown,point.name)
  assert.ok(!test.overflow&&test.metres<.01&&test.yawError<.001&&test.ship!==false,id)
 }
 const model='q5-i-292c048ddb71c742'
 await p.keyboard.press('m')
 await p.locator('#explorer[open]').waitFor()
 assert.ok(await p.evaluate(id=>window.quanzhouMap.focus(id),model))
 await p.locator('#explorer [data-action="walk"]').click()
 await p.waitForFunction(()=>!window.quanzhou.state.explorer)
 const ground=await p.evaluate(id=>{
  const q=window.quanzhou,{x,z,floor}=q.state,[a,b]=q.getBuildingLink(id).path[0]
  return {id,x,z,floor,error:Math.hypot(x-a,z-b),expected:q.floorAt(a,b),walkable:q.isWalkable(x,z)}
 },model)
 results.push(ground)
 await p.screenshot({path:path+'-632-door.jpg',quality:90})
 assert.ok(ground.walkable&&ground.error<.01&&Math.abs(ground.expected-ground.floor)<.01,JSON.stringify(ground))
 assert.deepEqual(errors,[])
}finally{
 await writeFile(path+'.json',JSON.stringify({results,errors},null,2))
 await browser?.close()
 await server?.close()
}
