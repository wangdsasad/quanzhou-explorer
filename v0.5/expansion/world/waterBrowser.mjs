import {createServer} from 'vite'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const vite=await createServer({root,configFile:false,cacheDir:join(tmpdir(),'quanzhou-v05-county-5192'),logLevel:'error',server:{
 host:'127.0.0.1',port:5192,strictPort:true,watch:null,hmr:false,ws:false,fs:{allow:[fileURLToPath(new URL('../../../',import.meta.url))]}
},plugins:[{name:'check-live-pavement',enforce:'pre',transform(source,id){
 if(id.endsWith('/src/views.ts'))return source.replace('return {floor,spawn,','return {terrain,floor,spawn,')
 if(id.endsWith('/src/county.ts'))return source.replace('stream,blocked,stats:', 'waterAt,waterBlocked,stream,blocked,stats:')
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
   region.update(new T.Vector3(x,1.6,z),false,false)
   scene.updateMatrixWorld(true)
   const ray=new T.Raycaster(new T.Vector3(x,.3,z),new T.Vector3(0,-1,0),0,.6)
   const hits=ray.intersectObjects(scene.children,true).filter(h=>h.object.isMesh&&h.object.visible)
   const heights=hits.map(h=>+h.point.y.toFixed(5))
   const controls={samples:0,wet:0,blocked:0,outside:0,escaped:0,adjacent:0}
   for(const p of span.parts){
    const a=p.a[0],b=p.a[1],dx=p.b[0]-a,dz=p.b[1]-b,n=Math.hypot(dx,dz),k=Math.ceil((p.end-p.start)/.05)
    for(let j=0;j<=k;j++){
     const t=(p.start+(p.end-p.start)*j/k)/n,u=a+t*dx,v=b+t*dz
     controls.samples++
     controls.wet+=+region.terrain.waterAt(u,v)
     controls.blocked+=+(region.floor(u,v)===null||walls.obstructed(u,v,0,.65))
     for(const sign of [-1,1]){
      const r=(span.width/2+.35)*sign/n,i=u-dz*r,h=v+dx*r
      if(!region.terrain.waterAt(i,h))continue
      const adjacent=spans.some(s=>s.parts.some(e=>{
       const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],m=Math.hypot(dx,dz),a=i-e.a[0],b=h-e.a[1],d=(dx*a+dz*b)/m
       return d>=e.start-.00001&&d<=e.end+.00001&&Math.abs(dz*a-dx*b)<s.width/2*m
      }))
      if(adjacent){controls.adjacent++;continue}
      controls.outside++
      controls.escaped+=+!region.terrain.waterBlocked(i,h)
     }
    }
   }
   rows.push({id:span.id,x,z,heights,hasDeck:heights.some(h=>Math.abs(h-.065)<.0005),hasWater:heights.some(h=>Math.abs(h+.016)<.0005),floor:region.floor(x,z),wall:walls.obstructed(x,z,0,.65),controls})
  }
  return rows
 },spans)
 const failed=checks.filter(r=>!r.hasDeck||!r.hasWater||r.floor===null||r.wall||r.controls.blocked||!r.controls.wet||r.controls.escaped)
 console.log('browser',checks.length,'failed',failed,'errors',errors)
 await writeFile(new URL('waterBrowser.json',import.meta.url),JSON.stringify({checks,errors},null,1)+'\n')
 assert.equal(failed.length,0);assert.deepEqual(errors,[])
}finally{await browser?.close();await vite.close()}
