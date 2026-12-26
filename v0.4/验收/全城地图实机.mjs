const kind='全城地图'
import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const file=new URL('../../网上泉州·逐街漫游.html',import.meta.url),out=new URL('./巡检/',import.meta.url)
await mkdir(out,{recursive:true})
const dev=process.argv.includes('--dev'),phase=dev?'预检':'修后'
const sha=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const server=dev?await (await import('vite')).createServer({root:fileURLToPath(new URL('../',import.meta.url)),cacheDir:fileURLToPath(new URL('./vite-cache/'+kind+'/',import.meta.url)),configFile:false,server:{host:'127.0.0.1',port:5185,hmr:false},logLevel:'error'}):null
if(server)await server.listen()
const url=dev?server.resolvedUrls.local[0]:file.href
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1300,height:790},offline:!dev,reducedMotion:'reduce'})
p.setDefaultTimeout(11000)
const report={sha:dev?null:await sha(),checks:0,errors:[],issues:[],requests:[]}
p.on('pageerror',e=>report.errors.push(e.message))
p.on('request',r=>{if(!dev&&/^https?:/.test(r.url()))report.requests.push(r.url())})
const check=(condition,why)=>{report.checks++;if(!condition)report.issues.push(why)}
const loc=x=>p.locator(x),press=k=>p.keyboard.press(k),act=k=>loc('#explorer [data-action="'+k+'"]:visible').first()
async function snap(name){
 await p.waitForTimeout(300)
 await p.screenshot({path:fileURLToPath(new URL(phase+'-'+name+'.jpg',out)),quality:93})
}
async function open(){
 await press('m');await loc('#explorer[open]').waitFor({state:'visible'})
}
async function pick(name){
 await loc('#explorer input').fill(name)
 await loc('#explorer [data-row]').first().click()
 await loc('#explorer .ex-card').waitFor({state:'visible'})
}
const state=()=>p.evaluate(()=>{const {god,cam,explorer,x,z,air,cycling,navOk,navDistance,waypoint,levels,street}=window.quanzhou.state;return {god,cam,explorer,x,z,air,cycling,navOk,navDistance,waypoint,levels,street}})
try{
 await p.goto(url+'#west',{timeout:95000})
 await p.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:70000})
 await open()

 const canvas=loc('#explorerMap')
 const readCount=async()=>Number((await loc('#explorer .ex-heading small').innerText()).replace(/[^0-9]/g,''))
 const {total,streets}=await p.evaluate(()=>({total:window.quanzhou.pois.length,streets:window.quanzhou.streetIds.length}))
 report.summary={total,streets}
 check(await readCount()===total+streets,'地图总点位')
 await snap('钟楼地图')
 const scale=()=>loc('#explorer .ex-scale span').innerText()
 const beforeScale=await scale()
 await act('fit').click();await snap('全域地图')
 check(await scale()!==beforeScale,'全域缩放')
 await act('locate').click()
 await loc('#explorer [data-group="立面"]').click()
 check(await readCount()>=12,'专属立面分类')
 await pick('锡兰世家');await snap('锡兰定位')
 check((await loc('.ex-title strong').innerText()).includes('锡兰'),'门面位置')
 await loc('#explorer [data-group="全部"]').click()
 await pick('泉州博物馆');await act('route').click()
 const route=await state()
 check(route.navOk&&route.waypoint?.name==='泉州博物馆'&&route.navDistance>2400,'钟楼到泉博导航')
 report.route=route;await snap('泉博路线')
 await press('Escape');await p.waitForTimeout(500)
 check((await state()).navOk&&await loc('#radar').isVisible(),'小地图路线联动')
 await snap('导航小地图')
 await open();await act('clear').click()
 check(!(await state()).waypoint,'清除路线')
 await pick('泉州博物馆');await act('god').click()
 await loc('#godFlight').waitFor({state:'visible'})
 await snap('地图飞抵泉博')
 const fly=await state();report.fly=fly
 check(fly.levels[1]===0&&fly.god&&Math.hypot(fly.cam[0]+518.748,fly.cam[2]+2639.904)<155,'地图飞抵泉博')
 await open();await pick('福林村红砖洋楼');await act('god').click()
 await p.waitForTimeout(400)
 const south=await state()
 check(south.god&&Math.hypot(south.cam[0]-839.77,south.cam[2]-24821.55)<160,'跨区飞抵晋江')
 await snap('地图飞抵晋江')
 await open();await pick('锡兰世家');await act('walk').click();await p.waitForTimeout(570)
 const onFoot=await state();report.walk=onFoot
 check(!onFoot.god&&!onFoot.air&&Math.hypot(onFoot.x-115.16,onFoot.z-1146.38)<15,'切换步行入口')
 await snap('地图步行到锡兰')
 await open();await act('locate').click();await p.waitForTimeout(300)
 await canvas.click({button:'right',position:{x:810,y:440}})
 check((await state()).waypoint?.id?.startsWith('pin:'),'右键路标')
 await act('clear').click()
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300)
 if(!await loc('#explorer input').isVisible()&&await act('back').isVisible())await act('back').click()
 await loc('#explorer input').click()
 await pick('泉州博物馆');await snap('手机地图')
 const fits=await p.evaluate(()=>Array.from(document.querySelectorAll('#explorer .ex-card [data-action]')).map(el=>{
  const b=el.getBoundingClientRect();return {action:el.dataset.action,ok:!!b.width&&b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}
 }))
 report.fits=fits;check(fits.length>=4&&fits.every(a=>a.ok),'手机地图选点按钮可用性')
 await act('fly').click();await p.waitForTimeout(600)
 const aero=await state();check(aero.air&&!aero.god&&aero.levels[1]===0,'手机航拍')
 await press('m');await loc('#explorer[open]').waitFor()
 check((await state()).explorer,'航拍打开地图')
 if(!dev)check(report.sha===await sha(),'文件中途变化')
}catch(e){report.errors.push(String(e).slice(0,620));await snap(kind+'异常').catch(()=>{})}
finally{
 await b.close();if(server)await server.close()
 if(report.errors.length||report.issues.length||report.requests.length)process.exitCode=1
 await writeFile(new URL(phase+'-'+kind+'.json',out),JSON.stringify(report,null,2))
 console.log({checks:report.checks,summary:report.summary,issues:report.issues,errors:report.errors})
}
