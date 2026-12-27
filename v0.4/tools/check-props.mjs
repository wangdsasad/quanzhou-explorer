import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='tests/props'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[],results={}
async function game(sample,hash=''){
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
 p.on('pageerror',e=>{errors.push(String(e));console.error(e)})
 p.on('console',msg=>{if(msg.type()==='error'){errors.push(msg.text());console.log(msg.text())}})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network: '+r.url())})
 await p.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window)
  let draw,now
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!draw||draw===fn)){draw=fn;return -1}
   return raf(fn)
  }
  window.stepProps=(ms,inc)=>{
   now??=performance.now()
   do{const step=Math.min(ms,inc);draw(now+=step);ms-=step}while(ms>.001)
   const q=window.quanzhou
   return {...q.props,mode:q.motion.mode,draw:q.state.draw,visible:q.state.visible,photo:q.state.photo}
  }
 })
 const file=sample?'西街100米样板':'逐街漫游'
 await p.goto(pathToFileURL(resolve('../网上泉州·'+file+'.html')).href+hash)
 await p.waitForFunction(()=>!!window.quanzhou?.props,null,{polling:100,timeout:35000})
 const frame=(ms=20,step=42)=>p.evaluate(([m,i])=>window.stepProps(m,i),[ms,step])
 const snap=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:93})
 const key=k=>p.keyboard.press(k)
 await frame(100)
 return {p,frame,snap,key}
}
try{
 const {p,frame,snap,key}=await game(true)
 const base=results.idle=await frame()
 await snap('start')
 await key('1')
 const aim=results.aim=await frame(580)
 assert.equal(aim.id,1)
 await snap('aim')
 await key('j')
 const shot=await frame(230,16)
 assert.equal(shot.soup.shots,1)
 assert.equal(shot.soup.airborne,1)
 await snap('shot')
 let impact=shot
 for(let j=0;j<55&&!impact.soup.hits;j++)impact=await frame(25)
 assert.equal(impact.soup.hits,1)
 results.impact=await frame(175,16)
 await snap('splash')
 await p.keyboard.down('j')
 const charged=results.charged=await frame(1150)
 assert.equal(charged.charge,1)
 await snap('charge')
 await p.keyboard.up('j')
 assert.equal((await frame(80)).soup.shots,2)
 await key('l');await p.keyboard.down('j')
 const rapid=results.rapid=await frame(2750,25)
 await p.keyboard.up('j')
 assert.ok(rapid.soup.shots>=15&&rapid.soup.debris<=150)
 await snap('rapid')
 await key('x')
 const clear=await frame(4200,100)
 assert.equal(clear.soup.debris+clear.soup.airborne+clear.soup.pools,0)
 assert.equal(clear.id,0)
 await key('n');await key('n')
 await key('2');await key('j')
 results.wand=await frame(710,16)
 assert.ok(results.wand.burning>14&&results.wand.sparks)
 await snap('sparkler')
 await key('p');await frame(50)
 assert.ok((await frame()).visible)
 await key('c');assert.ok(!(await frame()).visible)
 await key('c');await key('p')
 await key('3');await frame(620)
 for(const [i,name] of ['willow','coral','rings'].entries()){
  if(i)await key('l')
  if(i===2){await key('p');await frame()}
  await key('j')
  await frame(980,32)
  if(!i)await snap('ascent')
  const boom=results[name]=await frame(1250,28)
  await snap(name)
  assert.equal(boom.bursts,i+1,JSON.stringify(boom))
  if(i===2){
   const download=p.waitForEvent('download')
   await key('Enter')
   const file=await download
   assert.match(file.suggestedFilename(),/\.png$/)
   await file.saveAs(dir+'/photo.png')
   await key('p')
  }
  await frame(2650,85)
 }
 await key('x');await frame(830)
 await key('1');if((await frame()).rapid)await key('l')
 await p.keyboard.down('j');assert.ok((await frame(340)).charge>.25)
 await key('m');await frame(65);await p.keyboard.up('j')
 await key('Escape');await frame(500)
 const unpause=await frame()
 assert.ok(!unpause.held&&!unpause.charge&&unpause.soup.shots===rapid.soup.shots)
 await key('e');const riding=await frame(1020)
 assert.equal(riding.mode,'ride');assert.equal(riding.id,0)
 await key('2');assert.equal((await frame()).id,0)
 await key('e');await frame(980)
 await p.locator('#menuToggle').click()
 await p.locator('[data-prop="3"]').click()
 assert.equal((await frame()).id,3)
 assert.ok(await p.locator('#quickMenu').isHidden()&&await p.locator('#propDetails').isVisible())
 await p.setViewportSize({width:390,height:844});await frame(410)
 await snap('narrow')
 await p.close()
 const main=await game(false)
 assert.equal((await main.frame()).mode,'ride')
 await main.key('e');await main.frame(1080)
 await main.key('1');await main.key('j')
 const mainShot=results.regular=await main.frame(1500)
 await main.snap('regular')
 assert.equal(mainShot.soup.shots,1);assert.equal(mainShot.soup.hits,1)
 await main.key('2');await main.key('j')
 assert.ok((await main.frame(330)).sparks)
 await main.key('3');await main.key('j')
 const normalBurst=await main.frame(2100)
 await main.snap('regular-burst')
 assert.equal(normalBurst.bursts,1)
 await main.key('v');assert.equal((await main.frame()).id,0)
 await main.key('v');await main.frame()
 await main.p.close()
 // The stationary pedestrian beside the north-west arcade is a repeatable
 // target. Aim with the ordinary pointer, release, then let the pose recover.
 const clock=await game(true,'#clock')
 const drag=async(dx,dy)=>{
  await clock.p.mouse.move(620,400);await clock.p.mouse.down()
  await clock.p.mouse.move(620+dx,400+dy);await clock.p.mouse.up()
 }
 await clock.key('1');await drag(303,0)
 await clock.p.keyboard.down('j')
 results.personAim=await clock.frame(605,25)
 await clock.p.keyboard.up('j')
 await clock.frame(845,25)
 const person=results.person=await clock.frame()
 await clock.snap('pedestrian')
 assert.equal(person.soup.lastHit,'行人',JSON.stringify(results.personAim))
 await clock.frame(1550)
 // Aim towards the tower across the roundabout and test the solid piers.
 await drag(440,0);await clock.frame(550)
 await clock.p.keyboard.down('j');results.wallAim=await clock.frame(610,30)
 await clock.p.keyboard.up('j')
 results.tower=await clock.frame(660,25)
 await clock.snap('tower')
 assert.equal(results.tower.soup.lastHit,'墙面',JSON.stringify(results.wallAim))
 await clock.p.close()
 assert.deepEqual(errors,[])
 console.log('Passed offline prop checks',Object.keys(results))
}finally{
 await writeFile(dir+'/results.json',JSON.stringify({results,errors},null,2))
 await browser.close()
}
