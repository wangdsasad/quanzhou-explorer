import {offlineData} from '../../tools/offline-data.mjs'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {resolve} from 'node:path'

const file=resolve('expansion/region5/base.json'),id=file+'?raw'
const source=await readFile(file)
const data=offlineData(),module=await data.plugin.load(id)
assert.ok(module.startsWith('export default '))
const snippet=data.embed({modules:{[id]:{}},code:`
 const payload=${module.slice('export default '.length)}
 globalThis.restored=crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload)).then(bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join(''))
`})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
 const page=await browser.newPage({offline:true}),errors=[]
 page.on('pageerror',error=>errors.push(String(error)))
 const fileURL=new URL('./compression.mjs',import.meta.url).href
 await page.goto(fileURL)
 for(const fallback of [false,true]){
  if(fallback)await page.evaluate(()=>{Uint8Array.fromBase64=undefined;delete globalThis.restored})
  await page.setContent('<!doctype html><p id="loading">Reading</p>'+snippet)
  await page.waitForFunction(()=>globalThis.restored&&!globalThis.__qzData)
  assert.equal(await page.evaluate(()=>globalThis.restored),createHash('sha256').update(source).digest('hex'))
  assert.equal(await page.locator('[type="application/gzip"]').count(),0)
  assert.deepEqual(errors,[])
 }
 console.log('Standalone gzip UTF-8 and SHA-256 match',source.length,Buffer.byteLength(snippet))
}finally{await browser.close()}
