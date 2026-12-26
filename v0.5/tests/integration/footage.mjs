import {game,releaseTrial,trialDir} from '../../tools/footage-candidate.mjs'
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {legacyMap} from './explorer.mjs'
const offline=process.argv.includes('--offline'),base='http://127.0.0.1:5196/'
const render=process.argv.includes('--render')
const output=releaseTrial?trialDir+'/views':'tests/integration/footage-'+(offline?'offline':'dev')
const shots=output+'-facades'
if(render)await mkdir(shots,{recursive:true})
const report={offline,render,scope:'desktop',errors:[],external:[],checked:[],views:[]}
const server=offline?null:await createServer({server:{watch:null,hmr:false,host:'127.0.0.1',port:5196,strictPort:true},logLevel:'error'})
let browser
try{
 await server?.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--mute-audio']})
 const p=await browser.newPage({offline,viewport:{width:1360,height:765}})
 p.setDefaultTimeout(18000)
 p.on('pageerror',err=>report.errors.push(err.message))
 await p.route('**/*',route=>{
  const u=route.request().url()
  if(/^https?:/.test(u)&&(offline||!u.startsWith(base))){report.external.push(u);return route.abort()}
  return route.continue()
 })
 const started=Date.now()
 await p.goto((offline?pathToFileURL(resolve(game)).href:base)+'#footage=old%3A0',{timeout:90000,waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.quanzhou?.footage?.buildings?.length&&window.quanzhouFootage3D,null,{timeout:90000})
 report.readyMs=Date.now()-started
 const found=await p.evaluate(()=>{
  const q=window.quanzhou,f=q.footage,unique=f.buildings[0].buildingId
  f.buildings[0].note='test'
  return {world:q.worldSummary,links:q.linkCounts,problems:f.problems,immutable:q.footageForBuilding(unique).note!=='test',
   previews:q.streetEvidence.filter(e=>e.kind==='preview').length,frames:q.streetEvidence.filter(e=>e.kind==='frame').length,
   corrections:q.footageCorrections.map(r=>{
    const info=q.footageInfo(r.id),geometry=q.getSceneBuildings(r.id)
    const hasRings=geometry.length===r.parts.length&&r.parts.every(part=>geometry.some(g=>g.ring.length===part.length&&part.every(([x,z])=>g.ring.some(([u,v])=>Math.hypot(x-u,z-v)<.002))))
    const parts=r.parts.map(part=>{
     const low=part.reduce((a,[x,z])=>[Math.min(a[0],x),Math.min(a[1],z)],[Infinity,Infinity])
     const high=part.reduce((a,[x,z])=>[Math.max(a[0],x),Math.max(a[1],z)],[-Infinity,-Infinity])
     let inside=0,missed=0
     for(let a=1;a<12;a++)for(let b=1;b<12;b++){
      const x=low[0]+a*(high[0]-low[0])/12,z=low[1]+b*(high[1]-low[1])/12
      let inRing=false
      for(let i=0,j=part.length-1;i<part.length;j=i++){
       const [u,v]=part[i],[s,t]=part[j]
       if((v>z)!==(t>z)&&x<u+(s-u)*(z-v)/(t-v))inRing=!inRing
      }
      if(!inRing)continue
      inside++
      if(!q.wallAt(x,z,.31))missed++
     }
     return {inside,missed}
    })
    return {id:r.id,adjusted:info.adjusted,hasRings,warning:info.warning,fronts:r.fronts,parts}
   }),
   player:[q.state.x,q.state.z],streets:f.streets.map(s=>({id:s.streetId,frames:s.frameIds.map(id=>{const f=q.footageFrame(id);return [id,f.time,f.video.url]}),
   subjects:s.buildings.map(b=>({id:b.buildingId,name:q.footageInfo(b.buildingId).name,keys:Object.keys(b.params)}))})),
   before:window.quanzhouFootage3D.summary()}
 })
 const {streets,...audit}=found
 report.map=await p.evaluate(()=>window.quanzhouMap.footage())
 assert.deepEqual(report.map.missing,[])
 assert.deepEqual(new Set(report.map.ids),new Set(streets.flatMap(s=>[s.id,...s.subjects.map(b=>b.id)])))
 Object.assign(report,audit)
 assert.deepEqual([found.world.streets,found.world.towns,found.links.total],[16012,100,37087])
 for(const c of found.corrections){
  assert.ok(c.hasRings&&c.adjusted&&c.warning.includes('OSM'),JSON.stringify(c))
  for(const part of c.parts)assert.ok(part.inside>0&&!part.missed,c.id+' unblocked mesh interior '+JSON.stringify(part))
  if(c.id==='base-lot:657')assert.match(c.warning,/相邻楼体 656/)
  if(/:(164|262|373)$/.test(c.id))assert.match(c.warning,/退让|分成两翼/)
 }
 assert.deepEqual(found.problems,[]);assert.ok(found.immutable)
 assert.ok(found.previews>=5&&found.frames>=37)
 await p.locator('#explorer[open] [data-proof="old:0"]').waitFor()
 assert.equal(await p.evaluate(()=>window.quanzhou.state.waypoint),null)
 await p.evaluate(()=>{location.hash='#footage=%ZZ'})
 await p.locator('#explorer [data-proof]').waitFor({state:'detached'})
 assert.ok(await p.locator('#explorer[open]').isVisible())
 await p.evaluate(id=>{location.hash='#footage='+encodeURIComponent(id)},streets[0].id)
 await p.locator('#explorer [data-proof="'+streets[0].id+'"]').waitFor()
 await p.keyboard.press('Escape')
 await p.locator('#explorer[open]').waitFor({state:'hidden'})
 await legacyMap(p,'streetTab')
 const search=p.locator('#streetSearch')
 const names=['泉州汽车站','朝东楼','安海三里街','泉州钟楼']
 for(const name of names){
  const row=streets.find(s=>s.subjects.some(b=>b.name.includes(name)))
  assert.ok(row,'missing search subject '+name)
  await search.fill(name)
  await p.locator('.streetRow[data-street-id="'+row.id+'"]').waitFor()
 }
 const show=async id=>{
  await search.fill(id)
  await p.locator('.streetRow[data-street-id="'+id+'"] button').first().click()
  await p.locator('.fp-review[data-street="'+id+'"]').waitFor()
 }
 const statuses=await p.evaluate(rows=>{
  const out=[]
  const input=document.getElementById('streetSearch')
  for(const s of rows){
   input.value=s.id;input.dispatchEvent(new Event('input',{bubbles:true}))
   document.querySelector('.streetRow[data-street-id="'+s.id+'"] button').click()
   const card=document.querySelector('.fp-review[data-street="'+s.id+'"]')
   if(!card)throw Error('No street review '+s.id)
   for(const [id,time,url] of s.frames){
    const el=card.querySelector('.fp-frame[data-frame="'+id+'"]')
    if(!el?.querySelector('summary').textContent.includes(time)||el.querySelector('a').getAttribute('href')!==url)throw Error('Wrong source '+id)
   }
   for(const b of s.subjects){
    const el=card.querySelector('.fp-building[data-building="'+b.id+'"]')
    if(!el?.textContent.includes(b.name))throw Error('Missing name '+b.id)
    for(const k of b.keys){
     const text=el.querySelector('.fp-param[data-key="'+k+'"] .fp-state')?.textContent
     if(text!==window.quanzhou.footageFieldState(b.id,k))throw Error('Status mismatch '+b.id+' '+k)
    }
   }
   out.push({street:s.id,frames:s.frames.length,subjects:s.subjects.length})
  }
  return out
 },streets)
 report.checked=statuses
 report.anchors=streets.flatMap(s=>s.subjects.map(b=>({id:b.id,street:s.id,keys:b.keys,name:b.name})))
 const clock=streets.find(s=>s.subjects.some(b=>b.id==='old:0'))
 await show(clock.id)
 const b=p.locator('.fp-building[data-building="old:0"]')
 await b.locator('summary').click()
 await b.locator('.fp-view').scrollIntoViewIfNeeded()
 await p.screenshot({path:output+'-street.jpg',quality:86})
 await b.locator('.fp-view').click()
 async function view(id,record=true){
  const loaded=await p.evaluate(id=>({selected:window.quanzhou.state.viewingFacade,view:window.quanzhouFootage3D.camera(id),status:window.quanzhouFootage3D.building(id).status}),id)
  assert.equal(loaded.selected,id,id+' '+JSON.stringify(loaded))
  await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
  const a=await p.evaluate(id=>{
   const q=window.quanzhou,s=q.state,model=window.quanzhouFootage3D.building(id)
   const {at,target}=window.quanzhouFootage3D.camera(id)
   const len=Math.hypot(...target.map((x,i)=>x-at[i]))
   return {id,cam:s.cam,god:s.god,explorer:s.explorer,fov:s.camFov,player:[s.x,s.z],posError:Math.hypot(...at.map((x,i)=>x-s.cam[i])),
    aimError:Math.hypot(...target.map((x,i)=>(x-at[i])/len-s.camDirection[i])),applied:model.applied,pending:model.pending,lod:model.lod,status:model.status,face:model.face}
  },id)
  if(record)report.views.push(a)
  if(render&&record)await p.screenshot({path:shots+'/'+id.replaceAll(':','_')+'.jpg',quality:88})
  const fields=report.anchors.find(x=>x.id===id).keys.slice().sort()
  assert.deepEqual([...a.applied,...a.pending].sort(),fields,id+' parameter group')
  assert.deepEqual(await p.evaluate(id=>{
   const q=window.quanzhou
   return Object.keys(q.footageForBuilding(id).params).filter(k=>q.footageFieldState(id,k)==='已绘制').sort()
  },id),a.applied.slice().sort(),id+' card vs renderer')
  assert.ok(a.god&&!a.explorer&&a.status==='drawn'&&a.fov===56&&a.applied.length>0)
  assert.deepEqual(a.player,report.player)
  const changed=report.corrections.find(r=>r.id===id)
  if(changed)assert.ok(changed.fronts.some(f=>f.part===a.face.part&&f.edge===a.face.edge),id+' incorrect revised face '+JSON.stringify(a.face))
  assert.ok(a.posError<1e-5&&a.aimError<1e-5,JSON.stringify(a))
 }
 await view('old:0')
 await p.screenshot({path:output+'-clock.jpg',quality:86})
 const cam=report.views[0].cam
 await p.keyboard.down('w')
 try{await p.waitForFunction(cam=>Math.hypot(...window.quanzhou.state.cam.map((x,i)=>x-cam[i]))>.12,cam)}finally{await p.keyboard.up('w')}
 await p.keyboard.press('m')
 await p.locator('#explorer[open]').waitFor()
 assert.ok(await p.locator('#explorer').innerText().then(text=>text.includes('泉州钟楼')))
 const look=p.locator('#explorer [data-action="viewFootage"][data-facade="old:0"]')
 await look.click()
 await view('old:0',false)
 await p.keyboard.press('m')
 await p.locator('#explorer[open]').waitFor()
 await p.keyboard.press('Escape')
 await p.locator('#explorer[open]').waitFor({state:'hidden'})
 const candidates=await p.evaluate(()=>window.quanzhouFootage3D.rows().filter(b=>window.quanzhouFootage3D.camera(b.buildingId)).map(b=>b.buildingId))
 report.candidates=candidates
 report.noCamera=streets.flatMap(s=>s.subjects.map(b=>b.id)).filter(id=>!candidates.includes(id))
 report.unavailable=[]
 for(const id of candidates.filter(id=>id!=='old:0')){
  const camera=await p.evaluate(id=>window.quanzhouFootage3D.camera(id),id)
  if(camera.at[1]<1.5||camera.at[1]>850){report.unavailable.push({id,camera});continue}
  if(render){
   await p.evaluate(id=>{location.hash='#footage='+encodeURIComponent(id)},id)
   await p.locator('#explorer[open] [data-proof="'+id+'"]').waitFor()
   await p.locator('#explorer[open] [data-action="viewFootage"][data-facade="'+id+'"]').click()
  }else await p.evaluate(id=>document.dispatchEvent(new CustomEvent('viewFootage',{detail:{id}})),id)
  const ok=await p.evaluate(id=>window.quanzhou.state.viewingFacade===id,id)
  if(!ok){
   report.unavailable.push({id,camera,status:await p.evaluate(id=>window.quanzhouFootage3D.building(id)?.status,id)})
   if(await p.locator('#explorer[open]').isVisible())await p.keyboard.press('Escape')
   continue
  }
  await view(id)
  if(['1217925592','63f06c04','1217925579','js-neikeng-station'].some(k=>id.includes(k)))await p.screenshot({path:output+'-'+id+'.jpg',quality:86})
 }
 await p.keyboard.press('v')
 const end=await p.evaluate(()=>{const s=window.quanzhou.state;return {god:s.god,player:[s.x,s.z],summary:window.quanzhouFootage3D.summary()}})
 report.end=end
 report.pending=report.views.filter(a=>a.pending.length).map(({id,pending})=>({id,pending}))
 report.parameters=report.anchors.reduce((n,r)=>n+r.keys.length,0)
 assert.ok(!end.god);assert.deepEqual(end.player,report.player)
 await p.setViewportSize({width:1280,height:800})
 await p.evaluate(()=>{location.hash='#footage=old%3A0'})
 const desktop=p.locator('#explorer [data-action="viewFootage"][data-facade="old:0"]')
 await desktop.click()
 await view('old:0',false)
 await p.screenshot({path:output+'-1280x800.jpg',quality:84})
 await p.locator('[data-gf="map"]').click()
 await p.locator('#explorer [data-proof="old:0"]').waitFor()
 await p.keyboard.press('Escape')
 await p.locator('[data-gf="exit"]').click()
 assert.ok(!await p.evaluate(()=>window.quanzhou.state.god))
 if(render){
  assert.deepEqual(report.noCamera,[])
  assert.deepEqual(report.views.map(v=>v.id).sort(),report.anchors.map(b=>b.id).sort())
  assert.deepEqual(report.pending,[])
  assert.equal(report.parameters,report.end.summary.fields)
 }
 assert.deepEqual(report.unavailable,[]);assert.deepEqual(report.external,[]);assert.deepEqual(report.errors,[])
 console.log('Review',report.readyMs,'ms',statuses.length,'streets',report.views.length,'views',end)
 report.passed=true
}catch(e){report.failed=String(e);console.error(report.errors,e);process.exitCode=1}
finally{
 await browser?.close();await server?.close()
 await writeFile(output+'.json',JSON.stringify(report,null,2)+'\n')
}
