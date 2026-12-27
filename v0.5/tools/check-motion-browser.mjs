// Deterministic RAF stepping exercises the shipped offline page, including the
// rendered ankle transforms. No debug teleport or animation hook is required.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='tests/motion'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:760}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(String(e));console.log(e)})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network '+r.url())})
 await p.addInitScript(()=>{
  const native=window.requestAnimationFrame.bind(window)
  let now=0,callback
  window.requestAnimationFrame=fn=>{
   // Only manually advance the game loop after the page has finished starting.
   if(window.quanzhou&&window.freezeMotion&&(!callback||callback===fn)){callback=fn;return -1}
   return native(t=>{now=t;fn(t)})
  }
  window.freezeMotion=true
  window.stepMotion=ms=>{
   now=(now||performance.now())+ms
   if(!callback)throw Error('Missing frame')
   callback(now)
   return window.quanzhou.motion
  }
 })
 await p.goto(pathToFileURL(resolve('../网上泉州·百镇漫游.html')).href)
 await p.waitForFunction(()=>!!window.quanzhou&&!!window.quanzhou.motion,{},{polling:100,timeout:30000})
 const advance=ms=>p.evaluate(ms=>window.stepMotion(ms),ms)
 const view=()=>p.evaluate(()=>window.quanzhou.motion)
 const shot=async name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:92})
 const key=p.keyboard
 const stats={}
 const frames=async(ms,increment=100)=>{
  let state=await view()
  while(ms>.001){const time=Math.min(increment,ms);state=await advance(time);ms-=time}
  return state
 }
 const start=await advance(16)
 assert.equal(start.mode,'ride')
 await key.press('e')
 const mid=await frames(350)
 assert.ok(mid.seat>0&&mid.seat<1&&mid.mode==='dismount')
 await shot('dismount')
 assert.equal((await frames(460)).mode,'idle')
 await key.press('e');assert.equal((await frames(760)).mode,'ride')
 await key.press('e');await frames(800)
 console.log('Mount and dismount OK')
 await p.evaluate(()=>window.quanzhou.spawn(1))
 await frames(120)
 await key.press('u')
 const base=await view()
 assert.equal(base.ride,false)
 await key.press('w')
 const tap=await frames(650)
 stats.tap=Math.hypot(base.x-tap.x,base.z-tap.z)
 assert.ok(stats.tap>.025&&stats.tap<.22,'short tap')
 await key.down('w')
 const walk=await frames(900)
 assert.equal(walk.mode,'walk')
 await shot('walk')
 const audit=async(n,ms)=>{
  let a=await view(),count=0,drift=0,maxReach=0
  for(let j=0;j<n;j++){
   const b=await advance(ms)
   for(const [i,foot] of b.feet.entries()){
    const [x,,z]=b.shoes[i].world
    const [x0,,z0]=a.shoes[i].world
    maxReach=Math.max(maxReach,b.shoes[i].reach)
    if(foot.fixed&&a.feet[i].fixed){
     drift=Math.max(drift,Math.hypot(x-x0,z-z0));count++
    }
   }
   a=b
  }
  assert.ok(count>=3&&drift<.02&&maxReach<.824,JSON.stringify({count,drift,maxReach}))
  return {count,drift,maxReach}
 }
 stats.walk=await audit(12,50)
 await key.up('w')
 const before=await view(),after=await frames(800)
 stats.walkStop=Math.hypot(before.x-after.x,before.z-after.z)
 assert.ok(stats.walkStop>.1&&stats.walkStop<.18)
 await key.down('Shift');await key.down('w')
 const run=await frames(950)
 assert.equal(run.mode,'run')
 assert.ok(run.fov>64)
 await shot('run')
 stats.run=await audit(13,40)
 await key.up('w');await key.down('s')
 const pivot=await advance(100)
 assert.equal(pivot.mode,'pivot')
 await advance(100);await shot('pivot')
 const reverse=await frames(660)
 assert.ok(Math.cos(reverse.heading-run.heading)<-.96)
 await key.up('s');await key.up('Shift')
 const rest=await frames(940)
 stats.runStop=Math.hypot(rest.x-reverse.x,rest.z-reverse.z)
 assert.ok(stats.runStop>.4&&stats.runStop<.65)
 console.log('Walk, run, turn and stop OK',stats)
 await key.press('Space');const jump=await frames(400)
 assert.ok(jump.air>.91&&jump.mode==='jump')
 await shot('jump')
 const landing=await frames(420)
 assert.ok(landing.air===0&&landing.compression>.4)
 await shot('land')
 await frames(400)
 await key.press('t');assert.ok((await frames(640)).back>base.back)
 await key.press('t');assert.ok((await frames(640)).back<base.back)
 await key.press('t');await frames(600)
 await key.press('k');assert.equal((await view()).audio,false)
 await key.press('k');assert.equal((await view()).audio,true)
 await key.press('b')
 for(const [k,mode] of [['z','walk'],['q','jog']]){
  await key.down(k);await key.down('w')
  const test=await frames(870)
  assert.equal(test.mode,mode);assert.ok(test.audioActive)
  await key.up(k);await key.up('w');await frames(640)
 }
 await key.press('b')
 await p.evaluate(()=>window.quanzhou.landAt(2))
 await key.down('Shift');await key.down('w')
 const stairs=await frames(2700,100)
 const baseY=await p.evaluate(({x,z})=>window.quanzhou.terrain?.at(x,z)??0,stairs)
 assert.ok(stairs.y-baseY>1&&stairs.y-baseY<2.5,'pavilion stairs: '+(stairs.y-baseY))
 await key.up('Shift')
 let levels=0
 for(let i=0;i<15;i++){
  const a=await advance(60)
  assert.ok(a.shoes.every(s=>s.reach<=.824),'ankle reach on steps')
  for(const [i,f] of a.feet.entries()){
   if(f.fixed){
    assert.ok(Math.abs(f.y+.079-a.shoes[i].world[1])<.052,'planted ankle height')
    if(Math.abs(f.y-a.y)>.07)levels++
   }
  }
 }
 assert.ok(levels>1,'left and right feet sampled at distinct stair heights')
 stats.stairs={elevation:stairs.y,independentContacts:levels}
 await shot('stairs');await key.up('w')
 await p.evaluate(()=>window.quanzhou.spawn(1))
 // Approach the actual low pedestrian rail near the west crossing, in its
 // local street coordinates, then press Space while still leaning on it.
 const uv=({x,z})=>[x*Math.cos(.15)+z*Math.sin(.15),z*Math.cos(.15)-x*Math.sin(.15)]
 await key.down('s');await key.down('Shift')
 let at=await view()
 for(let i=0;i<125&&uv(at)[0]<-40.2;i++)at=await advance(120)
 await key.up('s');await frames(850)
 assert.ok(uv(at)[0]>-42,'rail approach '+uv(at))
 await key.down('d')
 let impact=0
 for(let i=0;i<23;i++){
  at=await advance(100);impact=Math.max(impact,at.stumble)
 }
 await key.up('Shift')
 assert.ok(at.brace>.85&&uv(at)[1]>-4.2,'hit rail '+JSON.stringify(at))
 await shot('rail')
 await key.press('Space')
 const vault=await frames(430,60)
 assert.ok(vault.mode==='vault'&&vault.vault>.8,'low rail crossing '+JSON.stringify(vault))
 await shot('vault')
 await key.up('d')
 const landed=await frames(830)
 assert.ok(landed.air===0&&uv(landed)[1]<-4.5)
 stats.rail={approach:uv(at),impact,landed:uv(landed)}
 console.log('Stairs, pedestrian rail and vault OK',stats.stairs,stats.rail)
 if(process.argv.includes('--preview')){
  const {recordPreview}=await import('./preview-motion.mjs')
  await recordPreview(p,advance,frames,dir)
 }
 await key.press('u')
 // Temporarily restore ordinary RAF for native dialog controls and carousel.
 await p.evaluate(()=>{window.freezeMotion=false;window.stepMotion(10)})
 await key.press('c')
 await p.locator('[data-view="run"]').click()
 await p.waitForTimeout(450)
 await shot('characters')
 await key.press('Digit4');await p.locator('#applyCast').click()
 await p.waitForTimeout(360)
 assert.equal((await view()).look,3)
 assert.deepEqual(errors,[])
 await writeFile(dir+'/results.json',JSON.stringify({...stats,errors},null,2)+'\n')
 console.log('Jump, landing, lens, audio, weather, careful walk, jog, wardrobe and offline checks OK')
}finally{await browser.close()}
