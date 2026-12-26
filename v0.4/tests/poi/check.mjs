import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../../',import.meta.url))
const server=await createServer({root,configFile:false,logLevel:'error',cacheDir:'tests/poi/.vite',
 optimizeDeps:{entries:['tests/poi/index.html']},server:{host:'127.0.0.1',port:5193,strictPort:true,hmr:false,watch:null}})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await page.goto('http://127.0.0.1:5193/tests/poi/')
 await page.waitForFunction(()=>!!window.audit)
 const {pois,...result}=await page.evaluate(()=>window.audit())
 console.log(JSON.stringify(result,null,2))
 assert.deepEqual(result.errors,[])
 assert.deepEqual(result.unsafe,[])
 const rows=pois.map(({kind,id,index,name,district,town,category,x,z,door,streetId})=>
  [kind,id,index??'',name,district,town,category,...[x,z,...door].map(n=>n.toFixed(4)),streetId??''].join(','))
 const header='类型,点位 ID,预设索引,名称,行政区,镇街或位置,类别,模型 X,模型 Z,落点 X,落点 Z,所属街段 ID'
 await writeFile(new URL('./catalog.csv',import.meta.url),'\ufeff'+[header,...rows].join('\r\n')+'\r\n')
}finally{
 await browser?.close()
 await server.close()
}
