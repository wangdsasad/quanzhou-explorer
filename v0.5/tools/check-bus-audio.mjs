// Run after npm run build. Exercise the shipped game without reading the archived recordings.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {preview} from 'vite'

const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-unsafe-swiftshader']})
let server
async function ride(url){
 const offline=url.protocol==='file:',errors=[]
 if(offline)assert.ok(!(await readFile(url)).includes('qz-audio'),'Embedded station recordings in '+url)
 const page=await browser.newPage({offline,viewport:{width:1280,height:720}})
 page.setDefaultTimeout(60000)
 page.on('pageerror',error=>errors.push(error.message))
 page.on('request',request=>{
  if(request.resourceType()==='media'||request.url().includes('voice.json'))errors.push(request.url())
 })
 await page.addInitScript(()=>{
  const play=AudioBufferSourceNode.prototype.start
  window.rideBuffers=[]
  AudioBufferSourceNode.prototype.start=function(...args){
   if(document.body?.classList.contains('bus-riding'))window.rideBuffers.push(this.buffer?.duration)
   return play.apply(this,args)
  }
  if(window.speechSynthesis)window.speechSynthesis.speak=()=>window.rideBuffers.push('speech')
 })
 await page.goto(url.href+'#bus')
 await page.waitForFunction(()=>!document.querySelector('#loading')&&window.quanzhou?.bus.nearby==='钟楼')
 const key=k=>page.keyboard.press(k)
 await key('Enter')
 await page.locator('[data-bus-stop="西湖公园"]').click()
 await page.locator('[data-bus-action="ride"]').click()
 await page.waitForFunction(()=>window.quanzhou.bus.sound)
 assert.match(await page.locator('#busRide .br-ticket span').innerText(),/钟楼.*西湖公园/)
 await key('k')
 assert.equal(await page.evaluate(()=>window.quanzhou.bus.sound),false)
 await key('k')
 await page.waitForFunction(()=>window.quanzhou.bus.sound)
 await page.waitForFunction(()=>!window.quanzhou.bus.current&&window.quanzhou.bus.nearby==='西湖公园')
 // The shared road, door and rain noise buffers span the whole seven-second ride.
 // A recorded name would add a separate variable-length source.
 const buffers=await page.evaluate(()=>window.rideBuffers)
 assert.deepEqual([...new Set(buffers)],[7])
 assert.deepEqual(errors,[])
 console.log('Bus effects, mute, destination and arrival OK, no station voice:',decodeURI(url.pathname))
 await page.close()
}
try{
 for(const file of ['../网上泉州·百镇漫游.html','tests/integration/west100-v05.html']){
  await ride(pathToFileURL(resolve(file)))
 }
 server=await preview({configFile:false,preview:{host:'127.0.0.1',port:0}})
 await ride(new URL(server.resolvedUrls.local[0]))
}finally{
 await server?.close()
 await browser.close()
}
