import {chromium} from 'playwright'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const phase=process.argv[2]||'修后',dir=new URL('./钟楼复验/',import.meta.url)
await mkdir(dir,{recursive:true})
const target=new URL('../../网上泉州·'+(phase==='旧版'?'三地':'逐街')+'漫游.html',import.meta.url)
const hash=async()=>createHash('sha256').update(await readFile(target)).digest('hex')
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const dev=phase==='预检'?await (await import('vite')).createServer({root:fileURLToPath(new URL('../',import.meta.url)),configFile:false,server:{host:'127.0.0.1',port:5183,hmr:false},logLevel:'error'}):null
if(dev)await dev.listen()
const page=await b.newPage({viewport:{width:1186,height:752},offline:!dev})
const report={sha:await hash(),errors:[],views:[]}
page.on('pageerror',e=>report.errors.push(e.message))
try{
await page.goto((dev?dev.resolvedUrls.local[0]:target.href)+'#ride',{timeout:90000})
await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:60000})
if(await page.locator('#close').isVisible())await page.locator('#close').click()
await page.waitForTimeout(900)
const state=()=>page.evaluate(()=>{const {x,z,yaw,heading,cam,ride,cycling,pitch}=window.quanzhou.state;return {x,z,yaw,heading,cam,ride,cycling,pitch}})
async function snap(label){
 let s=await state();report.views.push({label,...s})
 await page.screenshot({path:fileURLToPath(new URL(phase+'-'+label+'.jpg',dir)),quality:92})
}
await snap('起点')
for(let [name,angle] of [['钟楼',-2.11],['左侧',-1.38],['右侧',-2.96],['背面',.98]]){
 let s=await state(),delta=angle-s.yaw
 let dx=Math.round(-Math.atan2(Math.sin(delta),Math.cos(delta))/.0041)
 while(dx){
 const n=Math.max(-450,Math.min(450,dx));await page.mouse.move(570,360);await page.mouse.down();await page.mouse.move(570+n,360,{steps:3});await page.mouse.up();dx-=n
 }
 await page.waitForTimeout(110);await snap(name)
}
report.stable=report.sha===await hash()
console.log(JSON.stringify(report))
}finally{await b.close();if(dev){await dev.close();delete report.sha;report.source='local dev'}await writeFile(new URL(phase+'.json',dir),JSON.stringify(report,null,2))}
