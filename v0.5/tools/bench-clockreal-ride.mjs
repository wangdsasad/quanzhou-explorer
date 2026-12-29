// Leave the native game loop and HUD running. As a separate check, ride
// the same scooter in the new file with the street effect enabled / disabled.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=resolve(process.env.QZ_PERF||'tests/clockreal/perf'),results=[]
await mkdir(out,{recursive:true})
const url=pathToFileURL(resolve('../网上泉州·东西街100米写实版.html')).href
for(const enabled of [true,false]){
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--ignore-gpu-blocklist']})
 try{
  const errors=[],network=[]
  const page=await browser.newPage({viewport:{width:1920,height:1080},offline:true})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())})
  await page.goto(url,{timeout:90000})
  await page.waitForFunction(()=>!!window.quanzhou&&!document.getElementById('loading'),null,{timeout:60000})
  if(!enabled)await page.keyboard.press('Backquote')
  await page.waitForTimeout(2000)
  assert.equal(await page.getAttribute('#clock100-toggle','aria-pressed'),String(enabled))
  const data=await page.evaluate(()=>new Promise(resolve=>{
   const rows=[]
   let t0,last
   function tick(){
    const now=performance.now(),{x,z,speed,ride,tris}=window.quanzhou.state
    if(!last){
     t0=now
     window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}))
    }else{
     rows.push([+(now-last).toFixed(2),+x.toFixed(3),+z.toFixed(3),+speed.toFixed(2),tris])
    }
    last=now
    if(x<64&&now-t0<18000){requestAnimationFrame(tick);return}
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}))
    const sort=rows.map(r=>r[0]).sort((a,b)=>a-b),dt=now-t0
    resolve({ride,source:'native RAF, W held, first-person, same file',columns:['intervalMs','x','z','speed','tris'],
     ms:dt,n:rows.length,fps:rows.length*1000/dt,p95:sort[Math.ceil(rows.length*.95)-1],
     worst:rows.slice().sort((a,b)=>b[0]-a[0]).slice(0,5),over25:sort.filter(t=>t>25).length,rows})
   }
   requestAnimationFrame(tick)
  }))
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);assert.ok(data.ride)
  console.log({enabled,fps:data.fps,p95:data.p95,max:data.worst,over25:data.over25,end:data.rows.at(-1)})
  results.push({enabled,errors,network,...data})
  await writeFile(resolve(out,'ride-live.json'),JSON.stringify(results,null,2)+'\n')
 }finally{await browser.close()}
}
