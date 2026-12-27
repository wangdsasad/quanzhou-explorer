import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const args=process.argv.slice(2)
assert.ok(!args.length||args.length===1&&args[0]==='--v04','Usage: node tools/check-town-traffic.mjs [--v04]')
const mode=args.length?'逐街漫游':'百镇漫游'
const file=new URL('../../网上泉州·'+mode+'.html',import.meta.url)
const dir=fileURLToPath(new URL('../tests/traffic/',import.meta.url))
// Each landing is well inside a long street and kilometres from the previous
// one. The second list specifically exercises the additional v0.5 districts.
const sites=args.length?[
 ['东石镇东华路','js-r2-aec55cdff854cc'],
 ['池店镇泉安北路','jn-r2-road-4b3d263e6f7b40c4'],
 ['常泰街道南环路','lc-r2-osm-road-lc-ce4e659f2f21a71a']
]:[
 ['霞美镇南环路','q5-c-83ed3b601d97745c'],
 ['永宁镇石永二路','q5-c-84203c00eacdbc34'],
 ['螺城镇建设南路','q5-c-354bea001573609b']
]
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',
 args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1120,height:672}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.addInitScript(()=>{
  const native=window.requestAnimationFrame.bind(window)
  let loop,time
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!loop||loop===fn)){loop=fn;return -1}
   return native(fn)
  }
  window.sampleTown=({frames,id})=>{
   const q=window.quanzhou
   if(id)q.walkStreet(id)
   else if(id===null)q.spawn(0)
   const samples=[]
   time??=performance.now()
   for(let i=0;i<frames;i++){
    loop(time+=125)
    samples.push(q.traffic)
   }
   const {x,z,street,draw,tris}=q.state
   return {x,z,street,draw,tris,samples}
  }
 })
 await page.goto(file.href,{timeout:60000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading')||
  document.querySelector('#loading p')?.textContent.includes('失败'),null,{polling:100,timeout:60000})
 assert.deepEqual(errors,[])
 const sample=(frames,id)=>page.evaluate(options=>window.sampleTown(options),{frames,id})
 const shot=name=>page.screenshot({path:join(dir,'乡镇·'+mode+'·'+name+'.jpg'),quality:91,timeout:30000})
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 function inspect(name,result,town,cap){
  const {samples,draw,tris}=result
  assert.ok(draw>0&&tris>0,name+' 场景未绘制')
  for(const t of samples){
   assert.equal(t.town,town,name+' 车流区域未切换')
   assert.equal(t.vehicles.length,t.cars+t.bikes)
   assert.equal(t.vehicles.filter(v=>v.kind==='car').length,t.cars)
   assert.ok(t.vehicles.length<=cap,name+' 超出车辆上限 '+cap)
   if(town)assert.ok(Math.max(t.cars,t.bikes)<=(t.low?4:7),name+' 单类车辆超出上限')
   // A cold switch may recycle a pool slot or reuse its id. Coordinates
   // must belong to the new neighbourhood from the very first drawn frame.
   for(const v of t.vehicles)assert.ok(distance(result,v)<=(town?115:155),
    name+' 出现旧区域或无效车辆 '+JSON.stringify(v))
  }
  const last=samples.at(-1)
  assert.ok(last.cars>0&&last.bikes>0,name+' 未生成汽车和电动车')
  return last
 }
 const start=await sample(3)
 const clock=inspect('钟楼',start,false,28)
 assert.ok(Math.hypot(start.x,start.z)<40)
 assert.equal(clock.cars,clock.bikes)
 assert.ok(clock.sidewalk>clock.bikes/2)
 console.log(mode,'钟楼',clock.cars,clock.bikes,clock.sidewalk)
 let previous=start
 for(const [index,[name,id]] of sites.entries()){
  const arriving=await sample(2,id)
  assert.equal(arriving.street,id,name+' 落地失败')
  assert.ok(distance(arriving,previous)>1000,name+' 未切换区域')
  // By the third landing, 22 simulated slow frames have crossed the
  // adaptive threshold. Check its lower limit on a freshly populated area.
  const reduced=index===2,cap=reduced?8:14
  const first=inspect(name,arriving,true,cap)
  if(reduced)assert.ok(first.low,name+' 未触发慢帧减载')
  const later=await sample(index===1?9:6)
  const last=inspect(name,later,true,cap)
  assert.ok(distance(arriving,later)<.1,name+' 玩家位置发生变化')
  const byId=new Map(first.vehicles.map(v=>[v.id,v]))
  const moved=last.vehicles.filter(v=>{
   const a=byId.get(v.id)
   return a&&a.kind===v.kind&&a.shape===v.shape&&a.paint===v.paint&&
    distance(a,v)>.05&&distance(a,v)<30
  })
  assert.ok(moved.some(v=>v.kind==='car'),name+' 汽车未移动')
  assert.ok(moved.some(v=>v.kind!=='car'),name+' 电动车未移动')
  console.log(mode,name,{cars:last.cars,bikes:last.bikes,sidewalk:last.sidewalk,
   moved:moved.length,low:last.low,visible:last.visible,trafficTriangles:last.triangles,
   sceneCalls:later.draw,sceneTriangles:later.tris})
  await shot(name)
  previous=later
 }
 await page.keyboard.press('n')
 await page.keyboard.press('n')
 const night=inspect('乡镇夜间',await sample(3),true,8)
 assert.ok(night.night&&night.low,'降档后应保持夜间车灯')
 await shot('乡镇夜间')
 await page.keyboard.press('n')
 const back=await sample(3,null)
 const restored=inspect('返回钟楼',back,false,28)
 assert.ok(distance(start,back)<1,'未返回钟楼')
 assert.ok(restored.sidewalk>restored.bikes/2,'钟楼人行道车流未恢复')
 await shot('返回钟楼')
 console.log(mode,'返回钟楼',restored.cars,restored.bikes,restored.sidewalk)
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
}
