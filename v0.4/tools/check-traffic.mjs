import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const args=process.argv.slice(2)
assert.ok(args.length===0||(args.length===1&&['--drive','--towns','--west'].includes(args[0])),
 'Usage: node tools/check-traffic.mjs [--drive|--towns|--west]')
const mode=args[0]==='--drive'?'轿车试驾':args[0]==='--towns'?'百镇漫游':args[0]==='--west'?'西街100米样板':'逐街漫游'
const file=new URL('../../网上泉州·'+mode+'.html',import.meta.url)
const dir=fileURLToPath(new URL('../tests/traffic/',import.meta.url))
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',
 args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1120,height:672}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(String(e));console.error(String(e).slice(0,400))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,400))}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 // Run the actual offline game loop at controlled intervals. Leave unrelated
 // RAF callbacks alone, and use the same 125 ms cap as the production loop.
 await page.addInitScript(()=>{
  const native=window.requestAnimationFrame.bind(window)
  let loop,time
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!loop||loop===fn)){loop=fn;return -1}
   return native(fn)
  }
  window.advanceTraffic=frames=>{
   time??=performance.now()
   for(let i=0;i<frames;i++)loop(time+=125)
   const {state,traffic}=window.quanzhou
   if(!traffic)throw new Error('Missing quanzhou.traffic in '+document.title)
   const {hour,draw,tris,driving}=state
   return {hour,draw,tris,driving,traffic}
  }
 })
 await page.goto(file.href,{timeout:60000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading')||document.querySelector('#loading p')?.textContent.includes('失败'),
  null,{polling:100,timeout:60000})
 assert.deepEqual(errors,[])
 const advance=n=>page.evaluate(frames=>window.advanceTraffic(frames),n)
 const shot=name=>page.screenshot({path:join(dir,mode+'·'+name+'.jpg'),quality:91,timeout:30000})
 const dark=h=>h>=18||h<6
 function inspect(name,{hour,draw,tris,traffic}){
  const {cars,bikes,sidewalk,vehicles,night,...extra}=traffic
  assert.ok(draw>0&&tris>0,name+' 场景未绘制')
  assert.ok(cars>0&&bikes>0,name+' 车流为空')
  assert.equal(cars,bikes,name+' 汽车与电动车比例')
  assert.ok(sidewalk>bikes/2&&sidewalk<=bikes,name+' 人行道电动车应超过半数')
  assert.ok(vehicles.length>0&&vehicles.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.z)),name+' 车辆坐标无效')
  const lod=[0,1,2].map(i=>vehicles.filter(v=>v.lod===i).length)
  const metrics=Object.fromEntries(Object.entries(extra).filter(([,v])=>typeof v==='number'))
  console.log(mode,name,{hour:hour.toFixed(2),night,cars,bikes,sidewalk,lod,sceneCalls:draw,sceneTriangles:tris,metrics})
 }
 const day=await advance(3)
 if(args[0]==='--drive')assert.ok(day.driving,'试驾入口未上车')
 inspect('首屏',day)
 assert.ok(!dark(day.hour))
 assert.equal(day.traffic.night,false,'日间不亮车灯')
 await shot('首屏')
 const later=await advance(8)
 inspect('行驶',later)
 const before=new Map(day.traffic.vehicles.map(v=>[v.id,v]))
 const moved=later.traffic.vehicles.filter(v=>{
  const a=before.get(v.id)
  if(!a||a.kind!==v.kind||a.shape!==v.shape||a.paint!==v.paint)return false
  const d=Math.hypot(v.x-a.x,v.z-a.z)
  return d>.05&&d<50
 })
 assert.ok(moved.some(v=>v.kind==='car'),'汽车未移动')
 assert.ok(moved.some(v=>v.kind==='walk'),'人行道电动车未移动')
 console.log(mode,'1 秒内移动',moved.length)
 // N cycles through sunset and then full night. Take the screenshot at
 // full night so both the headlamps and the street are easy to inspect.
 let night=later
 for(let i=0;i<4&&!(night.hour>=19||night.hour<6);i++){
  await page.keyboard.press('n')
  night=await advance(2)
 }
 assert.ok(dark(night.hour),'N 未进入夜间')
 inspect('夜间',night)
 assert.equal(night.traffic.night,true,'夜间未亮车灯')
 await shot('夜间')
 await page.keyboard.press('n')
 const morning=await advance(2)
 assert.ok(!dark(morning.hour),'未切回日间')
 assert.equal(morning.traffic.night,false,'清晨未关闭车灯')
 if(!args.length||args[0]==='--drive'){
  const driving=!!args.length
  const start=await page.evaluate(()=>window.quanzhou.state)
  if(driving)await page.keyboard.down('w')
  else await page.keyboard.press('f')
  const current=await advance(driving?20:36)
  if(driving)await page.keyboard.up('w')
  const pos=await page.evaluate(()=>window.quanzhou.state)
  assert.ok(Math.hypot(pos.x-start.x,pos.z-start.z)>9,'玩家没有前进')
  assert.ok(current.traffic.low,'持续 125ms 帧间隔应触发减载')
  console.log('移动减载检查',current.traffic.cars,current.traffic.bikes,current.traffic.sidewalk,Math.round(pos.x),Math.round(pos.z))
  await shot('出发')
 }
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
}
