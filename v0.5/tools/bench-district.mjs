// Run in v0.5, using two independent offline builds and the game's own controllers.
import assert from 'node:assert/strict'
import {readFile,stat,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'

import {mkdir} from 'node:fs/promises'
const root=resolve('验收/全图街区P1.5'),variant=process.argv[2]??'原样段',out=resolve(root,variant)
await mkdir(out,{recursive:true})
const file=resolve(variant==='原样段'?'验收/新华路P1.5/P1.5':out,'网上泉州·百镇漫游.html')
const poses=[
 ['walk','沿街步行',102.6,8.86,-.666,55],
 ['porch','门前与树池',115.1,8.54,-1.68,73],
 ['cross','对街望向住宅',131.3,-7.92,-1.855,149],
 ['garden','楼间入口',132.6,12.11,-1.9,34],
 ['lane','向北回望',165.8,9.115,-3.024,65],
 ['lobby','单元门与快递柜',142.05,8.12,-1.15,54],
 ['passage','小路与车棚',132.97,19.6,-1.833,41],
 ['court','后院步行',162.17,44.15,-1.245,41],
 ['sky','新华路低空',-1115.9,-2410.5,49,59],
 ['block','街区俯瞰',-1143,-2386,108,52],
 ['yard','庭院上空',-1168,-2381,60,-33],
 ['roof','住宅楼群',-1114,-2398,71,70],
 ['dusk','入夜后的街边',142.05,8.12,-1.15,54,20]
]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const viewport={width:1440,height:810}
const report={variant,bytes:(await stat(file)).size,browser:browser.version(),viewport,errors:[],warnings:[],shots:[]}
try{
 const page=await browser.newPage({offline:true,viewport,deviceScaleFactor:1})
 page.on('pageerror',e=>report.errors.push(e.message))
 page.on('console',m=>{
  if(m.type()==='error'||/GL_INVALID/.test(m.text()))report.errors.push(m.text().slice(0,1200))
  else if(m.type()==='warning')report.warnings.push(m.text().slice(0,500))
 })
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)
   if(typeof e.detail.renderBufferDirect==='function')window.glRenderer=e.detail})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 await page.goto(pathToFileURL(file).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading')||document.querySelector('#loading p')?.textContent.includes('失败'),null,{timeout:120000})
 assert.equal(await page.evaluate(()=>document.querySelector('#loading')?.innerText??null),null)
 await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
 await page.evaluate(()=>{
  const r=window.glRenderer
  if(!r)throw Error('no renderer')
  const draw=r.renderBufferDirect,cache=new WeakMap()
  let active=false
  window.resetStats=()=>{active=true;window.work={}}
  window.pauseStats=()=>{active=false;return window.work}
  r.renderBufferDirect=function(cam,scene,g,mat,o,group){
   if(!active)return draw.call(this,cam,scene,g,mat,o,group)
   let category=cache.get(o)
   if(!category){
    const labels=[]
    for(let p=o;p;p=p.parent)if(p.name)labels.push(p.name)
    const name=labels.join('/')
    category=/新华路/.test(name)?'street':/写实替身/.test(name)?'actors':
      /楼顶、入口与庭院/.test(name)?'building':/百镇 · 写实街道近景/.test(name)?'verge':
      /分层建筑立面/.test(name)?'facade':/泉州 · 百镇漫游/.test(name)?'county':'other'
    cache.set(o,category)
   }
   const key=(cam.isOrthographicCamera?'shadow.':'view.')+category
   const was=r.info.render.triangles
   const result=draw.call(this,cam,scene,g,mat,o,group)
   const total=window.work[key]??=[0,0];total[0]+=r.info.render.triangles-was;total[1]++
   return result
  }
 })
 for(const [id,name,s,t,h,d,hour=15.5] of poses.filter(q=>['garden','passage','court','cross','sky','block'].includes(q[0]))){
  const ground=s>=0
  const x=ground?-1056.8-.32943*s-.94418*t:s,z=ground?-2512.7+.94418*s-.32943*t:t
  await page.evaluate(async([x,z,h,d,hour,ground])=>{
   const q=window.quanzhou
   if(!q.terrain.viewSite(...(ground?[x-5,z-5,15,5]:[x,z,h,d])))throw Error('invalid pose')
   for(let k=0;k<6&&q.state.hour!==hour;k++)document.getElementById('time').click()
   if(q.state.hour!==hour)throw Error('time '+q.state.hour)
   await window.framesFor(6)
  },[x,z,h,d,hour,ground])
  if(ground){
   await page.mouse.move(720,405)
   await page.mouse.down()
   await page.mouse.move(720+Math.round((-Math.PI*.75-h)/.0041),405)
   await page.mouse.up()
   await page.keyboard.press('Enter')
   await page.evaluate(()=>window.framesFor(3))
   const yaw=await page.evaluate(()=>window.quanzhou.state.yaw)
   const delta=Math.round((yaw-h)/.0041)
   await page.mouse.move(720,405)
   await page.mouse.down()
   await page.mouse.move(720+delta,405-d)
   await page.mouse.up()
  }
  const record=await page.evaluate(async()=>{
   await window.framesFor(40)
   const samples=[],timings=[],triangles=[],calls=[],work={},n=54
   const median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length*.5)]
   const p95=xs=>[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*.95)-1]
   let last=await new Promise(requestAnimationFrame),clock=performance.now()
   window.resetStats()
   for(let k=0;k<n;k++){
    const t=await new Promise(requestAnimationFrame),now=performance.now()
    samples.push(+(t-last).toFixed(2));timings.push(+(now-clock).toFixed(2));clock=now;last=t
    const state=window.glRenderer.info.render
    triangles.push(state.triangles);calls.push(state.calls)
   }
   for(const [k,[v,c]] of Object.entries(window.pauseStats()))work[k]=[Math.round(v/n),+(c/n).toFixed(1)]
   const {cam,camDirection,camFov,hour:at,god,draw,tris,x,z,ride,yaw,pitch}=window.quanzhou.state
   const scene=window.city(),stream=scene.userData.buildingStream,pilot=scene.userData.xinhua,districts=scene.userData.districts
   return {cam,camDirection,camFov,at,god,draw,tris,x,z,ride,yaw,pitch,stream,pilot,districts,work,
    median:median(samples),p95:p95(samples),wallMedian:median(timings),wallP95:p95(timings),medianTris:median(triangles),medianCalls:median(calls),samples,timings,triangles,calls}
  })
  report.shots.push({id,name,...record})
  console.log(variant,id,record.wallMedian,record.wallP95,record.medianTris,record.medianCalls,JSON.stringify(record.work))
  assert.ok(record.god!==ground&&record.tris>0&&!record.ride)
  await page.screenshot({path:resolve(out,id+'.jpg'),quality:96})
  assert.deepEqual(report.errors,[])
 }
 if(variant!=='原样段'){
  const prev=JSON.parse(await readFile(resolve(root,'原样段/report.json'),'utf8'))
  for(const [i,r] of report.shots.entries()){
   const old=prev.shots[i]
   assert.equal(r.id,old.id)
   for(const k of ['cam','camDirection'])assert.ok(Math.hypot(...r[k].map((x,j)=>x-old[k][j]))<.002,k+' '+r.id)
   assert.equal(r.camFov,old.camFov)
  }
 }
}finally{
 await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n')
 await browser.close()
}