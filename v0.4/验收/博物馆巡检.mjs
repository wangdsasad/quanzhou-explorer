import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const phase=process.argv[2]||'修后'
const out=new URL('./巡检/',import.meta.url),file=new URL('../../网上泉州·逐街漫游.html',import.meta.url)
await mkdir(out,{recursive:true})
const hash=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await b.newPage({viewport:{width:1120,height:640},offline:true,reducedMotion:'reduce'})
const report={sha:await hash(),errors:[],shots:[]}
page.on('pageerror',e=>report.errors.push(e.message))
const sites=JSON.parse(await readFile(new URL('../public/region.json',import.meta.url),'utf8')).sites
async function snap(label){
 const info=await page.evaluate(()=>{const {cam,airTarget,levels,air,landmark}=window.quanzhou.state;return {cam,airTarget,levels,air,landmark}})
 report.shots.push({label,...info})
 await page.screenshot({path:fileURLToPath(new URL(phase+'-'+label+'.jpg',out)),quality:92})
}
try{
 await page.goto(file.href+'#museum',{timeout:90000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:90000})
 if(await page.locator('#close').isVisible())await page.locator('#close').click()
 await page.waitForTimeout(550)
 await snap('泉博正面')
 for(const [name,dx,lx,y,lz] of [['泉博西南',112,-58,49,90],['泉博东南',-112,58,49,90]]){
  await page.keyboard.press('1');await page.waitForTimeout(240)
  await page.mouse.move(535,280);await page.mouse.down();await page.mouse.move(535+dx,280,{steps:4});await page.mouse.up()
  await page.waitForTimeout(900)
  await page.evaluate(async({site,lx,y,lz})=>{
   const [ox,oz,rot]=site,tx=ox+lx*Math.cos(rot)+lz*Math.sin(rot),tz=oz-lx*Math.sin(rot)+lz*Math.cos(rot)
   const frame=()=>new Promise(r=>requestAnimationFrame(r)),held=new Set()
   function set(code,on){
    if(on===held.has(code))return
    if(on)held.add(code);else held.delete(code)
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code.slice(-1).toLowerCase(),bubbles:true}))
   }
   for(let j=0;j<320;j++){
    const {cam:[x,h,z],airTarget:[a,b]}=window.quanzhou.state
    const len=Math.hypot(a-x,b-z),f=(a-x)/len,g=(b-z)/len,u=(tx-x)*f+(tz-z)*g,v=-(tx-x)*g+(tz-z)*f,w=y-h
    if(Math.hypot(u,v,w)<3)break
    set('KeyW',u>1.8);set('KeyS',u< -1.8);set('KeyD',v>1.8);set('KeyA',v< -1.8);set('KeyE',w>1.8);set('KeyQ',w< -1.8)
    if(!held.size)break
    await frame()
   }
   for(const k of held)set(k,false)
  },{site:sites[1],lx,y,lz})
  await page.waitForTimeout(450);await snap(name)
 }
 for(const [key,label] of [['2','泉博中景'],['3','泉博远景']]){
  await page.keyboard.press(key);await page.waitForTimeout(450);await snap(label)
 }
 await page.locator('#stops [data-site="0"]').click();await page.waitForTimeout(550);await snap('闽台缘近景')
 report.stable=report.sha===await hash()
 if(!report.stable||report.errors.length||report.shots.some((s,i)=>!s.air||s.levels[i<5?1:0]!==[0,0,0,1,2,0][i]))process.exitCode=1
}finally{
 await b.close()
 await writeFile(new URL(phase+'-博物馆.json',out),JSON.stringify(report,null,2))
 console.log(report)
}
