import {createServer} from 'vite'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const local=name=>new URL('../../'+name,import.meta.url)
const root=fileURLToPath(local(''))
const blocks=process.argv.includes('--blocks'),prefix=blocks?'candidate-':''
const corridors=JSON.parse(await readFile(local('expansion/region5/corridors.json'),'utf8'))
const chosen=new Map()
for(const c of corridors)if(!c.island)for(const b of c.buildings){
 const key=c.district+'/'+c.town
 const distance=Math.hypot(c.entry[0]-b.x,c.entry[1]-b.z)
 if(distance>=(chosen.get(key)?.distance??Infinity))continue
 chosen.set(key,{key,id:c.id,entry:c.entry,building:b.id,door:b.door,distance})
}
assert.equal(chosen.size,72)
const vite=await createServer({root,configFile:false,cacheDir:join(tmpdir(),'quanzhou-v05-county-5192'),logLevel:'error',server:{
 host:'127.0.0.1',port:5192,strictPort:true,watch:null,hmr:false,ws:false,fs:{allow:[fileURLToPath(local('../'))]}
},plugins:[{name:'inspect-live-stream',enforce:'pre',transform(source,id){
 if(blocks&&id.endsWith('/expansion/world/streets.ts'))return source.replace('../region5/{corridors,streets,footprints,towns}.json','../../tests/poi/region5/blocks/{corridors,streets,footprints,towns}.json')
 if(id.endsWith('/src/main.ts'))return source.replace('Object.assign(window,{quanzhou:', 'window.probeScene={scene,T,region,walls,visitPoint};Object.assign(window,{quanzhou:')
 if(id.endsWith('/src/views.ts'))return source.replace('return {floor,spawn,','return {terrain,floor,spawn,')
}}]})
let browser
try{
 await vite.listen()
 browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1080,height:720},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',error=>{errors.push(String(error));console.error(String(error).slice(0,250))})
 page.on('crash',()=>console.error('WebGL page exited'))
 await page.goto('http://127.0.0.1:5192/',{waitUntil:'domcontentloaded',timeout:150000})
 await page.waitForFunction(()=>window.probeScene&&window.quanzhou&&!document.getElementById('loading'),null,{timeout:180000})
 console.log('Open world loaded')
 if(process.argv.includes('--verges')){
  await page.setViewportSize({width:1280,height:800})
  const towns=JSON.parse(await readFile(local('src/roadRouterTowns.json'),'utf8'))
  const ids=new Set(corridors.map(c=>c.id))
  const checks=[],placements=new Map()
  const picks=['洛阳镇','崇武镇','马甲镇','东海街道','九都镇','梅岭街道']
  for(const [key,id] of Object.entries(towns).filter(([key,id])=>ids.has(id)).sort(([a],[b])=>picks.indexOf(b.split('/')[1])-picks.indexOf(a.split('/')[1]))){
   const town=key.split('/')[1]
   const shot=picks.includes(town)
   if(!shot&&!process.argv.includes('--all'))continue
   const result=await page.evaluate(({key,id})=>{
    const {scene,region,T}=window.probeScene,api=window.quanzhou
    const start=performance.now()
    api.walkStreet(id)
    const {x,z,street}=api.state
    region.update(new T.Vector3(x,1.6,z),false,false)
    let trees=0,lamps=0,beds=0,near=0,mid=0,within=0,overlap=0,closest=1e6
    const list=[]
    scene.traverseVisible(o=>{
     if(!o.userData.roadside)return
     for(const a of o.userData.roadside){
      if(a.light)lamps++
      else if(a.scale>0)trees++
      else beds++
      const d=Math.hypot(a.x-x,a.z-z)
      closest=Math.min(closest,d)
      if(d<100)within++
      if(d<270)near++
      else mid++
      if(list.some(b=>(a.x-b.x)**2+(a.z-b.z)**2<1.35**2))overlap++
      list.push(a)
     }
    })
    return {key,id,x,z,trees,lamps,beds,near,mid,closest,within,overlap,list,ms:Math.round(performance.now()-start),ok:street===id}
   },{key,id})
   for(const r of result.list)placements.set(r.x+','+r.z,r)
   delete result.list
   checks.push(result)
   if(shot){
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    await page.waitForTimeout(350)
    const {draw,tris}=await page.evaluate(()=>window.quanzhou.state)
    Object.assign(result,{draw,tris})
    console.log(town,result.within,'within 100m',result.trees,'trees',result.lamps,'lamps',result.beds,'standalone beds',result.overlap,'close pairs',draw,'calls',tris,'triangles')
    await page.screenshot({path:fileURLToPath(new URL(prefix+'verge-'+town+'.jpg',import.meta.url)),quality:90})
   }
  }
  await writeFile(new URL(prefix+'verge5.json',import.meta.url),JSON.stringify({checks,errors})+'\n')
  if(process.argv.includes('--placement'))await writeFile(new URL(prefix+'vergeSample.tmp.json',import.meta.url),JSON.stringify([...placements.values()]))
  assert.equal(checks.filter(t=>!t.ok||t.overlap).length,0)
 }
 if(process.argv.includes('--doors')){
  const requests=['q5-i-2c1c2f11652227e2','q5-i-0065e987f2d7096b','q5-i-6af4bc3e2fdd38ea']
  const records=corridors.flatMap(c=>c.buildings.map(b=>({...b,streetId:c.id})))
  const group=records.filter(b=>requests.includes(b.id))
  group.push(records.find(b=>b.kind==='industrial'&&!b.footprintId),records.find(b=>b.footprintId))
  assert.equal(group.length,5)
  await page.setViewportSize({width:1280,height:800})
  for(const b of group){
   await page.evaluate(b=>window.probeScene.visitPoint({...b,id:'building:'+b.id,name:b.kind,kind:'building'},'walk'),b)
   await page.waitForFunction(([x,z])=>Math.hypot(window.quanzhou.state.x-x,window.quanzhou.state.z-z)<.02,b.door,{timeout:9000})
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   await page.waitForTimeout(350)
   await page.screenshot({path:fileURLToPath(new URL('door-'+b.id+'.jpg',import.meta.url)),quality:90})
   console.log('door near view',b.id)
  }
 }
 if(!process.argv.includes('--doorsOnly')&&!process.argv.includes('--verges')){
 const checks=[],targets=[...chosen.values()]
 for(let j=0;j<targets.length;j+=6){
  const part=await page.evaluate(batch=>{
   const {scene,T,region,walls}=window.probeScene,api=window.quanzhou
   return batch.map(t=>{
    const start=performance.now()
    api.walkStreet(t.id)
    const {x,z,street}=api.state
    region.update(new T.Vector3(x,1.6,z),false,false)
    scene.updateMatrixWorld(true)
    const ray=new T.Raycaster(new T.Vector3(x,.15,z),new T.Vector3(0,-1,0),0,.25)
    const cells=[]
    let loaded=false
    scene.traverseVisible(o=>{
     if(!o.userData.streetBuildings)return
     cells.push(o)
     if(o.userData.streetBuildings.some(r=>r.id===t.building))loaded=true
    })
    const heights=ray.intersectObjects(cells,true).filter(h=>h.object.isMesh).map(h=>+h.point.y.toFixed(5))
    const road=heights.some(y=>[.0005,.002,.008,.014,.065,.079].some(h=>Math.abs(y-h)<.0001))
    const moved=Math.hypot(x-t.entry[0],z-t.entry[1])
    const floor=region.floor(x,z)
    const clear=floor!==null&&!walls.obstructed(x,z,0,.65)
    const door=region.floor(...t.door)!==null&&!walls.obstructed(...t.door,0,.65)
    const stats=region.terrain.stats()
    return {...t,x,z,floor,heights,loaded,road,clear,door,moved,active:stats.active,visited:stats.visited,ms:Math.round(performance.now()-start),
     ok:street===t.id&&loaded&&road&&clear&&door&&moved<.01}
   })
  },targets.slice(j,j+6))
  checks.push(...part)
  console.log('streamed',checks.length,'failed',checks.filter(r=>!r.ok).length)
 }
 const failures=checks.filter(r=>!r.ok)
 const summary={towns:checks.length,failed:failures.length,errors,peakActive:Math.max(...checks.map(r=>r.active)),peakVisited:Math.max(...checks.map(r=>r.visited))}
 console.log(summary,failures.slice(0,2))
 await writeFile(new URL('browser5.json',import.meta.url),JSON.stringify({summary,checks})+'\n')
 assert.equal(failures.length,0)
 }
 assert.equal(errors.length,0)
}finally{await browser?.close();await vite.close()}
