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
try{
 await page.goto(map.href+'#west',{timeout:90000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:60000})
 if(await page.locator('#close').isVisible())await page.locator('#close').click()
 const b=await page.evaluate(id=>{
   const q=window.quanzhou,street=q.getStreet(id),b=street.buildings.find(o=>o.footprintId==='osm-way-1315123272-p01-lc')
   if(!b||q.getStreetRenderStatus(id).skippedItems.some(s=>s.id===b.id))return null
   q.walkStreet(id)
   return {id:b.id,x:b.x,z:b.z,d:b.d,yaw:b.yaw,sourceIds:b.sourceIds}
 },rid)
 if(!b)throw Error('涂门街未载入已核外观的旧居')
 report.building=b
 await page.waitForTimeout(600)
 const infill=page.locator('[aria-label="切换程序化示意街景补景"]')
 if(await infill.count()&&(await infill.innerText()).includes('点击隐藏'))await infill.click()
 await page.keyboard.press('p');await page.waitForTimeout(250)
 const start=await stat()
 if(!start.photo)throw Error('无法启动应用的拍照模式')
 const s=Math.sin(b.yaw),c=Math.cos(b.yaw),offset=14.779
 const facade=[b.x+offset*c+(b.d/2+.25)*s,b.z-offset*s+(b.d/2+.25)*c]
 report.target=facade
 const spot=(distance,side)=>[facade[0]+distance*s+side*c,facade[1]+distance*c-side*s]
 const [x,z]=spot(8.6,1.6)
 report.move=await drive(x,z,2.15)
 await look(...facade)
 const a=await stat()
 const targetAngle=Math.atan2(2.88-a.cam[1],Math.hypot(a.cam[0]-facade[0],a.cam[2]-facade[1]))
 await turn(0,Math.round((start.pitch-targetAngle)/.0034))
 await page.keyboard.press('v')
 await page.waitForTimeout(850)
 report.camera=await stat()
 await page.screenshot({path:fileURLToPath(new URL('实机/涂门街锡兰世家门面.jpg',here)),quality:94})
 await page.mouse.wheel(0,-900)
 await page.waitForTimeout(360)
 await page.screenshot({path:fileURLToPath(new URL('实机/锡兰世家匾额.jpg',here)),quality:95})
 if(process.argv.includes('--samples')){
   await page.keyboard.press('v')
   await page.keyboard.press('p')
   const dest=new URL(before?'早期抽测/改动前立面/':'立面照片/',here)
   await mkdir(dest,{recursive:true})
   const photos=await page.evaluate(()=>{
     const q=window.quanzhou
     return q.streetIds.flatMap(id=>{
       const c=q.getStreet(id)
       if(!c.sourceIds?.length)return []
       const p=q.streetLanding(id),dist=b=>Math.hypot(b.x-p.x,b.z-p.z)
       const areaSamples=c.buildings.filter(b=>b.basis==='inferred'&&b.sourceIds?.length)
       const market=c.buildings.filter(b=>b.kind==='retail-shopfront'&&c.name==='通源街').sort((a,b)=>dist(a)-dist(b)).slice(0,1)
       return [...areaSamples,...market].map(b=>({corridor:id,name:c.name,id:b.id,town:c.town,x:b.x,z:b.z,w:b.w,h:b.h,d:b.d,yaw:b.yaw,entryDistance:dist(b),skipped:q.getStreetRenderStatus(id).skippedItems.some(x=>x.id===b.id)}))
     })
   })
   report.facades=photos
   if(photos.length<7)report.errors.push('样式楼与夜市观察点少于七处')
   for(const sample of photos){
      if(sample.skipped||sample.entryDistance>64){report.errors.push('入口附近未能找到目标楼 '+sample.id);continue}
      await page.evaluate(id=>window.quanzhou.walkStreet(id),sample.corridor)
      await page.waitForTimeout(310)
      await page.keyboard.press('p')
      await page.waitForTimeout(120)
      const initial=await stat()
      if(!initial.photo)throw Error('拍照模式切换失败 '+sample.id)
      const sn=Math.sin(sample.yaw),cs=Math.cos(sample.yaw),f=sample.d/2
      const tx=sample.x+f*sn,tz=sample.z+f*cs
      const distance=Math.max(sample.h*1.28,sample.w*.74,9.9),side=sample.w*.14
      const px=tx+distance*sn+side*cs,pz=tz+distance*cs-side*sn
      sample.move=await drive(px,pz,Math.max(2.1,sample.h*.33))
      await look(tx,tz)
      const from=(await stat()).cam
      const up=Math.atan2(sample.h*.53-from[1],Math.hypot(from[0]-tx,from[2]-tz))
      await turn(0,Math.round((initial.pitch-up)/.0034))
      await page.waitForTimeout(360)
      sample.camera=await stat()
      sample.screen=sample.town+'-'+sample.id+'.png'
      const [file]=await Promise.all([page.waitForEvent('download',{timeout:6000}),page.keyboard.press('Enter')])
      await file.saveAs(fileURLToPath(new URL(sample.screen,dest)))
      if(sample.move.dist>1.25)report.errors.push('镜头未到位 '+sample.id)
      await page.keyboard.press('p')
   }
 }
 report.sameBuild=await sha()===report.sha256
}catch(e){report.errors.push(String(e).slice(0,270))}
finally{
 await browser.close()
 await writeFile(new URL(before?'早期抽测/改动前门面实测.json':'涂门街门面实测.json',here),JSON.stringify(report,null,2)+'\n')
 console.log(JSON.stringify({sha256:report.sha256,sameBuild:report.sameBuild,errors:report.errors,photos:report.facades?.filter(b=>b.screen).length}))
 if(report.errors.length||!report.sameBuild)process.exitCode=1
}
