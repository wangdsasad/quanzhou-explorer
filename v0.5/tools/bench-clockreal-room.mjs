// Run from v0.5. Local loopback only. The release server script and the two
// HTML files are copied unchanged to a new, private directory for each run.
import {chromium} from 'playwright'
import {fork} from 'node:child_process'
import {mkdtemp,mkdir,copyFile,rm,writeFile,readFile,stat} from 'node:fs/promises'
import {join,resolve,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {gzipSync} from 'node:zlib'
import {get,request,Agent} from 'node:http'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.QZ_PERF||'tests/clockreal/perf')
await mkdir(out,{recursive:true})
const city='网上泉州·百镇漫游.html',trial='网上泉州·东西街100米写实版.html'
const root=await mkdtemp(join(tmpdir(),'qz-local-relay-'))
const path=join(root,'v0.5','tools','duel-room.mjs'),telemetry=join(root,'usage.mjs')
await mkdir(dirname(path),{recursive:true})
await copyFile('tools/duel-room.mjs',path)
await writeFile(telemetry,`process.on('message',()=>process.send({at:performance.now(),cpu:process.cpuUsage(),mem:process.memoryUsage()}))\n`)
const agent=new Agent({keepAlive:true,maxSockets:42})
const delta=(a,b)=>({
 ms:b.at-a.at,cpuMs:(b.cpu.user-a.cpu.user+b.cpu.system-a.cpu.system)/1000,
 pctOfCore:(b.cpu.user-a.cpu.user+b.cpu.system-a.cpu.system)/(10*(b.at-a.at)),
 rssStart:a.mem.rss,rssEnd:b.mem.rss
})
function consume(url){
 return new Promise((resolve,reject)=>{
  get(url,{agent},res=>{
   let n=0
   res.on('data',c=>n+=c.length)
   res.on('end',()=>resolve({status:res.statusCode,bytes:n}))
   res.on('error',reject)
  }).on('error',reject)
 })
}
function send(url,data){
 return new Promise((resolve,reject)=>{
  const req=request(url+'send',{agent,method:'POST',headers:{'Content-Type':'application/json','Content-Length':data.length}},res=>{
   res.resume()
   res.on('end',()=>resolve(res.statusCode))
  })
  req.on('error',reject);req.end(data)
 })
}
function listen(url){
 return new Promise((resolve,reject)=>{
  get(url+'events',{agent},res=>{
   if(res.statusCode!==200){reject(Error('Subscriber failed '+res.statusCode));res.resume();return}
   const sub={n:0,bytes:0,pings:0,frame:[],close:()=>res.destroy()}
   let carry=''
   res.setEncoding('utf8')
   res.on('data',s=>{
    const parts=(carry+s).split('\n\n')
    carry=parts.pop()
    for(const part of parts){
     if(part===': ping')sub.pings++
     if(!part.startsWith('data: '))continue
     const n=Buffer.byteLength(part)+2
     sub.n++;sub.bytes+=n
     if(sub.frame.length<5)sub.frame.push(n)
    }
   })
   resolve(sub)
  }).on('error',reject)
 })
}
const stats={}
const repeat=process.argv.includes('--repeat')
let captured
async function run(file,tag){
 const src=resolve('..',file)
 await copyFile(src,join(root,city))
 const app={file,bytes:(await stat(src)).size,gzip:repeat?undefined:gzipSync(await readFile(src)).length}
 const server=fork(path,['--city','--host','127.0.0.1'],{execArgv:['--import',pathToFileURL(telemetry).href],windowsHide:true,stdio:['ignore','pipe','inherit','ipc']})
 const snap=async()=>{const msg=once(server,'message');server.send('sample');return (await msg)[0]}
 const subs=[]
 let browser
 try{
  let url
  for await(const line of createInterface({input:server.stdout})){
   url=line.match(/http:\/\/127\.0\.0\.1:\d+\/duel-room\/\w+\//)?.[0]
   if(url)break
  }
  assert(url)
  const started=await snap()
  for(let n=0;n<3;n++){
   const r=await consume(url)
   assert.equal(r.status,200);assert.equal(r.bytes,app.bytes)
  }
  app.serve3={...delta(started,await snap()),bytes:3*app.bytes}
  console.log(tag,'server GET',app.serve3)
  if(repeat&&captured){
   subs.push(await listen(url))
  }else{
  browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist']})
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const posts=[],errors=[],other=[]
  let sse=0
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',r=>{
   if(!/^https?:/.test(r.url()))return
   if(r.url()===url+'send')posts.push({t:performance.now(),body:r.postData()})
   else if(r.url()===url+'events')sse++
   else if(r.url().split('#')[0]!==url)other.push(new URL(r.url()).pathname)
  })
  const res=await page.goto(url+'#clock',{waitUntil:'domcontentloaded',timeout:120000})
  assert.equal(+res.headers()['content-length'],app.bytes);assert.equal(res.status(),200)
  app.cache=res.headers()['cache-control'];app.encoding=res.headers()['content-encoding']||'identity'
  await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:70000})
  const observer=await listen(url);subs.push(observer)
  const t0=performance.now()
  for(const key of ['n','n','b','Backquote','Backquote']){await page.keyboard.press(key);await wait(1000)}
  app.idle={ms:performance.now()-t0,posts:posts.length,other,streams:sse,pings:observer.pings}
  assert.equal(posts.length,0);assert.equal(sse,1);assert.deepEqual(other,[])
  await page.evaluate(()=>document.getElementById('duelOpen').click())
  for(let i=0;i<180&&posts.length<5;i++)await wait(70)
  await wait(130)
  const samples=posts.slice(0,5)
  captured=samples[0].body
  assert.equal(samples.length,5);assert.equal(observer.frame.length,5)
  assert.ok(samples.every(p=>JSON.parse(p.body).kind==='offer'))
  app.still={postBytes:samples.map(p=>Buffer.byteLength(p.body)),frameBytes:observer.frame.slice(),elapsedMs:samples[4].t-samples[0].t}
  const first=posts.length,walkStart=await page.evaluate(()=>window.quanzhou.state.x)
  await page.keyboard.down('w')
  const walk=performance.now()
  await wait(4000);await page.keyboard.up('w')
  const walked=performance.now()-walk
  const list=posts.slice(first)
  app.moving={ms:walked,moved:Math.abs(walkStart-await page.evaluate(()=>window.quanzhou.state.x)),posts:list.length,
    postBytes:list.reduce((a,p)=>a+Buffer.byteLength(p.body),0),kinds:[...new Set(list.map(p=>JSON.parse(p.body).kind))]}
  assert.deepEqual(errors,[])
  console.log(tag,app.idle,app.still,app.moving)
  await browser.close();browser=undefined;await wait(350)
  }
  // Replay one measured invitation per second per virtual sender at 24 SSE streams.
  // The browser is closed. Exact fan-out and event bytes, no graphics work.
  for(let i=1;i<24;i++)subs.push(await listen(url))
  await wait(250)
  const frames=Array.from({length:24},(_,i)=>{
   const packet=JSON.parse(captured)
   if(typeof packet.from==='string')packet.from=String(i+1).padStart(packet.from.length,'0')
   return Buffer.from(JSON.stringify(packet))
  })
  const single=frames[0].length
  assert.ok(frames.every(f=>f.length===single))
  const t1=await snap()
  await wait(3000)
  const t2=await snap()
  app.idle24=delta(t1,t2)
  for(const sub of subs){sub.n=0;sub.bytes=0;sub.pings=0}
  const n=288,at=performance.now()
  for(let i=0;i<n;i++){
   const next=at+i*1000/24
   if(next>performance.now())await wait(next-performance.now())
   assert.equal(await send(url,frames[i%24]),204)
  }
  await wait(Math.max(40,at+12000-performance.now()))
  const t3=await snap()
  assert.ok(subs.every(s=>s.n===n&&s.bytes===n*(single+8)),'Incomplete event stream')
  app.relay={...delta(t2,t3),listeners:subs.length,posts:n,postBytes:n*single,
   events:subs.reduce((n,s)=>n+s.n,0),dataBytes:subs.reduce((n,s)=>n+s.bytes,0),pings:subs.reduce((n,s)=>n+s.pings,0)}
  console.log(tag,'24 streams',app.relay)
  stats[tag]=app
  await writeFile(join(out,repeat?'relay-repeat.json':'room.json'),JSON.stringify(stats,null,2)+'\n')
 }finally{
  if(browser)await browser.close()
  for(const s of subs)s.close()
  if(server.exitCode===null){const stopped=once(server,'exit');server.kill();await stopped}
 }
}
try{
 if(repeat){
  // All six repetitions use exactly the same captured offer and 24 receivers.
  // Start a fresh server each time and alternate which build goes first.
  for(const key of ['base1','real1','real2','base2','base3','real3']){
   await run(key.startsWith('base')?city:trial,key)
  }
 }else{
  await run(city,'base')
  await run(trial,'real')
 }
}finally{
 agent.destroy()
 if(dirname(root)===resolve(tmpdir())&&root.startsWith(join(tmpdir(),'qz-local-relay-')))await rm(root,{recursive:true,force:true})
}
