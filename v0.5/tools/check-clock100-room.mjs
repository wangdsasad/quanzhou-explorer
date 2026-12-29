// Exercise the actual room code on loopback. Only the throw-away server's
// copy of the HTML differs. Never replace a release file or expose a LAN room.
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdtemp,mkdir,copyFile,rm,writeFile,readFile} from 'node:fs/promises'
import {join,resolve,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const dir=await mkdtemp(join(tmpdir(),'qz-clock100-room-'))
const serverPath=join(dir,'v0.5','tools','duel-room.mjs'),city='网上泉州·百镇漫游.html'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
async function capture(file,trial){
 const src=resolve('..',file)
 await copyFile(src,join(dir,city))
 const html=await readFile(src),bytes=html.length,gzip=gzipSync(html).length
 const sha256=createHash('sha256').update(html).digest('hex')
 const server=spawn(process.execPath,[serverPath,'--city','--host','127.0.0.1'],{windowsHide:true,stdio:['ignore','pipe','inherit']})
 const page=await browser.newPage({viewport:{width:1100,height:650}})
 let observer
 try{
  let url
  for await(const line of createInterface({input:server.stdout})){
   url=line.match(/http:\/\/127\.0\.0\.1:\d+\/duel-room\/\w+\//)?.[0]
   if(url)break
  }
  assert(url)
  const posts=[],other=[],errors=[],times=[]
  let streams=0,first=0,received=''
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',r=>{
   if(!/^https?:/.test(r.url()))return // Blob URLs are in-memory game assets.
   if(r.url()===url+'events')streams++
   else if(r.url()===url+'send'){
    const data=r.postData()
    posts.push({kind:JSON.parse(data).kind,bytes:Buffer.byteLength(data)})
    times.push(Date.now())
   }else if(r.url().split('#')[0]!==url)other.push(new URL(r.url()).pathname)
  })
  const response=await page.goto(url+'#clock',{timeout:90000,waitUntil:'domcontentloaded'})
  assert.equal(Number(response.headers()['content-length']),bytes)
  assert.equal(response.headers()['cache-control'],'no-store')
  await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:60000})
  // Second SSE subscriber measures actual frames, excluding HTTP headers and pings.
  const res=await fetch(url+'events')
  assert.equal(res.status,200)
  observer=res.body.getReader()
  const decoder=new TextDecoder()
  const read=async()=>{
   while(true){
    const {value,done}=await observer.read()
    if(done)break
    received+=decoder.decode(value,{stream:true})
   }
  }
  const reader=read()
  for(const key of ['Backquote','n','b','Backquote','n']){
   await page.keyboard.press(key)
   await page.waitForTimeout(1000)
  }
  first=posts.length
  assert.equal(first,0)
  assert.equal(streams,1)
  await page.evaluate(()=>document.getElementById('duelOpen').click())
  for(let i=0;i<100&&posts.length<5;i++)await page.waitForTimeout(100)
  await page.waitForTimeout(100)
  await observer.cancel();await reader
  const frames=received.split('\n\n').filter(s=>s.startsWith('data: ')).slice(0,5)
  assert.equal(frames.length,5)
  assert.deepEqual(posts.slice(0,5).map(p=>p.kind),Array(5).fill('offer'))
  assert.deepEqual(other,[]);assert.deepEqual(errors,[])
  const forwardedBytes=frames.map(f=>Buffer.byteLength(f)+2)
  const postBytes=posts.slice(0,5).map(p=>p.bytes)
  const elapsedMs=times[4]-times[0]
  console.log({file,first,postBytes,forwardedBytes,elapsedMs})
  return {file,trial,bytes,gzip,sha256,streams,other,passiveSeconds:5,passivePosts:first,postBytes,forwardedBytes,elapsedMs}
 }finally{
  await page.close()
  if(server.exitCode===null){
   const exited=once(server,'exit')
   server.kill()
   await exited
  }
 }
}
try{
 await mkdir(dirname(serverPath),{recursive:true})
 await copyFile('tools/duel-room.mjs',serverPath)
 const before=await capture(city,false)
 const after=await capture('网上泉州·东西街100米试验.html',true)
 assert.deepEqual(after.postBytes,before.postBytes)
 assert.deepEqual(after.forwardedBytes,before.forwardedBytes)
 await mkdir('tests/clock100',{recursive:true})
 await writeFile('tests/clock100/room.json',JSON.stringify({before,after},null,2)+'\n')
}finally{
 await browser.close()
 if(dirname(dir)===resolve(tmpdir()))await rm(dir,{recursive:true,force:true})
}
