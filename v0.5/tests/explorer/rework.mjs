import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const dir=fileURLToPath(new URL('.',import.meta.url)),root=dir+'../..'
const game=process.argv.includes('--game'),strict=process.argv.includes('--strict')
const prefix=game?'journey-':'review-'
const server=await createServer({root,configFile:false,server:{host:'127.0.0.1',port:5195,strictPort:true,hmr:false},logLevel:'error'})
let browser
try{
 const rows=JSON.parse(await readFile(dir+'../../验收/主路返工/基线/remaining.json','utf8'))
 const targets=rows.filter(t=>t.reason.includes('离岛'))
 const doors=['base-lot:1542','base-lot:1543']
 assert.equal(rows.length,260)
 assert.equal(targets.length,5)
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true})
 page.setDefaultTimeout(45000)
 const ui=page.locator('#explorer'),errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.goto('http://127.0.0.1:5195/'+(game?'#west':'tests/explorer/'),{waitUntil:'commit'})
 await page.waitForFunction(game?()=>window.quanzhouMap&&window.quanzhou&&!document.getElementById('loading'):()=>window.quanzhouMap,null,{timeout:180000})
 if(game)await page.keyboard.press('m')
 await ui.waitFor()
 const next=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
 const snap=async name=>{await next();await page.screenshot({path:dir+prefix+name+'.png'})}
 const action=name=>ui.locator('[data-action="'+name+'"]:visible').first().click()
 const issue=name=>ui.locator('[data-issue="'+name+'"]').click()
 const {ids,old,summary,services,layers}=await page.evaluate(()=>({ids:quanzhouMap.reworkIDs(),old:quanzhouMap.reviewIDs(),summary:quanzhouMap.summary(),services:quanzhouMap.transport().routes,layers:quanzhouMap.transport().layers}))
 console.log({game,review:summary.rework,services:services.length,layers:layers.length,links:summary.linkCount})
 assert.deepEqual(ids.streets,rows.map(t=>t.id));assert.deepEqual(ids.buildings,doors)
 assert.equal(old.buildings.length,556);assert.equal(old.streets.length,90)
 assert.equal(summary.rework,262);assert.equal(summary.inferredSpans,49)
 assert.deepEqual(summary.missingRework,[])
 const mismatched=await page.evaluate(rows=>rows.filter(r=>{const s=quanzhouMap.street(r.id);return !s.entry||Math.hypot(s.entry[0]-r.entry[0],s.entry[1]-r.entry[1])>.0001||!s.displayed.length}).map(r=>r.id),rows)
 assert.deepEqual(mismatched,[])
 await snap('default')
 await action('rework')
 await snap('list')
 for(const [tag,n] of Object.entries({'全部':262,'接路':57,'涉水':49,'受限路':149,'楼前':2,'渡运':5})){
  await issue(tag)
  assert.equal(await ui.locator('.ex-heading small').innerText(),n+' 处')
 }
 await issue('楼前')
 const houses=[]
 for(const id of doors){
  await ui.locator('[data-id="'+id+'"]').click()
  await next()
  const b=await page.evaluate(id=>{
   const m=quanzhouMap,v=m.visible(),info=m.building(id)
   return {id,linked:!!info.link,actions:document.querySelectorAll('.ex-actions button').length,hit:m.atScreen(...m.toScreen(...info.anchor)).some(p=>p.id==='building:'+id),shown:v.buildings.includes(id)&&(!info.link||v.links.includes(id))}
  },id)
  assert.ok(b.hit&&b.shown);assert.equal(b.actions,b.linked?4:2)
  if(strict)assert.ok(b.linked)
  await snap('door'+id.slice(-4))
  if(game&&b.linked){
    await action('route')
    const walked=await page.evaluate(id=>{
      const m=quanzhouMap,info=m.building(id),leg=m.transport().journey.at(-1)
      return {door:info.link.path[0],end:leg?.path.at(-1),mode:leg?.mode,length:leg?.distance}
    },id)
    assert.equal(walked.mode,'walk')
    assert.deepEqual(walked.end,walked.door)
    b.route=walked
    await ui.locator('.ex-actions [data-action=clear]').click()
  }
  await snap('house'+id.slice(-4))
  houses.push(b)
 }
 await action('back')
 await issue('渡运')
 await ui.locator('[data-row="0"]').click()
 const readStreet=()=>ui.locator('.ex-card').getAttribute('data-street-id')
 assert.equal(await readStreet(),targets[0].id)
 await action('nextTarget');assert.equal(await readStreet(),targets[1].id)
 await action('prevTarget');assert.equal(await readStreet(),targets[0].id)
 await ui.locator('[data-service]').click()
 await snap('shipping')
 const routes=[]
 for(const target of targets){
  await page.evaluate(id=>quanzhouMap.focus(id),target.id)
  const route=services.find(r=>r.streetIds.includes(target.id))
  assert.ok(route,target.id)
  if(game){
   await action('route')
   await next()
   const run=await page.evaluate(()=>{
    const m=quanzhouMap,state=quanzhou.state
    return {legs:m.transport().journey,live:state.live.route,ok:state.navOk}
   })
   assert.ok(run.ok,target.id)
   assert.deepEqual(run.legs.map(p=>p.mode),['walk','ferry','walk'])
   assert.deepEqual(run.legs[1].path,route.water)
   assert.deepEqual(run.legs[0].path,run.live.path)
   assert.deepEqual(run.legs[2].path,run.live.ferries[0].after)
   assert.ok(Math.hypot(run.legs[2].path.at(-1)[0]-target.entry[0],run.legs[2].path.at(-1)[1]-target.entry[1])<.15)
   routes.push({id:target.id,service:route.id,metres:run.legs.map(p=>p.distance)})
   await snap('route-'+target.id)
   await ui.locator('[data-leg="1"]').click()
   await snap('sail-'+route.id)
   if(target!==targets.at(-1))await ui.locator('.ex-actions [data-action=clear]').click()
  }
 }
 if(!game){
  // Layout-only fixture, from one actual pier to the other, no fabricated
  // approach or walking route. The --game pass uses the live router instead.
  await page.evaluate(()=>{
   const r=quanzhouMap.transport().routes[0],distance=r.water.slice(1).reduce((n,q,i)=>n+Math.hypot(q[0]-r.water[i][0],q[1]-r.water[i][1]),0)
   api.hide()
   state.x=r.main[0];state.z=r.main[1]
   state.waypoint={id:'dock:'+r.id+':1',kind:'street',category:'渡口',name:r.name,description:'',district:'',town:'',x:r.island[0],z:r.island[1],door:r.island}
   state.route={ok:true,distance,path:[r.main],ferries:[{id:r.id,name:r.name,from:r.main,to:r.island,water:r.water,after:[r.island],distance}]}
   api.open()
   api.radar(document.querySelector('#radar'))
  })
  assert.equal(await ui.locator('[data-mode=ferry]').count(),1)
 }
 for(const [width,height] of [[1200,750],[390,844],[375,667],[844,390]]){
  await page.setViewportSize({width,height});await snap('itinerary-'+width)
  const layout=await page.evaluate(()=>{
   const inside=e=>{const b=e.getBoundingClientRect();return b.height>0&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}
   return {actions:[...document.querySelectorAll('.ex-actions button')].filter(inside).length,ferry:inside(document.querySelector('[data-mode=ferry]'))}
  })
  assert.equal(layout.actions,4,JSON.stringify({width,height,layout}))
  assert.ok(layout.ferry,JSON.stringify({width,height,layout}))
 }
 await page.setViewportSize({width:1366,height:768})
 const layerChecks=[]
 for(const s of layers){
  const id=s.streetIds?.[0]
  const view=await page.evaluate(({id,s})=>{
   const m=quanzhouMap,target=id||m.reworkIDs().streets.find(i=>m.street(i).layers.some(l=>l.id===s.id))
   if(!target)return null
   m.focus(target)
   const row=m.street(target)
   const index=row.layers.findIndex(l=>l.id===s.id&&l.start===s.start)
   document.querySelector('[data-layer="'+index+'"]')?.click()
   return {target,index,parts:m.road(s.id).length}
  },{id,s})
  if(!view){if(strict)assert.fail(s.id);continue}
  await next()
  const drawn=await page.evaluate(s=>quanzhouMap.visible().layers.includes(s.id)&&quanzhouMap.road(s.id).some(r=>r.kind===s.kind&&Math.hypot(r.points[0][0]-s.deck[0][0],r.points[0][1]-s.deck[0][1])<.02),s)
  if(strict)assert.ok(drawn,JSON.stringify({id:s.id,view}))
  if(!layerChecks.some(t=>t.kind===s.kind))await snap(s.kind)
  layerChecks.push({...view,id:s.id,kind:s.kind,drawn})
 }
 const connections=await page.evaluate(()=>quanzhouMap.connections())
 const short=connections.filter(r=>r.metres-r.shown>.001)
 console.log('connections',connections.length,'unpainted',short.length,short.slice(0,3))
 if(strict)assert.deepEqual(short,[])
 const all=[]
 if(game&&process.argv.includes('--all')){
  await ui.locator('.ex-gps [data-action=clear]').click()
  for(let i=0;i<rows.length;i+=10){
   const block=await page.evaluate(rows=>{
    const m=quanzhouMap
    return rows.map(({id,entry})=>{
      if(!m.focus(id))return {id,error:'no focus'}
      document.querySelector('.ex-actions [data-action=route]').click()
      const legs=m.transport().journey,last=legs.at(-1)?.path.at(-1)
      const result={id,modes:legs.map(l=>l.mode),distance:legs.reduce((n,l)=>n+l.distance,0),error:last?Math.hypot(last[0]-entry[0],last[1]-entry[1]):null}
      document.querySelector('.ex-actions [data-action=clear]')?.click()
      return result
    })
   },rows.slice(i,i+10))
   all.push(...block)
   if(all.length%50===0)console.log('map navigation tested',all.length)
  }
 }
 assert.deepEqual(errors,[])
 console.log({routes:routes.length,houses,layerChecks:layerChecks.length})
 await writeFile(dir+prefix+'report.json',JSON.stringify({game,ids,summary,mismatched,houses,routes,layerChecks,connections,short,errors,all},null,2))
 const failed=all.filter(row=>row.error===null||typeof row.error!=='number'||row.error>.15||row.modes.join(',')!==(targets.some(t=>t.id===row.id)?'walk,ferry,walk':'walk'))
 console.log('rework routes',all.length,'errors',failed.length)
 assert.deepEqual(failed,[])
}finally{await browser?.close();await server.close()}
