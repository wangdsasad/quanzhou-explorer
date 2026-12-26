import {chromium} from 'playwright'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('.',import.meta.url))
const stage=process.argv[2]==='before'?'before':'after'
const server=await createServer({root:dir+'../..',configFile:false,server:{host:'127.0.0.1',port:5195,strictPort:true,hmr:false},logLevel:'error'})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 page.on('pageerror',console.error)
 await page.goto('http://127.0.0.1:5195/#west',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.quanzhou&&!document.getElementById('loading'),null,{timeout:60000})
 await page.keyboard.press('m')
 await page.waitForSelector('#explorer[open]')
 const snap=async name=>{await page.waitForTimeout(250);await page.screenshot({path:dir+stage+'-'+name+'.png'})}
 await snap('west')
 await page.mouse.move(1170,380)
 await page.mouse.down()
 await page.mouse.move(790,380,{steps:5})
 await page.mouse.up()
 for(let i=0;i<4;i++)await page.locator('[data-action=in]').click()
 await snap('xianhou')
 if(stage==='after'){
   await page.fill('#explorer input','lc-bld-osm-way-1509403875-p01-lc')
   await page.keyboard.press('Enter')
   await snap('building')
   console.log(await page.evaluate(()=>window.quanzhouMap.summary()))
 }
}finally{await browser?.close();await server.close()}
