import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
export const here=new URL('./',import.meta.url),root=new URL('../../',here),file=new URL('../网上泉州·逐街漫游.html',root)
export const read=async name=>JSON.parse((await readFile(new URL(name,here),'utf8')).replace(/^\uFEFF/,''))
export const baseline=await read('基线/验收清单.json')
export const hash=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
export const csv=(rows)=>'\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
export const dev=process.argv.includes('--dev'),label=process.argv.includes('--before')?'原包':dev?'预检':'离线'
export async function run(name,cb,port=5186){
 const out=new URL(label+'/',here);await mkdir(out,{recursive:true})
 const json=async (f,data)=>writeFile(new URL(f+'.json',out),JSON.stringify(data))
 const table=async (f,rows)=>writeFile(new URL(f+'.csv',out),csv(rows))
 const rep={label,sha:dev?null:await hash(),errors:[],requests:[],issues:[],info:{}}
 const check=(ok,what)=>{if(!ok)rep.issues.push(what)}
 const v=dev?await (await import('vite')).createServer({root:fileURLToPath(root),cacheDir:fileURLToPath(new URL('../vite-cache/通行'+port+'/',here)),configFile:false,server:{host:'127.0.0.1',port,strictPort:true,hmr:false},logLevel:'error'}):null
 if(v)await v.listen()
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width:1200,height:750},offline:!dev,reducedMotion:'reduce'})
 p.on('pageerror',e=>rep.errors.push(e.message));p.on('request',r=>{if(!dev&&/^https?:/.test(r.url()))rep.requests.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')rep.errors.push(m.text().slice(0,190))})
 p.setDefaultTimeout(16000)
 const snap=async title=>{await p.waitForTimeout(300); await p.screenshot({path:fileURLToPath(new URL(title+'.jpg',out)),quality:92,timeout:32000})}
 try{
  const start=Date.now()
  await p.goto((v?v.resolvedUrls.local[0]:file.href)+'#west',{timeout:105000})
  await p.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:90000})
  rep.readyMs=Date.now()-start
  await p.keyboard.press('m');await p.locator('#explorer[open]').waitFor()
  const inventory=await p.evaluate(()=>({streets:window.quanzhou.streetIds,pois:window.quanzhou.pois.map(p=>p.id)}))
  check(inventory.streets.length===4979&&baseline.all.every(id=>inventory.streets.includes(id)),'街段编号变化')
  check(baseline.allPoi.every(p=>inventory.pois.includes(p.id)),'专属点编号缺失')
  await cb({p,out,rep,check,snap,table,json})
  if(!dev)check(rep.sha===await hash(),'测试期间换包')
 }catch(e){rep.errors.push(String(e.stack??e).slice(0,820));await snap(name+'错误').catch(()=>{})}
 finally{
  await b.close();if(v)await v.close()
  rep.passed=!(rep.issues.length||rep.errors.length||rep.requests.length)
  if(!rep.passed)process.exitCode=1
  await json(name,rep);console.log(name,rep.sha,rep.info,rep.issues.slice(0,8),rep.errors.slice(0,2),rep.requests.length)
 }
}
