import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const dir=fileURLToPath(new URL('.',import.meta.url)),root=dir+'../..'
const game=process.argv.includes('--game')
const server=await createServer({root,configFile:false,server:{host:'127.0.0.1',port:5195,strictPort:true,hmr:false},logLevel:'error'})
let browser
try{
 const rows=JSON.parse(await readFile(dir+'../../expansion/world/waterCrossings.json','utf8'))
 const legacy=rows.filter(r=>!r.id.startsWith('inferred5:')),streams=rows.filter(r=>r.id.startsWith('inferred5:'))
 const ids=[...new Set(streams.flatMap(s=>s.streets))]
 const label='推估过水路面，结构未核'
 assert.equal(legacy.length,32);assert.ok(streams.length>0)
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1200,height:750},hasTouch:true})
 page.setDefaultTimeout(45000)
 const ui=page.locator('#explorer'),errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.goto('http://127.0.0.1:5195/'+(game?'#west':'tests/explorer/'),{waitUntil:'commit'})
 await page.waitForFunction(game?()=>window.quanzhouMap&&window.quanzhou&&!document.getElementById('loading'):()=>window.quanzhouMap,null,{timeout:180000})
 if(game)await page.keyboard.press('m')
 await ui.waitFor()
 const next=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
 const snap=async name=>{await next();await page.screenshot({path:dir+'stream-'+name+'.png'})}
 const {summary,spans}=await page.evaluate(()=>({summary:quanzhouMap.summary(),spans:quanzhouMap.crossings()}))
 const newRows=spans.filter(s=>s.id.startsWith('inferred5:'))
 console.log('crossings',summary.inferredSpans,summary.inferredSpans5,summary.crossingStreets5,'links',summary.linkCount,'uncovered',newRows.reduce((s,row)=>s+row.coverage.uncovered,0))
 assert.deepEqual(spans.map(({anchor,coverage,notice,...s})=>s),rows)
 assert.equal(summary.inferredSpans,rows.length);assert.equal(summary.inferredSpans5,streams.length)
 assert.equal(summary.crossingStreets5,ids.length)
 assert.equal(summary.crossingStreets,new Set(rows.flatMap(s=>s.streets)).size)
 await ui.locator('select').selectOption('推估过水路面')
 await snap('index')
 assert.equal(await ui.locator('[data-row]').count(),ids.length)
 await ui.locator('select').selectOption('')
 await ui.locator('input').fill(label)
 assert.equal(await ui.locator('[data-row]').count(),ids.length)
 await ui.locator('input').fill('九十九溪')
 assert.equal(await ui.locator('[data-row]').count(),new Set(legacy.filter(s=>s.water===6967611).flatMap(s=>s.streets)).size)
 await ui.locator('input').fill('')
 const bad=await page.evaluate(({ids,label})=>ids.filter(id=>{
  const m=window.quanzhouMap,s=m.street(id)
  if(!m.focus(id)||!s.crossings.length||s.notice!==label)return true
  const card=document.querySelector('.ex-card')
  return !card.innerText.includes(label)||card.dataset.streetId!==id||!card.querySelector('[data-bank]')||
    +card.dataset.wetMeters!==s.wetMeters||s.crossings.length!==card.querySelectorAll('[data-span]').length
 }),{ids,label})
 assert.deepEqual(bad,[])
 const markers=[]
 for(const s of streams){
  await page.evaluate(id=>quanzhouMap.focusCrossing(id),s.id)
  await next()
  const marker=await page.evaluate(id=>{
   const m=quanzhouMap,v=m.visible(),c=v.crossings.find(c=>c.id===id)
   if(!c)return null
   const [x,y]=m.toScreen(...m.crossings().find(r=>r.id===id).anchor)
   return {id,label:!!c.label,offset:Math.hypot(c.x-x,c.y-y),x,y}
  },s.id)
  assert.ok(marker&&marker.label&&marker.offset<.001,JSON.stringify({id:s.id,marker}))
  markers.push(marker)
 }
 const last=streams.at(-1)
 await snap('desktop')
 await ui.locator('[data-bank]').click()
 assert.equal(await ui.locator('.ex-card').getAttribute('data-street-id'),last.streets[1])
 await ui.locator('[data-span]').click()
 for(const [width,height] of [[390,844],[375,667],[844,390],[1200,750]]){
  await page.setViewportSize({width,height})
  await snap(width+'')
  const state=await page.evaluate(id=>{
   const v=quanzhouMap.visible(),c=v.crossings.find(c=>c.id===id)
   const a=[...document.querySelectorAll('.ex-actions button')].filter(el=>{
    const r=el.getBoundingClientRect()
    return r.height>=30&&el.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-3))
   })
   const [x,y]=quanzhouMap.toScreen(v.selected.x,v.selected.z)
   const clear=c?.label&&(x+27<c.label[0]||x-27>c.label[2]||y+27<c.label[1]||y-27>c.label[3])
   return {actions:a.length,label:c?.label,x:c?.x,y:c?.y,frame:v.framedSpan,clear}
  },last.id)
  assert.equal(state.actions,4);assert.equal(state.frame,last.id)
  assert.ok(state.label&&state.clear,JSON.stringify({width,height,state}))
  await page.mouse.click(state.x,state.y)
  await next()
  assert.equal(await ui.locator('.ex-card').getAttribute('data-street-id'),last.streets[1])
 }
 const coverage=newRows.map(s=>({id:s.id,...s.coverage}))
 const report={game,summary,streams:newRows.length,streetIds:ids,coverage,markers,errors,bad,wetMeters:newRows.reduce((n,s)=>n+s.wetMeters,0)}
 await writeFile(dir+'stream-report.json',JSON.stringify(report,null,2))
 assert.deepEqual(errors,[])
 assert.deepEqual(coverage.filter(row=>row.uncovered),[])
 console.log('passed',report.streams,ids.length,report.wetMeters,'metres')
}finally{await browser?.close();await server.close()}
