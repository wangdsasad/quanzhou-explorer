import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const target=process.argv[2]||'正式'
const root='验收/全图街区P1.6'
const file='网上泉州·百镇漫游.html'
const bench=target==='道路基线'||target==='原版'
const path=target==='正式'?'../'+file:resolve(root,target,file)
const out=resolve(root,target)
await mkdir(out,{recursive:true})
const report={target,errors:[],shots:[],rounds:[]}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:800},deviceScaleFactor:1})
 page.on('pageerror',e=>{console.error(e.message);report.errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text())){console.log(m.text().slice(0,1300));report.errors.push(m.text().slice(0,1300))}})
 page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
 await page.addInitScript(()=>{
  const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.city=()=>scenes.find(s=>s.userData.buildingStream)
  window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
 })
 const wait=n=>page.evaluate(n=>window.framesFor(n),n)
 const t=Date.now()
 await page.goto(pathToFileURL(path).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:120000})
 report.boot=Date.now()-t
 await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
 await wait(8)
 const stats=()=>page.evaluate(()=>{
  const q=window.quanzhou.state,{neighborhoods,districts}=window.city().userData
  return {cam:q.cam,heading:q.camDirection,walk:!q.god,draw:q.draw,tris:q.tris,hour:q.hour,neighborhoods,districts}
 })
 const visit=async(x,z,h,shift=0)=>{
  assert.ok(await page.evaluate(([x,z,h,shift])=>{
   const q=window.quanzhou
   for(let k=0;k<6&&q.state.hour!==15.5;k++)document.getElementById('time').click()
   return q.terrain.viewSite(x,z,h,shift)
  },[x,z,h,shift]))
  await wait(34)
 }
 const pos=JSON.parse(await readFile('验收/全图街区P1.5/抽查点.json','utf8'))
 const samples=[
  ['丰泽',1133.5,1148.8,3.14459,12.6,48],
  ['锦尚',13415.1957,21729.499,2.35605,12.14,9.3],
  ['康美',-10778.3663,-14101.777,2.30047,9.57,10.2],
  ['金井',569.17,37985.25,5.82031,16.1,48],
  ['东田',-29368.6862,25.4421,1.01091,10.9,10.45],
  ['小岞',41122.3504,-4717.9517,.48671,8.02,9.9],
  ['仑苍',-29859.1761,-11591.1051,.78969,10.82,10.2],
  ['鲤中',997.3,733.4,2.013,12.7,9]
 ]
 for(const code of ['q5-d-4d8af16c8628ccd8','region-lot:2555']){
  const p=pos.find(v=>v.id===code)
  if(p)samples.push([p.town.split('/').at(-1),p.x,p.z,p.a,p.d,p.h])
 }
 const shot=async key=>{
  const state=await stats()
  const sample=await page.evaluate(async()=>{
   const samples=[],tris=[],draw=[]
   let t=performance.now()
   for(let i=0;i<42;i++){
    await new Promise(requestAnimationFrame)
    const now=performance.now(),q=window.quanzhou.state
    samples.push(now-t);t=now;tris.push(q.tris);draw.push(q.draw)
   }
   const rank=(a,f=.5)=>a.sort((a,b)=>a-b)[Math.floor(a.length*f)]
   return {median:rank(samples),p95:rank(samples,.95),max:Math.max(...samples),over33:samples.filter(x=>x>33.33).length,tris:rank(tris),draw:rank(draw)}
  })
  report.shots.push({key,...state,sample})
  console.log(key,state.neighborhoods?.byType.join(','),sample.draw,sample.tris,sample.p95.toFixed(1))
  await page.screenshot({path:resolve(out,key+'.jpg'),quality:91})
  await writeFile(resolve(out,'机位.json'),JSON.stringify(report,null,1))
 }
 const courts=[
  ['康美-后巷',-10760.6,-14085.9,2.30,10,8.35,3.15,2.7],
  ['康美-车棚',-10742.3,-14118,2.30,-4,7.35,2.27,1.25],
  ['康美-菜园',-10834.1,-14136.7,-.83,5,7.6,3.12,.92],
  ['锦尚-装卸',13431.4,21745.7,2.36,6.2,8,2.45,1.43],
  ['丰泽-院内',1079,1139.6,-2.76,-5,10,3.3,1.2],
  ['金井-车棚',505.9,37984.9,-.33,-3,6.1,2.18,1.28],
  ['鲤中-院路',994.4,752.9,2.01,4,9,2.75,1.1],
  ['丰泽-棋桌',1144.3,1228,-1.2686,-2,6.55,2.41,1.13],
  ['金井-树荫',540.1,37972.7,-.3319,1.8,7.45,2.57,1.4],
  ['康美-街坊',-10760.6,-14085.9,2.30,-24,21,18,2]
 ]
 for(const [name,x,z,a,u,v,h,aim] of courts){
  const c=Math.cos(a),s=Math.sin(a),px=x+c*u-s*v,pz=z+s*u+c*v
  await visit(px-1,pz-1,h,1)
  const delta=-Math.PI*.75-Math.atan2(x-px,z-pz)
  const dx=Math.atan2(Math.sin(delta),Math.cos(delta))/.0041
  const dy=(Math.atan2(1-h,Math.SQRT2)-Math.atan2(aim-h,Math.hypot(u,v)))/.0034
  await page.mouse.move(640-dx/2,400-dy/2);await page.mouse.down();await page.mouse.move(640+dx/2,400+dy/2);await page.mouse.up()
  await wait(24)
  await shot(name)
 }
 if(!process.argv.includes('--courts'))for(const [name,x,z,a,d,h] of samples){
  await visit(x+Math.sin(a)*(d/2+9),z-Math.cos(a)*(d/2+9),h>34?46:35,h>34?0:14)
  await shot(name+'-俯视')
  if(process.argv.includes('--air'))continue
  const c=Math.cos(a),s=Math.sin(a),u=h>30?16:11,v=d/2+(h>30?9:5.1)
  const px=x+c*u-s*v,pz=z+s*u+c*v
  await visit(px,pz,12)
  await page.keyboard.press('Enter');await wait(9)
  const dx=await page.evaluate(yaw=>{
   const a=window.quanzhou.state.yaw-yaw
   return Math.round(Math.atan2(Math.sin(a),Math.cos(a))/.0041)
  },Math.atan2(x-s*d/2-px,z+c*d/2-pz))
  await page.mouse.move(640-dx/2,383);await page.mouse.down();await page.mouse.move(640+dx/2,345-Math.min(55,h*2));await page.mouse.up()
  await wait(43)
  await shot(name+'-步行')
  if(!bench&&name==='丰泽'){
   const before=await stats()
   for(const option of ['infill','garden','fixtures','surface']){
    await page.evaluate(k=>document.querySelector('[data-layer="'+k+'"]').click(),option);await wait(20)
    const off=await stats()
    assert.equal(off.neighborhoods.options[option],false)
    if(option!=='surface')for(const n of ({infill:[1,2],garden:[4,6,11],fixtures:[3,5,7]})[option])assert.equal(off.neighborhoods.byType[n],0)
    await page.evaluate(k=>document.querySelector('[data-layer="'+k+'"]').click(),option);await wait(24)
    const on=await stats()
    report.rounds.push({option,off:off.neighborhoods.byType,on:on.neighborhoods.byType})
    assert.deepEqual(on.neighborhoods.byType,before.neighborhoods.byType)
   }
  }
 }
 assert.deepEqual(report.errors,[])
 if(!bench)assert.ok(report.shots.some(q=>q.neighborhoods.byType[1]>0))
 if(!process.argv.includes('--air'))assert.ok(report.shots.filter(r=>r.key.endsWith('步行')).every(s=>s.walk))
}finally{
 await writeFile(resolve(out,'机位.json'),JSON.stringify(report,null,1))
 await browser.close()
}
