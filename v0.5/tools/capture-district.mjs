// Compare the same seven street types in the offline release and the P1 archive.
// Camera input goes through the native V / Enter and drag handlers.
import {chromium} from 'playwright'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve('验收/全图街区P1.5')
const candidates=[
 {
  "id": "region-lot:5173",
  "x": 997.3,
  "z": 733.4,
  "w": 19.7,
  "d": 12.7,
  "a": 2.013,
  "h": 9,
  "town": "鲤城区/鲤中街道",
  "street": "lc-r2-osm-road-lc-36921c579e77969d",
  "zone": 1
 },
 {
  "id": "q5-d-4d8af16c8628ccd8",
  "x": 32128.1278,
  "z": -23680.2242,
  "w": 8.35,
  "d": 12,
  "a": -0.0095403,
  "h": 22.15,
  "town": "泉港区/山腰街道",
  "street": "q5-c-d7b9a43ff535f300",
  "zone": 2
 },
 {
  "id": "q5-i-a4ab376e99837bc5",
  "x": -29368.6862,
  "z": 25.4421,
  "w": 16.16,
  "d": 10.9,
  "a": 1.0109123,
  "h": 10.45,
  "town": "南安市/东田镇",
  "street": "q5-c-8b0a618820245910",
  "zone": 3
 },
 {
  "id": "q5-i-4df7a87268a70c92",
  "x": -10778.3663,
  "z": -14101.777,
  "w": 14.59,
  "d": 9.57,
  "a": 2.3004723,
  "h": 10.2,
  "town": "南安市/康美镇",
  "street": "q5-c-97451b995b1b3466",
  "zone": 4
 },
 {
  "id": "q5-i-777431a44be9b2b1",
  "x": 41122.3504,
  "z": -4717.9517,
  "w": 16.17,
  "d": 8.02,
  "a": 0.4867139,
  "h": 9.9,
  "town": "惠安县/小岞镇",
  "street": "q5-c-f02ecc1a7e2ddfce",
  "zone": 5
 },
 {
  "id": "q5-i-cb45a24092b32447",
  "x": 13415.1957,
  "z": 21729.499,
  "w": 28.15,
  "d": 12.14,
  "a": 2.3560531,
  "h": 9.3,
  "town": "石狮市/锦尚镇",
  "street": "q5-c-2a299eaae53efc61",
  "zone": 6
 },
 {
  "id": "q5-i-59c455993528f6f7",
  "x": -29859.1761,
  "z": -11591.1051,
  "w": 15.53,
  "d": 10.82,
  "a": 0.7896931,
  "h": 10.2,
  "town": "南安市/仑苍镇",
  "street": "q5-c-e78980e865e4c61c",
  "zone": 7
 }
]
const extra=process.argv.includes('--courts')
const other=JSON.parse(await readFile(resolve(root,'抽查点.json'),'utf8'))
const points=extra?[
 ['north','region-lot:2555',13.95,8.43,24,32,35],
 ['urban','region-lot:5535',-9.4,7.44,-29,35,44],
 ['bay','base-lot:187',18.4,8.14,29,43,47],
]:[
 ['brick','region-lot:5173',-11.3,5.9,11,17,21],
 ['estate','q5-d-4d8af16c8628ccd8',10,5.04,16,21,26],
 ['market','q5-i-a4ab376e99837bc5',10,5.49,17,22,23],
 ['village','q5-i-4df7a87268a70c92',10,6,12,18,22],
 ['coast','q5-i-777431a44be9b2b1',9,4.63,14,17,18],
 ['works','q5-i-cb45a24092b32447',13,5.7,19,23,24],
 ['hill','q5-i-59c455993528f6f7',9.3,4.64,12,16,18],
]
const browser=await chromium.launch({channel:'chrome'})
const viewport={width:1440,height:810}
try{
 const requested=process.argv.slice(2).filter(x=>x!=='--courts')
 for(const version of requested.length?requested:['全图','P1']){
  const out=resolve(root,version,extra?'楼间':'街区'),report={version,errors:[],viewport,shots:[]}
  await mkdir(out,{recursive:true})
  const file=resolve(root,version==='P1'?'../新华路P1.5/P1':version,'网上泉州·百镇漫游.html')
  const page=await browser.newPage({offline:true,viewport,deviceScaleFactor:1})
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))report.errors.push(m.text().slice(0,300))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
  await page.addInitScript(()=>{
   const bus=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
   bus.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
   window.city=()=>scenes.find(s=>s.userData.buildingStream)
   window.framesFor=async n=>{while(n-->0)await new Promise(requestAnimationFrame)}
  })
  const wait=n=>page.evaluate(n=>window.framesFor(n),n)
  await page.goto(pathToFileURL(file).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
  await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:120000})
  await page.addStyleTag({content:'body > :not(#world){visibility:hidden!important}'})
  await wait(12)
  async function turn(yaw,pitch){
   const [dx,dy]=await page.evaluate(([yaw,pitch])=>{
    const q=window.quanzhou.state,[x,y,z]=q.camDirection
    const a=(q.god?Math.atan2(x,z):q.yaw)-yaw
    return [Math.round(Math.atan2(Math.sin(a),Math.cos(a))/.0041),Math.round(q.god?(Math.asin(y)-pitch)/.0034:-pitch)]
   },[yaw,pitch])
   const x=Math.max(32,Math.min(1410,Math.round(720-dx/2))),y=Math.max(24,Math.min(785,Math.round(405-dy/2)))
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy);await page.mouse.up()
   await wait(3)
  }
  for(const [key,id,lateral,forward,oblique,distance,high] of points){
   const b=(extra?other:candidates).find(r=>r.id===id)
   assert.ok(b)
   for(const walk of [false,true]){
    const k=key+(walk?'-walk':'-air'),u=walk?lateral:oblique,v=walk?forward:distance
    const c=Math.cos(b.a),s=Math.sin(b.a)
    const x=b.x+c*u-s*(v+b.d/2),z=b.z+s*u+c*(v+b.d/2)
    const yaw=Math.atan2(b.x-s*b.d/2-x,b.z+c*b.d/2-z)
    const height=walk?12:high
    const ok=await page.evaluate(([x,z,h])=>{
     const q=window.quanzhou
     for(let k=0;k<6&&q.state.hour!==15.5;k++)document.getElementById('time').click()
     return q.terrain.viewSite(x-5,z-5,h,5)
    },[x,z,height])
    assert.ok(ok,b.town)
    await wait(20)
    await turn(yaw,Math.atan2(b.h*.39-height,Math.hypot(u,v)))
    if(walk){
     await page.keyboard.press('Enter');await wait(7)
     await turn(yaw,Math.min(95,34+b.h*2.1))
    }
    await wait(40)
    const state=await page.evaluate(async()=>{
     const samples=[],tris=[],calls=[]
     let prev=performance.now()
     for(let i=0;i<26;i++){
      await new Promise(requestAnimationFrame)
      const now=performance.now(),q=window.quanzhou.state
      samples.push(+(now-prev).toFixed(2));prev=now;tris.push(q.tris);calls.push(q.draw)
     }
     const {cam,camDirection,camFov,ride,god,x,z,hour}=window.quanzhou.state
     const {districts,buildingStream,pilot}=window.city().userData
     const mid=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]
     return {cam,camDirection,camFov,ride,god,x,z,hour,districts,buildingStream,pilot,medianTris:mid(tris),medianCalls:mid(calls),median:mid(samples),p95:samples[24]}
    })
    console.log(version,k,b.town,state.medianTris,state.median,state.p95,state.districts?.panels,state.districts?.props)
    report.shots.push({key:k,b,...state})
    await page.screenshot({path:resolve(out,k+'.jpg'),quality:95})
    await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n')
    assert.deepEqual(report.errors,[])
    assert.ok((!walk||!state.ride)&&state.god!==walk&&Math.abs(state.hour-15.5)<.15,k)
   }
  }
  await page.close()
 }
}finally{await browser.close()}
