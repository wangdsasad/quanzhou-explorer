// Run with "node tests/flight/check.mjs" in v0.5. Add --integrated to exercise
// the main entry, map, photo download, landing and return to the street.
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {json,local} from './sceneSource.mjs'
import {writeFile} from 'node:fs/promises'

const path = name => fileURLToPath(new URL(name, import.meta.url))
const server = await createServer({
  root:path('../../'), configFile:false, cacheDir:path('./.vite'),
  server:{host:'127.0.0.1', port:5197, strictPort:true, hmr:false, watch:null, fs:{allow:[path('../../../')]}},
  optimizeDeps:{entries:['tests/flight/index.html','index.html']}
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({channel:process.env.BROWSER || 'chrome',
    args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
  const errors = []
  const page = await browser.newPage({viewport:{width:1366,height:768},hasTouch:true})
  page.on('pageerror', e => {errors.push(e.message); console.error(e.stack)})
  await page.goto('http://127.0.0.1:5197/tests/flight/',{waitUntil:'domcontentloaded',timeout:60000})
  await page.waitForFunction(() => window.flight !== undefined || window.flightError,null,{timeout:60000})
  assert.deepEqual(errors,[])
  const metrics = await page.evaluate(() => {
    const check = (cond, message) => {if(!cond) throw Error(message)}
    const close = (a,b) => Math.abs(a-b)<1e-6
    const step = (dt,...keys) => flight.step(dt,new Set(keys))
    const p = cam.position, before = p.clone()
    step(1,'KeyW')
    check(!flight.active && p.equals(before),'inactive camera')
    flight.start(0,0,0)
    const h = p.y
    step(1,'KeyW')
    const cruise = p.z
    check(p.x===0 && cruise>0 && p.y===h,'level flight')
    step(1,'KeyS')
    step(1,'KeyD')
    check(p.z===0 && p.x===-cruise,'strafe')
    step(1,'KeyA')
    step(1,'KeyE')
    check(p.y>h,'rise')
    step(1,'KeyQ')
    check(p.y===h,'descend')
    step(1,'KeyW','KeyD','KeyE')
    check(close(p.distanceTo(new T.Vector3(0,h,0)),cruise),'diagonal normalization')
    const parked = p.clone()
    step(2)
    check(p.equals(parked),'hover')
    flight.start(0,0,Math.PI/2)
    step(1,'KeyW','ShiftLeft')
    const boost = p.x
    check(boost>cruise*4 && close(p.z,0),'boost')
    step(1,'KeyW','Space','ShiftRight')
    const slow = p.x-boost
    check(slow>0 && slow<=2,'precision')
    const [x1,z1,x2,z2] = region.bounds
    flight.start(x2,z2,0)
    step(60,'KeyA','KeyW','KeyE')
    check(p.x===x2 && p.z===z2 && p.y<=900,'upper bounds')
    flight.start(x1,z1,0)
    step(60,'KeyD','KeyS','KeyQ')
    check(p.x===x1 && p.z===z1 && p.y>0,'lower bounds')
    flight.stop()
    check(cam.fov===60 && !flight.active,'stop')
    flight.flyTo(x1,z1,'边界')
    const projected = new T.Vector3(x1,7,z1).project(cam)
    check(flight.active && close(projected.x,0) && close(projected.y,0),'corner focus')
    flight.start(0,0,Math.PI)
    flight.flyTo(-564,-173,'开元寺 · 东西塔')
    draw()
    return {cruise,boost,slow,bounds:region.bounds}
  })
  console.log('Flight controls',metrics)
  // Test actual outer road vertices, including the far ends of winding roads.
  // Do not treat an available candidate extract as a rendered town.
  if(process.argv.includes('--extent')){
    const towns=await json('expansion/region5/towns.json')
    const key=r=>r.district+'/'+r.town
    const ends=new Map()
    const [left,top,right,bottom]=metrics.bounds
    let outside=0,vertices=0
    for(const row of await json('expansion/region5/ways.json'))for(const [x,z] of row.points){
      ++vertices
      if(x<left||z<top||x>right||z>bottom)outside++
      const d=Math.hypot(x,z)
      if((ends.get(key(row))?.d??0)<d)ends.set(key(row),{town:key(row),x,z,d})
    }
    const extent=await page.evaluate(targets=>{
      const rows=targets.map(({town,x,z})=>{
        flight.flyTo(x,z,town)
        const point=new T.Vector3(x,7,z).project(cam)
        return {town,x,z,centerError:Math.hypot(point.x,point.y),visible:Math.abs(point.z)<=1}
      })
      const [l,t,r,b]=region.bounds
      flight.start((l+r)/2,(t+b)/2,Math.PI/2)
      document.querySelector('[data-rate="480"]').click()
      const start=cam.position.x
      flight.step(1,new Set(['ShiftLeft','KeyW']))
      const boost=cam.position.x-start
      flight.step(300,new Set(['ShiftLeft','KeyW']))
      const edge=cam.position.x
      flight.start(0,0,Math.PI)
      flight.flyTo(-564,-173,'开元寺 · 东西塔')
      return {rows,boost,edge,right:r}
    },[...ends.values()])
    await writeFile(local('tests/flight/extent-check.json'),JSON.stringify({...metrics,vertices,outside,...extent},null,1)+'\n')
    assert.equal(outside,0,'road vertices outside the live flight area')
    assert.equal(extent.rows.length,72)
    assert.ok(towns.every(t=>ends.has(key(t))))
    assert.ok(extent.rows.every(r=>r.visible&&r.centerError<.00001))
    assert.ok(extent.boost>=1600&&extent.edge===extent.right)
    console.log('Flight perimeter',vertices,'vertices, towns',extent.rows.length,'boost',extent.boost)
  }
  async function checkLayout(width,height) {
    await page.setViewportSize({width,height})
    const layout = await page.evaluate(() => {
      const controls = [...document.querySelectorAll('#godFlight button,.gf-instruments,.gf-target,.gf-help')]
        .filter(el => el.getClientRects().length)
      const issues = []
      controls.forEach((el,i) => {
        const a = el.getBoundingClientRect()
        if (a.left<0 || a.top<0 || a.right>innerWidth || a.bottom>innerHeight)
          issues.push('offscreen '+el.textContent.trim())
        for (const other of controls.slice(i+1)) {
          const b = other.getBoundingClientRect()
          if (a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom)
            issues.push('overlap '+el.textContent.trim()+' / '+other.textContent.trim())
        }
      })
      return issues
    })
    assert.deepEqual(layout,[],width+'×'+height+' '+layout.join(', '))
  }
  const cdp = await page.context().newCDPSession(page)
  const touch = enabled => cdp.send('Emulation.setTouchEmulationEnabled',{enabled,maxTouchPoints:5})
  await touch(false)
  await checkLayout(1366,768)
  await page.screenshot({path:path('./desktop.jpg'),quality:88})
  const yaw = () => page.evaluate(() => flight.yaw)
  const initial = await yaw()
  await page.mouse.move(620,320)
  await page.mouse.down()
  await page.mouse.move(760,380)
  const turned = await yaw()
  assert.ok(turned < initial)
  await page.evaluate(() => flight.pause())
  await page.mouse.move(530,455)
  await page.mouse.up()
  assert.equal(await yaw(),turned)
  await page.mouse.wheel(0,-120)
  await page.waitForFunction(() => Number(document.querySelector('.gf-setting').textContent)>80)
  await page.mouse.wheel(0,120)
  await page.waitForFunction(() => Number(document.querySelector('.gf-setting').textContent)===80)
  await page.evaluate(() => {
    for (let i=0;i<20;i++) document.querySelector('.gf-adjust button:first-child').click()
  })
  assert.equal(await page.locator('.gf-setting').textContent(),'0.5')
  assert.ok(await page.locator('.gf-adjust button:first-child').isDisabled())
  await page.evaluate(() => {
    for (let i=0;i<20;i++) document.querySelector('.gf-adjust button:last-child').click()
  })
  assert.equal(await page.locator('.gf-setting').textContent(),'640')
  assert.ok(await page.locator('.gf-adjust button:last-child').isDisabled())
  for (const rate of [2,480,80]) {
    await page.locator('[data-rate="'+rate+'"]').click()
    assert.equal(await page.locator('.gf-setting').textContent(),String(rate))
  }
  for (const action of ['map','shoot','land','exit']) await page.locator('[data-gf="'+action+'"]').click()
  assert.deepEqual(await page.evaluate(() => actions),['map','shoot','land','exit'])
  for (const [w,h] of [[1024,640],[844,390],[740,480],[550,680],[375,667],[320,568]]) await checkLayout(w,h)
  await touch(true)
  for (const [w,h] of [[1366,768],[896,414],[740,360],[667,375],[375,667],[320,568],[390,844]]) await checkLayout(w,h)
  const up = page.locator('[data-hold=KeyE]')
  await up.hover()
  await page.mouse.down()
  assert.ok(await page.evaluate(() => {
    const h = cam.position.y
    flight.step(.1,new Set())
    const higher = cam.position.y
    flight.pause()
    flight.step(.1,new Set())
    return higher>h && cam.position.y===higher
  }))
  await page.mouse.up()
  const museum = await page.evaluate(() => {
    const [x,z] = base.sites[0]
    cam.aspect = innerWidth/innerHeight
    flight.start(x,z,Math.PI)
    flight.flyTo(x,z,'中国闽台缘博物馆')
    draw()
    return {lod:region.levels[0],offset:new T.Vector3(x,7,z).project(cam).toArray()}
  })
  assert.ok(museum.lod>=0 && Math.hypot(...museum.offset.slice(0,2))<1e-6)
  await page.screenshot({path:path('./mobile.jpg'),quality:88})
  await page.evaluate(() => flight.stop())
  assert.ok(await page.locator('#godFlight').isHidden())
  assert.ok(await page.evaluate(() => {
    const wheel = new WheelEvent('wheel',{deltaY:120,cancelable:true})
    return document.querySelector('#world').dispatchEvent(wheel)
  }))
  assert.deepEqual(errors,[])
  console.log('PASS · camera, inputs, callbacks, layout, streaming and target framing',museum)
  if (process.argv.includes('--integrated')) {
    await page.close()
    const app = await browser.newPage({viewport:{width:1280,height:720},acceptDownloads:true})
    app.on('pageerror', e => {errors.push(e.message); console.error(e.stack)})
    app.on('console', m => {if(m.type()==='error') console.error(m.text())})
    await app.goto('http://127.0.0.1:5197/#west',{waitUntil:'domcontentloaded',timeout:60000})
    await app.waitForFunction(() => !!window.quanzhou && !document.querySelector('#loading'),null,{timeout:60000})
    const state = () => app.evaluate(() => quanzhou.state)
    const origin = await state()
    await app.keyboard.press('v')
    await app.locator('#godFlight').waitFor()
    await app.keyboard.down('w')
    await app.waitForFunction(() => document.querySelector('.gf-speed').textContent==='80')
    await app.keyboard.up('w')
    await app.waitForFunction(() => document.querySelector('.gf-speed').textContent==='0')
    const flying = await state()
    assert.ok(flying.god && !flying.visible && flying.x===origin.x && flying.z===origin.z)
    assert.ok(Math.hypot(flying.cam[0]-origin.x,flying.cam[2]-origin.z)>0)
    await app.keyboard.press('m')
    await app.locator('#explorer input').fill('中国闽台缘博物馆')
    await app.locator('#explorer [data-row]').first().click()
    await app.locator('#explorer [data-action="god"]').click()
    await app.waitForFunction(() => quanzhou.state.levels[0]===0 && quanzhou.state.god && !quanzhou.state.explorer)
    await app.screenshot({path:path('./integrated.jpg'),quality:88})
    const [download] = await Promise.all([app.waitForEvent('download'),app.keyboard.press('p')])
    assert.match(download.suggestedFilename(),/\.png$/)
    assert.equal(await download.failure(),null)
    await app.keyboard.press('Escape')
    const exited = await state()
    assert.ok(!exited.god && exited.x===origin.x && exited.z===origin.z)
    await app.keyboard.press('g')
    assert.ok((await state()).air)
    await app.keyboard.press('v')
    assert.ok((await state()).god && !(await state()).air)
    await app.keyboard.press('v')
    // A flight launched from G resumes its saved orbit. Land before testing
    // the ground toolbar, which is intentionally hidden in orbit mode.
    if((await state()).air)await app.keyboard.press('g')
    await app.locator('#godView').click()
    await app.keyboard.press('Enter')
    const landed = await state()
    assert.ok(!landed.god && !landed.air)
    assert.deepEqual(errors,[])
    console.log('PASS · integrated V/W/M, map jump, P, Esc, G, entry button and Enter')
  }
} finally {
  try { await browser?.close() } finally { await server.close() }
}
