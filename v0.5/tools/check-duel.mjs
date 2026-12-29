import {playURL,enterGame} from './play-files.mjs'
// Exercise the two shipped HTML files offline, with real rendering and input.
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {chromium} from 'playwright'

// Exhaust all legal pairs and check the thumb-first sign masks.
const {fingers,legal,winner}=await import('../src/duel/rules.ts')
const choices=[]
for(let hand=0;hand<6;hand++){
 assert.equal([...fingers[hand]].filter(v=>v==='1').length,hand)
 for(let call=0;call<=10;call++){
  const option={hand,call}
  if(legal(option))choices.push(option)
  assert.equal(legal(option),call>=hand&&call<=hand+5)
 }
}
const tally=[0,0,0]
for(const left of choices)for(const right of choices){
 const win=winner([left,right])
 assert.equal(winner([right,left]),win===-1?-1:1-win)
 if(win!==-1)assert.equal([left,right][win].call,left.hand+right.hand)
 tally[win+1]++
}
assert.deepEqual(tally,[936,180,180])
console.log('Checked 1296 legal pairs, 936 ties and 180 wins per side')
const out=process.env.SHOTS||'dist/test-duel'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:[
 '--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader'
]})
const errors=[]
try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
 p.setDefaultTimeout(15000)
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network: '+r.url())})
 const key=k=>p.keyboard.press(k)
 const click=s=>p.locator(s).click()
 async function menuDuel(){
  await click('#openPlay')
  await click('#duelRide')
  await phase('pick')
  assert.ok(await p.locator('#playMenu').isHidden())
 }
 const phase=async(...expected)=>{
  const handle=await p.waitForFunction(states=>{
   const d=window.quanzhou.duel
   if(!states.includes(d.phase))return null
   const world=document.querySelector('canvas#world')
   const visible=el=>el.checkVisibility({visibilityProperty:true})&&el.offsetWidth>0&&el.offsetHeight>0
   return {
    state:d,dialogs:[...document.querySelectorAll('dialog[open]')].map(el=>el.id),
    hud:[...document.querySelectorAll('#duelHud,#duelHud > *')].some(visible),
    world:!!world&&visible(world)&&world.width>0&&world.height>0
   }
  },expected)
  const {state,dialogs,hud,world}=await handle.jsonValue()
  await handle.dispose()
  assert.equal(state.active,state.phase!=='closed')
  assert.deepEqual(dialogs,[],state.phase+' opened a dialog')
  assert.equal(hud,state.active,state.phase+' HUD visibility')
  assert.ok(world,'Street renderer must stay visible during '+state.phase)
  return state
 }
 const shot=name=>p.screenshot({path:resolve(out,name+'.jpg'),quality:93})
 const ready=()=>p.waitForFunction(()=>window.quanzhou.motion.mode==='idle'&&!window.quanzhou.motion.ride)
 async function load(name){
  await p.goto(playURL(name==='西街100米样板'))
  await enterGame(p)
  await p.waitForFunction(()=>!!window.quanzhou?.duel,null,{polling:100,timeout:50000})
  assert.equal(await p.locator('#duelHud').count(),1)
  assert.equal(await p.locator('#duelDialog,#duelCanvas').count(),0,'Remove the separate duel scene')
 }
 async function pick(hand,call){
  await phase('pick')
  await click('#duelHand button[data-n="'+hand+'"]')
  await click('#duelCall button[data-n="'+call+'"]')
  await click('#duelLock')
 }
 async function closed(){
  await phase('closed')
  for(const id of ['actionDialog','panel'])assert.equal(await p.locator('#'+id).isVisible(),false,id)
 }
 async function wheelDuel(themed=false){
  await key('7')
  await p.locator('#actionWheel').waitFor()
  if(themed)await key('j')
  await key('8')
  assert.ok(await p.locator('#actionWheel').isVisible())
  assert.equal(await p.locator('#duelHud').isVisible(),false)
  await key('Space')
  const inStreet=await p.evaluate(()=>{const s=window.quanzhou.state;return !s.air&&!s.god&&!s.photo})
  if(inStreet){
   await p.locator('#nearHost').waitFor()
   assert.equal(await p.evaluate(()=>window.quanzhou.nearby.phase),'hosting')
   assert.equal(await p.locator('#duelHud').isVisible(),false)
   await key('i')
  }
  await phase('pick')
  assert.equal(await p.locator('#actionDialog').isVisible(),false)
 }
 const location=()=>p.evaluate(()=>{
  const {x,z,ride,photo,air,god,cycling,hour,yaw,cam}=window.quanzhou.state
  return {x,z,hour,yaw,cam,flags:{ride,photo,air,god,cycling}}
 })
 async function preserved(before,mode){
  const after=await location()
  assert.deepEqual(after.flags,before.flags,mode+' changed on exit')
  const drift=Math.hypot(after.x-before.x,after.z-before.z)
  // At walking speed even a full capped simulation frame covers < 0.20 m.
  assert.ok(drift<=(mode==='walk'?.2:.001),mode+' drifted '+drift+' m')
 }
 async function resume(mode,fromWheel=false){
  const before=await location()
  if(mode==='walk')assert.equal(before.flags.ride,false)
  else assert.equal(before.flags[mode],true,mode)
  if(fromWheel)await wheelDuel()
  else await key('i')
  if(mode==='walk')await p.keyboard.up('w')
  await phase('pick')
  await key('Escape');await closed()
  await preserved(before,mode)
 }
 async function liveStreet(){
  await phase('pick')
  const {hour}=await location()
  // Let the camera settle before dragging. The simulation clock advances
  // one game hour per 163 seconds, even while a player is choosing.
  await p.waitForFunction(start=>{
   const q=window.quanzhou,elapsed=(q.state.hour-start+24)%24
   return q.duel.phase==='pick'&&elapsed>.007&&elapsed<1
  },hour)
  const point=await p.locator('#world').evaluate(world=>{
   const rect=world.getBoundingClientRect()
   for(const row of [.46,.36,.56,.26,.66]){
    const x=rect.left+rect.width*.4,y=rect.top+rect.height*row
    if([0,80,160].every(dx=>document.elementFromPoint(x+dx,y)===world))return {x,y}
   }
   return null
  })
  assert.ok(point,'HUD blocks mouse input on the street')
  const {x,y}=point
  await p.mouse.move(x,y)
  const before=await location()
  await p.mouse.down()
  await p.mouse.move(x+160,y,{steps:8})
  await p.mouse.up()
  await p.waitForFunction(previous=>{
   const {yaw,cam}=window.quanzhou.state
   return Math.abs(yaw-previous.yaw)>.03||Math.hypot(cam[0]-previous.cam[0],cam[2]-previous.cam[2])>.08
  },before)
  await phase('pick')
  await shot('street-drag')
  const rain=await p.evaluate(()=>window.quanzhou.state.wet)
  await key('b');assert.equal(await p.evaluate(()=>window.quanzhou.state.wet),!rain)
  const photo=p.waitForEvent('download')
  await key('p')
  assert.match((await photo).suggestedFilename(),/\.png$/)
  await key('b');await phase('pick')
  console.log('Street clock and mouse camera stay live during selection')
 }
 async function concealed(state,score){
  assert.equal(state.moves,null,state.phase+' exposed a hand')
  assert.equal(state.winner,-1,state.phase+' exposed the winner')
  assert.deepEqual(state.score,score)
  assert.equal(await p.locator('#duelPick').isVisible(),false)
  assert.equal(await p.locator('#duelWords').isVisible(),false)
  if(state.phase==='pass')assert.equal(await p.locator('#duelPick [aria-pressed=true]').count(),0)
  if(state.phase==='countdown')assert.doesNotMatch(await p.locator('#duelHud').innerText(),/\d+\s*\+\s*\d+\s*=/)
 }
 async function keyboardDuel(){
  await wheelDuel(true)
  const value=id=>p.locator('#'+id).inputValue()
  assert.equal(await value('duelMode'),'solo')
  assert.equal(await value('duelLimit'),'15')
  await key('m')
  assert.equal((await phase('pick')).mode,'pair')
  const original=await value('duelRival')
  await key('r')
  const rival=await value('duelRival')
  assert.notEqual(rival,original)
  for(const limit of ['30','0']){
   await key('t');assert.equal(await value('duelLimit'),limit)
  }
  const selected=group=>p.locator('#'+group+' [aria-pressed=true]').getAttribute('data-n')
  // Every hand hotkey must invalidate the previous call. Even at the two
  // endpoints, a player can choose any legal total without a pointer.
  for(const [n,k] of [...'asdfgh'].entries()){
   await key(k)
   assert.equal(await selected('duelHand'),String(n))
   assert.ok(await p.locator('#duelLock').isDisabled())
   await key(String(n))
   assert.equal(await selected('duelCall'),String(n))
  }
  for(const n of [6,7,8,9,10]){
   await key(String(n%10))
   assert.equal(await selected('duelCall'),String(n))
  }
  await key('Space')
  await concealed(await phase('pass'),[0,0])
  await key('Space')
  const right=await phase('pick')
  assert.equal(right.turn,1)
  assert.equal(right.moves,null)
  assert.equal(await p.locator('#duelPick [aria-pressed=true]').count(),0)
  await key('h');await key('9');await key('Space')
  await concealed(await phase('countdown'),[0,0])
  await key('Enter')
  const result=await phase('result')
  assert.deepEqual(result.moves,[{hand:5,call:10},{hand:5,call:9}])
  assert.equal(result.winner,0)
  assert.deepEqual(result.score,[1,0])
  await key('r')
  assert.equal(await p.evaluate(()=>window.quanzhou.duel.phase),'throw','Replay must not repeat countdown')
  await key('Enter')
  assert.deepEqual((await phase('result')).score,result.score)
  await key('Space')
  const again=await phase('pick')
  assert.equal(again.round,2);assert.equal(again.turn,0)
  assert.deepEqual(again.score,result.score)
  await key('Escape');await closed()
  await p.reload()
  await enterGame(p)
  await p.waitForFunction(()=>!!window.quanzhou?.duel,null,{polling:100,timeout:50000})
  await ready();await key('i')
  const restored=await phase('pick')
  assert.equal(restored.mode,'pair')
  assert.equal(await value('duelRival'),rival)
  assert.equal(await value('duelLimit'),'0')
  await key('t');assert.equal(await value('duelLimit'),'10')
  await key('d');await key('9');await key('Space')
  assert.ok(await p.locator('#duelLock').isDisabled())
  await p.waitForFunction(()=>document.querySelector('#duelGuide').textContent.includes('未喊数'))
  assert.equal(await p.locator('#duelPick [aria-pressed=true]').count(),0)
  await key('d');await key('5')
  await concealed(await phase('pass'),[0,0])
  await key('Escape');await closed();await key('i');await phase('pick')
  await key('t');assert.equal(await value('duelLimit'),'15')
  console.log('Timer clears incomplete calls and only commits a legal pair')
  await key('Escape');await closed()
 }
 // All scores below are checked against the pre-round snapshot. Replaying an
 // animation must never award a point twice, and ties must bypass the bottle.
 async function round(name,left,right,winner){
  const before=await phase('pick')
  assert.equal(before.mode,'pair')
  await pick(...left)
  const pass=await phase('pass')
  await concealed(pass,before.score)
  if(name==='left')await shot('handoff')
  await click('#duelPass')
  await pick(...right)
  await concealed(await phase('countdown'),before.score)
  if(name==='left'){
   for(const digit of ['3','2','1']){
    await p.waitForFunction(expected=>{
     const state=window.quanzhou.duel, count=document.querySelector('#duelCount')
     return state.phase==='countdown'&&!count.hidden&&count.innerText.includes(expected)&&
      state.moves===null&&state.winner===-1
    },digit)
   }
   await concealed(await phase('countdown'),before.score)
   await shot('countdown')
  }
  const locked=await phase('throw')
  assert.equal(locked.moves,null)
  assert.deepEqual(locked.score,before.score)
  if(name==='left'){
   await p.waitForFunction(()=>window.quanzhou.duel.time>1)
   await shot('throw')
  }
  const next=await phase('drink','result')
  assert.equal(next.phase,winner===-1?'result':'drink',name)
  if(winner!==-1){
   // Capture the raised bottle, not just the first frame of its entrance.
   await p.waitForFunction(()=>window.quanzhou.duel.phase==='drink'&&window.quanzhou.duel.time>1.46)
   await shot('drink-'+name)
  }
  const result=await phase('result')
  assert.equal(result.winner,winner,name)
  assert.deepEqual(result.score,before.score.map((s,i)=>s+Number(i===winner)),name)
  await shot('result-'+name)
  if(name==='left'){
   await click('#duelReplay')
   await phase('throw');await phase('drink')
   const replay=await phase('result')
   assert.equal(replay.winner,winner)
   assert.deepEqual(replay.score,result.score)
  }
  await click('#duelAgain')
  assert.deepEqual((await phase('pick')).score,result.score)
 }

 await load('西街100米样板');await ready()
 await keyboardDuel()
 console.log('Keyboard-only duel, hand keys, hidden countdown, skip, replay and saved preferences OK')
 const street=await location()
 await key('i')
 await phase('pick')
 await p.selectOption('#duelMode','pair')
 await p.selectOption('#duelRival','4')
 await shot('pick')
 await round('left',[2,5],[3,4],0)
 await round('right',[1,4],[1,2],1)
 await round('tie',[3,6],[3,6],-1)
 await liveStreet()
 await key('Escape');await closed()
 await preserved(street,'street')
 console.log('Pair selections, handoff, both winners, tie, scores and replay OK')

 await menuDuel()
 await p.selectOption('#duelMode','pair')
 await p.selectOption('#duelRival','2')
 await pick(4,9);await click('#duelPass');await pick(5,10)
 await phase('countdown')
 await click('#duelSkip')
 const skipped=await phase('result')
 assert.deepEqual(skipped.score,[1,0])
 await click('#duelReplay');await click('#duelSkip')
 assert.deepEqual((await phase('result')).score,skipped.score)
 await click('#duelExit');await closed()
 console.log('Street menu, alternate avatar, skipped reveal and replay OK')
 await key('7');await click('#allPoses')
 const dances=p.locator('#poseList [data-clip^="jiahao"]')
 assert.ok(await dances.count()===7,'Missing Jiahao actions')
 await dances.first().click()
 await p.waitForFunction(()=>window.quanzhou.action.id?.startsWith('jiahao'))
 await key('x');await p.waitForFunction(()=>!window.quanzhou.action.id)
 await key('1');assert.equal(await p.evaluate(()=>window.quanzhou.props.id),1)
 await menuDuel();await click('#duelExit');await closed()
 assert.equal(await p.evaluate(()=>window.quanzhou.props.id),1)
 await key('x')
 await key('7');await click('#duelOpen');await p.locator('#nearHost').waitFor()
 await key('Escape');await closed()
 await key('7');await key('i');await phase('pick')
 await click('#duelExit');await closed()
 console.log('Action library, prop controls and duel wheel entry OK')

 await load('百镇漫游')
 await shot('ride')
 await menuDuel();await key('i');await closed()
 await resume('ride');await resume('ride',true)
 await key('e');await ready()
 await p.setViewportSize({width:390,height:844})
 const nav=await p.locator('#rideNav').boundingBox(),tray=await p.locator('#props').boundingBox()
 assert.ok(tray&&tray.x>=0&&tray.x+tray.width<=390&&tray.y>=0&&tray.y+tray.height<=844,'Narrow prop tray must fit in the viewport')
 assert.ok(!nav||nav.y+nav.height<=tray.y||tray.y+tray.height<=nav.y||nav.x+nav.width<=tray.x||tray.x+tray.width<=nav.x,'Navigation covers the narrow toolbar')
 await p.locator('#props [data-prop="1"]').click({trial:true})
 await click('#openPlay')
 await shot('narrow-street')
 await click('#duelRide');await phase('pick');await p.selectOption('#duelMode','solo')
 const solo=await phase('pick')
 assert.equal(solo.mode,'solo')
 await p.waitForFunction(()=>window.quanzhou.duel.time>.5)
 await shot('narrow')
 await pick(2,5);await concealed(await phase('countdown'),solo.score);await phase('throw')
 const result=await phase('result')
 assert.ok([-1,0,1].includes(result.winner))
 assert.deepEqual(result.score,solo.score.map((s,i)=>s+Number(i===result.winner)))
 await click('#duelAgain');await phase('pick')
 await pick(1,3);await phase('throw')
 await key('Escape');await closed()
 await key('e');await p.waitForFunction(()=>window.quanzhou.motion.mode==='ride')
 await p.setViewportSize({width:1366,height:768})
 // Kaiyuan Temple, away from the West Street sample and the cycling route.
 await p.evaluate(()=>window.quanzhou.spawn(3))
 await ready()
 for(const fromWheel of [false,true]){
  await p.keyboard.down('w')
  await p.waitForFunction(()=>window.quanzhou.motion.mode==='walk')
  await resume('walk',fromWheel);await ready()
 }
 await key('p');await resume('photo');await resume('photo',true);await key('p')
 await key('g');await resume('air');await resume('air',true)
 await key('v');await resume('god');await resume('god',true);await key('v')
 assert.equal(await p.evaluate(()=>window.quanzhou.state.air),true)
 assert.deepEqual(errors,[])
 console.log('Ride, narrow solo, early exit, remount, walking, photo, aerial and free flight resume OK')
}finally{await browser.close()}
