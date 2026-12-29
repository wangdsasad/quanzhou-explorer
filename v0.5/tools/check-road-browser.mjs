// Exercise the actual offline renderer and its camera, including stream
// recycling. Set QZ_OFFLINE_PREVIEW to test a staged single-file build.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {comparison} from './check-road-comparison.mjs'
const baseline=process.argv.includes('--before'),west=process.argv.includes('--west100')
const edition=west?'west100-v05.html':'网上泉州·百镇漫游.html'
const file=resolve(process.env.QZ_OFFLINE_PREVIEW||(west?'tests/integration':'..'),edition)
const out=resolve(process.env.QZ_ROAD_EVIDENCE||'验收/道路生成',baseline?'改造前':west?'西街':'改造后')
await mkdir(out,{recursive:true})
const shots=[
 ['中兴街',32264.55,-23664.92,-1.561,10,-.33],
 ['金霞路',-10571.05,-1396.62,-1.05,3.2,-.15],
 ['建设南路',21970.28,-14558.63,-.787,14,-.47],
 ['世纪大道',-1844.24,9577.62,.038,15,-.48],
 ['江滨南路',-14005.4,-5466.26,-1.579,15,-.44],
 ['西亭街',11670.5,-690.72,1.504,5,-.21],
 ['青龙巷',-121.64,2218.97,2.909,4,-.23],
 ['中兴街夜景',32264.55,-23664.92,-1.561,6,-.22,20]
]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const report={browser:browser.version(),edition,shots:[],errors:[]}
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 page.on('pageerror',e=>{console.error(e.message);report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text())){
  console.error(m.text().slice(0,650));report.errors.push(m.text().slice(0,1200))
 }})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.stream=()=>scenes.find(s=>s.userData.worldStreetStream)?.userData.worldStreetStream
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 const wait=n=>page.evaluate(n=>window.framesFor(n),n)
 await page.goto(pathToFileURL(file).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading')||document.querySelector('#loading p')?.textContent.includes('失败'),null,{timeout:120000})
 assert.equal(await page.evaluate(()=>document.getElementById('loading')?.innerText??null),null)
 await wait(5)
 const info=()=>page.evaluate(()=>{
  const {cam,camDirection,draw,tris,hour,god}=window.quanzhou.state
  return {cam,camDirection,draw,tris,hour,god,stream:window.stream(),terrain:window.quanzhou.terrain.enabled}
 })
 const initial=report.initial=await info()
 console.log('Started',edition,initial.draw,initial.tris)
 if(west){
  assert.ok(!initial.terrain&&!initial.stream&&initial.tris>1000)
  await page.screenshot({path:resolve(out,'西街.jpg'),quality:91})
 }else{
  assert.ok(initial.terrain&&initial.stream)
  await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
  for(const [name,x,z,yaw,h,pitch,hour=15.5] of shots){
   const ok=await page.evaluate(([x,z,h,hour])=>{
    const q=window.quanzhou
    for(let k=0;k<6&&q.state.hour!==hour;k++)document.getElementById('time').click()
    return q.terrain.viewSite(x-5,z-5,h,5)
   },[x,z,h,hour])
   assert.ok(ok)
   await wait(4)
   const [u,v,w]=(await info()).camDirection
   const da=Math.atan2(u,w)-yaw,dx=Math.round(Math.atan2(Math.sin(da),Math.cos(da))/.0041)
   const dy=Math.round((Math.asin(v)-pitch)/.0034)
   const ox=640-Math.round(dx/2),oy=360-Math.round(dy/2)
   await page.mouse.move(ox,oy);await page.mouse.down();await page.mouse.move(ox+dx,oy+dy);await page.mouse.up()
   await wait(10)
   await page.waitForFunction(()=>window.stream().pending===0,null,{timeout:60000})
   await wait(4)
   const state=await info()
   assert.ok(state.god&&state.tris>1000&&Math.abs(state.hour-hour)<.2)
   assert.ok(Math.hypot(state.cam[0]-x,state.cam[2]-z)<.1)
   if(!baseline){
    assert.ok(state.stream.loaded>0)
    if(name==='中兴街')assert.ok(state.stream.roads.centreMetres>20)
    if(name==='建设南路')assert.ok(state.stream.roads.centreMetres>40&&state.stream.roads.sideMetres>40&&state.stream.roads.posts>=2)
    if(name==='金霞路')assert.ok(state.stream.roads.guardMetres>20)
    if(name==='江滨南路')assert.ok(state.stream.roads.pairedMetres>20)
    if(name==='中兴街夜景')assert.ok(state.stream.roads.posts>=2&&state.stream.lights>0)
    if(name==='青龙巷')assert.ok(state.stream.roads.centreMetres<.01&&state.stream.roads.guardMetres<.01)
   }
   report.shots.push({name,...state})
   console.log(name,state.draw,state.tris,state.stream?.roads)
   await page.screenshot({path:resolve(out,name+'.jpg'),quality:92})
   assert.deepEqual(report.errors,[])
   await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,1)+'\n')
  }
  if(!baseline){
   const totals=report.shots.map(s=>s.stream.roads)
   assert.ok(totals.some(t=>t.posts>=2)&&totals.some(t=>t.sideMetres>10))
   await page.keyboard.press('Backquote');await wait(3)
   const off=await info()
   assert.equal(off.stream.loaded,0)
   assert.ok(Object.values(off.stream.roads).every(n=>Math.abs(n)<1e-6))
   await page.keyboard.press('Backquote');await wait(8)
   await page.waitForFunction(()=>window.stream().pending===0)
   const on=await info()
   assert.ok(on.stream.roads.centreMetres>20)
   const before=report.shots.at(-1).stream
   if(on.stream.request===before.request&&on.stream.loaded===before.loaded)
    for(const [k,v] of Object.entries(before.roads))assert.ok(Math.abs(on.stream.roads[k]-v)<1e-5,k+' drifted on reload')
   report.reloaded=on.stream.roads
   for(const name of ['中兴街','金霞路']){
    const id=name==='中兴街'?'q5-c-d7b9a43ff535f300':'q5-c-6dec1a3c949f3e4b'
    await page.evaluate(id=>{
     const q=window.quanzhou
     for(let k=0;k<6&&q.state.hour!==15.5;k++)document.getElementById('time').click()
     q.walkStreet(id)
    },id)
    await wait(21)
    const ground=await info()
    const traffic=await page.evaluate(()=>window.quanzhou.traffic)
    console.log('On foot',name,ground.god,ground.stream.roads,traffic.cars,traffic.bikes)
    assert.ok(!ground.god&&ground.stream.loaded>0&&traffic.cars>0&&traffic.bikes>0)
    report.shots.push({name:name+'落地',...ground,cars:traffic.cars,bikes:traffic.bikes})
    await page.screenshot({path:resolve(out,name+'落地.jpg'),quality:92})
   }
  }
 }
 assert.deepEqual(report.errors,[])
 await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,1)+'\n')
 if(!west&&!baseline)await comparison(out)
}finally{await browser.close()}
