import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const stage=process.argv.includes('--before')?'before':'after'
const dir=fileURLToPath(new URL('./'+stage+'/',import.meta.url))
await mkdir(dir,{recursive:true})
// Expose the running app's camera and scene to the test process only. Rendering,
// model selection, collision, streaming, fog and lighting remain the game's.
const vite=await createServer({root,configFile:false,server:{host:'127.0.0.1',port:5191,strictPort:true,fs:{allow:[fileURLToPath(new URL('../../../',import.meta.url))]},hmr:false},plugins:[{
 name:'roof-probes',enforce:'pre',transform(code,id){
  if(!id.endsWith('/src/main.ts'))return
  const needle='Object.assign(window,{quanzhou:'
  assert.ok(code.includes(needle))
  return code.replace(needle,'window.__roof={T,cam,air,scene,region,area,walls,day:()=>{hour=14}};'+needle)
 }
}]})
let browser
try {
 await vite.listen()
 browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1400,height:890},deviceScaleFactor:1,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(String(e));console.log(String(e))})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await page.goto('http://127.0.0.1:5191/',{waitUntil:'domcontentloaded',timeout:60000})
 await page.waitForFunction(()=>window.__roof&&window.quanzhou&&!document.getElementById('loading'),null,{timeout:80000})
 const inventory=await page.evaluate(async()=>{
  const {footprints}=await import('/expansion/world/streets.ts')
  const {landmarkForFootprint}=await import('/src/landmarkFootprints.ts')
  return {count:footprints.length,matched:footprints.filter(f=>landmarkForFootprint(f.buildingId)).map(f=>f.buildingId).sort()}
 })
 assert.deepEqual(inventory.matched,['osm-way-294978292-p01-fz','osm-way-294978293-p01-fz',
  'osm-way-329620573-p01-lc','osm-way-329620574-p01-lc','osm-way-329620575-p01-lc',
  'osm-way-904695151-p01-lc','osm-way-904695152-p01-lc'])
 await writeFile(dir+'ownership.json',JSON.stringify(inventory,null,2))
 const poses=[
  // Solved from the eleven visible hip/ridge endpoints in the reported view.
  ['01-museum',1,[-70.19,41.13,90.74],[-24.59,14.3,24.45],54,0],
  ['02-court',1,[101,58,-116],[0,7,-3],50,0],
  ['03-porch',1,[4,5.5,87],[0,8,40],57,0],
  ['04-mid',1,[110,137,248],[0,6,43],49,1],
  ['05-far',1,[-304,330,512],[0,6,43],49,2],
  ['06-return',1,[71,38,106],[0,11,25],53,0],
  ['07-mintai',0,[112,47,113],[0,10,11],53,0],
  ['08-mintai-mid',0,[-138,145,252],[0,8,36],49,1],
  ['09-mintai-far',0,[-274,360,516],[0,8,36],49,2],
  ['10-temple',-1,[-490,106,-40],[-559,8,-177],52],
  ['11-pagoda',-1,[-429,35,-73],[-471,22,-125],54],
  ['12-gate',-1,[-555,7,-78],[-562,4,-110],46],
  ['13-temple-far',-1,[-301,328,291],[-558,8,-164],42],
  ['14-temple-return',-1,[-603,30,-174],[-564,10,-212],52],
  ['15-west-pagoda',-1,[-727,36,-96],[-679,21,-158],50],
  ['16-porch-join',1,[-22,21,61],[0,12,48],48,0],
 ]
 const report=[]
 for(const [name,index,eye,target,fov,lod] of poses){
  await page.evaluate(({index,eye,target,fov})=>{
   const {T,air,cam,area,day}=window.__roof
   if(index>=0)window.quanzhou.flyTo(index)
   else air.openFree(target[0],target[2],'开元寺','鲤城区')
   day()
   const [x,z,a]=area.sites[index]??[0,0,0]
   const pos=v=>new T.Vector3(...v).applyAxisAngle(new T.Vector3(0,1,0),a).add(new T.Vector3(x,0,z))
   air.stop();air.target.copy(pos(target));cam.position.copy(pos(eye));cam.fov=fov;cam.updateProjectionMatrix()
  },{index,eye,target,fov})
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))))
  const data=await page.evaluate(index=>{
   const {scene,cam,region,area,T,walls}=window.__roof
   const duplicates=[],models=[],nearby=[]
   scene.traverseVisible(o=>{
    if(o.userData.lod!=null||/^开元寺 · [近远]$/.test(o.name))models.push(o.name)
    for(const f of [...(o.userData.geoFootprints??[]),...(o.userData.streetBuildings??[])]){
     if(/29497829[23]|32962057[345]|90469515[12]/.test(f.buildingId||f.footprintId))duplicates.push(f.buildingId||f.footprintId)
     if(/15120854|15263072|49670373|13801705|15563512|15635890/.test(f.buildingId||f.footprintId))nearby.push(f.buildingId||f.footprintId)
    }
   })
   const [x,z,a]=area.sites[1]
   const rays=[]
   if(index===1){
    const caster=new T.Raycaster(),down=new T.Vector3(0,-1,0)
    for(const [u,v] of [[-48,28],[46,28],[22,42],[0,60],[-51,-29],[48,-29],[0,-48],[0,-7]]){
     const origin=new T.Vector3(u,38,v).applyAxisAngle(new T.Vector3(0,1,0),a).add(new T.Vector3(x,0,z))
     caster.set(origin,down)
     const hit=caster.intersectObjects(scene.children,true).find(h=>{
      for(let o=h.object;o;o=o.parent)if(!o.visible)return false
      return true
     })
     rays.push({u,v,y:hit?.point.y,owner:hit?.object.parent?.name,blocked:walls.obstructed(origin.x,origin.z,0,.4),floor:region.floor(origin.x,origin.z)})
    }
   }
   const entrance=[]
   if(index===1)for(let v=92;v>=43;v-=.25){
    const wx=x+v*Math.sin(a),wz=z+v*Math.cos(a)
    if(region.floor(wx,wz)===null||walls.obstructed(wx,wz,0,.65))entrance.push(v)
   }
   return {camera:cam.position.toArray(),levels:region.levels.slice(),models,duplicates,rays,entrance,nearby}
  },index)
  console.log(name,data.levels,data.duplicates,data.rays.map(t=>t.y?.toFixed(2)))
  report.push({name,index,eye,target,fov,...data})
  await page.screenshot({path:dir+name+'.jpg',quality:93})
  await writeFile(dir+'report.json',JSON.stringify(report,null,2))
  if(lod!=null)assert.equal(data.levels[index],lod,name)
 }
 assert.deepEqual(errors,[])
 if(stage==='after'){
  for(const row of report){
   assert.deepEqual(row.duplicates,[],row.name)
   if(row.index===-1)assert.ok(row.models.includes(row.name==='13-temple-far'?'开元寺 · 远':'开元寺 · 近'),row.name)
   if(row.index===0)assert.equal(row.models.filter(n=>n.includes('闽台缘')).length,1)
   if(row.index===1){
    assert.deepEqual(row.entrance,[],row.name)
    assert.equal(row.models.filter(n=>n.includes('泉州博物馆')).length,1)
    for(const p of row.rays.slice(0,-1))assert.ok(p.owner?.includes('泉州博物馆'),JSON.stringify(p))
    assert.ok(row.rays.at(-1).y<.2&&!row.rays.at(-1).blocked,'courtyard must be open')
    assert.equal(row.rays[0].floor,null,'solid wall must remain solid')
   }
  }
 }
}finally{await browser?.close();await vite.close()}
