import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const page=await b.newPage({viewport:{width:1440,height:900}})
 page.on('console',m=>console.log(m.text().slice(0,260)))
 page.on('pageerror',e=>console.log(e))
 await page.goto('http://127.0.0.1:5196')
 await page.waitForSelector('#loading',{state:'detached',timeout:30000})
 const shot=async(name)=>{await page.waitForTimeout(500);console.log(name,await page.evaluate(()=>window.quanzhou.state));await page.screenshot({path:'tests/'+name+'.jpg',type:'jpeg',quality:92})}
 await shot('clock')
 console.log(await page.evaluate(()=>{const gl=document.querySelector('#world').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
 for(const i of process.argv.slice(2)){
 if(i==='m'||i==='h'||i==='n'||i==='p')await page.keyboard.press(i)
 else await page.evaluate(i=>window.quanzhou.spawn(Number(i)),i)
 await shot('look-'+i)
 }
}finally{await b.close()}
