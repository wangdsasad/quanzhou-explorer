import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {spireHeight,towerArmFraction,westEntrance} from '../src/clockJunction.ts'
import survey from '../public/west.json' with {type:'json'}

const dir='tests/junction/after',entry=westEntrance(survey.roads.find(r=>r.id==='166164157'))
const distance=([x,z],[dx,dz])=>{
 const t=Math.min(1,Math.max(0,-(x*dx+z*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(x+t*dx,z+t*dz)
}
const report={orbits:0,views:[],runs:[],errors:[]}
for(const radius of [2.15,2.6,3.25,4,5.5,7,9,12,18,25])for(const arm of [2.6,5,7,10,16,23]){
 let previous
 for(let i=0;i<=1440;i++){
  const a=i*Math.PI/720,dx=arm*Math.cos(a),dz=arm*Math.sin(a)
  const fraction=towerArmFraction(radius,0,dx,dz)
  assert.ok(fraction>=0&&fraction<=1)
  if(dx>=0||radius>arm+4)assert.equal(fraction,1)
  if(radius>=3.25)assert.ok(distance([radius,0],[dx*fraction,dz*fraction])>=2.7)
  if(previous!==undefined)assert.ok(Math.abs(fraction-previous)<.075,'sudden change in follow distance')
  previous=fraction
  report.orbits++
 }
}
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 for(const sample of [true,false]){
  const file=sample?'tests/integration/west100-v05.html':'../网上泉州·百镇漫游.html'
  const page=await browser.newPage({offline:true,viewport:{width:1536,height:888}})
  page.on('pageerror',error=>report.errors.push(String(error)))
  page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text())})
  page.on('request',request=>{if(/^https?:/.test(request.url()))report.errors.push(request.url())})
  await page.addInitScript(()=>{
   const native=requestAnimationFrame.bind(window)
   let loop,time
   window.requestAnimationFrame=fn=>{
    if(window.quanzhou&&(!loop||loop===fn)){loop=fn;return -1}
    return native(fn)
   }
   window.framesFor=(ms,step=125)=>{
    for(;ms>0;ms-=step)loop(time=(time??performance.now())+Math.min(step,ms))
    const {cam,x,z,heading,yaw,back,pitch,visible,ride,cruise}=window.quanzhou.state
    return {x,z,cam,heading,yaw,back,pitch,visible,ride,cruise}
   }
  })
  const open=async hash=>{
   await page.goto(pathToFileURL(resolve(file)).href+hash)
   await page.waitForFunction(()=>!document.querySelector('#loading')||document.querySelector('#loading').textContent.includes('失败'),null,{polling:100,timeout:45000})
   assert.deepEqual(report.errors,[])
   assert.ok(await page.evaluate(()=>!!window.quanzhou&&!document.querySelector('#loading')&&window.quanzhou.state.tris>0),file+hash+' rendered')
  }
  await open('#west')
  const key=page.keyboard,tick=ms=>page.evaluate(ms=>window.framesFor(ms),ms)
  const shoot=name=>page.screenshot({path:dir+'/'+name+'.jpg',quality:95})
  const drag=async(dx,dy)=>{
   await page.mouse.move(640,350);await page.mouse.down()
   await page.evaluate(([movementX,movementY])=>document.getElementById('world').dispatchEvent(new PointerEvent('pointermove',{movementX,movementY})),[dx,dy])
   await page.mouse.up()
  }
  const zoom=delta=>page.evaluate(deltaY=>document.getElementById('world').dispatchEvent(new WheelEvent('wheel',{deltaY})),delta)
  await tick(100)
  if(sample){
   // From the sample's regular spawn, run through the gap, turn around
   // and tilt down at the same spot as the reported view. No teleport.
   await key.press('u')
   await drag(2,0)
   await key.down('Shift');await key.down('w')
   await tick(10000);await drag(1,0);await tick(7508)
   await key.up('w');await key.up('Shift')
   await tick(1300)
   await drag(765,71);await zoom(-130);await key.down('w');await tick(260);await key.up('w')
   for(const [name,dy,dw] of [['view',0,0],['angle',0,30],['roof',-1,100],['level',-70,0],['far',41,290],['top',50,0],['near',-25,-300]]){
    if(dy)await drag(0,dy)
    if(dw)await zoom(dw)
    const state=await tick(name==='view'?1600:1100)
    const {x,z,cam,visible}=state
    assert.ok(Math.hypot(x+6.884,z-.699)<.05,'walk through the gate')
    assert.ok(visible&&distance([x,z],[cam[0]-x,cam[2]-z])>=2.7,name)
    report.views.push({name,...state})
    await shoot(name)
   }
   await drag(-766,-66)
   const tower=await tick(1700)
   await shoot('tower')
   const {cam,yaw,pitch}=tower
   const forward=-cam[0]*Math.sin(yaw)-cam[2]*Math.cos(yaw)
   assert.ok(forward>0&&Math.atan2(spireHeight-cam[1],forward)-pitch<Math.PI/6,'spire in view')
   report.tower=tower
   const probes=await page.evaluate(({stones,stripes,clear})=>{
    const q=window.quanzhou
    const paint=p=>q.inspectGround(...p).some(h=>h.color==='#dddcd0'&&h.y>.015)
    return {posts:stones.filter(p=>q.wallAt(...p)).length,stripes:stripes.filter(paint).length,
     overhangs:clear.filter(paint),passage:q.inspectPath([[-9.68,.53],[-22.79,-2.03],[-33,-3.62]],.1)}
   },{stones:entry.stones,stripes:Array.from({length:9},(_,i)=>entry.point(9.4,(i-4)*.71)),
      clear:[-4.97,-4.26,-3.55,3.55,4.26,4.97].map(v=>entry.point(9.4,v))})
   assert.equal(probes.posts,8);assert.equal(probes.stripes,9);assert.deepEqual(probes.overhangs,[])
   assert.ok(probes.passage.ok)
   report.entrance=probes
  }
  await page.evaluate(()=>window.quanzhou.spawn(0))
  await key.press('u');await tick(500)
  await key.press('f')
  const ride=await page.evaluate(()=>{
   const samples=[]
   for(let i=0;i<270;i++){
    const {x,z,cam,ride,cruise,visible}=window.framesFor(40)
    samples.push({x,z,cam,ride,cruise,visible})
    if(x< -34)break
   }
   return samples
  })
  const end=ride.at(-1)
  assert.ok(end.x< -34&&end.ride&&end.cruise===-1,'cruise through the gate')
  const passing=ride.filter(({x})=>x<10&&x> -20)
  const minClearance=Math.min(...passing.map(({x,z,cam})=>distance([x,z],[cam[0]-x,cam[2]-z])))
  assert.ok(minClearance>=2.69&&passing.every(s=>s.visible),'rider visibility')
  report.runs.push({file,samples:ride.length,minClearance,end})
  await page.goto('about:blank')
  await page.setViewportSize({width:1037,height:468})
  await open('#clock')
  const start=await tick(300)
  assert.ok(!start.ride&&start.visible&&start.x< -8&&start.x> -10&&Math.sin(start.yaw)<-.98,'clock street link')
  assert.ok(await page.evaluate(()=>{const q=window.quanzhou;return q.isWalkable(q.state.x,q.state.z)}))
  await key.press('u');await tick(100)
  await shoot(sample?'clock-start':'clock-regular')
  await page.close()
 }
 assert.deepEqual(report.errors,[])
 await writeFile(dir+'/checks.json',JSON.stringify(report,null,2)+'\n')
 console.log('PASS',report.orbits,'camera samples,',report.views.length,'views',report.entrance,report.runs)
}finally{await browser.close()}
