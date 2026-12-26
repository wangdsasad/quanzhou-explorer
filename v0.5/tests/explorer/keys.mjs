import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {chromium} from 'playwright'
const dir=fileURLToPath(new URL('.',import.meta.url)),root=dir+'../..'
const before=process.argv.includes('--before')
const server=await createServer({root,configFile:false,server:{host:'127.0.0.1',port:5195,strictPort:true,hmr:false},logLevel:'error'})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 page.setDefaultTimeout(20000)
 const ui=page.locator('#explorer'),errors=[],log=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.goto('http://127.0.0.1:5195/#west',{waitUntil:'commit'})
 await page.waitForFunction(()=>window.quanzhouMap&&window.quanzhou&&!document.getElementById('loading'),null,{timeout:180000})
 const key=k=>page.keyboard.press(k)
 const action=name=>ui.locator('[data-action="'+name+'"]:visible').first().click()
 const open=async()=>{await key('m');await ui.waitFor()}
 const shot=name=>page.screenshot({path:dir+'keys-'+name+'.png'})
 const close=async(name,k)=>{
   const focus=await page.evaluate(()=>document.activeElement.tagName)
   const start=Date.now()
   await key(k)
   const result=await page.evaluate(()=>({open:document.querySelector('#explorer').open,phase:quanzhou.state.ferry?.phase}))
   const row={name,k,focus,...result,ms:Date.now()-start}
   console.log(row);log.push(row)
   if(!before)assert.equal(result.open,false,name)
 }
 const pick=async row=>{
   await action('rework')
   await ui.locator('[data-issue="渡运"]').click()
   await ui.locator('[data-row="'+row+'"]').click()
 }
 const nanpu='q5-c-8d055e3be1f43f04'
 await open()
 await pick(4)
 assert.equal(await ui.locator('.ex-card').getAttribute('data-street-id'),nanpu)
 await action('route')
 assert.deepEqual(await page.evaluate(()=>quanzhouMap.transport().journey.map(j=>j.mode)),['walk','ferry','walk'])
 await close('南埔设为目的地','m')
 if(before){
   await page.waitForTimeout(750)
   assert.equal(await ui.evaluate(e=>e.open),true)
   await shot('before')
 }else{
   await open()
   await ui.locator('.ex-actions [data-action=clear]').click()
   await page.evaluate(id=>quanzhouMap.focus(id),nanpu)
   await action('route')
   await close('南埔设为目的地','Escape')
   await open()
   await ui.locator('.ex-actions [data-action=clear]').click()
   await action('back')
   await pick(0)
   await action('nextTarget')
   await close('切换下一处','m')
   await open()
   await pick(0)
   await action('nextTarget')
   await close('切换下一处','Escape')
   await open()
   const input=ui.locator('input').first()
   await input.click();await key('m');await key('Shift+M')
   assert.equal(await input.inputValue(),'mM')
   assert.ok(await ui.evaluate(e=>e.open))
   await close('搜索框输入 mM','Escape')
   await open()
   // Set up at the pier via the map's walk action. This tests hotkeys only.
   assert.ok(await page.evaluate(()=>quanzhouMap.focus('dock:nanpu:0')))
   await action('walk')
   await ui.waitFor({state:'hidden'})
   await page.locator('#ferryBoard').waitFor()
   await key('b')
   await page.waitForFunction(()=>quanzhou.state.ferry?.phase==='sailing')
   await open()
   await shot('sailing')
   await close('航行中 M 开图','m')
   await page.locator('#ferryMap').click()
   await ui.waitFor()
   await close('航行中按钮开图','Escape')
   const start=await page.evaluate(()=>quanzhou.state.ferry.progress)
   await page.waitForFunction(p=>quanzhou.state.ferry?.progress>p,start)
   await shot('resume')
   assert.deepEqual(errors,[])
 }
 await writeFile(dir+'keys-'+(before?'before':'after')+'.json',JSON.stringify({log,errors},null,2))
}finally{await browser?.close();await server.close()}
