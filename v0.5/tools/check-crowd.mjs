// Run after building 网上泉州·百镇漫游.html. No server or network access needed.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'

const file=process.env.QZ_TEST_APP?pathToFileURL(resolve(process.env.QZ_TEST_APP)):new URL('../../网上泉州·百镇漫游.html',import.meta.url)
const dir=process.env.SHOTS||fileURLToPath(new URL('../tests/crowd/',import.meta.url))
const sites=[
 ['城东街道·通源街','fz-r2-de192b820bb704'],
 ['永宁镇·石永二路','q5-c-84203c00eacdbc34'],
 ['螺城镇·建设南路','q5-c-354bea001573609b']
]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',
 args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:768}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.addInitScript(()=>{
  // Advance just the game loop. Leave the browser's own RAF available for
  // layout and screenshots even when a software renderer takes seconds.
  const native=window.requestAnimationFrame.bind(window)
  let loop,time
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!loop||loop===fn)){loop=fn;return -1}
   return native(fn)
  }
  window.sampleCrowd=({frames,id})=>{
   const q=window.quanzhou
   if(id==='west')q.spawn(1)
   else if(id)q.walkStreet(id)
   else if(id===null)q.spawn(0)
   const samples=[]
   time??=performance.now()
   for(let i=0;i<frames;i++){
    loop(time+=125)
    samples.push(q.crowd)
   }
   const {x,z,street,draw,tris,hour,photo,cam,camDirection,camFov}=q.state
   return {x,z,street,draw,tris,hour,photo,cam,camDirection,camFov,samples}
  }
 })
 await page.goto(file.href,{timeout:90000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading')||
  document.querySelector('#loading p')?.textContent.includes('失败'),null,{polling:100,timeout:90000})
 assert.deepEqual(errors,[])
 assert.ok(await page.evaluate(()=>!!window.quanzhou?.crowd),'离线页缺少行人系统，请重新构建')
 const sample=(frames,id)=>page.evaluate(options=>window.sampleCrowd(options),{frames,id})
 function inspect(name,result,clock=false){
  const {samples,draw,tris}=result
  assert.ok(draw>0&&tris>0,name+' 场景未绘制')
  for(const s of samples){
   assert.equal(s.count,s.people.length,name+' 人数不符')
   assert.equal(new Set(s.people.map(p=>p.id)).size,s.count,name+' 行人重复')
   // Reused slots may retain their id, but never their old neighbourhood.
   assert.ok(s.count<=s.target,name+' 超出行人预算')
   for(const p of s.people)assert.ok(distance(result,p)<(s.low?52:76),name+' 残留远处行人 '+JSON.stringify(p))
  }
  const last=samples.at(-1)
  assert.ok(last.count>0&&last.target>0,name+' 未生成附近行人')
  if(clock)assert.ok(last.legacy>0,name+' 手工行人消失')
  else assert.equal(last.legacy,0,name+' 古城手工行人未回收')
  const {target,low,legacy,count,visible,triangles}=last
  console.log(name,{target,low,legacy,count,visible,triangles,draw,tris})
  return last
 }
 // Use the in-game photo controls. Keep the original clock tower composition.
 // Elsewhere favour nearby groups along the street and leave headroom.
 async function photo(name,view,aim=true){
  await page.keyboard.press('p')
  if(aim){
   const [cx,cy,cz]=view.cam,[dx,dy,dz]=view.camDirection
   const people=view.samples.at(-1).people.map(p=>({
    d:Math.hypot(p.x-cx,p.z-cz),a:Math.atan2(p.x-cx,p.z-cz)-Math.atan2(dx,dz),y:p.y
   })).filter(p=>p.d>3&&p.d<55)
   let best=0,turn=0,pitch=Math.asin(dy)
   for(let i=-36;i<=36;i++){
    const angle=i*Math.PI/36
    let weight=0,elevation=0
    for(const p of people){
     const w=Math.max(0,Math.cos(p.a-angle)-.83)/(1+Math.abs(p.d-9)*.16)
     // Aim at chest height above each walker's own pavement on slopes.
     elevation+=w*Math.atan2(p.y+1.25-cy,p.d)
     weight+=w
    }
    const score=weight*(.7+.3*Math.abs(Math.cos(angle)))
    if(score>best){turn=angle;best=score;pitch=elevation/weight}
   }
   console.log(name,'相机高度',cy,'俯仰角',pitch)
   await page.mouse.move(640,384)
   await page.mouse.down()
   await page.evaluate(({x,y,zoom})=>{
    const canvas=document.querySelector('#world')
    canvas.dispatchEvent(new PointerEvent('pointermove',{movementX:x,movementY:y,buttons:1}))
    canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:zoom}))
   },{x:Math.round(-turn/.0041),y:Math.round((Math.asin(dy)-pitch)/.0034),zoom:(44-view.camFov)/.036})
   await page.mouse.up()
  }
  const frame=await sample(1),s=frame.samples[0]
  assert.ok(frame.photo&&frame.draw>0,name+' 未进入拍照模式')
  await page.screenshot({path:join(dir,name+'.jpg'),quality:93,timeout:30000,
   style:'body>:not(#world){visibility:hidden!important}body::after{position:fixed;bottom:0;left:0;'+
    'padding:6px 12px;background:#0008;color:white;font:14px "Microsoft YaHei",sans-serif;'+
    'content:"'+name+'　 ·　 © OpenStreetMap contributors · ODbL 1.0"}'})
  await page.keyboard.press('p')
  assert.ok(s.visible>0&&s.triangles>0,name+' 未绘制新增行人')
 }
 const start=await sample(2)
 const clock=inspect('钟楼',start,true)
 assert.ok(Math.hypot(start.x,start.z)<40&&!clock.low)
 await photo('钟楼',start,false)
 const west=await sample(2,'west')
 inspect('西街',west,true)
 await photo('西街',west,false)
 let previous=west,day
 for(const [name,id] of sites){
  const here=await sample(2,id)
  assert.equal(here.street,id,name+' 落地失败')
  assert.ok(distance(here,previous)>1000,name+' 未切换区域')
  day=inspect(name,here)
  assert.ok(!day.low&&here.hour>14&&here.hour<17,name+' 午后基准异常')
  await photo(name,here)
  previous=here
 }
 const nextTwice=async()=>{await page.keyboard.press('n');await page.keyboard.press('n')}
 await nextTwice()
 const night=await sample(2)
 const evening=inspect('螺城镇夜间',night)
 assert.ok(night.hour>=20&&night.hour<21&&!evening.low)
 assert.ok(distance(previous,night)<.1)
 await photo('螺城镇·建设南路·夜',night)
 // 20:00 is still a busy hour. Return to the same afternoon for the density
 // comparison, crossing 2.5 s of slow frames with no change of location.
 await nextTwice()
 const slow=await sample(9)
 const reduced=inspect('螺城镇慢帧',slow)
 assert.ok(Math.abs(previous.hour-slow.hour)<.3&&distance(previous,slow)<.1)
 assert.ok(reduced.low&&reduced.target<day.target,'慢帧未下调人数目标')
 const before=new Map(day.people.map(p=>[p.id,p]))
 assert.ok(evening.people.some(p=>{
  const a=before.get(p.id)
  return a&&a.style===p.style&&distance(a,p)>.03&&distance(a,p)<2
 }),'昼夜切换期间行人未移动')
 const back=await sample(2,null)
 assert.ok(distance(start,back)<1,'未返回钟楼')
 inspect('返回钟楼',back,true)
 await page.evaluate(()=>window.quanzhou.flyTo(0))
 const air=(await sample(2)).samples.at(-1)
 assert.equal(air.visible+air.count+air.legacy+air.triangles,0,'航拍仍在生成人群')
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
}
