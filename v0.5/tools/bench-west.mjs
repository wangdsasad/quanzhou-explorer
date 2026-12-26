// Headless Chrome, local standalone game, native RAF. Both games use the
// same town spawn, keyboard input, camera, viewport and 100 m run. The
// setup is stepped offscreen. The timed run uses unmodified RAF timestamps.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFile,writeFile,stat} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir='tests/west100',viewport={width:1500,height:844}
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const report={viewport,browser:browser.version(),runs:[]}
try{
 for(const version of ['before','after']){
  const file=resolve(version==='before'?'../网上泉州·百镇漫游.html':'tests/integration/west100-v05.html')
  const page=await browser.newPage({offline:true,viewport})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.addInitScript(()=>{
   const native=window.requestAnimationFrame.bind(window)
   let draw,now
   window.requestAnimationFrame=fn=>{
    if(window.quanzhou&&(!draw||draw===fn)){draw=fn;return -1}
    return native(fn)
   }
   const distance=()=>{const {x,z}=window.quanzhou.state;return -x*Math.cos(.15)-z*Math.sin(.15)}
   window.seek=()=>{
    for(let i=0;i<120&&distance()<124.36;i++)draw(now=(now??performance.now())+100)
    return distance()
   }
   window.measure=()=>new Promise((resolve,reject)=>{
    const frameMs=[],batches=[],triangles=[]
    let start,last,origin,until
    function run(ts){
     draw(ts)
     if(!until){until=ts+450;native(run);return}
     const sample=!last||frameMs.length%3===0
     if(!last){
      const at=distance()
      if(at>123.55){native(run);return}
      start=last=ts;origin=at;native(run);return
     }
     frameMs.push(ts-last)
     last=ts
     if(sample){
      const at=distance(),{draw:draws,tris}=window.quanzhou.state
      batches.push(draws);triangles.push(tris)
      if(at<=23.55){
       const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
       const elapsed=ts-start
       frameMs.sort((a,b)=>a-b)
       const pct=f=>frameMs[Math.floor(frameMs.length*f)]
       resolve({from:origin,to:at,elapsed,frames:frameMs.length,fps:1000/mean(frameMs),medianMs:pct(.5),p95Ms:pct(.95),p99Ms:pct(.99),
        over33ms:frameMs.filter(t=>t>33.6).length,avgDraw:mean(batches),avgTris:mean(triangles)})
       return
      }
      if(ts-start>45000){reject(Error('Run stopped at '+at+' m'));return}
     }
     native(run)
    }
    native(run)
   })
  })
  const start=performance.now()
  await page.goto(pathToFileURL(file).href+'#west')
  await page.waitForFunction(()=>!!window.quanzhou,null,{polling:100,timeout:30000})
  const readyMs=Math.round(performance.now()-start)
  const gpu=await page.evaluate(()=>{
   const gl=document.getElementById('world').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'Unavailable'
  })
  await page.keyboard.press('u')
  await page.evaluate(()=>window.quanzhou.spawn(1))
  await page.mouse.move(932,383);await page.mouse.down()
  await page.keyboard.down('Shift');await page.keyboard.down('w')
  const at=await page.evaluate(()=>window.seek())
  assert.ok(at>124)
  await page.mouse.move(166,383);await page.mouse.up()
  const yaw=await page.evaluate(()=>window.quanzhou.state.yaw)
  assert.ok(Math.abs(yaw-(Math.PI/2-.15))<.005,'heading '+yaw)
  const metrics=await page.evaluate(()=>window.measure())
  assert.ok(Math.abs(metrics.from-metrics.to-100)<.66)
  await page.keyboard.up('w');await page.keyboard.up('Shift')
  await page.close()
  assert.deepEqual(errors,[])
  const views=JSON.parse(await readFile(resolve(dir,version,'views.json'),'utf8'))
  const mean=k=>views.reduce((s,item)=>s+item[k],0)/views.length
  const result={version,gpu,bytes:(await stat(file)).size,readyMs,...metrics,views:{count:views.length,meanDraw:mean('draw'),meanTris:mean('tris')}}
  console.log(result)
  report.runs.push(result)
 }
 await writeFile(resolve(dir,'performance.json'),JSON.stringify(report,null,2))
}finally{
 await browser.close()
}
