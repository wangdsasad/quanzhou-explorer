// Approach the observed facade through the application's real photo controls.
import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const here=new URL('./',import.meta.url),map=new URL('../../网上泉州·逐街漫游.html',here)
const before=process.argv.includes('--before')
const sha=async()=>createHash('sha256').update(await readFile(map)).digest('hex')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1440,height:860},offline:true})
const report={sha256:await sha(),errors:[]},rid='lc-r2-osm-road-lc-85750f303ee70d76'
page.on('pageerror',e=>report.errors.push(String(e)))
const stat=()=>page.evaluate(()=>{let {cam,x,z,photo,yaw,pitch}=window.quanzhou.state;return {cam,x,z,photo,yaw,pitch}})
const turn=async(dx,dy=0)=>{
 while(Math.abs(dx)>=1||Math.abs(dy)>=1){
   const a=Math.max(-590,Math.min(590,Math.round(dx))),b=Math.max(-310,Math.min(310,Math.round(dy)))
   await page.mouse.move(720,430);await page.mouse.down();await page.mouse.move(720+a,430+b,{steps:4});await page.mouse.up()
   dx-=a;dy-=b
 }
}
const look=async(x,z)=>{
 const s=await stat(),angle=Math.atan2(x-s.cam[0],z-s.cam[2])-s.yaw
 const t=Math.atan2(Math.sin(angle),Math.cos(angle))
 await turn(Math.round(-t/.0041))
}
const drive=async(targetX,targetZ,targetY)=>{
 await look(targetX,targetZ)
 return page.evaluate(async ([tx,tz,ty])=>{
   const pos=()=>window.quanzhou.state.cam
   const dist=()=>Math.hypot(tx-pos()[0],tz-pos()[2])
   const fire=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:code==='ShiftLeft'?'Shift':code.slice(-1).toLowerCase(),code,bubbles:true}))
   const next=()=>new Promise(r=>requestAnimationFrame(r))
   let n=0,prev=dist()
   fire('KeyW',true);fire('ShiftLeft',true)
   while(n++<540){
      await next()
      const d=dist()
      if(d<3)fire('ShiftLeft',false)
      if(d<.28||d>prev+.05)break
      prev=d
   }
   fire('KeyW',false);fire('ShiftLeft',false)
   const vkey=ty>pos()[1]?'KeyE':'KeyQ'
   const dir=ty>pos()[1]?1:-1
   fire(vkey,true)
   for(let i=0;i<150&&(ty-pos()[1])*dir>.14;i++)await next()
   fire(vkey,false);await next()
   return {n,dist:dist(),pos:pos()}
 },[targetX,targetZ,targetY])
}
const label=before?'修前':'修后'
const dir=new URL('钟楼复验/',here)
await mkdir(dir,{recursive:true})
try{
 await page.goto(map.href+'#ride',{timeout:90000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:60000})
 if(await page.locator('#close').isVisible())await page.locator('#close').click()
 await page.waitForTimeout(700)
 report.views=[]
 for(const [name,x,z] of [['东南',10,15],['西南',-12,8],['西北',-9,-14],['东北',13,-9]]){
   await page.keyboard.press('p');await page.waitForTimeout(175)
   const a=await stat()
   if(!a.photo)throw Error('无法进入相机')
   const move=await drive(x,z,4.1)
   await look(0,0)
   await turn(0,Math.round((a.pitch-.21)/.0034))
   await page.waitForTimeout(225)
   const [file]=await Promise.all([page.waitForEvent('download',{timeout:6000}),page.keyboard.press('Enter')])
   await file.saveAs(fileURLToPath(new URL(label+'-'+name+'.png',dir)))
   report.views.push({name,move,camera:await stat()})
   await page.keyboard.press('p');await page.waitForTimeout(230)
 }
 report.sameBuild=await sha()===report.sha256
 console.log(report.views.map(v=>[v.name,v.move.dist,v.camera.cam]),report.errors,report.sameBuild)
}finally{await browser.close();await writeFile(new URL(label+'-四角.json',dir),JSON.stringify(report,null,2))}

