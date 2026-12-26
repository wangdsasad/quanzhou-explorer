import {baseline,roads,siteFor,world,json} from './siteData.mjs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const stage='site-photos'
const dir=fileURLToPath(new URL('./'+stage+'/',import.meta.url))
await mkdir(dir,{recursive:true})
// Expose the running app's camera and scene to the test process only. Rendering,
// model selection, collision, streaming, fog and lighting remain the game's.
const vite=await createServer({root,configFile:false,server:{host:'127.0.0.1',port:5191,strictPort:true,fs:{allow:[fileURLToPath(new URL('../../../',import.meta.url))]},hmr:false},plugins:[{
 name:'roof-probes',enforce:'pre',transform(code,id){
  if(id.endsWith('/src/views.ts'))return code.replace('return {floor,spawn,','return {terrain,floor,spawn,')
  if(id.endsWith('/src/county.ts'))return code.replace('stream,blocked,stats:', 'inspect:{cells,waterBlocked,modelBlockedAt,streetBuildingBlockedAt,infillBlockedAt,streetBuildingGrid,collisionRings,nearbyPlaces},stream,blocked,stats:')
  if(!id.endsWith('/src/main.ts'))return
  const needle='Object.assign(window,{quanzhou:'
  assert.ok(code.includes(needle))
  return code.replace(needle,'window.__roof={T,cam,air,scene,region,area,walls,data,day:()=>{hour=14}};'+needle)
 }
}]})
let browser
try {
 await vite.listen()
 browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1400,height:890},deviceScaleFactor:1,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(String(e));console.log(String(e))})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 await page.goto('http://127.0.0.1:5191/#west',{waitUntil:'domcontentloaded',timeout:60000})
 await page.waitForFunction(()=>window.__roof&&window.quanzhou&&!document.getElementById('loading'),null,{timeout:80000})
 const old=[
  ['1561751626',[[617.774,2489.179],[677.663,2542.148]]],
  ['1561752412',[[617.014,2523.883],[660.107,2561.997]]],
  ['1561751625',[[587.958,2472.662],[708.669,2506.101]]],
  ['1561752422',[[587.752,2495.369],[636.508,2514.461],[661.413,2560.52]]]
 ]
 const lead=json('验收/通行返工/预检/全量通行清单.json')
 const candidates=json('tests/roof/quanxiuLinks.json').map(({id,path})=>[id,path])
 const {readFile}=await import('node:fs/promises')
 const csv=await readFile(root+'tests/poi/逐栋通行.csv','utf8')
 const published=candidates.map(([id])=>{
  const line=csv.split(/\r?\n/).find(row=>row.includes(','+id+','))
  return [id,JSON.parse(line.match(/"(\[\[.*?\]\])"/)[1])]
 })
 const inspect=async (list)=>page.evaluate(list=>{
  const {region,walls}=window.__roof
  const {inspect:I}=region.terrain
  const check=(x,z)=>({floor:region.floor(x,z),wall:walls.obstructed(x,z,0,.65),water:I.waterBlocked(x,z),model:I.modelBlockedAt(x,z,.65),street:I.streetBuildingBlockedAt(x,z,.65),infill:I.infillBlockedAt(x,z,.65)})
  const buildings=[...I.cells.values()].flatMap(c=>c.infillLots).filter(o=>Math.hypot(o.house[0]-645,o.house[1]-2512)<85)
  const places=[...I.cells.values()].flatMap(c=>c.footprintBuildings).filter(p=>Math.hypot(p.x-650,p.z-2515)<68).map(p=>p.buildingId)
  const lines=list.map(([id,points])=>{
   let n=0,failed=0,first
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],steps=Math.ceil(Math.hypot(x-u,z-v)/.2)
    for(let j=i===1?0:1;j<=steps;j++){
     const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps
     const hit=check(a,b);n++
     if(hit.floor===null||hit.wall||!window.quanzhou.isWalkable(a,b)){first??={x:a,z:b,...hit};failed++}
    }
   }
   return {id,points,n,failed,first}
  })
  return {buildings,places,lines,center:check(644,2515)}
 },list)
 await page.keyboard.press('m')
 await page.locator('#explorer[open]').waitFor()
 const direct=process.argv.includes('--direct')
 const cutoff=direct?0:lead.findIndex(r=>r.id.includes('1561751626'))
 for(let start=0;start<cutoff;start+=350){
  await page.evaluate(items=>{
   const q=window.quanzhou
   for(const {path} of items)for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],steps=Math.ceil(Math.hypot(u-x,v-z)/.2)
    for(let j=i===1?0:1;j<=steps;j++){
      const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps
      q.probePoint(a,b);q.isWalkable(a,b)
    }
   }
  },lead.slice(start,Math.min(cutoff,start+350)))
 }
 const start=await inspect(old)
 const reroute=await inspect(candidates),current=await inspect(published)
 console.log('new',JSON.stringify(reroute))
 await page.keyboard.press('Escape')
 console.log('cold',JSON.stringify(start))
 await page.evaluate(()=>{
  const {air,cam,day}=window.__roof
  air.openFree(638,2510,'泉秀街道四栋接路复测','丰泽区')
  day();air.stop();air.target.set(638,.8,2510);cam.position.set(631,151,2596);cam.fov=56;cam.updateProjectionMatrix()
 })
 await page.evaluate(()=>new Promise(r=>{let n=0;function next(){if(++n>30)r(true);else requestAnimationFrame(next)}next()}))
 const streamed=await inspect(old),again=await inspect(candidates),approved=await inspect(published)
 console.log('streamed',JSON.stringify(streamed))
 await page.screenshot({path:dir+(direct?'quanxiu-verified-direct.jpg':'quanxiu-verified.jpg'),quality:92})
 await writeFile(dir+(direct?'quanxiu-verified-direct.json':'quanxiu-verified.json'),JSON.stringify({start,streamed,reroute,again,current,approved},null,2))
 assert.deepEqual(reroute.lines.map(r=>r.failed),[0,0,0,0])
 assert.deepEqual(again.lines.map(r=>r.failed),[0,0,0,0])
 assert.deepEqual(current.lines.map(r=>r.failed),[0,0,0,0])
 assert.deepEqual(approved.lines.map(r=>r.failed),[0,0,0,0])
 assert.deepEqual(errors,[])
}finally{await browser?.close();await vite.close()}
