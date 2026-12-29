// Compare two immutable, independently built offline HTML files.
// node tools/check-startup-world.mjs <reference.html> <candidate.html> <new-output-dir> [--check-worker] [--check-faults]
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {observePage} from './browser-probes.mjs'

const [reference,candidate,out]=process.argv.slice(2)
assert.ok(reference&&candidate&&out)
await mkdir(out)
const errors=[]
const checkFaults=process.argv.includes('--check-faults')
const checkWorker=checkFaults||process.argv.includes('--check-worker')
const faults={
 constructor:'SecurityError',runtime:'Injected runtime error',messageerror:'Cannot decode reply',
 invalid:'invalid tiles',send:'DataCloneError',silent:'No reply within 5 seconds'
}
function injectFault(kind){
 const Native=window.Worker
 const stats=window.pavementProbe={attempts:0,released:0}
 window.Worker=class extends Native{
  constructor(){
   stats.attempts++
   if(kind==='constructor')throw new DOMException('Blocked test worker','SecurityError')
   const script=kind==='runtime'?'throw Error("Injected runtime error")':'onmessage=()=>postMessage({count:0,tiles:[]})'
   const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
   try{super(url)}finally{URL.revokeObjectURL(url)}
  }
  postMessage(...args){
   if(kind==='send')throw new DOMException('Cannot clone input','DataCloneError')
   if(kind==='silent')return
   if(kind==='messageerror'){
    queueMicrotask(()=>this.dispatchEvent(new MessageEvent('messageerror')))
    return
   }
   super.postMessage(...args)
  }
  terminate(){stats.released++;super.terminate()}
 }
}
async function capture(file,kind,west){
 const label=kind+(west?'-west':'-ride')
 const sha256=createHash('sha256').update(await readFile(file)).digest('hex')
 const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900}})
  const workers=[],diagnostics=[]
  const fault=Object.hasOwn(faults,kind)
  page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Pavement worker'))diagnostics.push(m.text())})
  page.on('worker',worker=>workers.push(worker.url()))
  if(kind==='fallback')await page.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}))
  if(fault)await page.addInitScript(injectFault,kind)
  const probe=await observePage(page,out,errors)
  probe.stage(label)
  await page.addInitScript(()=>{
   // Read at the original loading-screen removal, before the scheduled
   // second animation frame can move the player or the traffic.
   // The first traffic tick samples Math.random for vehicle types and
   // positions. Start the same pseudo-random stream when the application
   // registers its world API, after transient Three UUIDs are allocated.
   // Only this differential check is seeded. Startup benchmarks are untouched.
   const ordinaryRandom=Math.random
   let seed=0x24db5213
   Math.random=()=>{
    if(!window.quanzhou)return ordinaryRandom()
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5
    return (seed>>>0)/4294967296
   }
   let loading=false
   const observer=new MutationObserver(records=>{
    if(!loading)loading=!!document.getElementById('loading')||records.some(r=>Array.from(r.removedNodes).some(n=>n.id==='loading'))
    if(!loading||document.getElementById('loading')||!window.quanzhou)return
    observer.disconnect()
    const {draw,tris,x,z,floor,cam,ride,levels}=window.quanzhou.state
    window.firstWorld={draw,tris,x,z,floor,cam,ride,levels,traffic:window.quanzhou.traffic}
   })
   observer.observe(document,{childList:true,subtree:true})
  })
  await page.goto(pathToFileURL(resolve(file)).href+(west?'#west':''),{waitUntil:'domcontentloaded',timeout:12000})
  await page.waitForSelector('#loading',{state:'detached',timeout:12000})
  const sample=await probe.sample(label+' ready')
  const data=await page.evaluate(async()=>{
   const q=window.quanzhou,table=q.streetRenderStats
   const digest=async rows=>{
    const bytes=new TextEncoder().encode(JSON.stringify(rows))
    const hash=await crypto.subtle.digest('SHA-256',bytes)
    return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
   }
   const blocks=[],streetIds=q.streetIds
   let models=0,retained=0,checked=0
   for(let start=0;start<streetIds.length;start+=512){
    const entries=[],buildings=[]
    for(const id of streetIds.slice(start,start+512)){
     const p=q.streetLanding(id)
     if(!p||!Number.isFinite(q.floorAt(p.x,p.z))||!q.isWalkable(p.x,p.z))throw Error('Landing '+id)
     const rows=q.getStreetModels(id)
     entries.push([id,p,q.probeSurface(p.x,p.z),q.streetRuntimeLanding(id)])
     buildings.push([id,rows,q.getStreetRenderStatus(id)])
     models+=rows.length
     for(const b of rows)if(b.retained)retained++
     checked++
    }
    blocks.push({start,entries:await digest(entries),buildings:await digest(buildings)})
   }
   // A passage or arcade alone can make sceneLinksInstalled true. Check a
   // rendered slab and its height at the surveyed school approach as well.
   const x=8130.12979,z=5002.02
   const paving=q.inspectGround(x,z).some(h=>h.link&&h.tileLinkIds?.includes('base-lot:1830')&&Math.abs(h.y-q.floorAt(x,z))<.08)
   return {first:window.firstWorld,terrain:q.terrain.enabled,world:q.worldSummary,paving,
    roads:q.sceneLinksInstalled,checked,models,retained,blocks,footprints:table.footprints,
    skipped:table.skippedBuildings,registered:table.buildings,byCorridor:await digest(table.byCorridor)}
  })
  const stats=await page.evaluate(()=>window.pavementProbe)
  await writeFile(join(out,label+'.json'),JSON.stringify({file,sha256,sample,workers,diagnostics,stats,data,errors},null,2))
  if(fault){
   assert.deepEqual(stats,{attempts:1,released:kind==='constructor'?0:1})
   assert.equal(diagnostics.length,1,label+' missing or repeated recovery')
   assert.ok(diagnostics[0].includes(faults[kind]),diagnostics[0])
  }else{
   assert.deepEqual(diagnostics,[])
   if(checkWorker&&kind!=='reference')assert.equal(workers.length,kind==='fallback'?0:1,label+' worker count')
  }
  assert.ok(data.paving,label+' missing school approach')
  assert.equal(data.first.ride,!west)
  assert.ok(data.first.draw>0&&data.first.tris>0&&sample.startup.firstFrame>0)
  assert.deepEqual([data.terrain,data.roads,data.checked,data.models,data.retained,data.registered,data.skipped],[true,true,16012,40439,39414,39414,1025])
  assert.deepEqual(errors,[])
  console.log(label,sha256,data.first.draw,data.first.tris,data.checked,data.models,data.retained)
  return data
 }finally{await browser.close()}
}
for(const west of [false,true]){
 const before=await capture(reference,'reference',west)
 const after=await capture(candidate,'candidate',west)
 assert.deepEqual(after,before)
 if(checkWorker){
  const fallback=await capture(candidate,'fallback',west)
  assert.deepEqual(fallback,before)
 }
 if(checkFaults)for(const kind of Object.keys(faults)){
  const recovered=await capture(candidate,kind,west)
  assert.deepEqual(recovered,before)
 }
}
assert.deepEqual(errors,[])
console.log('Matched original first frames, world, landings, walls and building records on both entrances')

