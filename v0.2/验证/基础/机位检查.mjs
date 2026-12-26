import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const out=name=>fileURLToPath(new URL(name,import.meta.url))
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:810},offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 p.on('request',req=>{if(req.url().startsWith('http'))errors.push(req.url())})
 await p.goto(new URL('基础预览.html',import.meta.url).href)
 await p.waitForSelector('#loading',{state:'detached',timeout:25000})
 const key=k=>p.keyboard.press(k)
 const shot=async (name,ms=360)=>{
  await p.waitForTimeout(ms)
  const s=await p.evaluate(()=>quanzhou.state)
  console.log(name,s.x,s.z,s.cam,s.pitch,s.draw,s.tris)
  await p.screenshot({path:out(name+'.jpg'),quality:96})
  return s
 }
 const spawn=i=>p.evaluate(i=>quanzhou.spawn(i),i)
 const results=[]
 async function measure(name){
  const state=await shot(name,820)
  const {back,cam:[,h],pitch,ride}=state
  const sy=(height,z=0)=>50-50*Math.sqrt(3)*Math.tan(Math.atan2(height-h,back+z)-pitch)
  const head=sy(ride?1.726:1.777,ride?-.075:0),foot=sy(.014,ride?-.566:0)
  results.push({name,back,height:h,pitch:pitch*180/Math.PI,head,foot,size:foot-head})
 }
 await measure('01-钟楼步行')
 await key('e');await measure('02-钟楼骑行')
 await spawn(1);await measure('03-西街步行')
 await key('e');await measure('04-西街骑行')
 await key('v')
 await p.mouse.move(805,340);await p.mouse.down();await p.mouse.move(422,317,{steps:8});await p.mouse.up()
 await p.mouse.wheel(0,-1350)
 await shot('05-骑姿检查',590)
 await key('v')
 await spawn(2);await shot('06-小西埕')
 await spawn(3);await shot('07-开元寺')
 await spawn(4);await shot('08-东塔')
 await spawn(5);await shot('09-西塔')
 await spawn(1);await key('m');await shot('10-古城地图');await key('Escape')
 await key('h');await shot('11-漫游指南');await key('Escape')
 await p.setViewportSize({width:1920,height:810})
 await measure('12-宽屏西街')
 await key('e');await measure('13-宽屏骑行')
 console.table(results)
 await writeFile(out('机位实测.json'),JSON.stringify(results,null,2))
 assert.deepEqual(errors,[])
 for(const r of results.slice(2)){
  const ride=r.name.includes('骑行')
  assert.ok(r.size>=(ride?16:18)&&r.size<=(ride?18:20))
  if(!ride)assert.ok(Math.abs(r.foot-63)<1)
 }
}finally{await b.close()}