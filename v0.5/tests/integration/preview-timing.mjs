import {preview} from 'vite'
import {chromium} from 'playwright'
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:5196,strictPort:true,open:false}})
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1536,height:864}})
 await p.addInitScript(()=>{
  const observer=new MutationObserver(()=>{
   if(!window.quanzhou||document.getElementById('loading'))return
   window.finished=performance.now()
   observer.disconnect()
  })
  observer.observe(document,{childList:true,subtree:true})
  const tasks=window.tasks=[]
  new PerformanceObserver(entries=>{for(const e of entries.getEntries())tasks.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({entryTypes:['longtask']})
 })
 const t=performance.now()
 await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
 const dom=performance.now()-t
 await p.waitForSelector('#loading',{state:'detached'})
 console.log('Wall',performance.now()-t,'DOM',dom)
 console.log(await p.evaluate(()=>({
  ready:window.finished,tasks:window.tasks.slice(0,14),resources:performance.getEntriesByType('resource').map(e=>[e.name.split('/').at(-1),Math.round(e.startTime),Math.round(e.responseEnd)])
 })))
}finally{await browser?.close();server.httpServer.close()}
