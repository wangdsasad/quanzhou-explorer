import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

// node tools/check-bingzhengtang.mjs [screenshot-directory] [--west100 | --map | --web | --pack]
const pack=process.argv.includes('--pack')
const west=process.argv.includes('--west100'),web=process.argv.includes('--web')
const map=west||web||process.argv.includes('--map')
const shots=process.argv.slice(2).find(x=>!x.startsWith('--'))
if(shots)await mkdir(shots,{recursive:true})
const file=pack?'离线分包/网上泉州·秉正堂取餐.html':west?'tests/integration/west100-v05.html':map?'../网上泉州·百镇漫游.html':'../网上泉州·秉正堂取餐.html'
const browser=await chromium.launch({
 ...(process.env.QZ_BROWSER_PATH?{executablePath:process.env.QZ_BROWSER_PATH}:{channel:process.env.BROWSER||'msedge'}),
 args:['--enable-gpu','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
})
const page=await browser.newPage({offline:!web,viewport:{width:1440,height:900},deviceScaleFactor:shots?1:.67})
let server
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
page.setDefaultTimeout(60000)
const snapshot=()=>page.evaluate(()=>window.quanzhou.bingzhengtang)
const wallet=()=>page.evaluate(()=>window.quanzhou.market.wallet)
async function capture(name){
 if(!shots)return
 await page.waitForTimeout(520)
 await page.screenshot({path:resolve(shots,name+'.jpg'),quality:95})
}
async function walk(key,target){
 await page.keyboard.down(key)
 try{
  await page.waitForFunction(([key,target])=>{
   const d=window.quanzhou.bingzhengtang.depth
   return key==='w'?d>=target:d<=target
  },[key,target])
 }finally{await page.keyboard.up(key)}
}
try{
 if(web){
  const {preview}=await import('vite')
  server=await preview({configFile:false,preview:{host:'127.0.0.1',port:5418,open:false}})
 }
 await page.goto(server?.resolvedUrls.local[0]??pathToFileURL(resolve(file)).href,{waitUntil:'commit'})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:120000})
 if(web)await page.waitForFunction(()=>window.quanzhou.belfry.status==='ready'&&!globalThis.__qzData)
 const initial=await wallet()
 if(map){
  const start=await snapshot()
  assert.ok(!start.visible&&!start.ready,'门店应在靠近天后宫后再加载')
  await page.keyboard.press('m')
  await page.locator('.ex-search input').fill(web?'天后路3号':'秉正堂')
  await page.locator('[data-id="shop:lc-bingzhengtang"]').click()
  await page.locator('#explorer [data-action="walk"]').click()
 }
 await page.waitForFunction(()=>window.quanzhou.bingzhengtang.ready&&window.quanzhou.bingzhengtang.visible)
 if(web){
  const distance=await page.evaluate(()=>{
   const q=window.quanzhou,points=q.pois
   const door=id=>points.find(p=>p.id===id).door
   const r=q.routeBetween(door('lc-linjiang-tianhou'),door('shop:lc-bingzhengtang'))
   return r.ok&&q.inspectPath(r.path).ok?r.distance:null
  })
  assert.ok(Number.isFinite(distance)&&distance>0,'天后宫到店前的路应可步行')
  console.log('天后宫至店前路线通过',distance,'m')
 }
 const entry=await snapshot()
 assert.ok(Math.abs(entry.u)<.03&&entry.depth< -3.8&&!entry.carrying&&!entry.inside)
 const probe=await page.evaluate(()=>{
  const q=window.quanzhou,{x,z,yaw}=q.state,a=Math.sin(yaw),b=Math.cos(yaw)
  const project=(d,u=0)=>[x+a*d-b*u,z+b*d+a*u]
  const blocked=(d,u)=>q.wallAt(...project(d,u))
  let high=0,last=q.floorAt(x,z)
  for(let i=1;i<=225;i++){
   const d=i*.05,y=q.floorAt(...project(d))
   if(blocked(d)||y==null)throw Error('过道受阻 '+d)
   high=Math.max(high,Math.abs(last-y));last=y
  }
  return {high,glass:blocked(4.65,1.9),table:blocked(8,1.93),counter:blocked(12.3)}
 })
 assert.ok(probe.high<.2&&probe.glass&&probe.table&&probe.counter,JSON.stringify(probe))
 await capture('01-门前')
 await page.keyboard.press('f')
 assert.ok(!(await snapshot()).carrying,'不能隔门取餐')
 await walk('w',2.45)
 await capture('02-进店')
 await walk('w',6.58)
 await page.locator('#prompt [data-action=auto]').waitFor()
 await capture('03-柜台')
 if(map)await page.locator('#prompt [data-action=auto]').click()
 else await page.keyboard.press('f')
 await page.waitForFunction(()=>window.quanzhou.bingzhengtang.held)
 await page.keyboard.press('f')
 assert.ok((await snapshot()).carrying)
 await walk('s',3.42)
 await capture('04-带餐')
 await walk('s',-3.2)
 await capture('05-出店')
 const out=await snapshot()
 assert.ok(out.held&&!out.inside)
 if(map)await page.locator('#prompt [data-action=cup]').click()
 else await page.keyboard.press('x')
 assert.ok(!(await snapshot()).carrying)
 assert.equal(await wallet(),initial)
 assert.deepEqual(errors,[])
 console.log('秉正堂进店、取餐、带餐出店、收起通过',web?'网页版':file,probe,'金币',initial,await wallet())
}finally{
 await browser.close()
 await server?.close()
}
