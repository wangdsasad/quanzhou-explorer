import {chromium} from 'playwright'
import {read,save,dir,home,label,file,dev,digest} from './浏览器.mjs'
import {fileURLToPath} from 'node:url'
const b=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']})
const p=await b.newPage({offline:true,viewport:{width:1440,height:940}})
let report={errors:[],links:[],layout:[]}
try{
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,160))})
 const snap=async file=>p.screenshot({path:fileURLToPath(new URL(file+'.jpg',dir)),quality:86})
 await p.goto(new URL('立面实机对照.html',dir).href)
 await p.locator('#list button').first().waitFor({timeout:4500})
 await snap('对照页')
 report.links=await p.evaluate(async()=>{
  const links=[]
  for(const [i,btn] of [...document.querySelectorAll('#list button')].entries()){
   btn.click()
   const images=[...document.images]
   await Promise.all(images.map(im=>im.decode()))
   links.push({id:document.querySelector('#name').innerText,href:document.querySelector('#goto').href,images:images.map(img=>img.naturalWidth)})
  }
  return links
 })
 const evidence=await read(label+'/证据核对.json')
 const targets=new Set(evidence.buildings.map(t=>t.buildingId))
 if(!dev&&targets.size!==report.links.length)report.errors.push('对照数')
 for(const row of report.links){
  const dest=new URL(row.href),id=decodeURIComponent(dest.hash.slice(9))
  if(!targets.has(id)||row.images.some(t=>t!==1280)||dest.pathname!==file.pathname)report.errors.push('链接或图片 '+id)
 }
 for(const w of [1440,1280,1920]){
  await p.setViewportSize({width:w,height:844})
  await p.locator('#district').selectOption('鲤城区')
  await p.locator('#query').fill('钟楼')
  const layout=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,shown:document.querySelectorAll('#list button').length,current:document.querySelector('#name').innerText}))
  if(layout.scroll>w+2||!layout.shown)report.errors.push('宽度或搜索 '+w)
  report.layout.push(layout)
 }
} catch(e){report.errors.push(e.message.slice(0,240))}
finally{await b.close()}
report.passed=report.errors.length===0
if(!report.passed)process.exitCode=1
await save('对照页检查',report)
console.log(report.links.length,report.layout,report.errors.slice(0,3))
