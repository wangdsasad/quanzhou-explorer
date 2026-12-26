import {game} from '../../tools/footage-candidate.mjs'
import {checkCrossings} from '../../tools/check-crossings.mjs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const offline=process.argv.includes('--offline'),legacy=process.argv.includes('--legacy')
const trial=offline&&process.argv.includes('--candidate')
const candidate=!offline&&process.argv.includes('--candidate')
if(offline&&(candidate||legacy))throw Error('offline must test the complete release')
const integrationData={name:'candidate',enforce:'pre',transform(source,id){
 if(id.endsWith('/expansion/world/streets.ts'))return source.replace('../region5/{corridors,streets,footprints,towns}.json','../../tests/poi/region5/expanded/{corridors,streets,footprints,towns}.json')
}}
const prefix='tests/integration/'+(trial?'trial-offline-':candidate?'candidate-':offline?'offline-':legacy?'legacy-':'')+'towns'
const server=offline?null:await createServer({plugins:candidate?[integrationData]:[],server:{host:'127.0.0.1',port:5196,strictPort:true,hmr:false}})
let browser
try{
 await server?.listen()
 const entry=offline?pathToFileURL(resolve(game)).href:'http://127.0.0.1:5196/'
 const roster=JSON.parse(await readFile('expansion/region5/towns.json','utf8'))
 const target='fz-r2-d632f7368420bf'
 const errors=[]
 browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const p=await browser.newPage({offline,viewport:{width:1366,height:810},acceptDownloads:true})
 p.on('pageerror',err=>errors.push(String(err)))
 p.on('request',r=>{if(offline&&/^https?:/.test(r.url()))errors.push(r.url())})
 const start=Date.now()
 await p.goto(entry+'#street='+encodeURIComponent(target),{waitUntil:'commit'})
 await p.waitForFunction(()=>window.quanzhou&&window.quanzhouMap&&!document.querySelector('#loading'),null,{timeout:90000})
 const ready=Date.now()-start
 const report=await p.evaluate(()=>{
  const q=window.quanzhou,m=window.quanzhouMap
  const {selected,open}=m.visible()
  const {cycling,explorer,navOk,waypoint}=q.state
  return {selected,open,cycling,explorer,navOk,waypoint,world:q.worldSummary,stages:q.townCoverage,links:q.linkCounts,
   towns:q.townDirectory.map(({district,town,stage,streetIds,buildings})=>({district,town,stage,count:streetIds.length,buildings,id:m.town?.(district,town)?.entryId??streetIds[0]}))}
 })
 console.log('Initial street card',ready,report.selected?.streetId,report.world,report.stages)
 assert.equal(report.selected?.streetId,target)
 assert.ok(report.open&&report.explorer&&!report.navOk&&!report.cycling&&!report.waypoint)
 assert.equal(report.links.legacy,554)
 assert.equal(report.world.pois,135)
 assert.equal(report.stages[0].streets,4979)
 assert.equal(report.stages[0].towns,28)
 await p.screenshot({path:prefix+'-card.jpg',quality:90})
 for(const hash of ['#street=unknown-id','#street=%E0%A4%A']){
  await p.goto(entry+hash)
  await p.waitForFunction(()=>window.quanzhouMap.visible().open&&!window.quanzhouMap.visible().selected)
  await p.keyboard.press('Escape')
  assert.ok(!await p.evaluate(()=>window.quanzhou.state.explorer))
 }
 if(!legacy){
  assert.deepEqual(report.stages.map(row=>row.towns),[28,8,19,45])
  assert.equal(report.towns.length,100)
  if(!candidate){
   const entries=JSON.parse(await readFile('src/roadRouterTowns.json','utf8'))
   assert.deepEqual(report.links,{legacy:554,regional:36531,added:36533,courtyard:2,total:37087})
   assert.equal(report.world.ferries,2)
   assert.ok(report.world.layers>0)
   for(const t of report.towns)assert.equal(t.id,entries[t.district+'/'+t.town],t.town+' map recommendation disagrees with routing')
  }
  for(const t of roster)assert.ok(report.towns.some(row=>row.district===t.district&&row.town===t.town&&row.stage===t.stage&&row.count>=2&&row.buildings>0),t.town)
 }
 if(!legacy&&!candidate){
  const expected=await checkCrossings()
  await p.keyboard.press('m')
  await p.locator('#explorer[open]').waitFor()
  const audit=await p.evaluate(()=>{
   const api=window.quanzhouMap,summary=api.summary()
   const rows=api.crossings().filter(t=>t.id.startsWith('inferred5:'))
   const cards=rows.flatMap(t=>t.streets.map(street=>{
    const displayed=api.focusCrossing(t.id,street)
    return {id:t.id,street,displayed:displayed&&api.visible().selected?.streetId===street,
     label:document.querySelector('#explorer').innerText.includes('推估过水路面，结构未核'),
     uncovered:t.coverage.uncovered}
   }))
   const road=window.quanzhou.getRoadLink('network:q5-path-5c21e770b3febeda')
   return {total:summary.inferredSpans,added:summary.inferredSpans5,cards,linjiang:road&&window.quanzhou.inspectPath(road.points)}
  })
  assert.equal(audit.total,expected.total)
  assert.equal(audit.added,expected.added)
  assert.ok(audit.cards.length>=expected.added&&audit.cards.every(t=>t.label&&t.displayed&&t.uncovered===0),'crossing map cards '+JSON.stringify(audit.cards.find(c=>!c.displayed||!c.label||c.uncovered)))
  report.crossingCards=audit
  await p.keyboard.press('Escape')
 }
 const rows=legacy?report.towns.filter(row=>row.stage===0):report.towns
 let previous=-1
 for(const item of process.argv.includes('--probe-crossings')&&!offline?[]:rows){
  await p.goto(entry+'#street='+encodeURIComponent(item.id))
  await p.waitForFunction(id=>window.quanzhouMap.visible().selected?.streetId===id,item.id)
  const result=await p.evaluate(id=>{
   const q=window.quanzhou,m=window.quanzhouMap
   const street=q.getStreet(id),original=q.getOriginalStreet(id),shown=m.street(id)
   const landing=q.streetLanding(id)
   return {matched:JSON.stringify(shown.points)===JSON.stringify(street.points)&&original?.id===id,
    navigated:!!q.state.waypoint,landing,clear:!!landing&&q.isWalkable(landing.x,landing.z)&&!q.probePoint(landing.x,landing.z).blocked}
  },item.id)
  assert.ok(result.matched&&!result.navigated&&result.clear,item.id+' '+JSON.stringify(result))
  if(previous!==item.stage)await p.screenshot({path:prefix+'-stage-'+item.stage+'.jpg',quality:91})
  await p.locator('#explorer [data-action="walk"]').click()
  const ground=await p.evaluate(async()=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
   const q=window.quanzhou,s=q.state
   return {x:s.x,z:s.z,street:s.street,district:document.querySelector('#location small').innerText,
    label:document.querySelector('#location-name').innerText,hits:q.inspectGround(s.x,s.z).map(hit=>[hit.kind,hit.y]),draw:s.draw}
  })
  assert.ok(Math.hypot(ground.x-result.landing.x,ground.z-result.landing.z)<.05&&ground.street===item.id&&ground.draw>0,item.id+' landing failed')
  assert.ok(ground.hits.some(([kind,y])=>['road','oldPaving','sceneLink','sidewalk'].includes(kind)&&Math.abs(y)<.3),item.id+' no streamed pavement')
  assert.ok(ground.district.includes(item.town.replace(/(?:街道|镇|乡)$/,'')),item.id+' wrong town label '+ground.district)
  if(previous!==item.stage){
   await p.screenshot({path:prefix+'-ground-'+item.stage+'.jpg',quality:91})
   await p.keyboard.press('g')
   await p.waitForFunction(()=>window.quanzhou.state.air)
   const camera=await p.evaluate(()=>window.quanzhou.state.airTarget)
   assert.ok(Math.hypot(camera[0]-ground.x,camera[1]-ground.z)<.05)
   await p.keyboard.press('v')
   await p.waitForFunction(()=>window.quanzhou.state.god)
   const photo=p.waitForEvent('download')
   await p.keyboard.press('p')
   const capture=await photo,png=await readFile(await capture.path())
   assert.match(capture.suggestedFilename(),/^网上泉州-自由飞行-\d+\.png$/)
   assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
   assert.ok(png.length>12000&&png.readUInt32BE(16)>600&&png.readUInt32BE(20)>400)
   item.photoBytes=png.length
   await capture.delete()
   await p.keyboard.press('v')
   await p.waitForFunction(()=>!window.quanzhou.state.god)
   await p.keyboard.press('g')
   await p.waitForFunction(()=>!window.quanzhou.state.air)
  }
  previous=item.stage
  item.ground=ground
  if((rows.indexOf(item)+1)%10===0)console.log('Verified entries',rows.indexOf(item)+1)
 }
 if(!legacy&&!candidate){
  const counts=await checkCrossings()
  const spans=await p.evaluate(()=>window.quanzhou.waterCrossings)
  assert.equal(spans.length,counts.total)
  report.crossings=[]
  for(const span of spans.slice(counts.legacy)){
   const result=await p.evaluate(async span=>{
    const q=window.quanzhou
    const {a,b,start,end}=span.parts[0],length=Math.hypot(b[0]-a[0],b[1]-a[1])
    const mid=[a[0]+(b[0]-a[0])*(start+end)/(2*length),a[1]+(b[1]-a[1])*(start+end)/(2*length)]
    const near=span.streets.map(id=>{
     const entry=q.streetLanding(id)
     return {id,distance:entry?Math.hypot(entry.x-mid[0],entry.z-mid[1]):Infinity}
    }).sort((a,b)=>a.distance-b.distance)[0]
    q.walkStreet(near.id)
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const rays=span.parts.map(({a,b,start,end})=>{
     const f=(start+end)/2/Math.hypot(b[0]-a[0],b[1]-a[1]),x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
     const hit=q.inspectGround(x,z).find(h=>h.kind==='road'&&h.flags.inferredCrossing)
     return {x,z,y:hit?.y,name:hit?.name,clear:q.isWalkable(x,z),visible:!!hit}
    })
    return {id:span.id,near,landed:q.state.street===near.id,path:q.inspectPath(span.points),rays}
   },span)
   assert.ok(result.landed&&result.path.ok&&result.rays.every(s=>s.clear&&s.visible),'crossing mesh/ground '+JSON.stringify(result))
   report.crossings.push(result)
  }
  console.log('New crossing ground and visible pavement',report.crossings.length)
 }
 assert.deepEqual(errors,[])
 await writeFile(prefix+(process.argv.includes('--probe-crossings')&&!offline?'-probe':'')+'.json',JSON.stringify({...report,ready,errors},null,2))
 console.log('Verified street hash and entrances',rows.filter(row=>row.ground).length)
}finally{await browser?.close();await server?.close()}
