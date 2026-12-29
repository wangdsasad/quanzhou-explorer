// Ground-level scenes with the ordinary game camera and an isolated offline browser.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve('验收/自然植被P1.7'),target=process.argv[2]||'正式'
const official=target==='正式',before=target==='改造前',out=resolve(dir,target)
const file=resolve(official?'..':out,'网上泉州·百镇漫游.html')
const report={target,errors:[],shots:[],tests:[]}
const sites=[
 ['康美-郊野',-10713,-14064,1.56,-.89,-.32],
 ['丰泽-草坪',1135.3,1177.6,1.63,-2.82,-.29],
 ['金井-楼间',571,37965,1.56,-.41,-.31],
 ['康美-屋后',-10739.4,-14086,1.75,-1.48,-.24],
 ['丰泽-棋桌',1151.7,1227,1.73,-1.53,-.21],
 ['清源山-林下',1528,-4628,1.66,2.25,-.36],
 ['西湖-公园',-438.1,-1771.4,1.62,2.9,-.24],
 ['西湖-水岸',-436.4,-1779.4,1.62,2.57,-.24],
 ['城东-岸边',1597.5,286,1.56,-1.9,-.27],
 ['公园-乔木',3345.8,942.4,1.65,-1.22,-.21],
 ['康美-路边',-10805.98,-14095.30,1.63,2.18,-.27],
 ['康美-菜地',-10826.3,-14133,1.85,-1.94,-.25],
 ['城东-公园',1606.2,289.9,1.63,.52,-.26],
 ['康美-草叶',-10711,-14071,1.52,.41,-.72],
 ['清源山-山野',1528,-4628,1.66,-.71,-.26],
 ['清源山-山脚',1475,-4631,1.68,-1.55,-.32],
 ['康美-花丛',-10741.2,-14086.8,1.58,-1.11,-.54],
 ['康美-院落',-10760.6,-14085.9,17,-1.9,-.83],
 ['康美-日落',-10713,-14064,1.56,-.89,-.32,18],
 ['丰泽-雨天',1135.3,1177.6,1.63,-2.82,-.29,15.5,true],
 ['金井-夜晚',571,37965,1.56,-.41,-.31,20]
]
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},offline:true})
 page.on('pageerror',e=>{if(report.errors.length>=5)return;console.log(e.message.slice(0,480));report.errors.push(e.message.slice(0,480))})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text())){if(report.errors.length>=5)return;console.log(m.text().slice(0,1200));report.errors.push(m.text().slice(0,1300))}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  const e=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  e.addEventListener('observe',evt=>{if(evt.detail.isScene)scenes.push(evt.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 const wait=n=>page.evaluate(n=>window.framesFor(n),n)
 const t=Date.now()
 await page.goto(pathToFileURL(file).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:120000})
 report.boot=Date.now()-t
 await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
 await wait(8)
 const stats=()=>page.evaluate(async()=>{
  const frames=[]
  let t=performance.now()
  for(let k=0;k<36;k++){
   await new Promise(requestAnimationFrame)
   const now=performance.now();frames.push(+(now-t).toFixed(2));t=now
  }
  const q=window.quanzhou.state,meadow=window.city().userData.meadow
  frames.sort((a,b)=>a-b)
  return {cam:q.cam,direction:q.camDirection,hour:q.hour,rain:q.wet,tris:q.tris,draw:q.draw,meadow,median:frames[17],p95:frames[34],max:frames[35]}
 })
 async function view([name,x,z,h,yaw,pitch,hour=15.5,rain=false]){
  assert.ok(await page.evaluate(([x,z,h,hour,rain])=>{
   const q=window.quanzhou
   for(let i=0;i<5&&Math.abs(q.state.hour-hour)>.12;i++)document.querySelector('#time').click()
   if(q.state.wet!==rain)document.querySelector('#weather').click()
   return q.terrain.viewSite(x-1,z-1,h,1)
  },[x,z,h,hour,rain]),name)
  await wait(12)
  const a=-Math.PI*.75-yaw,dx=Math.atan2(Math.sin(a),Math.cos(a))/.0041
  const dy=(Math.atan2(1-h,Math.SQRT2)-pitch)/.0034
  await page.mouse.move(640-dx/2,400-dy/2);await page.mouse.down();await page.mouse.move(640+dx/2,400+dy/2);await page.mouse.up()
  await wait(rain?100:38)
  if(!before)await page.waitForFunction(()=>window.city().userData.meadow.pending===0,null,{timeout:30000})
 }
 for(const site of sites){
  const [name]=site
  await view(site)
  const cur=await stats()
  if(!before){
   assert.equal(cur.meadow.pending,0,name+' 植被尚未加载完毕')
   if(['康美-郊野','丰泽-草坪','西湖-公园','清源山-山野','城东-岸边'].includes(name))
    assert.ok(cur.meadow.counts.blades>0,name+' 缺少近景草叶')
   if(name==='清源山-山野')assert.ok(cur.meadow.counts.fern>0)
   if(name==='康美-郊野')assert.ok(cur.meadow.counts.flower>0&&cur.meadow.counts.seed>0)
   cur.roots=await page.evaluate(()=>{
    const q=window.quanzhou,cam=q.state.cam
    let count=0,worst=0,closest=Infinity
    for(const m of window.city().children.find(n=>n.children.some(x=>x.userData.groundPlant))?.children??[]){
     const a=m.instanceMatrix.array
     for(let i=0;i<m.count;i++){
      const j=i*16+12,x=a[j],z=a[j+2]
      count++;worst=Math.max(worst,Math.abs(q.terrain.waterAt(x,z)-.077-a[j+1]))
      closest=Math.min(closest,Math.hypot(x-cam[0],z-cam[2]))
     }
    }
    return {count,worst,closest:Number.isFinite(closest)?closest:null}
   })
   assert.equal(cur.roots.count,Object.values(cur.meadow.counts).reduce((a,b)=>a+b,0),name)
   assert.ok(cur.roots.worst<.025,name+' 草根高差 '+cur.roots.worst)
   if(name==='康美-路边')assert.ok(cur.roots.closest>2,name+' 路面长草')
  }
  report.shots.push({name,...cur})
  const capture=()=>page.screenshot({path:resolve(out,name+'.jpg'),quality:93})
  try{await capture()}catch(error){
   if(!error.message.includes('Unable to capture screenshot'))throw error
   await wait(15);await capture()
  }
  await writeFile(resolve(out,'机位.json'),JSON.stringify(report,null,1))
  console.log(name,cur.meadow?.counts,cur.p95,cur.tris,cur.draw)
  assert.deepEqual(report.errors,[])
 }
 if(!before){
  await view(sites[0])
  const start=await stats()
  const toggle=()=>page.evaluate(()=>document.querySelector('[data-layer="meadow"]').click())
  const probes=()=>page.evaluate(()=>{const a=[];for(let i=-20;i<=20;i++)for(let j=-20;j<=20;j++)a.push(window.quanzhou.isWalkable(-10713+i,-14064+j));return a})
  const on=await probes()
  // Small turns must keep the exact same set of instances as the wind moves.
  await page.mouse.move(615,421);await page.mouse.down()
  for(let i=1;i<=24;i++){
   await page.mouse.move(615+2*i,421);await wait(1)
   const now=await page.evaluate(()=>window.city().userData.meadow)
   assert.deepEqual(now.counts,start.meadow.counts)
   assert.equal(now.created,start.meadow.created)
  }
  await page.mouse.up();report.turnSamples=24
  await toggle();await wait(5)
  const off=await stats()
  assert.equal(off.meadow.active,0);assert.equal(off.meadow.meshes,0);assert.deepEqual(await probes(),on)
  await toggle();await wait(58)
  await page.waitForFunction(()=>window.city().userData.meadow.pending===0,null,{timeout:30000})
  const back=await stats()
  assert.deepEqual(back.meadow.counts,start.meadow.counts)
  assert.ok(start.meadow.counts.blades>0&&start.meadow.counts.sward>0)
  await view(['高空',-10713,-14064,84,-.89,-1.32])
  const high=await stats()
  assert.equal(high.meadow.active,0)
  report.tests.push({on:start,off,back,high,walkable:on.length})
  assert.deepEqual(report.errors,[])
 }
}finally{
 await writeFile(resolve(out,'机位.json'),JSON.stringify(report,null,1))
 await browser.close()
}
