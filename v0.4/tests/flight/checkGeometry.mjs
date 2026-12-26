// Full-scene check. The private Vite transform exposes the existing camera and
// scene for screenshots; traversal, rendering, map and collision code are intact.
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {json,local,changedInputs} from './sceneSource.mjs'

const root=fileURLToPath(local('')),dir=fileURLToPath(local('tests/flight/'))
const fromExport=await json('tests/flight/geometry-report.json')
const server=await createServer({root,configFile:false,cacheDir:dir+'.vite',
  server:{host:'127.0.0.1',port:5197,strictPort:true,hmr:false,watch:null,fs:{allow:[fileURLToPath(local('../'))]}},
  plugins:[{name:'flight-view-check',enforce:'pre',transform(source,id){
    if(id.endsWith('/src/main.ts')){
      const at='Object.assign(window,{quanzhou:'
      assert.ok(source.includes(at))
      return source.replace(at,'Object.assign(window,{flightCheck:{god,cam,scene,T,region}});'+at)
    }
  }}]})
let browser
try{
  await server.listen()
  browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
  await page.goto('http://127.0.0.1:5197/#west',{waitUntil:'domcontentloaded',timeout:90000})
  await page.waitForFunction(()=>window.quanzhouMap&&window.quanzhou&&!document.querySelector('#loading'),null,{timeout:90000})
  const strips=await json('src/sceneLinksData.json'),router=await json('src/roadRouterLinks.json')
  const alignment=await page.evaluate(({strips,router})=>{
    const q=quanzhou,m=quanzhouMap,{scene,T}=flightCheck
    const report={summary:m.summary(),installed:q.sceneLinksInstalled,rayFailures:[],parts:strips.length,streetGaps:[],pathFailures:[],meters:0,landings:0}
    const root=scene.getObjectByName('楼前步道与接路铺装')
    report.tiles=root.children.length
    report.triangles=root.children.reduce((n,o)=>n+o.geometry.index.count/3,0)
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,4)
    const byId=new Map()
    for(const mesh of root.children)for(const id of mesh.userData.linkIds){
      if(!byId.has(id))byId.set(id,[])
      byId.get(id).push(mesh)
    }
    // Verify that every exported stone strip has a real, upward-facing mesh.
    for(const [id,x,z,u,v,w,kind,y] of strips){
      const a=x+(u-x)*.471,b=z+(v-z)*.471
      ray.ray.origin.set(a,2,b)
      const hits=ray.intersectObjects(byId.get(id)??[],false)
      if(!hits.some(hit=>Math.abs(hit.point.y-y)<.002))report.rayFailures.push({id,a,b,y})
      report.meters+=Math.hypot(x-u,z-v)
    }
    for(const id of q.state.streetIds){
      const {currentMeters,displayedMeters}=m.street(id)
      const gap=currentMeters-displayedMeters
      if(gap>.01)report.streetGaps.push({id,gap})
    }
    report.checkedStreets=q.state.streetIds.length
    for(const {id,path} of [...q.buildingLinks,...router.map(r=>({id:r.id,path:r.points}))]){
      const test=q.inspectPath(path,.2)
      if(!test.ok)report.pathFailures.push({id,...test})
      report.landings++
    }
    return report
  },{strips,router})
  console.log('MAP',alignment.summary.buildingIds,'buildings,',alignment.summary.roadParts,'road parts,',
    alignment.summary.missingLinks.length,'unconfirmed doorways, strips',alignment.parts,'tiles',alignment.tiles,'triangles',alignment.triangles,
    'ray misses',alignment.rayFailures.length,'street gaps',alignment.streetGaps.length,alignment.streetGaps.slice(0,12),
    'access',alignment.landings,'failures',alignment.pathFailures.slice(0,5))
  const selected=[]
  for(const tag of ['1e7f72','cf9312','network:','region-lot:','base-lot:','lc-','osm-way-']){
    const rows=strips.filter(s=>s[0].includes(tag)&&(tag==='network:'||s[6]!=='router')&&!selected.some(t=>t[0]===s[0]))
    rows.sort((a,b)=>Math.abs(Math.hypot(a[1]-a[3],a[2]-a[4])-15)-Math.abs(Math.hypot(b[1]-b[3],b[2]-b[4])-15))
    if(rows.length)selected.push(rows[0])
  }
  await page.keyboard.press('v')
  alignment.renders=[]
  for(const [i,strip] of selected.entries()){
    const view=await page.evaluate(async ([id,x,z,u,v,width,kind])=>{
      const {cam,god}=flightCheck
      const a=(x+u)/2,b=(z+v)/2
      god.start(a,b,Math.PI)
      cam.position.set(a,27,b+6)
      cam.lookAt(a,0,b);cam.updateMatrixWorld()
      for(let j=0;j<3;j++)await new Promise(requestAnimationFrame)
      const hits=quanzhou.inspectGround(a,b).filter(h=>Math.abs(h.y)<.35).map(h=>[h.kind,h.name,h.y,h.color])
      return {id,x:a,z:b,kind,width,hits,probe:quanzhou.probeSurface(a,b)}
    },strip)
    alignment.renders.push(view)
    if(i<4)await page.screenshot({path:dir+'link-'+i+'.jpg',quality:87})
  }
  // The water-crossing records are inferences, not surveyed bridge types.
  // Check the retained road id, original width, full walk, and on-screen top
  // face at the middle of each record's longest individual section.
  alignment.crossings=await page.evaluate(async rows=>{
    const {god,cam}=flightCheck,results=[]
    for(const {id,roadId,width,points,parts,basis} of rows){
      const distance=([a,b],[c,d])=>Math.hypot(c-a,d-b)
      const {a,b,start,end}=parts.reduce((a,b)=>a.end-a.start>b.end-b.start?a:b)
      const t=(start+end)/2/distance(a,b)
      const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
      god.start(x,z,Math.PI)
      cam.position.set(x,27,z+5);cam.lookAt(x,0,z);cam.updateMatrixWorld()
      const map=quanzhou.getSceneRoads(roadId).some(r=>r.width===width&&
        distance(r.points[0],points[0])<.002&&distance(r.points.at(-1),points.at(-1))<.002)
      let rendered=false
      for(let j=0;j<8&&!rendered;j++){
        await new Promise(requestAnimationFrame)
        rendered=quanzhou.inspectGround(x,z).some(h=>Math.abs(h.y-.065)<.0005&&['#c7bda8','#929697'].includes(h.color))
      }
      const walk=quanzhou.inspectPath(points,.2)
      results.push({id,roadId,width,basis,x,z,map,rendered,walk:walk.ok,reason:walk.reason})
    }
    return results
  },await json('expansion/world/waterCrossings.json'))
  const unmatched=alignment.crossings.filter(c=>!c.map||!c.rendered||!c.walk)
  console.log('Crossings',alignment.crossings.length,'unmatched',unmatched.length,unmatched.slice(0,3))
  alignment.restored=await page.evaluate(rows=>rows.map(([index,source,,ring])=>{
    const id='base-lot:'+index
    const match=quanzhou.getSceneBuildings(id).some(row=>row.ring.length===ring.length&&
      row.ring.every(([x,z],j)=>Math.hypot(x-ring[j][0],z-ring[j][1])<.001))
    return {id,source,vertices:ring.length,match}
  }),await json('expansion/world/entranceFootprints.json'))
  // A one-metre coverage check can miss a very short interruption at the
  // edge of a pool. Keep such probes separate from the 90-street baseline.
  const rejected=(await json('tests/flight/link-report.json')).summary.street.rejected
  const corners=await json('expansion/world/cornerDetours.json')
  alignment.fineProbes=await page.evaluate(ids=>ids.map(id=>{
    const {points}=quanzhou.getStreet(id)
    return {id,check:quanzhou.inspectPath(points,.025)}
  }),[...new Set([...rejected,...corners.map(c=>c.id)])])
  console.log('Separate fine probes',alignment.fineProbes.map(p=>[p.id,p.check.ok,p.check.reason]))
  alignment.errors=errors
  alignment.changedInputs=await changedInputs(fromExport.sources)
  if(alignment.changedInputs.length)console.error('Scene export needs a refresh',alignment.changedInputs)
  await writeFile(local('tests/flight/scene-check.json'),JSON.stringify(alignment,null,1)+'\n')
  assert.ok(alignment.installed)
  assert.deepEqual(alignment.rayFailures,[])
  assert.deepEqual(errors,[])
  assert.ok(alignment.renders.every(r=>r.hits.some(h=>h[0]==='sceneLink')))
  assert.equal(alignment.checkedStreets,4979)
  assert.equal(alignment.summary.buildingParts,fromExport.buildings)
  assert.equal(alignment.summary.roadParts,fromExport.roads)
  assert.equal(alignment.summary.linkCount,fromExport.links.building.count)
  for(const key of ['invalidBuildings','invalidRoads','invalidLinks'])assert.equal(alignment.summary[key],0,key)
  for(const key of ['missingGeometry','unmatchedLinks','duplicateLinks'])assert.deepEqual(alignment.summary[key],[],key)
  assert.deepEqual(alignment.changedInputs,[],'Re-export updated sources before integration')
  assert.equal(unmatched.length,0,'Review the inferred crossing geometry and access')
  assert.ok(alignment.fineProbes.every(p=>p.check.ok),'Review interrupted paths at the museum')
  assert.ok(alignment.restored.every(r=>r.match),'Restored exterior differs from the map')
  assert.ok(!alignment.streetGaps.length&&!alignment.pathFailures.length,'Review the recorded gaps and interrupted paths')
}finally{try{await browser?.close()}finally{await server.close()}}
