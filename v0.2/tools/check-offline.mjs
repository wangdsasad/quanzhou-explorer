import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const errors=[]
 p.on('pageerror',err=>{console.log(err);errors.push(err)})
 p.on('request',req=>{if(req.url().startsWith('http'))errors.push(req.url())})
 await p.goto(new URL('../西街见.html',import.meta.url).href)
 await p.waitForSelector('#loading',{state:'detached',timeout:12000})
 await p.keyboard.press('h')
 const downloaded=p.waitForEvent('download')
 await p.locator('#dataLink').click()
 const file=await downloaded
 assert.deepEqual(await readFile(await file.path()),await readFile('public/west.json'))
 await p.keyboard.press('Escape')
 await p.keyboard.press('f')
 await p.waitForFunction(()=>parseInt(document.getElementById('distance').textContent)<132,null,{timeout:10000})
 await p.keyboard.press('r');await p.keyboard.press('m')
 await p.getByRole('button',{name:'西街',exact:true}).click()
 await p.keyboard.press('n');await p.keyboard.press('n');await p.waitForTimeout(3200)
 await p.screenshot({path:'tests/offline-night.jpg',quality:94})
 assert.deepEqual(errors,[])
 console.log('PASS: offline file, no network, identical ODbL data download, cruise, travel and night')
}finally{await browser.close()}
