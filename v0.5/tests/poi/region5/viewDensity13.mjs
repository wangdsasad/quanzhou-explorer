/** Preview the test data with the production scene. No writes outside this test folder. */
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const path='tests/poi/region5/'
const targets=JSON.parse(await readFile('src/roadRouterTowns.json','utf8'))
const plugin={name:'density-draft-only',enforce:'pre',transform(source,id){
 if(id.endsWith('/expansion/world/streets.ts')){
  const key='../region5/{corridors,streets,footprints,towns}.json'
  assert(source.includes(key))
  return source.replace(key,'../../tests/poi/region5/density/{corridors,streets,footprints,towns}.json')
 }
}}
const server=await createServer({plugins:[plugin],cacheDir:path+'.vite-view',server:{host:'127.0.0.1',port:5193,strictPort:true,watch:null,hmr:false}})
let browser
try{
 await server.listen()
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[],samples=[]
 page.on('pageerror',e=>errors.push(String(e)))
 for(const town of ['洛阳镇','崇武镇','马甲镇',...process.argv.slice(2)]){
  const id=Object.entries(targets).find(([k])=>k.endsWith('/'+town))[1]
  await page.goto('http://127.0.0.1:5193/#street='+id,{waitUntil:'commit'})
  await page.waitForFunction(id=>window.quanzhouMap?.visible().selected?.streetId===id&&!document.querySelector('#loading'),id,{timeout:90000})
  await page.locator('#explorer [data-action="walk"]').click()
  await page.waitForFunction(id=>window.quanzhou.state.street===id&&!window.quanzhou.state.explorer,id)
  await page.evaluate(()=>new Promise(res=>{let i=0;function frame(){if(++i>10)res();else requestAnimationFrame(frame)};frame()}))
  const stats=await page.evaluate(id=>{
   const q=window.quanzhou,s=q.state,st=q.getStreet(id),[x,z]=st.entry
   return {id,delta:Math.hypot(s.x-x,s.z-z),draw:s.draw,added:st.buildings.filter(b=>b.id.startsWith('q5-d-')).length}
  },id)
  console.log(town,stats)
  assert(stats.delta<.05&&stats.draw>0)
  samples.push({town,...stats})
  await page.screenshot({path:path+'density/'+town+'.jpg',quality:91})
 }
 await writeFile(path+'density/browser13.json',JSON.stringify({samples,errors},null,2))
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}
