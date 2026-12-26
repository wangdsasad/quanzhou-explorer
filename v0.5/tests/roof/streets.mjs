import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const stage=process.argv.includes('--before')?'road-before':'road-after'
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
 const labels={'aiguo-west':'爱国路西段','aiguo-east':'爱国路东段','aiguo-street':'爱国路','dongjie':'东街','jiadi':'甲第巷','xianhou':'县后街'}
 const poses=[
 ['aiguo-west',-1,[-598,65,-535],[-475,1,-565],50],
 ['aiguo-east',-1,[36,55,-530],[-90,1,-580],49],
 ['aiguo-street',-1,[-535,5,-565.45],[-470,4,-565.38],58],
 ['dongjie',-1,[60,20,38],[69,1,21],55],
 ['jiadi',-1,[-846,42,-166],[-886,1,-188],50],
 ['xianhou',-1,[190,46,-241],[226,1,-230],53],
 ['shenghong',-1,[-555,32,-621],[-544,1,-577],54],
 ['junction',-1,[127,44,-545],[175,1,-585],55],
 ['clock',-1,[-5,15,17],[-10,0,6.9],53]
 ]
 const report=[]
 for(const [name,index,eye,target,fov,lod] of poses){
  await page.evaluate(({index,eye,target,fov,label})=>{
   const {T,air,cam,area,day}=window.__roof
   if(index>=0)window.quanzhou.flyTo(index)
   else air.openFree(target[0],target[2],label,'鲤城区')
   day()
   const [x,z,a]=area.sites[index]??[0,0,0]
   const pos=v=>new T.Vector3(...v).applyAxisAngle(new T.Vector3(0,1,0),a).add(new T.Vector3(x,0,z))
   air.stop();air.target.copy(pos(target));cam.position.copy(pos(eye));cam.fov=fov;cam.updateProjectionMatrix()
  },{index,eye,target,fov,label:labels[name]??(name==='shenghong'?'盛宏路':name==='clock'?'钟楼西南角':'爱国路东口')})
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))))
  const data=await page.evaluate(async name=>{
   const {cam,region,walls,data}=window.__roof
   const {corridors}=await import('/expansion/world/streets.ts')
   const id={ 'aiguo-west':'a9c335a3','aiguo-east':'b95f0edf','aiguo-street':'a9c335a3','dongjie':'66f6334d','jiadi':'39f958f3','xianhou':'2ca5fadb',shenghong:'93c6cad4',junction:'6eac4830'}[name]
   const {points}=corridors.find(c=>c.id.endsWith(id??'66f6334d'))
   let samples=0
   const failures=[]
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],steps=Math.ceil(Math.hypot(u-x,v-z))
    for(let j=i===1?0:1;j<=steps;j++){
     const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps
     samples++
     if(region.floor(a,b)===null||walls.obstructed(a,b,0,.65)){
      const boxes=walls.around(a,b).filter(o=>Math.abs((a-o.x)*o.c+(b-o.z)*o.s)<o.u+.65&&Math.abs((b-o.z)*o.c-(a-o.x)*o.s)<o.v+.65)
      failures.push({x:a,z:b,floor:region.floor(a,b),boxes})
     }
    }
   }
   return {camera:cam.position.toArray(),id,levels:region.levels.slice(),houses:data.houses.length,samples,failures}
  },name)
  console.log(name,data.houses,data.samples,data.failures.length,data.failures.slice(0,2))
  report.push({name,index,eye,target,fov,...data})
  await page.screenshot({path:dir+name+'.jpg',quality:93})
  await writeFile(dir+'report.json',JSON.stringify(report,null,2))
  if(lod!=null)assert.equal(data.levels[index],lod,name)
 }
 assert.deepEqual(errors,[])
 if(stage==='road-after')for(const row of report)assert.deepEqual(row.failures,[],row.name)
}finally{await browser?.close();await vite.close()}


