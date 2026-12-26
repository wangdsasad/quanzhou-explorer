import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const out=n=>fileURLToPath(new URL(n,import.meta.url))
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:810},offline:true})
 await p.goto(new URL('基础预览.html',import.meta.url).href)
 await p.waitForSelector('#loading',{state:'detached',timeout:25000})
 const shot=async n=>p.screenshot({path:out(n+'.jpg'),quality:95})
 const report=[]
 for(const mode of ['跑步','骑行']){
  await p.keyboard.press('r')
  await p.waitForTimeout(360)
  await p.evaluate(()=>{
   window.framesLog=[]
   function tick(){
    const {x,z,yaw,cam:[a,y,b],pitch,back,ride}=window.quanzhou.state
    const ahead=-x*Math.sin(yaw)-z*Math.cos(yaw)
    const top=50-50*Math.sqrt(3)*Math.tan(Math.atan2(14.41-y,ahead+back)-pitch)
    const foot=50+50*Math.sqrt(3)*Math.tan(Math.atan2(y-.014,back-(ride?.566:0))+pitch)
    window.framesLog.push({x,z,ahead,back,top,foot,t:performance.now()})
    if(x> -32)requestAnimationFrame(tick)
   }
   tick()
  })
  if(mode==='跑步'){await p.keyboard.down('Shift');await p.keyboard.down('w')}
  else await p.keyboard.press('f')
  const wait=x=>p.waitForFunction(x=>quanzhou.state.x<=x,x,{timeout:16000})
  await wait(8.5);await shot('钟楼接近-'+mode)
  await wait(.78);await shot('钟楼经过-'+mode)
  await wait(-17);await shot('进入西街-'+mode)
  await wait(-33)
  await p.keyboard.up('w');await p.keyboard.up('Shift')
  const frames=await p.evaluate(()=>window.framesLog)
  const approach=frames.filter(a=>a.ahead>=0)
  const best=Math.min(...approach.map(a=>a.top)),bottom=Math.max(...approach.map(a=>a.foot))
  const dt=frames.slice(1).map((s,i)=>s.t-frames[i].t).sort((a,b)=>a-b)
  const medianFPS=1000/dt[Math.floor(dt.length*.5)]
  console.log(mode,best,bottom,medianFPS)
  report.push({mode,top:best,foot:bottom,medianFPS})
  assert.ok(best>0&&bottom<90)
 }
 await writeFile(out('钟楼转场.json'),JSON.stringify(report,null,2))
}finally{await b.close()}