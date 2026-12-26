import {chromium} from 'playwright'
import {createServer} from 'vite'
import {PerspectiveCamera,Vector3} from 'three'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const id='base-lot:477',baseline=process.argv.includes('--baseline'),dev=process.argv.includes('--dev')
const dir='tests/integration/footage-fix',file=(baseline?'tests/integration/footage-release':dir)+'/网上泉州·百镇漫游.html'
const mode=baseline?'before':dev?'dev':'candidate'
const root=dir+'/temple-'+mode
await mkdir(root,{recursive:true})
const result={scope:'desktop',id,mode,checks:[],errors:[],network:[]}
const server=dev?await createServer({server:{host:'127.0.0.1',port:5196,strictPort:true,hmr:false,watch:null},logLevel:'error'}):null
if(!dev)result.sha=createHash('sha256').update(await readFile(file)).digest('hex')
let browser
try{
 await server?.listen()
 const start=dev?'http://127.0.0.1:5196/':pathToFileURL(resolve(file)).href
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--mute-audio']})
 const p=await browser.newPage({offline:!dev,viewport:{width:1280,height:800}})
 p.on('pageerror',e=>result.errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(start))result.network.push(r.url())})
 await p.goto(start+'#footage='+encodeURIComponent(id),{waitUntil:'domcontentloaded',timeout:90000})
 for(const [width,height] of [[1280,800],[1280,720],[1536,864]]){
  await p.setViewportSize({width,height})
  await p.locator('#explorer[open] [data-action="viewFootage"][data-facade="base-lot:477"]').click({timeout:60000})
  await p.waitForFunction(id=>window.quanzhou.state.viewingFacade===id,id)
  await p.evaluate(async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)})
  const {s,b}=await p.evaluate(id=>{
   const q=window.quanzhou.state
   return {s:{cam:q.cam,direction:q.camDirection,fov:q.camFov},b:window.quanzhouFootage3D.building(id)}
  },id)
  assert.deepEqual(s.cam,b.view.at)
  assert.ok(b.applied.includes('eave')&&b.status==='drawn')
  const camera=new PerspectiveCamera(s.fov,width/height,.075,550)
  camera.position.set(...s.cam)
  camera.lookAt(camera.position.clone().add(new Vector3(...s.direction)))
  camera.updateMatrixWorld()
  const {x,z,yaw,width:edge}=b.face
  const local=(fraction,y,d)=>{
   const u=(edge-.14)*(fraction-.5)
   const proj=new Vector3(x+u*Math.cos(yaw)+d*Math.sin(yaw),y,z-u*Math.sin(yaw)+d*Math.cos(yaw)).project(camera)
   return [Math.round((1+proj.x)*width/2),Math.round((1-proj.y)*height/2)]
  }
  const tips=[local(0,8.56,.48),local(1,8.56,.48)]
  const crest=[.024,.066,.114].map(f=>local(f,7.2+1.49+1.037*(2*f-1)**8,-2.59))
  const bytes=await p.screenshot({path:root+'/'+width+'x'+height+'.png'})
  const samples=await p.evaluate(async ({data,crest})=>{
   const img=new Image()
   img.src='data:image/png;base64,'+data
   await img.decode()
   const c=document.createElement('canvas')
   c.width=img.width;c.height=img.height
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0)
   return crest.map(([x,y])=>{
    let jade=0,warm=0,cream=0
    const pixels=ctx.getImageData(x-13,y-14,27,29).data
    for(let i=0;i<pixels.length;i+=4){
     const [r,g,b]=pixels.subarray(i,i+3)
     if(g-r>17&&b-r>8&&g>b&&g>45&&g<200)jade++
     if(r>120&&r-g>35&&g-b>6)warm++
     if(r>165&&g>150&&b>110&&r>b+13&&r-g<42)cream++
    }
    return {jade,warm,cream}
   })
  },{data:bytes.toString('base64'),crest})
  const visible=[...tips,...crest].every(([u,v])=>u>=12&&u<=width-12&&v>=88&&v<height-105)
  const colours=samples.filter(m=>m.jade>=3&&m.warm>=3&&m.cream>=3).length
  result.checks.push({width,height,tips,crest,visible,samples,colours,pass:visible&&colours>=2,sha:createHash('sha256').update(bytes).digest('hex')})
  await p.keyboard.press('m')
  await p.locator('#explorer[open] [data-proof="base-lot:477"]').waitFor()
 }
 if(!baseline){
  result.additional=[]
  await p.setViewportSize({width:1360,height:765})
  for(const id of ['jn-r2-building-osm-way-1355176874-p01-jn','lc-bld-osm-way-1582797669-p01-lc','lc-bld-osm-way-1509435150-p01-lc']){
   await p.evaluate(id=>{location.hash='#footage='+encodeURIComponent(id)},id)
   await p.locator('#explorer[open] [data-action="viewFootage"][data-facade="'+id+'"]').click()
   await p.waitForFunction(id=>window.quanzhou.state.viewingFacade===id,id)
   const meta=await p.evaluate(async id=>{
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
    const q=window.quanzhou,[x,y,z]=q.state.cam
    return {id,cam:[x,y,z],blocked:q.wallAt(x,z,.01),hits:q.inspectGround(x,z).slice(0,3).map(r=>[r.y,r.kind]),applied:window.quanzhouFootage3D.building(id).applied}
   },id)
   result.additional.push(meta)
   await p.screenshot({path:root+'/'+id+'.jpg',quality:91})
   await p.keyboard.press('m')
   await p.locator('#explorer[open] [data-proof="'+id+'"]').waitFor()
  }
 }
 assert.deepEqual(result.errors,[]);assert.deepEqual(result.network,[])
 result.passed=result.checks.every(c=>c.pass)
 console.log(mode,result.checks.map(c=>[c.width,c.height,c.visible,c.colours]))
 if(baseline)assert.equal(result.passed,false,'822088 must demonstrate the original defect')
 else assert.ok(result.passed,'Check the eave tips, raised coloured crest and the camera')
}finally{
 await writeFile(root+'/check.json',JSON.stringify(result,null,2))
 await browser?.close();await server?.close()
}
