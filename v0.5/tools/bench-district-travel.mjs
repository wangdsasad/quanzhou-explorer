// In-motion samples. Keep the clock running; use the normal controllers.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {xinhuaPoint} from '../src/infillRoads.ts'
const root=resolve('验收/全图街区P1.5'),report={errors:[],routes:[]}
for(const variant of ['原样段','全图']){
 const file=variant==='原样段'?'验收/新华路P1.5/P1.5/网上泉州·百镇漫游.html':'../网上泉州·百镇漫游.html'
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:810},offline:true})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))report.errors.push(m.text().slice(0,400))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
  await p.addInitScript(()=>{
   const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
   bus.addEventListener('observe',e=>{
    if(e.detail.isScene)scenes.push(e.detail)
    if(typeof e.detail.renderBufferDirect==='function')window.renderer=e.detail
   })
   window.city=()=>scenes.find(s=>s.userData.buildingStream)
   window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
  })
  await p.goto(pathToFileURL(resolve(file)).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:80000})
  await p.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:60000})
  const wait=n=>p.evaluate(n=>window.framesFor(n),n)
  const {x,z}=xinhuaPoint(132.65,12.43)
  for(const [route,at,duration] of [['楼间步行',[x-5,z-5,15,5],4500],['低空穿越',[-1044,-2287,52,45],9650]]){
   const walk=route==='楼间步行'
   await p.evaluate(a=>{
    const q=window.quanzhou
    if(!q.terrain.viewSite(...a))throw Error('camera')
    for(let k=0;k<6&&q.state.hour!==15.5;k++)document.getElementById('time').click()
   },at)
   await wait(18)
   await p.mouse.move(720,405)
   if(walk){
    const target=Math.atan2(-.94418,-.32943)
    await p.mouse.down();await p.mouse.move(720+Math.round((-Math.PI*.75-target)/.0041),405);await p.mouse.up()
    await p.keyboard.press('Enter');await wait(6)
    const yaw=await p.evaluate(()=>window.quanzhou.state.yaw)
    await p.mouse.move(720,405);await p.mouse.down()
    await p.mouse.move(720+Math.round((yaw-target)/.0041),405-37);await p.mouse.up()
   }else{
    for(let i=0;i<4;i++){await p.mouse.wheel(0,-120);await wait(3)}
   }
   await wait(68)
   await p.keyboard.down('w')
   const result=await p.evaluate(async duration=>{
    const snapshot=()=>{
     const q=window.quanzhou.state,{buildingStream,districts}=window.city().userData
     return {x:q.x,z:q.z,cam:q.cam,god:q.god,ride:q.ride,hour:q.hour,stream:{...buildingStream},props:districts?.props}
    }
    const before=snapshot(),frames=[],counts=[],calls=[]
    const t0=performance.now()
    let t=t0
    while(t-t0<duration){
     await new Promise(requestAnimationFrame)
     const now=performance.now(),r=window.renderer.info.render
     frames.push(+(now-t).toFixed(2));counts.push(r.triangles);calls.push(r.calls)
     t=now
    }
    const after=snapshot()
    const q=(arr,f)=>[...arr].sort((a,b)=>a-b)[Math.ceil(arr.length*f)-1]
    const distance=before.god?Math.hypot(after.cam[0]-before.cam[0],after.cam[2]-before.cam[2]):Math.hypot(after.x-before.x,after.z-before.z)
    return {before,after,distance,ms:t-t0,n:frames.length,median:q(frames,.5),p95:q(frames,.95),p99:q(frames,.99),max:q(frames,1),
     long:frames.filter(v=>v>50).length,medianTris:q(counts,.5),p95Tris:q(counts,.95),medianCalls:q(calls,.5),frames}
   },duration)
   await p.keyboard.up('w')
   report.routes.push({variant,route,...result})
   const {distance,n,median,p95,p99,max,long,medianTris,medianCalls}=result
   console.log(variant,route,{distance,n,median,p95,p99,max,long,medianTris,medianCalls})
   assert.ok(result.before.god!==walk&&result.after.god!==walk&&distance>(walk?5:185))
   assert.deepEqual(report.errors,[])
  }
 }finally{
  await writeFile(resolve(root,'连续移动.json'),JSON.stringify(report,null,1)+'\n')
  await browser.close()
 }
}