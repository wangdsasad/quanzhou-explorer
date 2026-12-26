import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {FerryTrip,boardingAt,metresBetween} from '../../src/ferryMotion.ts'
const routes=JSON.parse(await readFile('src/roadRouterFerries.json','utf8'))
const tests=[]
for(const r of routes)for(const reverse of [false,true]){
 const a=reverse?r.island:r.main,b=reverse?r.main:r.island
 assert.equal(!!boardingAt(routes,a,()=>false),false)
 assert.equal(!!boardingAt(routes,[a[0]+4.01,a[1]],()=>true),false)
 const start=[a[0]-.62,a[1]+.14]
 const dock=boardingAt(routes,start,()=>true)
 assert.ok(dock&&dock.reverse===reverse)
 for(const fps of [12,30,60,120]){
  for(let gear=0;gear<4;gear++){
   const t=new FerryTrip(dock,start,0,0)
   for(let i=0;i<gear;i++)t.cycleRate()
   assert.equal(t.rate,[1,5,20,60][gear])
   assert.equal(t.leave(),false)
   assert.equal(t.returnTrip(),false)
   let frames=0,maxDelta=0,last=t.remaining
   while(t.phase!=='landed'){
    if(t.phase==='arrived')assert.equal(t.leave(),true)
    const p=t.passenger
    t.step(1/fps)
    if(t.phase==='sailing'){
     assert.equal(t.leave(),false)
     assert.ok(metresBetween(t.vessel,t.passenger)<.000001)
    }
    maxDelta=Math.max(maxDelta,metresBetween(p,t.passenger))
    assert.ok(t.remaining<=last+.000001)
    last=t.remaining
    assert.ok(++frames<fps*600)
   }
   assert.ok(maxDelta<=t.total/9/fps+.000001)
   assert.deepEqual(t.passenger,b)
   assert.ok(t.remaining<.001)
   tests.push({id:r.id,reverse,rate:t.rate,fps,frames,maxDelta,seconds:frames/fps})
  }
 }
 const t=new FerryTrip(dock,start,0,0)
 while(t.phase!=='arrived')t.step(1/30,true)
 assert.equal(t.returnTrip(),true)
 assert.equal(t.leave(),false)
 while(t.phase!=='arrived')t.step(1/30,true)
 assert.equal(t.leave(),true)
 while(t.phase!=='landed')t.step(1/30)
 assert.deepEqual(t.passenger,a)
}
assert.equal(tests.length,64)
await writeFile('tests/integration/ferry-motion.json',JSON.stringify(tests,null,2))
console.log('PASS',tests.length,'frame rate/speed/direction combinations and four berth turnarounds')
