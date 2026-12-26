const kind='专属点导航'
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

 const all=await p.evaluate(()=>window.quanzhou.pois.map(({id,name,kind})=>({id,name,kind})))
 report.entries=[]
 for(const entry of all){
  const result=await p.evaluate(({id,name})=>{
   const q=window.quanzhou,dialog=document.querySelector('#explorer'),input=dialog.querySelector('input')
   input.value=id;input.dispatchEvent(new Event('input',{bubbles:true}))
   const button=Array.from(dialog.querySelectorAll('[data-row]')).find(b=>b.title===name)
   if(!button)return {err:'未找到搜索结果'}
   button.click()
   const route=dialog.querySelector('.ex-card [data-action="route"]')
   if(!route)return {err:'缺目的地操作'}
   const t=performance.now();route.click();const ms=Math.round(performance.now()-t)
   const {x,z,waypoint,navOk,path,navDistance,live}=q.state
   if(waypoint?.id!==id)return {err:'选点不符',actual:waypoint?.id}
   const {door}=waypoint
   const offset=Math.hypot(door[0]-q.pois.find(p=>p.id===id).door[0],door[1]-q.pois.find(p=>p.id===id).door[1])
   let meters=0,largestStep=0,previous=null,missing=0,collisions=0,probes=0,walkFailures=0,firstHit=null
   for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[u,v]=path[i],length=Math.hypot(u-a,v-b),steps=Math.ceil(length/.4)
    meters+=length
    for(let j=0;j<steps;j++){
     let t=j/steps,px=a+(u-a)*t,pz=b+(v-b)*t,r=q.probePoint(px,pz)
     if(!q.isWalkable(px,pz)||(previous!==null&&Number.isFinite(r.floor)&&Math.abs(r.floor-previous)>.54)){
      walkFailures++;firstHit??=[px,pz]
     }
     probes++
     if(r.blocked)collisions++
     if(!Number.isFinite(r.floor))missing++
     if(previous!==null&&Number.isFinite(r.floor))largestStep=Math.max(largestStep,Math.abs(r.floor-previous))
     previous=r.floor
    }
   }
   let delta=navOk&&path.length?Math.max(Math.hypot(path[0][0]-x,path[0][1]-z),Math.hypot(path.at(-1)[0]-door[0],path.at(-1)[1]-door[1])):null
   return {ms,navOk,reason:live?.route?.reason,vertices:path.length,meters:Math.round(meters),lengthError:Math.abs(navDistance-meters),delta,offset,probes,missing,collisions,largestStep,walkFailures,firstHit}
  },entry)
  report.entries.push({...entry,...result})
  check(!result.err,entry.name+' '+result.err)
  check(!result.walkFailures,entry.name+' 存在步行受阻 '+result.firstHit)
  check(result.navOk?result.delta!==null&&result.delta<.5&&result.lengthError<.1&&result.missing===0:result.vertices===0,entry.name+' 路线或状态不符')
  if(report.entries.length%20===0)console.log(report.entries.length)
 }
 const rows=report.entries,notFound=rows.filter(r=>!r.navOk)
 const sum=k=>rows.reduce((n,r)=>n+(r[k]??0),0)
 report.summary={total:rows.length,found:rows.length-notFound.length,failed:notFound.map(r=>r.name),ms:sum('ms'),maxMs:Math.max(...rows.map(r=>r.ms||0)),probes:sum('probes'),missing:sum('missing'),wideBufferHits:sum('collisions'),walkFailures:sum('walkFailures'),adjusted:rows.filter(r=>r.offset>.01).length}
 const csv=['建筑','编号','规划结果','距离米','耗时毫秒','入口微调米','沿线无地面点','步行受阻点','半径0.65米宽裕量碰撞点','提示'].join(',').split('\n')
 for(const r of rows)csv.push([r.name,r.id,r.navOk?'有路线':'未找到',r.meters,r.ms,r.offset?.toFixed(2),r.missing,r.walkFailures,r.collisions,r.reason??r.err??''].map(s=>String(s??'').replaceAll(',','，')).join(','))
 await writeFile(new URL(phase+'-从钟楼导航.csv',out),'\ufeff'+csv.join('\r\n'))
 if(!dev)check(report.sha===await sha(),'文件中途变化')
}catch(e){report.errors.push(String(e).slice(0,620));await snap(kind+'异常').catch(()=>{})}
finally{
 await b.close();if(server)await server.close()
 if(report.errors.length||report.issues.length||report.requests.length)process.exitCode=1
 await writeFile(new URL(phase+'-'+kind+'.json',out),JSON.stringify(report,null,2))
 console.log({checks:report.checks,summary:report.summary,issues:report.issues,errors:report.errors})
}
