// Ground-level scenes with the ordinary game camera and an isolated offline browser.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve('验收/全图树木P1.8'),target=process.argv[2]||'正式'
const official=target==='正式',out=resolve(dir,target)
const file=resolve(official?'..':out,'网上泉州·百镇漫游.html')
const compact=process.argv.includes('--compact')
const report={target,compact,errors:[],tests:[]}
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:compact?{width:390,height:844}:{width:1280,height:800},hasTouch:compact,isMobile:compact,offline:true})
 page.on('pageerror',e=>{if(report.errors.length>=5)return;console.log(e.message.slice(0,480));report.errors.push(e.message.slice(0,480))})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text())){if(report.errors.length>=5)return;console.log(m.text().slice(0,1200));report.errors.push(m.text().slice(0,1300))}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  const e=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  e.addEventListener('observe',evt=>{if(evt.detail.isScene)scenes.push(evt.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 const wait=n=>page.evaluate(n=>window.framesFor(n),n)
 const t=Date.now()
 await page.goto(pathToFileURL(file).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:120000})
 report.boot=Date.now()-t
 await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
 await wait(8)
 const toggle=()=>page.evaluate(()=>document.querySelector('[data-layer="trees"]').click())
 const sample=()=>page.evaluate(()=>{
   const s=window.city(),t=s.userData.arbor,scene=s.getObjectByName('百镇 · 树干与林冠')
   const frames=[],wood=[],leaves=[]
   for(const child of scene.children)if(child.visible&&child.isInstancedMesh){
    const m=child.instanceMatrix.array
    for(let i=0;i<child.count;i++){
     const k=i*16,mark=m.slice(k,k+16)
     const id=[mark[12],mark[14]].map(v=>v.toFixed(2)).join('/')
     if(child.name.startsWith('树干'))wood.push(id)
     else if(child.name.startsWith('树冠'))leaves.push(id)
     else if(Math.abs(mark[5])>.01)frames.push(id)
    }
   }
   return {t,wood:wood.sort(),leaves:leaves.sort(),frames:frames.length,
    layered:wood.filter(key=>frames.includes(key)),visible:!!scene.visible}
 })
 const stable=async()=>{
  await wait(30)
  await page.waitForFunction(()=>!window.city().userData.arbor.pending&&!window.city().userData.neighborhoods.queued,null,{timeout:50000})
  await wait(6)
  return sample()
 }
 async function visit(x,z,h){
  const exists=await page.evaluate(([x,z,h])=>window.quanzhou.terrain.viewSite(x-1,z-1,h,1),[x,z,h])
  assert.ok(exists)
  const a=await stable()
  assert.equal(a.wood.length,a.t.active)
  if(compact){
   assert.ok(a.t.limited)
   assert.ok(a.t.full<=6&&a.t.full+a.t.medium<=27&&a.t.active<=106)
  }
  assert.equal(a.t.created-a.t.released,a.t.registered)
  assert.deepEqual(a.wood,a.leaves)
  assert.deepEqual(a.layered,[])
  return a
 }
 // The ordinary town probe in Dongshi is on a sparsely planted frontage.
 // Check three separate streets here in addition to the entrance audit.
 const dongshi=[[-13015.78,24912.59],[-13003.69,25259.07],[-13278.85,24648.84]]
 for(const [x,z] of [[1606.2,289.9],[-436.4,-1779.4],[-12326.62,-553.79],[1528,-4628],...dongshi,[1606.2,289.9]]){
  const a=await visit(x,z,2.3)
  await toggle();await wait(4)
  const low=await sample()
  assert.equal(low.t.active,0);assert.equal(low.wood.length,0);assert.equal(low.leaves.length,0)
  assert.ok(low.frames>=a.wood.length)
  await toggle()
  const again=await stable()
  assert.ok(again.t.active>0||a.t.active===0)
  const high=await visit(x,z,128)
  assert.equal(high.wood.length,0)
  console.log([x,z],a.t.active,low.frames,again.t.active,high.t.active,a.t.prototypes)
  report.tests.push({x,z,near:a.t,off:low.t.active,back:again.t.active,far:high.t.active})
  assert.deepEqual(report.errors,[])
 }
 assert.ok(report.tests[1].near.active>0)
 assert.ok(report.tests.slice(4,7).some(test=>test.near.active>0),'东石镇街道没有近景树')
 assert.ok(report.tests.at(-1).near.released>0)
 await writeFile(resolve(out,compact?'触屏预算.json':'切换与卸载.json'),JSON.stringify(report,null,1)+'\n')
}finally{await browser.close()}
