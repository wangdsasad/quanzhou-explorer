// Capture the shipped offline game through photo mode, with identical camera
// positions on repeat runs. No scene/test hooks are shipped with the game.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {arcadePlans,hasPosts} from '../src/arcadePlan.ts'
import survey from '../public/west.json' with {type:'json'}

const baseline=process.argv.includes('--before')
const pilot=process.argv.includes('--west100')
const junction=process.argv.includes('--junction')
const paving=process.argv.includes('--paving')
const design=process.argv.includes('--design')
const out=design?resolve('tests/design',baseline?'before':'after'):paving?resolve('tests/west-road',baseline?'before':pilot?'after':'regular'):
 resolve(junction?'tests/junction/facades':pilot?'tests/west100':'tests/storefronts',baseline?'before':'after')
const game=baseline?process.argv[process.argv.indexOf('--before')+1]:pilot?'tests/integration/west100-v05.html':'../网上泉州·百镇漫游.html'
assert.ok(game,'Supply the saved original HTML after --before')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const frames=[],errors=[]
try{
 const p=await browser.newPage({offline:true,viewport:{width:1500,height:844}})
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.addInitScript(()=>{
  const native=requestAnimationFrame.bind(window)
  let draw,now
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!draw||draw===fn)){draw=fn;return -1}
   return native(fn)
  }
  window.step=ms=>{now=(now??performance.now())+ms;draw(now)}
 })
 const started=performance.now()
 await p.goto(pathToFileURL(resolve(game)).href+(pilot&&!baseline?'':'#west'))
 await p.waitForFunction(()=>!!window.quanzhou,null,{polling:100,timeout:30000})
 const startupMs=Math.round(performance.now()-started)
 await p.evaluate(()=>window.step(20))
 if(paving||design){
  await p.waitForSelector('#loading',{state:'detached'})
  await p.evaluate(()=>{window.quanzhou.spawn(1);window.step(100);window.step(100)})
 }else if(junction){
  await p.evaluate(()=>{window.quanzhou.spawn(0);window.step(100);window.step(100)})
 }else if(pilot){
  console.log('Startup',startupMs)
  if(!baseline){
   await p.screenshot({path:resolve(out,'controls.jpg'),quality:94})
   await p.keyboard.press('u')
  }
  await p.evaluate(()=>{for(let i=0;i<11;i++)window.step(100)})
  if(!baseline){
   await p.screenshot({path:resolve(out,'game.jpg'),quality:96})
   await p.keyboard.press('u')
  }
  await p.evaluate(()=>{window.quanzhou.spawn(1);window.step(100);window.step(100)})
 }
 const probes=[],walls=[],rows=Array.from(arcadePlans(survey).values())
 for(const {house,front,left,right,bays,start,sharedEnd} of rows){
  if(!hasPosts(front))continue
  const [x,z,w,d,a]=house,c=Math.cos(a),s=Math.sin(a),depth=front.inset/2
  const at=(u,v)=>({code:front.code,x:x+u*c-(d/2-v)*s,z:z+u*s+(d/2-v)*c})
  // Keep the player's radius away from end walls. Sample shared corners
  // right through the joint, including both sides of a change in setback.
  const sharedStart=rows.some(r=>r.sharedEnd&&Math.hypot(start[0]-r.end[0],start[1]-r.end[1])<.01)
  const lo=-w/2+depth*left+(sharedStart?0:.33),hi=w/2-depth*right-(sharedEnd?0:.33),n=Math.ceil((hi-lo)/.24)
  for(let j=0;j<=n;j++)probes.push(at(lo+(hi-lo)*j/n,depth))
  for(const bay of bays)walls.push(at(bay.x,front.inset+.25))
 }
 const checks=await p.evaluate(({probes,walls})=>{
  const q=window.quanzhou
  const overlay=q.getStreetRenderStatus('lc-r2-osm-road-lc-2c0352f6f0647b4d').skippedItems
  return {testedPathPoints:probes.length,testedWallPoints:walls.length,
   skippedOverlays:overlay.filter(row=>row.id.endsWith('2c0352f6f0647b4d-01')||row.id.endsWith('2c0352f6f0647b4d-02')),
   blocked:probes.filter(p=>!q.isWalkable(p.x,p.z)).map(p=>({...p,...q.probeSurface(p.x,p.z)})),missing:walls.filter(p=>!q.wallAt(p.x,p.z))}
 },{probes,walls})
 console.log('Arcades',checks.testedPathPoints,checks.testedWallPoints,checks.blocked.slice(0,3),checks.missing.slice(0,3))
 await writeFile(resolve(out,'checks.json'),JSON.stringify(checks,null,2))
 await p.keyboard.press('p')
 await p.mouse.move(750,422)
 await p.mouse.down()
 const shoot=async(name,x,z,tx,tz,y=1.74,ty=2.24,fov=48)=>{
  const result=await p.evaluate(({x,z,tx,tz,y,ty,fov})=>{
   const canvas=document.getElementById('world'),state=()=>window.quanzhou.state
   if(!state().photo)throw Error('Photo controls unavailable')
   const turn=(yaw,pitch)=>{
    const dy=Math.round(((window.tilt??state().pitch)-pitch)/.0034)
    window.tilt=(window.tilt??state().pitch)-dy*.0034
    canvas.dispatchEvent(new PointerEvent('pointermove',{movementX:Math.round((state().yaw-yaw)/.0041),movementY:dy}))
   }
   const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
   const move=(code,d)=>{
    if(d<.001)return
    key('ShiftLeft',true);key(code,true)
    for(let ms=d*1000/21;ms>0;ms-=125)window.step(Math.min(ms,125))
    key(code,false);key('ShiftLeft',false)
   }
   const [cx,cy,cz]=state().cam
   turn(Math.atan2(x-cx,z-cz),0)
   move('KeyW',Math.hypot(x-cx,z-cz))
   move(y>cy?'KeyE':'KeyQ',Math.abs(y-cy))
   turn(Math.atan2(tx-x,tz-z),Math.atan2(ty-y,Math.hypot(tx-x,tz-z)))
   canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:(fov-window.quanzhou.motion.fov)/.036}))
   window.step(20)
   const {cam,tris,draw,yaw}=state()
   return {cam,tris,draw,yaw,err:Math.hypot(cam[0]-x,cam[2]-z,cam[1]-y)}
  },{x,z,tx,tz,y,ty,fov})
  assert.ok(result.err<.22,JSON.stringify(result))
  const [file]=await Promise.all([p.waitForEvent('download',{timeout:8000}),p.keyboard.press('Enter')])
  await file.saveAs(resolve(out,name+'.png'))
  frames.push({name,...result});console.log(name,result.cam.map(t=>t.toFixed(2)),result.tris,result.draw)
 }
 if(paving){
  const {westPoint}=await import('./west-views.mjs')
  if(!baseline){
   const {checkPaving}=await import('./west-paving.mjs')
   const report=await checkPaving(p,survey)
   await writeFile(resolve(out,'paving.json'),JSON.stringify(report,null,2))
  }
  const roadView=(name,m,v,t,y,ty,fov)=>shoot(name,...westPoint(m,v),...westPoint(t,v),y,ty,fov)
  await roadView('approach',94.3,.59,134.3,3.48,-5.06,60)
  await roadView('ride',108.1,1.04,148,3.38,-4.42,60)
  await roadView('tea',122,1.04,162,3.38,-4.42,60)
  await roadView('above',132,1.22,141,28,.2,64)
  await roadView('return',162,1.16,122,3.37,-4.21,60)
 }else if(junction){
  await shoot('west',-4,1.4,-28,-2.5,2.5,3.37,58)
  await shoot('south',-7.4,-.2,-18.8,9.1,1.73,4.58,53)
  await shoot('south-door',-12.1,3.3,-19.2,8.5,1.61,2.38,46)
  await shoot('passage',-21.5,6.79,-28.4,5.48,1.72,2.15,68)
  await shoot('north',-11.9,-5.1,-20.4,-17.9,1.77,4.73,51)
  await shoot('north-door',-18.7,-11.34,-24.3,-17.65,1.67,2.51,45)
  await shoot('north-tea',-10,-15.3,-15.61,-21.8,1.68,3.34,55)
  await shoot('hotel',4.75,-2.4,21.4,-14.6,1.77,8.27,55)
  await shoot('entrance',15.3,-9.2,22.4,-14.6,1.67,3.03,47)
  await shoot('east',4.7,11.2,16.5,26.1,1.76,4.57,48)
  await shoot('zhongshan',-4.8,12.8,-16.31,19.4,1.76,4.34,53)
  await shoot('corner',-18.9,-4.72,-29.42,4.18,1.73,4.34,50)
  await shoot('aerial',-5,6,-16.2,9.9,16.1,5.7,58)
  await p.keyboard.press('n');await p.keyboard.press('n')
  await shoot('lamps',-9.2,1.8,-19.1,8.4,1.71,3.27,52)
  await shoot('night',-11.9,-5.1,-20.4,-17.9,1.77,4.73,51)
 }else if(pilot){
  const {westViews}=await import('./west-views.mjs')
  await westViews(shoot,p)
 }else{
 if(!design){
 await shoot('east-corner',-5.6,26.6,1.8,32.65,1.72,2.43,34)
 await shoot('east-return',.7,29.1,2.3,34.5,1.67,2.02,54)
 await shoot('east-arcade',12.1,16.4,16.5,26.1,1.75,2.7,46)
 await shoot('east-shops',29.3,9.8,30.2,18.4,1.72,2.3,42)
 await shoot('south-bend',-10.6,2.1,-18.7,9.8,1.66,2.35,38)
 await shoot('south-row',-34,-8.3,-37,3.2,1.8,2.5,42)
 await shoot('north-bend',-16,-9.8,-22,-17.6,1.66,2.37,39)
 await shoot('north-row',-38,-8.6,-38,-19.1,1.65,2.4,43)
 await shoot('arcade-inside',-38,-18.4,-28,-18.5,1.61,1.93,59)
 await p.keyboard.press('n');await p.keyboard.press('n')
 await shoot('night',-31,-10.4,-35,-18.5,1.73,2.47,45)
 await p.keyboard.press('n');await p.keyboard.press('n')
 }
 const relocate=async id=>{
  await p.mouse.up();await p.keyboard.press('p')
  await p.evaluate(id=>{
   const q=window.quanzhou
   if(typeof id==='number')q.spawn(id)
   else q.walkStreet(id)
   delete window.tilt
   for(let i=0;i<4;i++)window.step(100)
  },id)
  await p.keyboard.press('p')
  await p.mouse.move(750,422);await p.mouse.down()
 }
 if(design){
  await shoot('brick',-151,-18.7,-154,-27,1.8,4.24,57)
  await shoot('row',-136,-17,-163,-25.4,2.34,3.8,54)
  await shoot('garden',-85.4,-11.5,-75,-19,1.7,3.55,59)
  await shoot('grove',-108,-15,-85,-19,2.55,4.15,57)
  await relocate(0)
  await shoot('homes',-18.7,57.8,-7.6,61.5,2.3,4.75,53)
  await shoot('trees',4.7,15.1,-14,28,1.7,3.55,52)
 }else{
 await relocate(0)
 await shoot('zhongshan',14.3,-50.4,26.5,-52.8,1.68,2.39,42)
 await relocate(1)
 await shoot('lanterns',-77.4,-12.9,-77.7,-3.2,1.72,2.24,46)
 await shoot('west-court',-73.4,-17.4,-74.8,-30.4,1.69,2.64,45)
 await shoot('west-arcade',-94.1,-12.9,-94.4,-22.9,1.67,2.45,49)
 await shoot('west-tea',-131.7,-16.3,-131.1,-25.6,1.7,2.32,48)
 }
 const district=await p.evaluate(()=>{
  const q=window.quanzhou
  for(const id of q.streetIds.filter(id=>id.startsWith('lc-'))){
   const street=q.getStreet(id),landing=q.streetLanding(id)
   if(!landing)continue
   const skipped=q.getStreetRenderStatus(id).skippedItems
   const b=street.buildings.find(b=>b.kind==='沿街商住楼'&&b.basis==='inferred'&&!b.footprintId&&
    !b.observedFacade&&!b.facadeProfile&&!b.sourceIds?.length&&b.w>=13&&b.w<=18&&b.h/b.floors>=2.8&&
    Math.hypot(b.x-landing.x,b.z-landing.z)<45&&!skipped.some(item=>item.id===b.id))
   if(b)return {id,name:street.name,b}
  }
 })
 assert.ok(district)
 const {id,b}=district
 console.log(district.name,id,b.id)
 await relocate(id)
 const s=Math.sin(b.yaw),c=Math.cos(b.yaw),tx=b.x+s*b.d/2,tz=b.z+c*b.d/2
 if(design)await shoot('upper',tx+s*9.75-2.35*c,tz+c*9.75+2.35*s,tx,tz,3.24,5.27,55)
 await shoot('district',tx+s*9-2*c,tz+c*9+2*s,tx,tz,1.7,2.41,53)
 }
 await p.mouse.up()
 assert.deepEqual(errors,[])
 await writeFile(resolve(out,'views.json'),JSON.stringify(frames,null,2))
 if(!baseline){
  assert.equal(checks.skippedOverlays.length,2)
  assert.deepEqual(checks.blocked,[])
  assert.deepEqual(checks.missing,[])
 }
}finally{await browser.close()}
