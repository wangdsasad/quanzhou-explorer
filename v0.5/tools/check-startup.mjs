// From v0.5: node tools/check-startup.mjs --out=<new directory> [--rounds=3] [--load]
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {observePage} from './browser-probes.mjs'

const arg=name=>process.argv.find(s=>s.startsWith('--'+name+'='))?.split('=').slice(1).join('=')
const rounds=Number(arg('rounds')??3),load=process.argv.includes('--load')
assert.ok(Number.isSafeInteger(rounds)&&rounds>0&&arg('out'),'Use --out=<new directory> and a positive round count')
const out=resolve(arg('out'))
await mkdir(out)
const file=resolve(process.env.QZ_TEST_APP||'../网上泉州·百镇漫游.html')
const url=pathToFileURL(file).href
const sha256=createHash('sha256').update(await readFile(file)).digest('hex')
const launch=()=>chromium.launch({channel:process.env.BROWSER||'msedge',
 args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const config={offline:true,viewport:{width:1440,height:900},acceptDownloads:true}
const results=[],errors=[],summary={file,sha256,rounds,load,results,errors}
const save=()=>writeFile(join(out,'startup.json'),JSON.stringify(summary,null,2))

// One independent, offline process constantly checks the same full street
// catalogue. Report actual completed passes and probes, not just its PID.
async function startLoad(){
 const browser=await launch()
 try{
  const page=await browser.newPage(config)
  const probe=await observePage(page,out,errors)
  probe.stage('load worker')
  await page.goto(url+'#west',{waitUntil:'domcontentloaded',timeout:12000})
  await page.waitForSelector('#loading',{state:'detached',timeout:12000})
  await page.evaluate(()=>{
   const q=window.quanzhou,ids=q.streetIds
   if(ids.length!==16012)throw Error('Wrong street count')
   const state=window.streetLoad={checked:0,passes:0}
   function batch(){
    for(let n=0;n<128;n++){
     const id=ids[state.checked%ids.length],p=q.streetLanding(id)
     if(!p||!Number.isFinite(q.floorAt(p.x,p.z))||!q.isWalkable(p.x,p.z))throw Error(id)
     if(++state.checked%ids.length===0)state.passes++
    }
    setTimeout(batch,0)
   }
   batch()
  })
  return {read:()=>page.evaluate(()=>window.streetLoad),close:()=>browser.close()}
 }catch(e){await browser.close();throw e}
}
async function measure(context,round,kind,worker){
 const row={round,kind,start:new Date().toISOString(),ok:false,errors:[]}
 results.push(row)
 const west=kind==='west',limit=west?12000:8000
 const page=await context.newPage()
 try{
  const probe=await observePage(page,out,row.errors)
  probe.stage(round+' '+kind)
  if(worker)row.before=await worker.read()
  // Match check-offline.mjs. The western entrance also has a total 12 s
  // budget here. Do not use an in-page mark in place of the wall clock.
  const start=performance.now()
  try{
   await page.goto(url+(west?'#west':''),{waitUntil:'domcontentloaded',timeout:12000})
   row.domMs=Math.round(performance.now()-start)
   await page.waitForSelector('#loading',{state:'detached',timeout:west?12000:Math.max(1,12000-(performance.now()-start))})
  }finally{row.ms=Math.round(performance.now()-start)}
  if(worker)row.after=await worker.read()
  row.sample=await probe.sample(round+' '+kind)
  row.world=await page.evaluate(()=>{
   const q=window.quanzhou
   return {towns:q.worldSummary.towns,streets:q.worldSummary.streets,relief:q.terrain.enabled,
    draw:q.state.draw,tris:q.state.tris,ride:q.state.ride,panel:getComputedStyle(document.querySelector('#panel')).display}
  })
  const w=row.world
  assert.ok(row.sample.startup.firstFrame>0&&w.draw>0&&w.tris>0)
  assert.deepEqual([w.towns,w.streets,w.relief,w.ride,w.panel],[100,16012,true,!west,'none'])
  if(worker)assert.ok(row.after.checked>row.before.checked,'Load worker stalled')
  assert.ok(row.ms<=limit,kind+' took '+row.ms+' ms, expected at most '+limit+' ms')
 }catch(e){row.errors.push(e.stack||String(e))}
 finally{
  await page.close()
  row.ok=!row.errors.length
  console.log(JSON.stringify(row))
  await save()
 }
}
let worker
try{
 if(load)worker=await startLoad()
 for(let i=1;i<=rounds;i++){
  const browser=await launch()
  try{
   summary.browser=browser.version()
   const context=await browser.newContext(config)
   for(const kind of ['cold','repeat','west'])await measure(context,i,kind,worker)
  }finally{await browser.close()}
 }
 if(worker)summary.workload=await worker.read()
}catch(e){errors.push(e.stack||String(e))}
finally{await worker?.close();await save()}
assert.deepEqual(errors,[])
assert.equal(results.length,rounds*3)
assert.deepEqual(results.flatMap(row=>row.errors),[])
