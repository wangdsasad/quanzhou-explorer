import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdir,readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {trips,stopNames,linesAt,alightAt,afterNextStop} from '../src/transit/planner.ts'
import {lines,routeStops,lineGroup} from '../src/transit/routes.ts'
import {viaPoints} from '../src/transit/shape.ts'

const voices=JSON.parse(await readFile('src/transit/voice.json','utf8'))
const places=(await Promise.all(['fz','lc','jn','js'].map(async d=>JSON.parse(await readFile('expansion/'+d+'/places.json','utf8'))))).flat().map(({id,name})=>({id,name}))
assert.equal(places.length,43)
assert.equal(lines.length,30)
assert.equal(new Set(lines.map(l=>l.id)).size,lines.length)
assert.equal(lines.filter(l=>!l.service).length,20)
assert.equal(stopNames.length,108)
assert.deepEqual(Object.keys(voices).sort(),stopNames.slice().sort())
for(const line of lines)for(const [i,b] of routeStops(line).entries()){
 if(!i)continue
 const a=line.stops[i-1],via=viaPoints(a,b)
 assert.ok(via.length&&via.flat().every(Number.isFinite),a+' → '+b)
 assert.deepEqual(via,viaPoints(b,a).slice().reverse())
}
let pairs=0
for(const a of stopNames){
 assert.ok(Buffer.from(voices[a],'base64').length>16000,a)
 const hops=new Map([[a,0]])
 for(const [s,n] of hops)for(const l of linesAt(s))for(const t of l.stops)if(!hops.has(t))hops.set(t,n+1)
 for(const b of stopNames){
  const options=trips(a,b)
  if(a===b){assert.equal(options.length,0);continue}
  pairs++
  const direct=linesAt(a).filter(l=>l.stops.includes(b))
  assert.ok(options.length,a+' → '+b)
  for(const l of direct)assert.ok(options.some(p=>p.length===1&&p[0].line===l))
  for(const plan of options){
   assert.equal(plan.length,hops.get(b),a+' → '+b)
   let stop=a
   for(const {from,to,via,line,towards} of plan){
    assert.equal(from,stop)
    const i=line.stops.indexOf(from),j=line.stops.indexOf(to),sign=line.loop?1:Math.sign(j-i),n=line.stops.length
    assert.ok(i>=0&&j>=0&&i!==j)
    if(line.loop)assert.equal(towards,line.stops[(i+1)%n]+' · 单向环线')
    else assert.equal(towards,line.towards[sign===1?0:1])
    const steps=line.loop?(j-i+n)%n:Math.abs(j-i)
    assert.deepEqual(via,Array.from({length:steps-1},(_,k)=>line.stops[(i+sign*(k+1)+n)%n]))
    stop=to
   }
   assert.equal(stop,b)
   if(plan[0].via.length){
    const here=plan[0].via[0],next=afterNextStop(plan)
    assert.equal(next[0].from,here)
    assert.equal(next[0].to,plan[0].to)
    assert.deepEqual(next[0].via,plan[0].via.slice(1))
    const first=alightAt(plan,0,here)
    assert.equal(first.length,1)
    assert.deepEqual(first[0].via,[])
    assert.equal(first[0].to,here)
    assert.equal(plan[0].via[0],here)
   }
  }
 }
}
console.log('Verified '+pairs+' pairs of stops including all direct services and '+Object.keys(voices).length+' announcements')
const out=resolve(process.env.SHOTS||'dist/test-bus')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[]
try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const key=k=>p.keyboard.press(k),click=s=>p.locator(s).click(),snap=async file=>{
  await p.screenshot({path:resolve(out,file+'.jpg'),quality:90,timeout:15000})
 }
 const bus=()=>p.evaluate(()=>window.quanzhou.bus)
 const waitRide=async t=>p.waitForFunction(t=>window.quanzhou.bus.time>=t,t)
 const arrival=async station=>{
  await p.waitForFunction(s=>{const q=window.quanzhou;return !q.bus.current&&!q.bus.opened&&q.bus.nearby===s&&!q.state.ride},station)
 }
 const choose=to=>click('[data-bus-stop="'+to+'"]')
 const ok=()=>click('#busPanel [data-bus-action="ride"]')
 const board=async name=>{
  await key('m')
  await click('[data-group="公交"]')
  await click('.ex-list [data-id="bus:'+name+'"]')
  await click('.ex-card [data-action=walk]')
  await arrival(name)
  await key('Enter')
  await p.waitForSelector('#busPanel[open]')
 }
 const start=async name=>{
  await p.goto(pathToFileURL(resolve('../网上泉州·'+name+'.html')).href,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.quanzhou&&document.querySelector('#loading')===null)
  const audit=await p.evaluate(ids=>{
   const q=window.quanzhou,ps=q.bus.platforms
   const distances=ids.map(({id})=>{
    const {x,z}=q.landingPlace(id)
    return Math.min(...ps.map(s=>Math.hypot(s.door[0]-x,s.door[1]-z)))
   })
   return {count:ps.length,shelters:ps.filter(p=>p.shelter).length,dual:ps.filter(p=>p.shelter&&p.directory).length,names:[...new Set(ps.map(p=>p.name))],
    places:ids.length,worst:Math.ceil(Math.max(...distances)),
    blocked:ps.filter(s=>!q.isWalkable(...s.door)||q.probePoint(...s.door).blocked||!Number.isFinite(q.floorAt(...s.door)))}
  },places)
  const missing=stopNames.filter(s=>!audit.names.includes(s))
  console.log(name,JSON.stringify({...audit,names:undefined,missing}))
  assert.deepEqual([audit.count,audit.shelters,audit.dual],[208,196,196])
  assert.ok(audit.worst<=800)
  assert.deepEqual(missing,[]);assert.deepEqual(audit.blocked,[])
 }
 await start('逐街漫游')
 await key('o')
 await p.waitForSelector('#busPanel[open]')
 await snap('browse')
 const unmatched=await p.evaluate(places=>{
  const field=document.querySelector('#busPanel input')
  const search=value=>{field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}))}
  const missing=places.filter(({name})=>{search(name);return !document.querySelector('[data-bus-stop]')})
  search('')
  return missing
 },places)
 assert.deepEqual(unmatched,[])
 await choose('钟楼')
 await click('[data-bus-action="navigate"]')
 const nav=await p.evaluate(()=>window.quanzhou.state.waypoint?.id)
 assert.equal(nav,'bus:钟楼')
 assert.equal(await p.evaluate(()=>window.quanzhou.state.navOk),true)
 if(!(await p.evaluate(()=>window.quanzhou.state.explorer)))await key('m')
 await click('[data-group="公交"]')
 assert.equal(await p.locator('.ex-list [data-id^="bus:"]').count(),stopNames.length)
 for(const group of ['跨区','晋江','特色','接驳','市区']){
  await click('[data-network="'+group+'"]')
  const subset=lines.filter(l=>lineGroup(l)===group)
  assert.equal(await p.locator('[data-line]:visible').count(),subset.length)
  assert.equal(await p.locator('.ex-list [data-id^="bus:"]').count(),new Set(subset.flatMap(l=>l.stops)).size)
 }
 await click('[data-line="21路"]')
 await snap('map')
 await click('.ex-list [data-id="bus:钟楼"]')
 await click('.ex-card [data-action=walk]')
 await arrival('钟楼')
 await p.waitForTimeout(500)
 await snap('clock')
 await key('Enter')
 await choose('闽台缘博物馆')
 await p.locator('[data-bus-choice]').filter({hasText:'西湖公园换乘'}).click()
 await snap('plan')
 await ok()
 await waitRide(.1)
 assert.equal((await bus()).current.line.id,'21路')
 await key('m')
 await key('e')
 await waitRide(2.8)
 await snap('lake')
 console.log('Mid-ride',await p.evaluate(()=>[window.quanzhou.bus.time,window.quanzhou.bus.sound]))
 await arrival('西湖公园')
 assert.equal((await bus()).transfer[0].line.id,'旅游5路')
 await snap('change')
 await key('Enter')
 await p.waitForSelector('[data-bus-action=ride]')
 assert.match(await p.locator('[data-bus-action=ride]').innerText(),/继续/)
 await ok()
 await waitRide(.5)
 await key('Space')
 await arrival('闽台缘博物馆')
 await snap('museum')
 await click('#busNearby')
 await click('[data-bus-tab=lines]')
 await click('[data-bus-line="旅游5路"]')
 await click('[data-bus-action=reverse]')
 await click('[data-bus-node="开元寺西门"]')
 await ok()
 await waitRide(.3)
 await click('[data-skip]')
 await arrival('开元寺西门')
 await key('m')
 await click('[data-group="公交"]')
 await snap('network')
 await key('Escape')
 console.log('Transfers, skips, return and station interaction passed')
 await board('钟楼')
 await p.locator('#busPanel input').fill('五店市')
 await choose('五店市东（石鼓庙）')
 await snap('wudian')
 assert.ok(await p.evaluate(()=>document.querySelector('.bp-arrival').getBoundingClientRect().bottom<=document.querySelector('.bp-detail').getBoundingClientRect().bottom))
 for(const [id,name] of [['21路','关帝庙'],['K608路','晋江酒厂'],['晋江3路','五店市东（石鼓庙）']]){
  await ok();await waitRide(.1)
  assert.equal((await bus()).current.line.id,id)
  await key('Space');await arrival(name)
  if(id!=='晋江3路'){
   await key('Enter')
   assert.match(await p.locator('[data-bus-action=ride]').innerText(),/继续/)
  }
 }
 // Pick an earlier stop before leaving. Keep the user's selected service.
 await board('钟楼');await choose('泉州师院')
 await click('.bp-journey summary');await click('[data-via="关帝庙"]')
 assert.equal(await p.locator('.bp-arrival strong').innerText(),'关帝庙')
 await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'21路')
 await key('Space');await arrival('关帝庙')
 // Pause a trip with a planned transfer. A change of destination must
 // replace audio/boards and must not offer the previous connection.
 await board('钟楼');await choose('五店市东（石鼓庙）');await ok();await waitRide(.2)
 await key('x');await p.waitForSelector('#brSelect[open]')
 const paused=await bus()
 assert.equal(paused.status,'choosing');assert.equal(paused.sound,false)
 await p.waitForTimeout(300)
 assert.equal((await bus()).time,paused.time)
 await key('Escape');await waitRide(paused.time+.15)
 await click('[data-ride-stops]');await click('[data-exit="承天寺"]')
 await waitRide(.2);assert.equal((await bus()).scene.to,'承天寺')
 await key('Space');await arrival('承天寺')
 assert.deepEqual((await bus()).transfer,[])
 // Dwell at an intermediate station, then stay on the same bus or alight.
 await board('钟楼');await choose('西湖公园');await click('[data-bus-action=local]')
 await p.waitForFunction(()=>window.quanzhou.bus.status==='stopped')
 assert.equal((await bus()).current.to,'医大二院鲤城院区')
 await snap('dwell')
 await click('[data-continue]');await waitRide(.15);await key('Space')
 assert.equal((await bus()).status,'stopped')
 await click('[data-alight]');await arrival('华侨新村')
 await board('钟楼');await choose('西湖公园');await click('[data-bus-action=local]')
 await waitRide(.1);await key('Space');await click('[data-express]')
 await waitRide(.1);await key('Space');await arrival('西湖公园')
 // A one-way loop is still selectable across its list boundary.
 await board('金洲街');await choose('甲第巷口');await ok();await waitRide(.1)
 await key('x');await click('[data-exit="源和堂1916"]');await waitRide(.2)
 await key('Space');await arrival('源和堂1916')
 console.log('Early alighting, pause, local stops, express return and loop passed')
 for(const line of lines){
  const from=line.loop?line.stops.at(-1):line.stops[0],to=line.loop?line.stops[0]:line.stops.at(-1)
  await board(from)
  await click('[data-bus-tab=lines]')
  await click('[data-bus-line="'+line.id+'"]')
  assert.equal(await p.locator('[data-bus-action=reverse]').count(),line.loop?0:1)
  await click('[data-bus-node="'+to+'"]')
  await ok();await waitRide(.1)
  assert.equal((await bus()).current.line.id,line.id)
  await key('Space');await arrival(to)
  console.log('Verified line',line.id,from,to)
 }
 for(const [from,to,id] of [['钟楼','蟳埔菜市','旅游1路'],['钟楼','洛阳桥（桥南）','旅游4路'],['福厦铁路泉州站','华侨大学','203路'],['关帝庙','安平桥公园','K608路']]){
  await board(from);await choose(to);await ok();await waitRide(.2)
  assert.equal((await bus()).current.line.id,id)
  if(to==='蟳埔菜市'){
   await waitRide(2.86);await snap('retro')
   await key('k');assert.equal((await bus()).sound,false);await key('k')
  }
  if((await bus()).current)await key('Space')
  await arrival(to)
  console.log('Arrived',id,to)
 }
 await key('p')
 await p.waitForFunction(()=>window.quanzhou.state.photo)
 await key('p')
 await key('e')
 await p.waitForFunction(()=>window.quanzhou.motion.mode==='ride')
 await start('西街100米样板')
 await key('o')
 await p.waitForSelector('#busPanel[open]')
 await p.setViewportSize({width:390,height:844})
 await p.locator('#busPanel input').fill('西街')
 await choose('钟楼')
 await snap('mobile')
 await click('[data-bus-action=locate]')
 await click('.ex-card [data-action=walk]')
 await arrival('钟楼')
 await snap('mobile-station')
 await key('n');await key('n');await key('b')
 await key('Enter');await choose('洛阳桥（桥南）')
 await snap('mobile-ride')
 await ok()
 await waitRide(.2)
 const state=await p.evaluate(()=>window.quanzhou.state)
 assert.ok(state.wet&&state.hour>=19)
 await key('Space')
 await arrival('洛阳桥（桥南）')
 await key('Enter');await choose('钟楼');await ok();await waitRide(.1)
 await click('[data-ride-stops]');await snap('mobile-pick')
 await click('[data-exit="华侨大学"]');await waitRide(.1);await click('[data-skip]')
 await arrival('华侨大学')
 await p.setViewportSize({width:1280,height:720})
 await p.goto(pathToFileURL(resolve('../网上泉州·公交试玩.html')).href)
 await p.waitForFunction(()=>window.quanzhou?.bus.nearby==='钟楼')
 await p.mouse.click(200,373)
 await p.waitForSelector('#busPanel[open]')
 await key('Escape')
 await p.mouse.click(638,464)
 assert.ok(!(await bus()).opened,'bench must not trigger boarding')
 await p.mouse.click(817,338)
 await p.waitForSelector('#busPanel[open]')
 await key('Escape')
 assert.ok(!(await bus()).opened)
 await key('m')
 await click('[data-group="公交"]')
 await snap('network')
 await key('Escape')
 assert.deepEqual(errors,[])
 console.log('Offline transit passed on both builds')
}finally{await browser.close()}
