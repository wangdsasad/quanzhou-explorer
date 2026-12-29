// Diagnostic only. The wrappers change submission overhead. Do not treat
// this run as a performance sample. Run separately from the measured rides.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
const out=resolve(process.env.QZ_PERF||'tests/clock300/perf')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080},offline:true})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget()
  bus.addEventListener('observe',e=>{
   if(e.detail.isScene)(window.worlds??=[]).push(e.detail)
   if(e.detail.isWebGLRenderer)window.gpu=e.detail
  })
 })
 await page.goto(pathToFileURL(resolve('../网上泉州·东西街300米写实版.html')).href+'#west300',{timeout:90000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:60000})
 await page.waitForTimeout(950)
 const results=await page.evaluate(()=>new Promise(done=>{
  const world=worlds.find(o=>o.userData?.streetStream),s=world.userData.streetStream
  const gl=gpu.getContext(),events=[],slow=[],describe=p=>({type:p.type,key:p.cacheKey.slice(0,347)})
  const count=()=>gpu.info.programs.length
  const initial=count()
  let last=performance.now(),pre=0,sub=0,first=last,post=last
  const emit=(op,row)=>events.push({s:+s.station.toFixed(2),op,...row})
  const name=o=>{
   const names=[]
   for(let i=0;i<5&&o;i++,o=o.parent)names.push(o.name||o.type)
   return names.join('/')
  }
  for(const method of ['linkProgram','getProgramParameter','getProgramInfoLog','getActiveUniform','texImage2D','texSubImage2D','bufferData','bufferSubData','texStorage2D','getUniformLocation','getActiveAttrib','getParameter']){
   const f=gl[method]
   gl[method]=function(...args){
    const t=performance.now(),result=f.apply(gl,args),ms=performance.now()-t
    if(ms>7||method==='linkProgram')emit(method,{ms:+ms.toFixed(1)})
    return result
   }
  }
  const direct=gpu.renderBufferDirect,render=gpu.render
  gpu.renderBufferDirect=function(camera,scene,geo,material,obj,group){
   const before=count(),t=performance.now()
   const ret=direct.call(this,camera,scene,geo,material,obj,group)
   const dt=performance.now()-t
   if(count()!==before||dt>10){
    const p=gpu.properties.get(material).currentProgram
    emit('draw',{ms:+dt.toFixed(1),prev:before,current:count(),name:name(obj),material:material.name||material.type,
     ...(p&&describe(p)),map:material.map?.image?.width,geometry:geo.attributes.position?.count})
   }
   return ret
  }
  gpu.render=function(scene,cam){
   const before=count(),t=performance.now()
   if(scene===world&&!sub)pre=t-post
   const ret=render.apply(this,arguments)
   const ms=performance.now()-t
   sub+=ms;post=performance.now()
   if(before!==count())emit('render',{ms:+ms.toFixed(1),programs:gpu.info.programs.slice(before).map(describe)})
   return ret
  }
  function tick(){
   const now=performance.now(),dt=now-last
   if(dt>29)slow.push([+s.station.toFixed(2),+dt.toFixed(1),+pre.toFixed(1),+sub.toFixed(1),count()])
   last=now;sub=0;pre=0
   if(s.station< -35&&now-first<16000){requestAnimationFrame(tick);return}
   window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}))
   done({initial,end:count(),events,slow})
  }
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}))
  requestAnimationFrame(tick)
 }))
 await writeFile(resolve(out,'trace.json'),JSON.stringify(results,null,2)+'\n')
 console.log(results.initial,results.end,results.slow.sort((a,b)=>b[1]-a[1]).slice(0,8))
 console.log(results.events.filter(e=>e.op==='draw'||e.ms>20).slice(0,12))
}finally{await browser.close()}
