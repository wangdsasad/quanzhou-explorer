// Standalone component check. No main.ts, GPU renderer, network, server or game build.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {chromium} from 'playwright'

const home=new URL('../../',import.meta.url)
const read=name=>readFileSync(new URL(name,home),'utf8')
async function component(){
 const {path,breaks}=JSON.parse(read('src/terrain/height.json'))
 const src=`
  import {Scene} from 'three'
  import {trailPanel} from './src/terrain/panel'
  import {mountainRoute} from './src/terrain/route'
  import {createHike} from './src/terrain/hike'
  const guide=mountainRoute(),scene=new Scene()
  const hill=trailPanel(guide,{hold:guide.stop,go:guide.start,resume(){},lake(){}})
  const hike=createHike({scene,ridge:guide,groundAt:()=>10,open:hill.open,start:s=>{
   if(window.blocked)return false
   window.s=s;return true
  }})
  window.walk=(aim,other=false)=>{
   for(let v=window.s;v<aim;){
    v=Math.min(aim,v+.1)
    const {x,z}=guide.at(v)
    hike.tick(.05,x,z,guide.yaw(v,1),true,true)
   }
   window.s=aim
   const {x,z}=guide.at(aim),mark=hike.state.target,look=other?mark.other:mark.look
   for(let k=0;k<24;k++)hike.tick(.05,x,z,Math.atan2(look.x-x,look.z-z),true,false)
  }
  window.sample=()=>{
   const {x,z}=guide.at(window.s)
   hike.tick(.05,x,z,guide.yaw(window.s,1),true,false)
  }
  Object.assign(window,{hike,guide,scene})
  document.querySelector('#props').hidden=false
  document.querySelector('#prompt').innerHTML='<button><kbd>E</kbd>骑车</button>'
  document.querySelector('#location-name').textContent='清源山风景区'
  hill.tick(0,0,0,0)`
 const out=await build({
  stdin:{contents:src,resolveDir:fileURLToPath(home)},bundle:true,write:false,loader:{'.css':'empty'},
  plugins:[{name:'small-trail',setup(b){
   b.onLoad({filter:/[\\/]terrain[\\/]height\.ts$/},()=>({contents:
    'export const relief='+JSON.stringify({path,breaks})+',terrainY=()=>10,grade=()=>0'}))
  }}]
 })
 const styles=['terrain/panel','terrain/hike','style','props/props','activities/shell','ferry']
 const css=styles.map(name=>read('src/'+name+'.css')).join('\n')
 return read('index.html').split('<div id="loading">')[0]+'<style>'+css+'</style><script>'+out.outputFiles[0].text+'</script></body></html>'
}

