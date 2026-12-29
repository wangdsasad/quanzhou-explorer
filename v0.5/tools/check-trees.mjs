// Ground-level scenes with the ordinary game camera and an isolated offline browser.
import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve('验收/全图树木P1.8'),target=process.argv[2]||'正式'
const official=target==='正式',before=target==='改造前',out=resolve(dir,target)
const file=resolve(official?'..':out,'网上泉州·百镇漫游.html')
const extra=process.argv.includes('--extra')
const report=extra?JSON.parse(await readFile(resolve(out,'机位.json'),'utf8')):{target,errors:[],shots:[],tests:[]}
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
  if(!before)await page.waitForFunction(()=>!window.city().userData.meadow.pending&&!window.city().userData.arbor.pending,null,{timeout:30000})
 }

 const portraits=[['城东树皮',1607.72,297.3,1.64,-.45,.16],['城东枝梢',1618.5,299.9,1.63,1.22,.53],['西湖树下',-435.13,-1788.36,1.63,2.74,.33],['西湖根系',-434,-1787.8,1.64,2.5,.095]]
 const sites=[['丰泽',1135.3,1177.6,1.63,-2.82,.40],['城东',1606.2,289.9,1.63,.52,.32],['西湖',-436.4,-1779.4,1.62,2.57,.16],['金霞',-12326.62,-553.79,1.62,-.67,.09],['清源',1528,-4628,1.66,-.71,.14],['城东北侧',1607.2,291.35,1.63,.34,.24],['城东全树',1604.8,284.4,1.63,.42,.12],['西湖小径',-438.1,-1771.4,1.62,2.9,.18],['丰泽林缘',1151.7,1227,1.73,-1.53,.08],['山林',1475,-4631,1.68,-1.55,.16],['中兴街',32151.325,-23663.835,1.65,-1.56,.12],['康美',-10805.98,-14095.30,1.63,2.18,.18],['城东雨天',1606.2,289.9,1.63,.52,.32,15.5,true],['西湖傍晚',-436.4,-1779.4,1.62,2.57,.16,18],['金霞夜景',-12326.62,-553.79,1.62,-.67,.09,20],...portraits]
 if(extra)report.shots=report.shots.filter(s=>!portraits.some(p=>p[0]===s.name))
 for(const site of extra?portraits:sites){
  await view(site)
  await page.keyboard.press('Enter');await wait(55)
  const face=await page.evaluate(()=>window.quanzhou.state.camDirection)
  const a=Math.atan2(face[0],face[2])-site[4],dx=Math.atan2(Math.sin(a),Math.cos(a))/.0041,dy=(Math.asin(face[1])-site[5])/.0034
  await page.mouse.move(640-dx/2,400-dy/2);await page.mouse.down();await page.mouse.move(640+dx/2,400+dy/2);await page.mouse.up();await wait(50)
  const state=await page.evaluate(()=>{const s=window.city(),q=window.quanzhou.state,n=[];s.traverseVisible(o=>{if(o.name.includes('原有树冠补叶')||o.name.startsWith('行道树 · '))n.push(o.name)});return {arbor:s.userData.arbor,god:q.god,cam:q.cam,dir:q.camDirection,stream:s.userData.worldStreetStream?.trees,overstory:n.filter(k=>k.includes('补叶')).length,newStreet:n.filter(k=>k.startsWith('行道树')).length}})
  console.log(site[0],state.arbor?.active,state.arbor?.triangles,state.arbor?.pending)
  if(!before){
   assert.ok(state.arbor?.active>0&&state.arbor.full<=12&&state.arbor.active<=192)
   assert.equal(state.overstory,0)
   assert.equal(state.arbor.created-state.arbor.released,state.arbor.registered)
  }
  assert.equal(state.god,false)
  report.shots.push({name:site[0], ...state, ...await stats()})
  await page.screenshot({path:resolve(out,site[0]+'.jpg'),quality:94})
  await writeFile(resolve(out,'机位.json'),JSON.stringify(report,null,2))
 }
 assert.deepEqual(report.errors,[])
 if(official){assert.ok(report.shots.every(s=>s.arbor?.active>0))
 }
}finally{await browser.close()}
