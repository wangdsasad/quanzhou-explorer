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
 await page.goto('http://127.0.0.1:5191/',{waitUntil:'domcontentloaded',timeout:60000})
 await page.waitForFunction(()=>window.__roof&&window.quanzhou&&!document.getElementById('loading'),null,{timeout:80000})
 const views={
 '4de66a':[-58,59,-54,-21,-5], '04c032':[47,90,29,0,-4],
 '63e2fe':[-36,121,170,0,50], '2e03f0':[-68,80,54,-13,0],
 '1e7f72':[113,49,119,75,88], 'aaafef':[89,53,245,86,193],
 '0100e1':[85,124,111,0,5], 'd0ad96':[-66,58,176,-23,143],
 '74247a':[62,58,14,12,-12], '3bd5f3':[56,77,40,0,0],
 '007133':[25,71,84,0,1], '9d6377':[43,85,58,0,5],
 'ca0de3':[24,57,53,0,-4], '94f2b0':[7,72,53,-5,0]
 }
 const pictures=[]
 for(const row of baseline){
  const p=siteFor(row),name=row.id.slice(-6),[u,h,v,tx,tz]=views[name]
  const [x,z]=world(p,[u,v]),[a,b]=world(p,[tx,tz])
  const district=row.town,label=p.name??(name==='d0ad96'?'泉州博物馆前院':name==='aaafef'?'北清东路路口':'闽台缘博物馆园路')
  await page.evaluate(({x,h,z,a,b,label,district})=>{
   const {air,cam,day}=window.__roof
   air.openFree(a,b,label,district)
   day();air.stop();air.target.set(a,.7,b);cam.position.set(x,h,z);cam.fov=55;cam.updateProjectionMatrix()
  },{x,h,z,a,b,label,district})
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))))
  const result=await page.evaluate(async({id,original,runs})=>{
   const {region,walls,cam}=window.__roof
   const {corridors}=await import('/expansion/world/streets.ts')
   const {points,entry}=corridors.find(c=>c.id===id)
   const check=(x,z)=>({floor:region.floor(x,z),wall:walls.obstructed(x,z,0,.65)})
   function inspect(pts,step,prev){
    const samples=[],fails=[];let d=0,n=0,last
    for(let i=1;i<pts.length;i++){
     const [x,z]=pts[i-1],[u,v]=pts[i],len=Math.hypot(x-u,z-v),steps=Math.ceil(len/step)
     for(let j=i===1?0:1;j<=steps;j++){
      const t=j/steps,a=x+(u-x)*t,b=z+(v-z)*t,m=+(d+t*len).toFixed(3)
      const hit=check(a,b)
      if(hit.floor===null||hit.wall||last!=null&&Math.abs(last-hit.floor)>.4)fails.push({a,b,m,...hit})
      if(prev&&runs.some(r=>m>=r.from&&m<=r.to))samples.push({x:a,z:b,m,...hit})
      n++;last=hit.floor
     }
     d+=len
    }
    return {n,fails,samples}
   }
   return {eye:cam.position.toArray(),entry:check(...entry),original:inspect(original,1,true),active:inspect(points,1),fine:inspect(points,.2)}
  },{id:row.id,original:roads.find(r=>r.id===row.id).points,runs:row.runs})
  console.log(name,result.original.samples.length,result.original.fails.length,result.active.n,result.fine.n,result.fine.fails.length)
  pictures.push({id:row.id,label,...result})
  await page.screenshot({path:dir+name+'.jpg',quality:91})
  await writeFile(dir+'report.json',JSON.stringify(pictures,null,2))
 }
 const ledger=json('tests/roof/parcelLedger.json'),links=json('expansion/world/buildingLinks.json')
 const selected=ledger.map(({id,kind})=>({id,kind,...links.find(l=>l.id===id)}))
 const photos=[]
 for(const [name,label,x,z] of [['west-gate','县后街',191,13],['aiguo','爱国路',-510.6,-570.67],['huaxiang','花巷',-225,410],['zhonglou','钟楼',0,0]]){
  await page.evaluate(({x,z,label})=>{
   const {air,cam,day}=window.__roof
   air.openFree(x,z,label,'鲤城区')
   day();air.stop();air.target.set(x,.8,z);cam.position.set(x-10,67,z+40);cam.fov=56;cam.updateProjectionMatrix()
  },{x,z,label})
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))))
  await page.screenshot({path:dir+name+'.jpg',quality:91})
  photos.push({name,label,x,z})
 }
 const result=await page.evaluate(({selected,moves})=>{
  const {region,walls,data}=window.__roof
  const mismatches=moves.filter(([seed,x,z,u,v])=>{
   const h=data.houses[data.seedIds.indexOf(seed)]
   return !h||h[0]!==u||h[1]!==v||!walls.obstructed(u,v,0,.1)
  })
  const visits=selected.map(({id,kind,roadId,path})=>{
   const failures=[];let samples=0,last
   if(!path)return {id,kind,failures:['missing path']}
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],steps=Math.ceil(Math.hypot(u-x,v-z)/.2)
    for(let j=i===1?0:1;j<=steps;j++){
      const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps
      const floor=region.floor(a,b),wall=walls.obstructed(a,b,0,.65)
      if(floor===null||wall||last!=null&&Math.abs(last-floor)>.4)failures.push({a,b,floor,wall})
      last=floor;samples++
    }
   }
   return {id,kind,roadId,path,samples,failures}
  })
  return {mismatches,visits}
 },{selected,moves:json('src/oldCityParcels.json')})
 await writeFile(dir+'buildings.json',JSON.stringify({photos,...result},null,2))
 const failed=result.visits.filter(v=>v.failures.length)
 console.log('loaded parcels with bad position',result.mismatches.length,'links tested',selected.length,'failed links',failed.map(v=>v.id))
 assert.deepEqual(result.mismatches,[])
 assert.deepEqual(failed,[])
 assert.deepEqual(errors,[])
 for(const r of pictures){
  assert.deepEqual(r.active.fails,[],r.id)
  assert.deepEqual(r.fine.fails,[],r.id)
  assert.ok(!r.entry.wall&&r.entry.floor!==null)
 }
}finally{await browser?.close();await vite.close()}
