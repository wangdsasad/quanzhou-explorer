import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {playURL} from './play-files.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=resolve(process.env.SHOTS||'dist/test-trial-motion'),file=playURL(false,'#drive')
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[],runs={}
await mkdir(dir,{recursive:true})
try{
 const p=await browser.newPage({offline:true,viewport:{width:1160,height:700}})
 p.on('pageerror',e=>{console.error(e);errors.push(String(e))})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 // Step the production animation loop at known times. No game state injection.
 await p.addInitScript(()=>{
  const native=window.requestAnimationFrame.bind(window)
  let time,loop
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!loop||loop===fn)){loop=fn;return -1}
   return native(fn)
  }
  window.advanceDrive=(steps)=>{
   time??=performance.now()
   const samples=[]
   while(steps>0){
    const n=Math.min(15,steps)
    loop(time+=n*1000/120);steps-=n
    const q=window.quanzhou
    samples.push({...q.car,yaw:q.state.yaw,cam:q.state.cam})
   }
   return samples
  }
 })
 const click=s=>p.locator(s).click({timeout:12000})
 const key=k=>p.keyboard.press(k)
 const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:91,timeout:25000})
 let held=''
 async function go(keys,steps,name){
  for(const k of held)if(!keys.includes(k))await p.keyboard.up(k)
  for(const k of keys)if(!held.includes(k))await p.keyboard.down(k)
  held=keys
  const states=await p.evaluate(n=>window.advanceDrive(n),steps)
  const last=states.at(-1)
  if(name){
   runs[name]={...last,hits:states.filter(q=>q.blocked).length}
   console.log(name,last.x.toFixed(2),last.z.toFixed(2),last.kmh.toFixed(1),last.gear,last.jam||'',runs[name].hits,'hits',last.pedestrians.active[0]?.phase||'')
  }
  return last
 }
 async function place(i){
  await go('',1)
  await click('#driveSites')
  await click('#carPlaces [data-site="'+i+'"]')
  const q=await go('',1)
  assert.equal(q.index,i);assert.ok(q.active&&q.trial)
 }

 await p.goto(file)
 await p.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading'),null,{polling:100,timeout:30000})
 const first=await go('',1,'start')
 assert.ok(first.active&&first.trial&&first.id==='s1')
 await place(1)
 await p.keyboard.down('z');await key('w');await p.keyboard.up('z')
 const tap=await go('',100,'tap')
 assert.ok(tap.travel>.01&&tap.travel<.08&&tap.speed===0,JSON.stringify(tap))
 await go('zw',180)
 const creep=await go('w',90,'creep')
 assert.ok(Math.abs(creep.kmh-3.6)<.01&&creep.slow)
 const stopped=await go('',102,'hold')
 assert.ok(Math.abs(stopped.travel-creep.travel-.25)<.02&&stopped.speed===0)
 const back=await go('zs',180,'reverse')
 assert.ok(Math.abs(back.kmh-3.6)<.01&&back.gear==='R'&&back.speed<0)
 await place(4)
 await p.keyboard.down('Shift')
 const fast=await go('w',800,'fast')
 await p.keyboard.up('Shift')
 assert.ok(Math.abs(fast.kmh-100)<.01&&!runs.fast.hits)
 await key('r')
 const recovery=await go('',2,'recover')
 assert.ok(!recovery.blocked&&recovery.active&&recovery.trial&&recovery.speed===0)
 assert.ok(Math.hypot(recovery.x-fast.x,recovery.z-fast.z)>1.8)
 assert.ok(Math.hypot(recovery.x-first.x,recovery.z-first.z)>50)
 await place(2)
 await go('w',55)
 const left=await go('wa',75,'left')
 const overlap=await go('wad',2,'overlap')
 assert.ok(left.steer>0&&overlap.steer<0&&overlap.a<left.a)
 await place(5)
 const west=await go('zw',1320,'west')
 assert.ok(west.blocked&&west.speed===0&&west.x> -15&&west.gap===0)
 assert.match(west.jam,/西街步行区/)
 await shot('西街步行区')
 await go('',120)
 const retreat=await go('zs',145,'retreat')
 assert.ok(retreat.speed<0&&retreat.x>west.x&&!retreat.blocked)
 await go('',120)
 await key('r')
 const reset=await go('',5,'reset')
 assert.ok(reset.index===5&&reset.active&&reset.trial&&reset.speed===0)
 assert.deepEqual(errors,[])
 console.log('Trial motion, reverse, recovery and West Street boundary passed')
}finally{
 await writeFile(resolve(dir,'results.json'),JSON.stringify({runs,errors},null,2))
 await browser.close()
}
