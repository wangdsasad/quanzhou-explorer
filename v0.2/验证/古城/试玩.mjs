import {chromium} from 'playwright'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const file=n=>fileURLToPath(new URL(n,import.meta.url))
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[],log=[]
let server
try{
 const offline=process.argv[2]==='offline'
 if(!offline){server=await createServer({server:{host:'127.0.0.1',port:5397,strictPort:false,hmr:false},logLevel:'error'});await server.listen()}
 const p=await browser.newPage({viewport:{width:1600,height:900},offline})
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 p.on('request',r=>{if(offline&&r.url().startsWith('http'))errors.push(r.url())})
 await p.goto(offline?new URL('古城预览.html',import.meta.url).href:server.resolvedUrls.local[0])
 await p.waitForFunction(()=>window.quanzhou!=null,null,{timeout:35000})
 const get=()=>p.evaluate(()=>window.quanzhou.state)
 const key=k=>p.keyboard.press(k)
 const wait=async(fn,timeout=22000)=>p.waitForFunction('('+fn+')(window.quanzhou.state)',undefined,{timeout})
 async function shot(name){
  await p.waitForTimeout(370)
  const {x,z,cam,tris,draw,ride,cruise,stage}=await get()
  log.push({name,x,z,cam,tris,draw,ride,cruise,stage});console.log(name,x,z,stage)
  await p.screenshot({path:file(name+'.jpg'),quality:94})
 }
 if(offline){
  await shot('01-钟楼出发')
  await key('h');const event=p.waitForEvent('download');await p.locator('#dataLink').click()
  const data=await event;assert.deepEqual(await readFile(await data.path()),await readFile(file('../../public/west.json')))
  await key('Escape');await p.keyboard.down('Shift');await p.keyboard.down('w')
  await wait(s=>s.x<-29);await p.keyboard.up('w');await p.keyboard.up('Shift');await shot('02-步行过街')
  await key('r');await key('f')
  await wait(s=>s.x<-45);await shot('03-西街骑行')
  await wait(s=>s.stage>=1,40000);await shot('04-过茶铺')
  await wait(s=>s.stage===2,120000);await shot('05-开元寺')
  await key('f');await wait(s=>s.x>15.9&&s.cruise===0,150000)
  await shot('06-返回钟楼')
 }else{
  await shot('07-浏览器钟楼')
  await key('v')
  // Set only the spawn position in this test tab. Normal game camera, geometry, time and textures.
  const view=async (name,x,z,u,v,tilt=0)=>{
   await p.evaluate(async([x,z,yaw])=>{
    const {places}=await import('/src/map.ts')
    places[0][1]=x;places[0][2]=z;places[0][3]=yaw;window.quanzhou.spawn(0)
   },[x,z,Math.atan2(u-x,v-z)])
   await p.waitForTimeout(170)
   if(tilt){
    await p.mouse.move(800,450);await p.mouse.down();await p.mouse.move(800,450-tilt,{steps:3});await p.mouse.up()
   }
   await shot(name)
  }
  await view('08-西街入口',13,2.77,-2,-.65,28)
  await view('09-中山中路北望',-4,16,0,0,45)
  await view('10-西街回望',-15,.52,3,1,38)
  await view('11-中山北路南望',3.5,-16,0,0,34)
  await view('12-北侧转角',-18,-7,-30,-19,43)
  await view('13-南侧红砖',-36,-6,-49,2,50)
  await view('14-北侧骑楼',-54,-11,-53,-21,53)
  await view('15-柱廊',-36,4.21,-49,2.24)
  await view('16-影剧院方向',-84,-11,-62,-7,16)
  await view('17-西街百米',-104,-15,-79,-11,27)
  await view('18-百货大楼',-5,6,20,-14,57)
  await view('19-开元寺山门',-562,-88.8,-562,-105,34)
  await key('n');await key('n')
  await view('20-夜间街口',9,3,0,0,62)
 }
 assert.deepEqual(errors,[])
 await writeFile(file(offline?'离线检查.json':'浏览检查.json'),JSON.stringify(log,null,2))
}finally{console.log(errors);await browser.close();await server?.close()}
