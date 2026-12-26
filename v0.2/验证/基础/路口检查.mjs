import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=n=>fileURLToPath(new URL(n,import.meta.url))
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const errors=[]
 const p=await b.newPage({viewport:{width:1440,height:810},offline:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 await p.goto(new URL('../../西街见.html',import.meta.url).href)
 await p.waitForSelector('#loading',{state:'detached'})
 const key=k=>p.keyboard.press(k),shot=n=>p.screenshot({path:out(n+'.jpg'),quality:95})
 await key('h');const d=p.waitForEvent('download');await p.locator('#dataLink').click()
 assert.deepEqual(await readFile(await(await d).path()),await readFile(out('../../public/west.json')))
 await key('m');await p.getByRole('button',{name:'西街',exact:true}).click()
 await key('m');await p.getByRole('button',{name:'导航至小西埕'}).click()
 await p.waitForTimeout(440)
 await p.locator('[data-action="auto"]').click()
 await p.waitForFunction(()=>quanzhou.state.x< -122,null,{timeout:15000})
 await shot('茶铺门前')
 await p.waitForFunction(()=>quanzhou.state.cruise===0,null,{timeout:18000})
 const s=await p.evaluate(()=>quanzhou.state)
 console.log(s.x,s.z,s.stage,s.manual,s.distance)
 assert.ok(s.x< -170&&s.x> -220&&s.stage===1&&s.manual===2)
 await p.waitForTimeout(480);await shot('新街路口')
 await key('e');await key('m')
 await p.getByRole('button',{name:'开元寺',exact:true}).click()
 await p.keyboard.down('Shift');await p.keyboard.down('w')
 await p.waitForFunction(()=>quanzhou.state.z< -121,null,{timeout:15000})
 await p.keyboard.up('w');await p.keyboard.up('Shift')
 await shot('穿过山门')
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await b.close()}