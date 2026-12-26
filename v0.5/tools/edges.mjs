import {legacyMap,checkFlight} from '../tests/integration/explorer.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.goto((process.env.TEST_URL||'http://127.0.0.1:5196')+'#west')
 await p.waitForSelector('#loading',{state:'detached'})
 await checkFlight(p)
 const get=()=>p.evaluate(()=>window.quanzhou.state)
 await legacyMap(p,'atlasTab')
 await p.getByRole('button',{name:'西街',exact:true}).click()
 await p.keyboard.down('a');await p.waitForTimeout(2260)
 const touch=await get()
 await p.waitForTimeout(1100)
 const end=await get();await p.keyboard.up('a')
 console.log('Building contact at',touch.x,touch.z,'slid to',end.x,end.z)
 assert.ok(Math.hypot(end.x-touch.x,end.z-touch.z)<.7)
 await p.keyboard.press('r');await p.mouse.move(1030,420);await p.mouse.down();await p.mouse.move(280,420,{steps:12});await p.mouse.up()
 await p.keyboard.press('e');await p.keyboard.down('w')
 await p.waitForTimeout(15500)
 const edge=await get()
 console.log('East limit',edge)
 await p.keyboard.up('w')
 assert.equal(edge.x,175)
 await p.keyboard.press('r');await p.keyboard.down('Shift');await p.keyboard.down('w')
 await p.waitForTimeout(9800)
 console.log('Run past clock tower',await get());assert.ok((await get()).x< -32)
}finally{await b.close()}
