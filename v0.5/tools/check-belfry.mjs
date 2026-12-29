// Camera shots use the game's P / drag / WASD / wheel / Enter controls.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
const opt=k=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:undefined
const west=process.argv.includes('--west100'),before=opt('--before'),web=opt('--web'),fail=process.argv.includes('--fail')
const film=process.argv.includes('--film')
const name=film?'近远切换':before?'原版':west?'西街样板':web?fail?'网页回退':'网页':'百镇'
const dir=resolve('验收/钟楼接入',name)
const entry=before||(west?'tests/integration/west100-v05.html':'../网上泉州·百镇漫游.html')
const url=(web||pathToFileURL(resolve(entry)).href)+'#west'
const report={name,frames:[],errors:[],loads:0}
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:!web,viewport:{width:1600,height:960},deviceScaleFactor:1})
 page.on('pageerror',e=>report.errors.push(e.message))
 page.on('console',m=>{
  if(m.type()==='error'&&!(fail&&m.text().includes('Failed to load resource')))report.errors.push(m.text().slice(0,700))
  if(m.type()==='warning'&&m.text().includes('钟楼'))console.log(m.text().slice(0,240))
 })
 page.on('request',r=>{
  if(!web&&/^https?:/.test(r.url()))report.errors.push(r.url().slice(0,200))
  if(r.url().endsWith('/landmarks/belfry.glb'))report.loads++
 })
 if(fail)await page.route('**/landmarks/belfry.glb',r=>r.fulfill({status:404,body:'Missing model'}))
 await page.addInitScript(()=>{
  const native=requestAnimationFrame.bind(window)
  let draw,now
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!draw||draw===fn)){draw=fn;return -1}
   return native(fn)
  }
  window.step=ms=>{now=(now??performance.now())+ms;draw(now)}
 })
 await page.goto(url,{timeout:100000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{polling:120,timeout:90000})
 const tick=async(ms=40)=>page.evaluate(ms=>window.step(ms),ms)
 const get=async()=>page.evaluate(()=>{
  const q=window.quanzhou,{x,z,hour,cam,camDirection,camFov,draw,tris}=q.state
  return {x,z,hour,cam,camDirection,camFov,draw,tris,clock:q.belfry}
 })
 async function frame(label,mode,capture=false){
  const row=await get()
  console.log(label, row.cam.map(v=>v.toFixed(2)).join(' '),row.clock?.status,row.clock?.detail,row.draw,row.tris)
  report.frames.push({label,...row})
  if(!before){
   assert.equal(row.clock.visible,true)
   assert.equal(row.clock.light,!row.clock.detail)
   if(mode!==undefined)assert.equal(row.clock.detail,mode,label)
  }
  if(capture){
   const [file]=await Promise.all([page.waitForEvent('download',{timeout:25000}),page.keyboard.press('Enter')])
   await file.saveAs(resolve(dir,label+'.png'))
  }
 }
 async function waitForModel(){
  if(!before){
   await page.waitForFunction(()=>['ready','failed'].includes(window.quanzhou.belfry.status),null,{polling:70,timeout:20000})
   assert.equal((await get()).clock.status,fail?'failed':'ready')
  }
  await tick()
 }
 await tick()
 if(west){
  await frame('西街出生',false)
  await page.keyboard.press('u')
  await page.keyboard.down('Shift');await page.keyboard.down('w')
  for(let n=0;n<20;n++){
   await page.evaluate(()=>{for(let i=0;i<8;i++)window.step(125)})
   const {clock}=await get()
   if(n%3===0)await frame('跑步'+(n+1)+'秒')
   if(clock.distance<29)break
  }
  await page.keyboard.up('w');await page.keyboard.up('Shift')
  await waitForModel()
  await frame('西街跑近',true)
  await page.screenshot({path:resolve(dir,'向钟楼跑近.jpg'),quality:94})
  await page.keyboard.press('u')
 }
 await page.evaluate(()=>{quanzhou.spawn(0);step(100);step(100)})
 await waitForModel()
 await frame('出生机位',!fail)
 if(!before&&!west&&!web&&!film)await page.screenshot({path:resolve(dir,'00-实玩界面.jpg'),quality:95})
 await page.keyboard.press('p')
 await page.mouse.move(800,480)
 await page.mouse.down()
 async function view(label,x,z,y,targetY,fov,near,save=true){
  const err=await page.evaluate(({x,z,y,targetY,fov})=>{
   const q=window.quanzhou,canvas=document.getElementById('world')
   // The public pitch is the follow camera's; keep track of photo input separately.
   window.tilt??=Math.asin(q.state.camDirection[1])
   const turn=(yaw,pitch)=>{
    const dy=Math.round((window.tilt-pitch)/.0034)
    window.tilt-=dy*.0034
    canvas.dispatchEvent(new PointerEvent('pointermove',{movementX:Math.round((q.state.yaw-yaw)/.0041),movementY:dy}))
   }
   const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
   function move(code,m){
    if(m<.001)return
    key('ShiftLeft',true);key(code,true)
    for(let ms=m*1000/21;ms>0;ms-=125)step(Math.min(ms,125))
    key(code,false);key('ShiftLeft',false)
   }
   const [cx,cy,cz]=q.state.cam
   turn(Math.atan2(x-cx,z-cz),0)
   move('KeyW',Math.hypot(x-cx,z-cz))
   move(y>cy?'KeyE':'KeyQ',Math.abs(y-cy))
   turn(Math.atan2(-x,-z),Math.atan2(targetY-y,Math.hypot(x,z)))
   canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:(fov-q.motion.fov)/.036}))
   step(40)
   const a=q.state.cam
   if(Math.abs(q.state.camDirection[1]-Math.sin(window.tilt))>.002)throw Error('Incorrect photo pitch')
   return Math.hypot(a[0]-x,a[1]-y,a[2]-z)
  },{x,z,y,targetY,fov})
  assert.ok(err<.25,label+' camera error '+err)
  await frame(label,near&&!fail,save)
 }
 if(film){
  await view('西街起始',-57.05,-8.51,2.54,6.6,32,false,false)
  const {recordApproach}=await import('./record-belfry.mjs')
  report.transitions=await recordApproach(page,dir)
  await frame('路口结束',true)
 }else if(fail||web){
  await view('网页近景',16.6,5.75,2.38,6.6,52,true,false)
  await view('网页远景',58,9,3,6,32,false,false)
  await view('网页返回',13.5,4.1,2.7,6,56,true,false)
  assert.equal(report.loads,1)
 }else if(west){
  await view('样板钟楼',16.6,5.75,2.38,6.6,52,true)
  await view('样板远景',58,9,3,6,32,false,false)
 }else{
  await view('01-东街日景',16.6,5.75,2.38,6.6,52,true)
  await view('02-钟面近景',5.97,4.78,11.65,11.84,28,true)
  if(!before){
   await view('03-斗拱与检修梯',-7.84,-.47,2.27,3.86,55,true)
   await view('04-西街回望',-16.13,-3.87,2.04,6.5,53,true)
   await view('离开缓冲区',-49,-7.3,3.8,6.2,30,true,false)
   await view('05-西街远景',-54.65,-7.78,1.78,6.2,30,false)
   await view('返回缓冲区',-49,-7.3,3.8,6.2,30,false,false)
   await view('再次进入',-43,-6.42,3.8,6.2,30,true,false)
   await view('路口日景',-15.48,5.24,3.05,6.7,55,true)
   await page.keyboard.press('n');await tick()
   await frame('路口黄昏',true,true)
   await page.keyboard.press('n');await tick()
   await frame('06-夜景',true,true)
   await view('西街夜景',-16.35,-3.67,3.28,6.54,52,true)
   await view('07-夜间钟面',-5.19,-4.45,11.86,11.89,29,true)
   await view('垂直拉远',-.5,-1.2,67,5,52,false,false)
   await view('俯瞰屋顶',-4.81,-2.43,15.37,12.07,51,true)
  }
 }
 await page.mouse.up()
 assert.deepEqual(report.errors,[])
}finally{
 await writeFile(resolve(dir,'检查.json'),JSON.stringify(report,null,2)+'\n')
 if(report.errors.length)console.log(report.errors.slice(0,2))
 await browser.close()
}
