// Run from v0.4. Optionally pass the full West Street page URL to test a local server.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const url=process.argv.slice(2).find(arg=>arg!=='--')||pathToFileURL(resolve('../网上泉州·西街100米样板.html')).href
const offline=new URL(url).protocol==='file:'
const out=process.env.SHOTS||'dist/test-nearby'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:[
 '--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader',
 '--disable-background-timer-throttling','--disable-renderer-backgrounding',
 '--disable-backgrounding-occluded-windows'
]})
const errors=[],pages=[]
const both=fn=>Promise.all(pages.map(fn))
const shot=(page,label)=>page.screenshot({path:resolve(out,label+'.jpg'),quality:92})
const key=(page,k)=>page.keyboard.press(k)
const position=page=>page.evaluate(()=>{
 const {x,z}=window.quanzhou.state
 return {x,z}
})

const readyButton='button.nearJoin[data-ready="true"]'
// Observe hosting and the actual round separately. Walking into range
// should only show the option to join.
async function expect(page,network,phase='closed',timeout=12000){
 const handle=await page.waitForFunction(({network,phase})=>{
  const {nearby,duel}=window.quanzhou
  if(nearby.phase!==network||duel.phase!==phase)return null
  return {duel,dialog:!!document.querySelector('dialog[open]')}
 },{network,phase},{timeout,polling:50})
 const {duel,dialog}=await handle.jsonValue()
 await handle.dispose()
 assert.equal(duel.active,phase!=='closed')
 assert.equal(dialog,false,'Unexpected modal during '+network)
 if(duel.active)assert.equal(duel.mode,'nearby')
 if(['pick','wait','countdown'].includes(phase)){
  assert.equal(duel.moves,null,phase+' leaked the players’ choices')
  assert.equal(duel.winner,-1)
  assert.deepEqual(duel.score,[0,0])
 }
 return duel
}
async function idle(){
 await both(async p=>{
  await expect(p,'idle')
  await p.locator('#nearHost').waitFor({state:'hidden'})
  await p.locator(readyButton).waitFor({state:'hidden'})
 })
}
async function host(sender,themed=false){
 await idle()
 await key(sender,'y')
 await sender.locator('#actionWheel').waitFor()
 if(themed)await key(sender,'j')
 await key(sender,'8')
 assert.equal(await sender.evaluate(()=>window.quanzhou.nearby.phase),'idle','Digit 8 should only highlight the slot')
 await key(sender,'Space')
 await expect(sender,'hosting')
 await sender.locator('#nearHost').waitFor()
}
async function prompt(guest){
 const join=guest.locator(readyButton)
 await join.waitFor({timeout:12000})
 const text=await join.innerText()
 assert.match(text,/空格/)
 assert.match(text,/加入/)
 await expect(guest,'idle')
 const d=await guest.evaluate(()=>window.quanzhou.nearby.nearest)
 assert.ok(d===null||Number.isFinite(d)&&d>=0&&d<=4,'Unexpected host distance '+d)
}
async function join(sender,guest){
 await expect(sender,'hosting')
 await prompt(guest)
 await key(guest,'Space')
 const [left,right]=await Promise.all([expect(sender,'playing','pick'),expect(guest,'playing','pick')])
 assert.equal(left.turn,0)
 assert.equal(right.turn,1)
}
async function jump(page){
 await key(page,'Space')
 await page.waitForFunction(()=>window.quanzhou.state.jump>.04,null,{timeout:5000})
 await expect(page,'idle')
 await page.waitForFunction(()=>window.quanzhou.motion.mode==='idle')
}
async function lock(page,hand,call){
 for(const k of [hand,call,'Space'])await key(page,k)
}
async function walk(page,origin,distance,returning=false){
 // Back away first so the host remains in front of the walking camera.
 const k=returning?'w':'s'
 await page.keyboard.down(k)
 try{
  await page.waitForFunction(({origin,distance,returning})=>{
   const q=window.quanzhou,{x,z}=q.state
   if(q.duel.active||q.nearby.phase!=='idle')throw Error('Walking into range auto-joined a round')
   const d=Math.hypot(x-origin.x,z-origin.z)
   return returning?d<distance:d>distance
  },{origin,distance,returning},{timeout:12000})
 }finally{await page.keyboard.up(k)}
 await page.waitForFunction(()=>window.quanzhou.motion.mode==='idle')
}

