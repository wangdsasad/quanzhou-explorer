import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const vite=await createServer({root,configFile:false,logLevel:'error',server:{
 host:'127.0.0.1',port:5192,strictPort:true,hmr:false,ws:false,fs:{allow:[fileURLToPath(new URL('../../../',import.meta.url))]}
},plugins:[{name:'check-live-pavement',enforce:'pre',transform(source,id){
 if(id.endsWith('/src/main.ts'))return source.replace('Object.assign(window,{quanzhou:', 'window.probeScene={scene,T,region,walls};Object.assign(window,{quanzhou:')
}}]})
let browser
try{
 await vite.listen()
 browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1080,height:720},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',error=>errors.push(String(error)))
 await page.goto('http://127.0.0.1:5192/',{waitUntil:'domcontentloaded',timeout:60000})
 await page.waitForFunction(()=>window.probeScene&&window.quanzhou&&!document.getElementById('loading'),null,{timeout:90000})
 const checks=[]
 for(const id of ['fz-r2-04b814d68a6009','fz-r2-e379f594c2fdd3']){
  await page.evaluate(id=>window.quanzhou.walkStreet(id),id)
  await page.waitForFunction(id=>window.quanzhou.state.street===id&&window.quanzhou.state.tris>0,id)
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  await page.waitForTimeout(1000)
  const row=await page.evaluate(id=>{
   const {scene,T,region,walls}=window.probeScene,{x,z,tris}=window.quanzhou.state
   const ray=new T.Raycaster(new T.Vector3(x,.2,z),new T.Vector3(0,-1,0),0,.3)
   const hits=ray.intersectObjects(scene.children,true).filter(h=>h.object.isMesh&&h.object.visible)
   return {id,x,z,tris,floor:region.floor(x,z),blocked:walls.obstructed(x,z,0,.65),surfaces:hits.map(h=>+h.point.y.toFixed(6))}
  },id)
  console.log(row);checks.push(row)
  await page.screenshot({path:fileURLToPath(new URL(id.endsWith('6009')?'城东补路.jpg':'北峰补路.jpg',import.meta.url)),quality:86})
  assert.ok(row.surfaces.includes(.0005)&&!row.blocked&&row.floor!==null)
 }
 const stats=await page.evaluate(()=>{
  const api=window.quanzhou
  let total=0,blocked=0,noFloor=0,failed=0,moved=[]
  const failures=[]
  for(const id of api.streetIds){
   const c=api.getStreet(id),entry=api.streetLanding(id)
   if(!entry){failed++;continue}
   const delta=Math.hypot(entry.x-c.entry[0],entry.z-c.entry[1])
   if(delta>.01)moved.push({id,delta})
   const e=api.probePoint(entry.x,entry.z)
   if(e.blocked||e.floor===null)failed++
   const lengths=c.points.slice(1).map(([x,z],i)=>Math.hypot(x-c.points[i][0],z-c.points[i][1]))
   for(let j=0;j<5;j++){
    let d=lengths.reduce((s,a)=>s+a,0)*(j+.5)/5,i=0
    while(i<lengths.length-1&&d>lengths[i])d-=lengths[i++]
    const t=d/lengths[i],[x,z]=c.points[i],[u,v]=c.points[i+1]
    const p=api.probePoint(x+t*(u-x),z+t*(v-z))
    total++;blocked+=+p.blocked;noFloor+=+(p.floor===null)
    if(p.blocked||p.floor===null)failures.push({id,index:j+1})
   }
  }
  return {total,blocked,noFloor,failures,failed,moved,count:api.streetIds.length,pois:api.pois.length,buildings:api.streetRenderStats.buildings}
 })
 console.log(stats)
 await writeFile(new URL('浏览器场景复核.json',import.meta.url),JSON.stringify({checks,stats,errors},null,1)+'\n')
 assert.equal(stats.failed,0);assert.equal(stats.total,24895);assert.deepEqual(errors,[])
}finally{await browser?.close();await vite.close()}
