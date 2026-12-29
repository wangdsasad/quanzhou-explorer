import {appendFileSync} from 'node:fs'
import {resolve} from 'node:path'

// One journal per run. Flush immediately so a crashed renderer still leaves
// its last route, navigation, driver messages and allocation counts behind.
export async function observePage(page,out,errors,{resources=false}={}){
 let phase='initial'
 const write=(event,fields={})=>appendFileSync(resolve(out,'browser.jsonl'),
  JSON.stringify({at:new Date().toISOString(),phase,event,...fields})+'\n')
 function fail(type,message){errors.push(message);write(type,{message});console.error(phase,message)}
 page.on('pageerror',e=>fail('pageerror',e.stack||String(e)))
 page.on('crash',()=>fail('crash','Renderer crashed'))
 page.on('console',m=>{
  if(m.type()==='error'||(m.type()==='warning'&&/WebGL.*(?:INVALID_|OUT_OF_MEMORY|too many errors|CONTEXT_LOST|shader error)/i.test(m.text())))fail('console-error',m.text())
  else write('console',{type:m.type(),text:m.text(),location:m.location()})
 })
 page.on('request',r=>{if(/^https?:/i.test(r.url()))fail('external',r.url())})
 page.on('framenavigated',f=>{if(f===page.mainFrame())write('navigation',{url:f.url()})})
 await page.addInitScript(track=>{
  for(const name of ['webglcontextlost','webglcontextcreationerror','webglcontextrestored']){
   addEventListener(name,e=>console.error(name,e.statusMessage||'',e.target.id),true)
  }
  if(!track)return
  // Observe actual WebGL calls, without holding onto the objects or reading
  // gl.getError() (that would clear the application's own error queue).
  const stats=window.__glStats={}
  const gl=WebGL2RenderingContext.prototype
  for(const kind of ['Buffer','Texture','Shader','Program','VertexArray','Framebuffer','Renderbuffer']){
   const count=stats[kind]={created:0,deleted:0,active:0,peak:0}
   const objects=new WeakSet(),make=gl['create'+kind],drop=gl['delete'+kind]
   gl['create'+kind]=function(...args){
    const obj=make.apply(this,args)
    if(obj){objects.add(obj);count.created++;count.peak=Math.max(count.peak,++count.active)}
    else console.error('WebGL allocation failed',kind)
    return obj
   }
   gl['delete'+kind]=function(obj){
    if(objects.delete(obj)){count.deleted++;count.active--}
    return drop.call(this,obj)
   }
  }
 },resources)
 const session=resources?await page.context().newCDPSession(page):undefined
 async function sample(label){
  phase=label
  const row=await page.evaluate(()=>{
   const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),lost:gl.isContextLost(),
    resources:window.__glStats,startup:window.quanzhou?.terrain.startup}
  })
  if(session){
   row.heap=await session.send('Runtime.getHeapUsage')
   row.dom=await session.send('Memory.getDOMCounters')
  }
  write('sample',row)
  if(row.lost)fail('context','Context lost at '+label)
  return row
 }
 return {sample,write,stage(label){phase=label;write('begin')}}
}