test('山地面板、取景、持久化、摇杆、退出与不同屏宽下的 HUD',async()=>{
 const html=await component()
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',headless:true,args:['--disable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true})
  const errors=[]
  page.setDefaultTimeout(3000)
  page.on('pageerror',e=>errors.push(String(e)))
  await page.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await page.goto('http://hike.invalid/')
  const click=selector=>page.locator(selector).click()
  const state=()=>page.evaluate(()=>hike.state)
  const play='[data-hike="entry"] button'
  assert.deepEqual(errors,[])
  assert.equal(await page.locator('#hikeCue').isVisible(),false)
  assert.equal(await page.evaluate(()=>scene.children.length),0)
  await click('#terrainMeter')
  await click('#hikeBook summary')
  await page.evaluate(()=>window.blocked=true)
  await click(play)
  assert.equal((await state()).active,false)
  assert.deepEqual(errors,[])
  assert.match(await page.locator('[data-hike="entry"] .hikeWarning').innerText(),/暂时不能/)
  assert.equal(await page.locator('#hikeBook').evaluate(el=>el.open),true)
  await page.evaluate(()=>window.blocked=false)
  await click(play)
  await page.evaluate(()=>sample())
  assert.equal((await state()).active,true)
  assert.equal(await page.evaluate(()=>guide.direction),0)
  for(const [width,height] of [[320,480],[320,568],[360,740],[390,844],[568,320],[740,360],[820,1180],[1366,768]]){
   await page.setViewportSize({width,height})
   const collisions=await page.evaluate(()=>{
    const result=[]
    for(const id of ['#hikeCue','#hikeStick']){
     const a=document.querySelector(id).getBoundingClientRect()
     if(a.width<44||a.height<44||a.top<0||a.left<0||a.right>innerWidth||a.bottom>innerHeight)result.push(id+' 越界')
     for(const b of document.querySelectorAll('header,#mission,#props,#locate,#tools nav,#openDessert,#terrainMeter,#context,#hud footer')){
      const r=b.getBoundingClientRect()
      if(Math.min(a.right,r.right)>Math.max(a.left,r.left)&&Math.min(a.bottom,r.bottom)>Math.max(a.top,r.top))
       result.push(id+' 覆盖 '+(b.id||b.tagName))
     }
    }
    return result
   })
   assert.deepEqual(collisions,[],width+'×'+height+' '+collisions)
   await click('#hikeCue')
   assert.equal(await page.evaluate(()=>terrainPanel.scrollWidth<=terrainPanel.clientWidth+1),true,'面板横向溢出 '+width)
   await click('.hikeExit button:first-child')
  }
  await page.setViewportSize({width:360,height:740})
  const pad=await page.locator('#hikeStick').boundingBox()
  await page.mouse.move(pad.x+pad.width/2,pad.y+10)
  await page.mouse.down()
  assert.ok(await page.evaluate(()=>hike.forward>.99))
  await page.mouse.move(pad.x+pad.width+30,pad.y+pad.height/2)
  assert.ok(await page.evaluate(()=>hike.side>.99))
  await page.mouse.up()
  assert.equal(await page.evaluate(()=>hike.forward||hike.side),0)
  await page.mouse.move(pad.x+pad.width/2,pad.y+10)
  await page.mouse.down()
  await page.evaluate(()=>dispatchEvent(new Event('blur')))
  assert.equal(await page.evaluate(()=>hike.forward||hike.side),0)
  await page.mouse.up()
  await page.evaluate(()=>{const p=guide.at(window.s);hike.tick(.05,p.x,p.z,0,false,false)})
  assert.equal(await page.locator('#hikeCue').isVisible(),false)
  assert.equal(await page.locator('#hikeStick').isVisible(),false)
  await page.evaluate(()=>sample())
  await page.evaluate(()=>walk(hike.state.target.s))
  assert.equal((await state()).index,1)
  await page.reload()
  await click('#terrainMeter')
  await click('#hikeBook summary')
  await click(play)
  assert.equal((await state()).index,1)
  await page.evaluate(()=>walk(hike.state.target.s,true))
  await page.evaluate(()=>walk(hike.state.target.s))
  assert.equal((await state()).book.entry.seen,2)
  await click('#hikeCue')
  assert.match(await page.locator('.hikeLine').innerText(),/回望/)
  assert.equal(await page.locator('[data-hike="rock"]').count(),0)
  assert.equal(await page.locator('#ridgeStops button').count(),5)
  assert.match(await page.locator('#hikeBook summary span').innerText(),/1\/2 句/)
  await click('.hikeExit button:last-child')
  assert.equal((await state()).active,false)
  assert.equal(await page.locator('#mission').isVisible(),true)
  await click('#terrainMeter')
  await click('#terrainPanel [data-start]')
  assert.equal(await page.evaluate(()=>guide.direction),1)
  await page.evaluate(()=>{hike.dispose();hike.dispose()})
  assert.equal(await page.locator('#hikeCue,#hikeStick,#hikeBook').count(),0)
  assert.equal(await page.evaluate(()=>scene.children.length),0)
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('storage unavailable')}}))
  await page.reload()
  await click('#terrainMeter')
  await click('#hikeBook summary')
  await click(play)
  await page.evaluate(()=>walk(hike.state.target.s))
  assert.equal((await state()).local,false)
  assert.equal((await state()).book.entry.index,1)
  await page.evaluate(()=>{guide.start(window.s,1);sample()})
  assert.equal((await state()).active,false)
  assert.equal(await page.evaluate(()=>guide.direction),1)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