try{
 const context=await browser.newContext({offline,viewport:{width:1200,height:720}})
 for(const label of ['A','B']){
  const page=await context.newPage()
  pages.push(page)
  page.on('pageerror',e=>errors.push(label+' '+e))
  page.on('console',m=>{if(m.type()==='error')errors.push(label+' '+m.text())})
  if(offline)page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network: '+r.url())})
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000})
  await page.waitForFunction(()=>window.quanzhou?.nearby&&window.quanzhou.motion.mode==='idle',null,
   {polling:100,timeout:60000})
  await expect(page,'idle')
 }
 const [a,b]=pages
 const origin=await position(a)
 await host(a)
 await prompt(b)
 await shot(a,'hosting')
 // At identical spawn points a narrow viewport must keep the caller
 // and the Space prompt in frame beside the guest's own avatar.
 await b.setViewportSize({width:390,height:844})
 await b.waitForFunction(()=>{
  const el=document.querySelector('button.nearJoin[data-ready="true"]')
  if(!el)return false
  const box=el.getBoundingClientRect()
  return box.width>0&&box.left>=0&&box.right<=innerWidth&&box.top>0&&box.bottom<innerHeight
 })
 await shot(b,'portrait-join')
 await b.setViewportSize({width:1200,height:720})
 await walk(b,origin,4.6)
 await b.locator(readyButton).waitFor({state:'hidden'})
 await expect(a,'hosting')
 await jump(b)
 await walk(b,origin,.35,true)
 await prompt(b)
 await shot(b,'join-in-range')
 await key(a,'Escape');await idle()
 await jump(b)
 console.log('Wheel host, four-metre join prompt, cancellation and normal jumping OK on '+new URL(url).protocol)

 await host(a,true)
 await prompt(b)
 // Keep both pages live past the former 15-second invitation deadline.
 const until=Date.now()+16000
 await both(p=>p.waitForFunction(({until,phase})=>{
  const q=window.quanzhou
  if(q.nearby.phase!==phase||q.duel.active)throw Error('Host expired or auto-started')
  return Date.now()>=until
 },{until,phase:p===a?'hosting':'idle'},{polling:100,timeout:24000}))
 await join(a,b)
 await lock(b,'f','4')
 await Promise.all([expect(a,'playing','pick'),expect(b,'playing','wait')])
 await key(a,'Escape')
 await idle()
 console.log('Jiahao wheel stays open to challengers past 15 seconds. Escape releases both players')

 // Reverse the host to verify that seats follow the challenge, not tab order.
 await host(b);await join(b,a)
 await lock(b,'d','5')
 await Promise.all([expect(b,'playing','wait'),expect(a,'playing','pick')])
 await shot(b,'waiting')
 await lock(a,'f','4')
 // Observe each animation independently. A slow frame on one tab should
 // never prevent us from seeing a short phase on the other tab.
 await both(async p=>{
  const seat=p===b?'left':'right'
  await expect(p,'playing','countdown')
  await expect(p,'playing','throw')
  await expect(p,'playing','drink')
  await p.waitForFunction(()=>window.quanzhou.duel.phase==='drink'&&window.quanzhou.duel.time>1.45)
  await shot(p,'drink-'+seat)
  const result=await expect(p,'playing','result')
  assert.deepEqual(result.moves,[{hand:2,call:5},{hand:3,call:4}],seat)
  assert.equal(result.winner,0,seat)
  assert.deepEqual(result.score,[1,0],seat)
  await shot(p,'result-'+seat)
 })
 await key(b,'Space')
 await idle()
 await jump(a)
 assert.deepEqual(errors,[])
 console.log('Shared countdown, throw, drink, score and one-round exit OK')
}catch(error){
 await Promise.allSettled(pages.map(async(p,i)=>{
  console.error('Tab '+(i+1),await p.evaluate(()=>({
   nearby:window.quanzhou?.nearby,duel:window.quanzhou?.duel,visibility:document.visibilityState
  })))
  await shot(p,'failure-'+(i+1))
 }))
 if(errors.length)console.error(errors)
 throw error
}finally{await browser.close()}
