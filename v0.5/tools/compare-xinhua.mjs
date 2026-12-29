// Run in v0.5, using two independent offline builds and the game's own controllers.
import assert from 'node:assert/strict'
import {readFile,stat,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'

const root=resolve('验收/新华路P1.5'),before=process.argv.includes('--before')
const variant=before?'P1':'P1.5',out=resolve(root,variant)
const file=resolve(out,'网上泉州·百镇漫游.html')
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
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 await page.goto(pathToFileURL(file).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading')||document.querySelector('#loading p')?.textContent.includes('失败'),null,{timeout:120000})
 assert.equal(await page.evaluate(()=>document.querySelector('#loading')?.innerText??null),null)
 await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
 for(const [id,name,s,t,h,d,hour=15.5] of poses){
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
   const samples=[]
   let last=await new Promise(requestAnimationFrame)
   for(let i=0;i<24;i++){const t=await new Promise(requestAnimationFrame);samples.push(+(t-last).toFixed(2));last=t}
   const {cam,camDirection,camFov,hour:at,god,draw,tris,x,z,ride,yaw,pitch}=window.quanzhou.state
   const scene=window.city(),stream=scene.userData.buildingStream,pilot=scene.userData.xinhua
   const all=samples.slice().sort((a,b)=>a-b)
   const crowd=window.quanzhou.crowd
   return {cam,camDirection,camFov,at,god,draw,tris,x,z,ride,yaw,pitch,stream,pilot,
    people:crowd.people.filter(p=>p.kind==='alley').map(({x,z,act,speed})=>[x,z,act,speed]),median:all[12],p95:all[22],samples}
  })
  report.shots.push({id,name,...record})
  console.log(variant,id,record.draw,record.tris,'yaw',record.yaw.toFixed(3),'pitch',record.pitch.toFixed(3),'at',record.at.toFixed(3),'landing',ground?Math.hypot(x-record.x,z-record.z).toFixed(2):'-')
  assert.ok(record.god!==ground&&record.tris>0&&!record.ride)
  await page.screenshot({path:resolve(out,id+'.jpg'),quality:96})
  assert.deepEqual(report.errors,[])
 }
 if(!before){
  const ref=JSON.parse(await readFile(resolve(root,'P1/report.json'),'utf8'))
  for(const r of report.shots){
   const old=ref.shots.find(o=>o.id===r.id)
   for(const k of ['cam','camDirection']){
    const delta=Math.hypot(...r[k].map((x,i)=>x-old[k][i]))
    assert.ok(delta<(k==='cam'?.002:.00035),r.id+' '+k+' '+delta)
   }
   assert.equal(r.camFov,old.camFov)
   assert.ok(r.pilot.active)
   assert.ok(Math.abs(old.at-r.at)<.02)
  }
 }
}finally{
 await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n')
 await browser.close()
}