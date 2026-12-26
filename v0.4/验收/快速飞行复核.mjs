import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const file=new URL('../../网上泉州·逐街漫游.html',import.meta.url),out=new URL('./巡检/',import.meta.url)
await mkdir(out,{recursive:true})
const dev=process.argv.includes('--dev'),phase=dev?'预检':'修后'
const sha=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const server=dev?await (await import('vite')).createServer({root:fileURLToPath(new URL('../',import.meta.url)),cacheDir:fileURLToPath(new URL('./vite-cache/flight/',import.meta.url)),configFile:false,server:{host:'127.0.0.1',port:5184,hmr:false},logLevel:'error'}):null
if(server)await server.listen()
const url=dev?server.resolvedUrls.local[0]:file.href
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1280,height:770},offline:!dev,reducedMotion:'reduce'})
p.setDefaultTimeout(13500)
const report={sha:dev?null:await sha(),checks:0,errors:[],issues:[],shots:[],requests:[]}
p.on('pageerror',e=>report.errors.push(e.message))
p.on('request',r=>{if(!dev&&/^https?:/.test(r.url()))report.requests.push(r.url())})
const check=(condition,why)=>{report.checks++;if(!condition)report.issues.push(why)}
const loc=x=>p.locator(x),press=k=>p.keyboard.press(k)
const state=async()=>p.evaluate(async()=>{
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 const {god,explorer,cam,x,z,ride,cycling,air,visible,levels,tris}=window.quanzhou.state
 return {god,explorer,cam,x,z,ride,cycling,air,visible,levels,tris}
})
async function snap(name){
 const s=await state();report.shots.push({name,...s})
 await p.screenshot({path:fileURLToPath(new URL(phase+'-'+name+'.jpg',out)),quality:92})
}
async function hold(keys,n){
 for(const k of keys)await p.keyboard.down(k)
 await p.evaluate(async count=>{for(let j=0;j<count;j++)await new Promise(r=>requestAnimationFrame(r))},n)
 for(const k of [...keys].reverse())await p.keyboard.up(k)
 return state()
}
function diff(a,b){return Math.hypot(...a.cam.map((x,i)=>x-b.cam[i]))}
try{
 await p.goto(url+'#ride',{timeout:90000})
 await p.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:80000})
 const start=await state()
 check(start.cycling&&start.ride,'骑行开局')
 await press('v');await loc('#godFlight').waitFor({state:'visible'})
 const origin=await state()
 check(origin.god&&origin.cam[1]>20&&!origin.air,'V 未进入俯瞰')
 await snap('上帝飞行')
 const higher=await hold(['e'],4),lower=await hold(['q'],3)
 check(higher.cam[1]>origin.cam[1]&&lower.cam[1]<higher.cam[1],'升降')
 await p.mouse.move(570,310);await p.mouse.down();await p.mouse.move(740,305,{steps:3});await p.mouse.up()
 const former=await loc('#godFlight .gf-setting').innerText()
 await p.mouse.wheel(0,-120);await p.waitForTimeout(110)
 check(former!==await loc('#godFlight .gf-setting').innerText(),'滚轮调速')
 await loc('#godFlight [data-rate="480"]').click()
 const slow=await hold(['Space','w'],5)
 const fast=await hold(['Shift','w'],5)
 report.slow=diff(lower,slow);report.fast=diff(slow,fast)
 check(report.slow>0&&report.slow<10&&report.fast>report.slow*10,'精检或快速飞行速度异常')
 await p.waitForTimeout(240);check(diff(await state(),fast)<.001,'悬停漂移')
 await press('m');await p.waitForFunction(()=>window.quanzhou.state.explorer)
 await snap('飞行中开图')
 await hold(['w'],3);check(diff(fast,await state())<.001,'地图开启时仍在移动')
 await press('Escape');await p.waitForTimeout(200)
 const back=await state();check(back.god&&!back.explorer,'从地图回飞行')
 await press('v')
 const ended=await state()
 check(!ended.god&&ended.ride&&ended.cycling&&Math.hypot(ended.x-start.x,ended.z-start.z)<.01,'未恢复骑行人物位置')
 await p.evaluate(()=>window.quanzhou.flyTo(1));await state()
 await press('v');const above=await state()
 check(above.god&&above.levels[1]===0,'从泉博航拍进入自由飞行')
 await snap('泉博自由飞行')
 await press('Escape');await state()
 await p.evaluate(()=>window.quanzhou.spawn(0));await state()
 await press('v');await state();await press('Enter')
 const ground=await state()
 report.land=ground
 const hit=await p.evaluate(([x,z])=>window.quanzhou.probePoint(x,z),[ground.x,ground.z])
 check(!ground.god&&!ground.air&&Number.isFinite(hit.floor)&&!hit.blocked,'降落点不可用')
 await snap('安全降落')
 const pois=await p.evaluate(()=>window.quanzhou.pois?.map(o=>({id:o.id,name:o.name,kind:o.kind,door:o.door,x:o.x,z:o.z,hit:window.quanzhou.probePoint(...o.door)}))??[])
 const groups=['fz','lc','jn','js']
 const places=(await Promise.all(groups.map(async g=>JSON.parse(await readFile(new URL('../expansion/'+g+'/places.json',import.meta.url),'utf8'))))).flat()
 const ids=new Set(pois.map(o=>o.id)),missing=places.filter(v=>!ids.has(v.id)).map(v=>v.id)
 const counts=Object.fromEntries(['old','place','site','facade','street'].map(k=>[k,pois.filter(o=>o.kind===k).length]))
 const unsafe=pois.filter(o=>!Number.isFinite(o.hit.floor)||o.hit.blocked)
 report.poi={total:pois.length,counts,missing,unsafe}
 await writeFile(new URL(phase+'-专属点位.json',out),JSON.stringify(pois,null,2))
 check(ids.size===pois.length&&pois.every(o=>o.id&&o.name&&[o.x,o.z,...o.door].every(Number.isFinite)),'目录重复或坐标无效')
 check(!missing.length&&counts.site===4&&counts.facade>=12&&counts.old>=6,'漏标专属建筑')
 check(!unsafe.length,'专属地点入口阻挡 '+unsafe.map(o=>o.name).join('、'))
 if(!dev)check(report.sha===await sha(),'文件中途变化')
}catch(e){report.errors.push(String(e).slice(0,500));await p.screenshot({path:fileURLToPath(new URL(phase+'-飞行异常.jpg',out))}).catch(()=>{})}
finally{
 await b.close();if(server)await server.close()
 if(report.errors.length||report.issues.length||report.requests.length)process.exitCode=1
 await writeFile(new URL(phase+'-飞行检查.json',out),JSON.stringify(report,null,2))
 console.log({checks:report.checks,fast:report.fast,slow:report.slow,counts:report.poi?.counts,issues:report.issues,errors:report.errors})
}
