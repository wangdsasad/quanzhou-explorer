import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const vite=await createServer({root,configFile:false,logLevel:'error',server:{
 host:'127.0.0.1',port:5192,strictPort:true,hmr:false,ws:false,fs:{allow:[fileURLToPath(new URL('../../../',import.meta.url))]}
},plugins:[{name:'check-live-pavement',enforce:'pre',transform(source,id){
 if(id.endsWith('/src/views.ts'))return source.replace('return {floor,spawn,','return {terrain,floor,spawn,')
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
 const spans=JSON.parse(await readFile(new URL('waterCrossings.json',import.meta.url),'utf8'))
 const checks=await page.evaluate(spans=>{
  const {scene,T,region,walls}=window.probeScene,rows=[]
  for(const span of spans){
   const q=span.parts.toSorted((a,b)=>(b.end-b.start)-(a.end-a.start))[0]
   const [ax,az]=q.a,dx=q.b[0]-ax,dz=q.b[1]-az,n=Math.hypot(dx,dz),d=(q.start+q.end)/2
   const x=ax+d*dx/n,z=az+d*dz/n
   region.terrain.stream(x,z,210)
   scene.updateMatrixWorld(true)
   const ray=new T.Raycaster(new T.Vector3(x,.3,z),new T.Vector3(0,-1,0),0,.6)
   const hits=ray.intersectObjects(scene.children,true).filter(h=>h.object.isMesh&&h.object.visible)
   const heights=hits.map(h=>+h.point.y.toFixed(5))
   rows.push({id:span.id,x,z,heights,hasDeck:heights.some(h=>Math.abs(h-.065)<.0005),hasWater:heights.some(h=>Math.abs(h+.016)<.0005),floor:region.floor(x,z),wall:walls.obstructed(x,z,0,.65)})
  }
  return rows
 },spans)
 const failed=checks.filter(r=>!r.hasDeck||!r.hasWater||r.floor===null||r.wall)
 console.log('browser',checks.length,'failed',failed,'errors',errors)
 await writeFile(new URL('waterBrowser.json',import.meta.url),JSON.stringify({checks,errors},null,1)+'\n')
 assert.equal(failed.length,0);assert.deepEqual(errors,[])
}finally{await browser?.close();await vite.close()}
