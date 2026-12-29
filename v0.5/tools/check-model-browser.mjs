import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {playURL} from './play-files.mjs'

const file=resolve(process.argv[2]||'creator/master.glb')
const out=resolve(process.env.MODEL_SHOTS||'dist/test-models')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
async function run(west){
 const viewport={width:1366,height:920}
 const p=await browser.newPage({offline:true,viewport})
 const fails=[]
 p.on('pageerror',e=>{console.error(e);fails.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,230));fails.push(m.text().slice(0,230))}})
 p.on('request',r=>{if(/^https?:/.test(r.url()))fails.push(r.url())})
 p.setDefaultTimeout(25000)
 await p.addInitScript(()=>{
  const native=window.requestAnimationFrame.bind(window)
  let frame,now
  window.requestAnimationFrame=fn=>{
   if(window.quanzhou&&(!frame||fn===frame)){frame=fn;return -1}
   return native(fn)
  }
  window.advance=ms=>{
   now??=performance.now()
   while(ms>0){const d=Math.min(110,ms);frame(now+=d);ms-=d}
   const q=window.quanzhou
   return {...q.motion,action:q.action,prop:q.props.id,visible:q.state.visible}
  }
 })
 const el=s=>p.locator(s),click=s=>el(s).click(),key=k=>p.keyboard.press(k)
 const game=()=>p.evaluate(()=>window.quanzhou.avatar)
 const step=(ms=40)=>p.evaluate(t=>window.advance(t),ms)
 const snap=name=>p.screenshot({path:resolve(out,(west?'west-':'')+name+'.png')})
 const ready=()=>p.waitForSelector('#wardrobe[open] #modelPanel:not([hidden])',{timeout:100000})
 const sample=async f=>{
  await el('#modelFile').setInputFiles(f)
  await p.waitForFunction(()=>!document.querySelector('#chooseModel').disabled)
  return el('#modelMessage').innerText()
 }
 const view=async v=>{await click('[data-view='+v+']');await p.waitForTimeout(120)}
 const range=(s,t)=>el(s).evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))},t)
 const canvas=el('#castCanvas')
 async function capture(name){
  const img=await canvas.evaluate(c=>c.toDataURL().split(',')[1])
  const data=Buffer.from(img,'base64')
  if(!west)await writeFile(resolve(out,name+'.png'),data)
  return data
 }
 const url=west||process.env.QZ_OFFLINE_PREVIEW?playURL(west,'#models'):pathToFileURL(resolve('../网上泉州·本地模型.html')).href
 await p.goto(url,{timeout:100000});await ready()
 console.log(west?'West':'Towns','model panel opened')
 const base=await game()
 assert.equal(await el('.modelKit a').count(),1)
 const uri=await el('#masterKit').getAttribute('href')
 assert.ok(uri.startsWith('data:'),'missing embedded master')
 assert.ok(Buffer.from(uri.split(',')[1],'base64').equals(await readFile('creator/master.blend')))
 await el('#lockProportions').check()
 assert.match(await sample('creator/master.glb'),/原比例锁定/)
 if(!west)await snap('master')
 assert.match(await sample('tests/local-model/v1/compact.glb'),/已锁定母骨架/)
 await el('#lockProportions').uncheck()
 assert.match(await sample({name:'bad.glb',mimeType:'model/gltf-binary',buffer:Buffer.from('glTF')}),/未导入/)
 assert.equal(await el('#modelName').innerText(),'master.glb')
 await click('#cancelCast');await step()
 assert.deepEqual(await game(),base)
 assert.equal(await p.evaluate(()=>localStorage.getItem('quanzhou.avatar.v1')),null)
 await key('c');await click('#importLook')
 assert.match(await sample(file),/检查通过/)
 assert.equal(await el('#modelName').innerText(),basename(file))
 const front=await capture('front')
 await snap('editor')
 await click('#inspectBones');await click('#inspectBounds')
 assert.ok(!front.equals(await capture('skeleton')))
 await snap('inspect')
 await click('#inspectBounds');await click('#inspectBones')
 for(const v of west?['ride','run']:['detail','back','ride','walk','run']){
  await view(v);assert.ok(!front.equals(await capture(v)))
 }
 await click('#modelJump');await p.waitForTimeout(340)
 assert.ok(!front.equals(await capture('jump')))
 await view('action')
 for(const [id,t] of [['wave',1.24],['squat',.95],['clap',.24],['dance',.28]]){
  await el('#previewClip').selectOption(id)
  await range('#previewTime',t)
  assert.ok(!front.equals(await capture(id)))
 }
 await view('front')
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(200)
 for(const id of ['importLook','chooseModel','applyCast','castCanvas']){
  const rect=await el('#'+id).boundingBox()
  assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=391&&rect.y+rect.height<=845,id)
 }
 if(!west)await snap('phone')
 await p.setViewportSize(viewport)
 await click('#applyCast')
 await el('#wardrobe').waitFor({state:'hidden'})
 const look=await game()
 assert.ok(look.model&&!look.bird)
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('quanzhou.avatar.v1')))
 assert.deepEqual(saved,look)
 console.log('on street',basename(file),look.model)
 const start=await step()
 await p.keyboard.down('w');const walked=await step(820);await p.keyboard.up('w')
 assert.ok(walked.visible&&walked.mode==='walk'&&Math.hypot(walked.x-start.x,walked.z-start.z)>.2,JSON.stringify(walked))
 await step(500);await key('u');await step()
 await snap('street')
 await key('Space')
 assert.ok((await step(370)).air>.6)
 await step(880)
 await key('2');assert.equal((await step(300)).prop,2)
 await snap('carry')
 await key('x');await step(300)
 await key('e');assert.equal((await step(840)).mode,'ride')
 await snap('riding')
 await key('e');await step(930);await key('u');await step()
 await key('7');await click('#wheelSlots [data-clip=wave]')
 assert.equal((await step(960)).action.id,'wave')
 await key('p');await click('#faceLens');await range('#poseTime',1.24)
 await step(350);await snap('photo-ui')
 const download=p.waitForEvent('download')
 await key('Enter')
 await (await download).saveAs(resolve(out,(west?'west-':'')+'photo.png'))
 console.log('saved in-game photo, reloading')
 await p.reload({timeout:100000});await ready()
 assert.deepEqual(await game(),look)
 assert.equal(await el('#modelName').innerText(),basename(file))
 await click('#removeModel');await click('#cancelCast')
 assert.deepEqual(await game(),look)
 await step();await key('c')
 await el('#modelInfo').waitFor()
 await click('#removeModel')
 await click('#applyCast');await el('#wardrobe').waitFor({state:'hidden'})
 assert.deepEqual(await game(),base)
 await step()
 const restored=await p.evaluate(()=>JSON.parse(localStorage.getItem('quanzhou.avatar.v1')))
 assert.deepEqual(restored,base)
 assert.equal(await p.evaluate(()=>new Promise((res,rej)=>{
  const open=indexedDB.open('quanzhou.wardrobe')
  open.onsuccess=()=>{
   const db=open.result,req=db.transaction('models').objectStore('models').count()
   req.onsuccess=()=>{db.close();res(req.result)}
   req.onerror=()=>rej(req.error)
  }
 })),0)
 assert.deepEqual(fails,[])
 console.log(west?'West':'Towns','offline, templates, rejection, cancel, grip, jump, riding, actions, reload and removal passed')
 await p.close()
}
try{
 if(!process.argv.includes('--west100'))await run(false)
 if(!process.argv.includes('--towns'))await run(true)
}finally{await browser.close()}
