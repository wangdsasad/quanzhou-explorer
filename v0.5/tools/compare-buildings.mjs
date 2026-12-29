// Capture both builds with the same production free-flight controller. Run from v0.5.
import assert from 'node:assert/strict'
import {mkdir,readFile,stat,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'

const root=resolve('验收/全图建筑P1')
const before=process.argv.includes('--before')
const variant=before?'P0':'P1',out=resolve(root,variant)
const file=resolve(before?root+'/基线':'..','网上泉州·百镇漫游.html')
const viewpoints=[
 ['skyline','城西片区 · 楼群层次',-942,-910,92,137,15.5],
 ['home','住宅 · 生活细节',6086,-33,24,39,15.5],
 ['night','住宅 · 夜间亮窗',6086,-33,24,39,20],
 ['outline','地图轮廓 · 屋顶与转角',338.2,-413.3,91,38,15.5],
 ['storeys','有层数记录的楼群',-1180.2,-2579.2,94,-45,15.5],
 ['avenue','街道低空 · 楼群',-1115.9,-2410.5,49,59,15.5]
]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const viewport={width:1440,height:810}
const report={variant,bytes:(await stat(file)).size,browser:browser.version(),viewport,errors:[],warnings:[],shots:[]}
await mkdir(out,{recursive:true})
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
 })
 await page.goto(pathToFileURL(file).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>!document.getElementById('loading')||document.querySelector('#loading p')?.textContent.includes('失败'),null,{timeout:90000})
 assert.equal(await page.evaluate(()=>document.querySelector('#loading')?.innerText??null),null)
 await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
 report.firstFrame=await page.evaluate(()=>window.quanzhou.terrain.startup.firstFrame)
 for(const [id,name,x,z,height,shift,hour] of viewpoints){
  const record=await page.evaluate(async([x,z,h,s,hour])=>{
   const q=window.quanzhou
   if(!q.terrain.viewSite(x,z,h,s))throw Error('invalid flight pose')
   for(let k=0;k<5&&q.state.hour!==hour;k++)document.getElementById('time').click()
   if(q.state.hour!==hour)throw Error('clock')
   const frame=()=>new Promise(requestAnimationFrame)
   for(let k=0;k<26;k++)await frame()
   const samples=[]
   for(let i=0;i<3;i++){
    let last=await frame()
    const dt=[]
    for(let k=0;k<16;k++){const t=await frame();dt.push(+(t-last).toFixed(2));last=t}
    samples.push(dt)
   }
   const {cam,camDirection,camFov,hour:at,god,draw,tris}=q.state
   const scene=window.city(),stream=scene.userData.buildingStream
   const all=samples.flat().sort((a,b)=>a-b)
   return {cam,camDirection,camFov,at,god,draw,tris,stream,median:all[24],p95:all[45],samples}
  },[x,z,height,shift,hour])
  assert.ok(record.god&&record.tris>0)
  report.shots.push({id,name,...record})
  console.log(variant,id,record.median,record.p95,record.draw,record.tris,record.stream.active)
  await page.screenshot({path:resolve(out,id+'.jpg'),quality:95})
  assert.deepEqual(report.errors,[])
 }
 if(!before){
  const ref=JSON.parse(await readFile(resolve(root,'P0/report.json'),'utf8'))
  assert.deepEqual(report.viewport,ref.viewport)
  assert.equal(report.browser,ref.browser)
  for(const r of report.shots){
   const old=ref.shots.find(o=>o.id===r.id)
   for(const k of ['cam','camDirection','camFov','at'])assert.deepEqual(r[k],old[k],r.id+' '+k)
   assert.ok(r.stream.estimated>0&&r.stream.outlines>0&&r.stream.tagged>0)
   assert.equal(r.stream.built-r.stream.released,r.stream.active)
  }
 }
}finally{
 await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n')
 await browser.close()
}
