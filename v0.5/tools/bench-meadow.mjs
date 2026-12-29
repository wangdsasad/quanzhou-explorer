// Run the same two journeys with the grass layer off and on in one build.
// Enter lands the player, then the ordinary on-foot / ride controllers drive.
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve('验收/自然植被P1.7'),file='网上泉州·百镇漫游.html'
const results={errors:[],runs:[]}
const routes=[
 ['康美草地步行',-10713,-14064,.885,.464,7200,false],
 ['康美沿街骑行',-10837.895,-14059.42,439.44,-491.36,12500,true]
]
for(const variant of ['关闭植被','正式']){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800},offline:true})
  page.on('pageerror',e=>results.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))results.errors.push(m.text().slice(0,350))})
  page.on('request',r=>{if(/^https?:/i.test(r.url()))results.errors.push(r.url())})
  await page.addInitScript(()=>{
   const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
   bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
   window.city=()=>scenes.find(s=>s.userData.buildingStream)
   window.waitFrames=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
  })
  const path=resolve(process.argv[2]?resolve(root,process.argv[2]):'..',file)
  await page.goto(pathToFileURL(path).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
  await page.waitForFunction(()=>!document.querySelector('#loading'),null,{timeout:120000})
  if(variant==='关闭植被')await page.evaluate(()=>document.querySelector('[data-layer="meadow"]').click())
  const wait=n=>page.evaluate(n=>window.waitFrames(n),n)
  for(const [name,x,z,u,v,time,ride] of routes){
   assert.ok(await page.evaluate(([x,z])=>window.quanzhou.terrain.viewSite(x-4,z-4,15,4),[x,z]))
   await wait(36)
   // spawn parks the bike at the landing heading plus 0.88 radians.
   const yaw=Math.atan2(u,v)-(ride?.88:0)
   const turn=async angle=>{
    const delta=angle-yaw,dx=Math.atan2(Math.sin(delta),Math.cos(delta))/.0041
    await page.mouse.move(640-dx/2,400);await page.mouse.down()
    await page.mouse.move(640+dx/2,400);await page.mouse.up()
   }
   await turn(-Math.PI*.75)
   await page.keyboard.press('Enter');await wait(12)
   await turn(await page.evaluate(()=>window.quanzhou.state.yaw))
   if(ride){await page.keyboard.press('e');await wait(65)}
   await wait(48)
   await page.keyboard.down('w')
   const result=await page.evaluate(async time=>{
    const sample=()=>{
     const {x,z,god,ride,yaw}=window.quanzhou.state
     const n=window.city().userData.meadow
     return {x,z,god,ride,yaw,active:n.active,built:n.created,released:n.released,counts:{...n.counts}}
    }
    const frames=[],before=sample(),calls=[],tris=[]
    let t=performance.now(),start=t
    while(t-start<time){
     await new Promise(requestAnimationFrame)
     const now=performance.now(),q=window.quanzhou.state
     frames.push(+(now-t).toFixed(2));calls.push(q.draw);tris.push(q.tris);t=now
    }
    const after=sample(),distance=Math.hypot(after.x-before.x,after.z-before.z)
    const q=(a,f)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*f)-1]
    return {before,after,distance,frames,median:q(frames,.5),p95:q(frames,.95),p99:q(frames,.99),
     max:q(frames,1),long:frames.filter(v=>v>50).length,medianDraw:q(calls,.5),medianTris:q(tris,.5)}
   },time)
   await page.keyboard.up('w')
   results.runs.push({variant,name,...result})
   console.log(variant,name,result.distance.toFixed(2),result.p95,result.p99,result.long,result.before,result.after)
   assert.ok(!result.before.god&&!result.after.god&&result.before.ride===ride&&result.after.ride===ride)
   assert.equal(result.after.active>0,variant==='正式')
   if(!ride)assert.equal(result.before.counts.blades>0,variant==='正式')
   assert.deepEqual(results.errors,[])
  }
 }finally{
  await writeFile(resolve(root,process.argv[2]||'.','连续移动.json'),JSON.stringify(results,null,1)+'\n')
  await browser.close()
 }
}
for(const r of results.runs)assert.ok(r.distance>(r.before.ride?65:6),r.variant+' '+r.name+' 行程过短')
