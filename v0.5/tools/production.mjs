import {webDir} from './footage-candidate.mjs'
import {legacyMap,checkFlight} from '../tests/integration/explorer.mjs'
// Smoke-test the built game without Vite HMR.
import { preview } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const server = await preview({build:{outDir:webDir},preview:{host:'127.0.0.1',port:5196,strictPort:true,open:false}})
const b=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1536,height:864}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',res=>{if(!res.ok())errors.push(res.url())})
 await p.goto(server.resolvedUrls.local[0]+'#west')
 await p.waitForSelector('#loading',{state:'detached'})
 await checkFlight(p)
 await p.waitForTimeout(800)
 await p.screenshot({path:'tests/release.jpg',quality:94})
 assert.ok(await p.evaluate(()=>window.quanzhou.pois.length>4))
 await p.keyboard.press('f')
 await p.waitForFunction(()=>document.getElementById('drive').textContent.includes('巡航'))
 await p.waitForTimeout(4250)
 console.log('Production',await p.locator('#location-name').textContent(),await p.locator('#drive').textContent(),await p.locator('#distance').textContent())
 assert.ok(parseInt(await p.locator('#distance').textContent())<142)
 await legacyMap(p,'atlasTab')
 await p.getByRole('button',{name:'开元寺', exact:true}).click()
 await p.waitForTimeout(900)
 await p.screenshot({path:'tests/gate.jpg',quality:93})
 assert.deepEqual(errors,[])
 console.log('PASS: production startup, cruise, map, fast travel, no failed requests')
}finally{await b.close();server.httpServer.close()}
