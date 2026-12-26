import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:810},offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 await p.goto(new URL('基础预览.html',import.meta.url).href)
 await p.waitForSelector('#loading',{state:'detached',timeout:25000})
 const key=k=>p.keyboard.press(k)
 const shot=async (name,ms=360)=>{
  await p.waitForTimeout(ms)
  const s=await p.evaluate(()=>quanzhou.state)
  console.log(name,s.distance,s.cam,s.draw,s.tris)
  await p.screenshot({path:fileURLToPath(new URL(name+'.jpg',import.meta.url)),quality:95})
 }
 const spawn=i=>p.evaluate(i=>quanzhou.spawn(i),i)
 await key('b');await shot('雨中钟楼',2720)
 await spawn(1);await shot('雨中西街')
 await key('n');await key('n');await shot('西街雨夜',2580)
 await spawn(0);await shot('钟楼夜雨')
 await key('b');await shot('夜色钟楼',2730)
 await spawn(1);await shot('西街灯火')
 await key('n');await key('n');await key('n');await shot('西街日暮',2680)
 await key('n');await key('n');await key('n')
 await spawn(0);await p.waitForTimeout(200)
 for(const [i,title] of ['泉州钟楼','西街','小西埕','开元寺','东塔','西塔'].entries()){
  await key('m')
  await p.getByRole('button',{name:'导航至'+title}).click()
  await p.waitForTimeout(210)
  const s=await p.evaluate(()=>quanzhou.state)
  console.log(title,s.manual,s.distance)
  assert.ok(s.distance>0&&s.manual===i)
 }
 await key('m');await shot('西塔导航')
 await key('Escape')
 await key('r');await spawn(2);await p.waitForTimeout(330)
 await p.mouse.move(970,420);await p.mouse.down();await p.mouse.move(204,420,{steps:9});await p.mouse.up()
 await p.keyboard.down('s');await p.waitForTimeout(1900);await p.keyboard.up('s')
 await shot('靠墙机位')
 const tight=await p.evaluate(()=>quanzhou.state)
 assert.ok(tight.back<4)
 await p.keyboard.down('w');await p.waitForTimeout(2600);await p.keyboard.up('w')
 await shot('离墙机位')
 assert.ok((await p.evaluate(()=>quanzhou.state)).back>tight.back)
 assert.deepEqual(errors,[])
}finally{await b.close()}
