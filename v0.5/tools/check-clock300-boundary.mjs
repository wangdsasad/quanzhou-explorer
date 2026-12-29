import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Separate, untimed regression. Observe the actual scene at draw time, since
// avatar visibility is restored immediately after the frame is submitted.
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist']})
const errors=[],network=[],visits=[]
try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:810}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,550))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget()
  bus.addEventListener('observe',e=>{
   const o=e.detail
   if(o.isScene)(window.worlds??=[]).push(o)
   if(o.isWebGLRenderer)window.renderer=o
  })
 })
 await page.goto(pathToFileURL(resolve('../网上泉州·东西街300米写实版.html')).href+'#west300',{timeout:90000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:60000})
 await page.evaluate(()=>{
  const world=window.worlds.find(o=>o.userData?.streetStream)
  const stream=window.stream=world.userData.streetStream
  const body=world.getObjectByName('街头行人'),near=world.getObjectByName('行人 · 写实替身')
  if(!body||!near)throw Error('Missing actor layers')
  const audit=window.layers={conflicts:0,near:0,base:0}
  const render=renderer.render
  renderer.render=function(scene,...other){
   if(scene===world){
    const dressed=near.visible&&near.children.some(child=>child.visible)
    if(stream.active&&body.visible||!stream.active&&dressed)audit.conflicts++
    if(dressed)audit.near++
    if(!stream.active&&body.visible)audit.base++
   }
   return render.call(this,scene,...other)
  }
 })
 async function check(id,enabled){
  await page.waitForFunction(x=>window.stream.active===x&&!!stream.resident.length===x,enabled,{timeout:12000})
  await page.waitForTimeout(310)
  const state=await page.evaluate(()=>({...window.stream,geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures}))
  assert.equal(state.active,enabled)
  assert.equal(state.built-state.released,state.resident.length)
  if(!enabled)assert.equal(state.resident.length,0)
  visits.push({id,...state})
 }
 await check('west',true)
 await page.keyboard.down('s')
 await check('depart',false)
 await page.keyboard.up('s')
 await page.keyboard.down('w')
 await check('return',true)
 await page.keyboard.up('w')
 for(let i=0;i<3;i++){
  for(const label of ['东端','钟楼','西端']){
   await page.getByRole('button',{name:label,exact:true}).click()
   await check(label+i,true)
  }
  await page.keyboard.press('Backquote');await check('disabled'+i,false)
  await page.keyboard.press('Backquote');await check('enabled'+i,true)
 }
 const layers=await page.evaluate(()=>window.layers)
 const out=resolve('tests/clock300/perf')
 await mkdir(out,{recursive:true})
 await writeFile(resolve(out,'boundary.json'),JSON.stringify({visits,layers,errors,network},null,2)+'\n')
 console.log(layers,visits.map(({id,station,geometry,textures})=>[id,Math.round(station),geometry,textures]))
 assert.ok(visits[1].station< -165)
 assert.ok(layers.near>0&&layers.base>0)
 assert.equal(layers.conflicts,0)
 assert.deepEqual(errors,[]);assert.deepEqual(network,[])
}finally{await browser.close()}
