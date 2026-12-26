// Run from v0.2 with node 验证/古城/通行.mjs. No change to game state or source.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const server=await createServer({server:{host:'127.0.0.1',port:5399,strictPort:false,hmr:false},logLevel:'error'})
try{
 await server.listen()
 const p=await browser.newPage({viewport:{width:960,height:540}})
 await p.goto(server.resolvedUrls.local[0])
 await p.waitForFunction(()=>window.quanzhou)
 const result=await p.evaluate(async()=>{
  const {Bounds,Pen}=await import('/src/geometry.ts'),{city}=await import('/src/city.ts')
  const {clockTower,monastery}=await import('/src/landmarks.ts')
  const {streetLife,letterBox}=await import('/src/actors.ts')
  const scene={add(){}},data=await (await fetch('/west.json')).json(),walls=new Bounds()
  city(scene,data,walls);clockTower(scene,walls);monastery(scene,data,walls)
  letterBox(scene,walls);streetLife(scene,data,walls)
  walls.add(-560.1,-97,.43,.38,-.48,1.73)
  const tests=[]
  const local=new Pen().at(0,0,.15)
  function trace(name,path,y=0,r=.34,hit=false){
   let count=0,miss=0,first
   for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],n=Math.ceil(Math.hypot(a-c,b-d)*10)
    for(let j=0;j<=n;j++){
     count++
     const x=a+(c-a)*j/n,z=b+(d-b)*j/n
     if(walls.obstructed(x,z,y,r)!==hit){miss++;first??=[x,z]}
    }
   }
   tests.push({name,count,miss,first})
  }
  const west=data.roads.find(r=>r.id==='166164157')
  trace('钟楼南绕至西街',[[24,8.4],[15,6.9],[6,5.1],[1,4.3],[-3,3.24],[-6,1.82],...west.p.slice(0,6)])
  for(const [id,n] of [['1508872243','北巷'],['1582797704','南巷'],['1582797705','取信点南巷']]){
   const points=data.roads.find(r=>r.id===id).p
   const [a,b]=id==='1508872243'?points:points.toReversed()
   const l=Math.hypot(a[0]-b[0],a[1]-b[1])
   trace(n,[a,[a[0]+(b[0]-a[0])*18/l,a[1]+(b[1]-a[1])*18/l]])
  }
  trace('山门中轴',[[-562.69,-86.82],[-562.17,-100.65],[-562.1,-119.4]])
  trace('西街南廊',[-24.33,-65.98].map(x=>local.point(x,9.55)),0,.336)
  trace('西街北廊',[-28.49,-59.1].map(x=>local.point(x,-12.55)),0,.336)
  trace('廊下人眼',[-24.33,-65.98].map(x=>local.point(x,9.55)),1.68,.23)
  trace('檐口挡镜头',[-24.33,-65.98].map(x=>local.point(x,9.55)),4.17,.23,true)
  trace('店面不可穿过',[-24.33,-65.98].map(x=>local.point(x,10.77)),0,.31,true)
  trace('钟楼地基',[[-1.41,0],[1.41,0]],0,.31,true)
  trace('钟楼中层',[[-1.33,0],[1.33,0]],6.13,.22,true)
  const codes=data.fronts.map(f=>f.code)
  return {tests,codes,width:west.w,entries:data.houses.filter(h=>h[5]>=100).length,unique:new Set(codes).size}
 })
 console.log(result)
 await writeFile(new URL('通行检查.json',import.meta.url),JSON.stringify(result,null,2))
 assert.equal(result.entries,result.unique);assert.equal(result.width,7)
 assert.ok(result.tests.every(t=>!t.miss))
}finally{await browser.close();await server.close()}

