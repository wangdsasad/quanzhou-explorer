import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {mkdir,writeFile,readFile,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
export const opt=(arg)=>process.argv.includes('--'+arg)
export const param=(arg)=>process.argv.find(x=>x.startsWith('--'+arg+'='))?.split('=').slice(1).join('=')
export const dev=opt('dev'),old=opt('old'),label=opt('baseline')?'首测':old?'旧版':opt('sample')?'候选':dev?'预检':'离线'
export const home=new URL('./',import.meta.url),root=new URL('../../',home),dir=new URL(label+'/',home),file=opt('baseline')?new URL('基线/网上泉州·百镇漫游.html',home):opt('fix')?new URL('../../tests/integration/footage-fix/网上泉州·百镇漫游.html',home):opt('release')?new URL('../../tests/integration/footage-release/网上泉州·百镇漫游.html',home):opt('sample')?new URL('../../tests/integration/footage-candidate/网上泉州·百镇漫游.html',home):new URL('../../../网上泉州·'+(old?'逐街漫游':'百镇漫游')+'.html',home)
export const read=async name=>JSON.parse((await readFile(new URL(name,home),'utf8')).replace(/^\uFEFF/,''))
export const save=async(name,value,where=dir)=>{await writeFile(new URL(name+'.json',where),JSON.stringify(value))}
export const digest=async f=>createHash('sha256').update(await readFile(f)).digest('hex')
export const table=async(name,rows)=>writeFile(new URL(name+'.csv',dir),'\ufeff'+rows.map(r=>r.map(s=>'"'+String(s??'').replaceAll('"','""').replace(/[\r\n]/g,' ')+'"').join(',')).join('\r\n'))
export const next=async(p,n=4)=>p.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(r=>requestAnimationFrame(r))},n)
export async function browser(name,port,cb){
 await mkdir(dir,{recursive:true})
 const rep={name,label,file:fileURLToPath(file),sha:dev?null:await digest(file),bytes:dev?null:(await stat(file)).size,errors:[],network:[],issues:[],info:{}}
 const check=(ok,msg)=>{if(!ok)rep.issues.push(msg)}
 const server=dev?await (await import('vite')).createServer({root:fileURLToPath(root),cacheDir:fileURLToPath(new URL('../../node_modules/.vite-qa-'+port,home)),configFile:false,server:{host:'127.0.0.1',port,strictPort:true,hmr:false},logLevel:'error',resolve:{dedupe:['three']}}):null
 if(server)await server.listen()
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width:1280,height:800},offline:!dev,reducedMotion:'reduce'})
 if(opt('flight'))await p.addInitScript(()=>{
   // Test-time clock for keyboard pulses. The game still moves the camera and streams on every animation frame.
   const raf=requestAnimationFrame.bind(window)
   let last=-1,t,dt
   window.__clockStep=duration=>{dt=duration}
   window.requestAnimationFrame=cb=>raf(now=>{
    if(last!==now){t=t===undefined||dt===undefined?now:t+dt;last=now}
    cb(t)
   })
 })
 p.on('pageerror',e=>rep.errors.push(e.message.slice(0,360)))
 p.on('console',m=>{if(m.type()==='error')rep.errors.push(m.text().slice(0,250))})
 p.on('request',r=>{if(!dev&&/^https?:/.test(r.url()))rep.network.push(r.url())})
 p.setDefaultTimeout(25000)
 const snap=async title=>{await p.waitForTimeout(230);await p.screenshot({path:fileURLToPath(new URL(title+'.jpg',dir)),quality:90,timeout:35000})}
 const open=async()=>{if(!await p.locator('#explorer[open]').count())await p.keyboard.press('m');await p.locator('#explorer[open]').waitFor()}
 try{
  const start=Date.now()
  await p.goto((dev?server.resolvedUrls.local[0]:file.href)+(param('hash')||'#west'),{timeout:150000})
  await p.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:120000})
  rep.startMs=Date.now()-start
  await open()
  rep.snapshot=await p.evaluate(()=>{const q=window.quanzhou,m=window.quanzhouMap;return {streetCount:q.streetIds.length,poiCount:q.pois.length,links:q.buildingLinks?.length,bounds:q.state.worldBounds,map:m?.summary?.()}})
  check(rep.snapshot.streetCount>=4979,'缺少旧路')
  check(rep.snapshot.poiCount>=135,'缺少旧地标')
  check(rep.snapshot.links>=554,'缺少原楼前接线')
  await cb({p,rep,check,snap,open})
  if(!dev)check(rep.sha===await digest(file),'执行期间换包')
 }catch(e){rep.errors.push(String(e?.stack??e).slice(0,860));await snap(name+'异常').catch(()=>{})}
 finally{
  await b.close();if(server)await server.close()
  rep.passed=!(rep.errors.length||rep.network.length||rep.issues.length)
  if(!rep.passed)process.exitCode=1
  await save(name,rep)
  console.log(name,rep.passed,rep.startMs,rep.snapshot?.streetCount,rep.info,rep.issues.slice(0,6),rep.errors.slice(0,2),rep.network.length)
 }
}
