import assert from 'node:assert/strict'
import {SedanMotion,idle} from '../src/car/motion.ts'
const world={test:()=>''}

function test(hz){
 const p=new SedanMotion()
 function drive(s,keys){
  const input={...idle(),...keys}
  for(let frame=0;frame<Math.round(s*hz);frame++){
   for(let i=0;i<120/hz;i++)p.step(1/120,input,world)
  }
 }
 drive(1,{turn:1})
 assert.equal(p.a,0)
 drive(1,{})
 drive(3.5,{w:true})
 assert.equal(p.speed,60/3.6)
 drive(12/30,{w:true,turn:1});drive(.1,{w:true})
 drive(12/30,{w:true,turn:-1});drive(.1,{w:true})
 assert.ok(Math.abs(p.a)<1e-6&&p.steer===0)
 const change=p.x
 assert.ok(Math.abs(change-3.18)<.04)
 const start=p.travel
 drive(2,{s:true})
 assert.ok(p.speed<0&&p.reverse)
 const brake=p.travel-start
 assert.ok(Math.abs(brake-17.95)<.08)
 drive(.8,{s:true})
 assert.equal(p.speed,-22/3.6)
 drive(.8,{w:true})
 assert.ok(p.speed>0&&!p.reverse)
 drive(1,{stop:true})
 assert.ok(!p.speed)
 drive(.1,{s:true})
 assert.ok(p.speed<-.79)
 drive(1,{stop:true})
 drive(3,{w:true,slow:true});drive(.4,{w:true})
 assert.equal(p.speed,1)
 const at=p.travel
 drive(.7,{})
 const stop=p.travel-at
 assert.ok(Math.abs(stop-.25)<.002)
 drive(9,{w:true,fast:true})
 assert.equal(p.speed,100/3.6)
 const e=p.travel
 drive(3,{stop:true})
 assert.ok(!p.speed)
 const emergency=p.travel-e
 assert.ok(Math.abs(emergency-29.04)<.1)
 // Keyboard test: one tap nudges the heading, holding turns tightly, and
 // reversing while held leaves virtually no drift at the end of the S.
 p.place({x:0,z:0,a:0})
 drive(3.5,{w:true})
 drive(.1,{w:true,turn:1})
 const first=p.a*180/Math.PI
 assert.ok(first>3&&first<4)
 drive(1.5,{w:true,turn:1})
 const full=p.steer
 assert.ok(full>.16&&full<.17)
 const left=p.a
 drive(1/30,{w:true,turn:-1})
 assert.ok(p.steer<0&&p.a<left)
 drive(2/30,{w:true,turn:-1})
 assert.equal(p.steer,-full)
 drive(1.5,{w:true,turn:-1})
 const turning=p.a
 drive(2/30,{w:true})
 assert.equal(p.steer,0)
 assert.ok(Math.abs(p.a)<.013)
 const extra=(turning-p.a)*180/Math.PI
 assert.ok(extra<.75)
 drive(.1,{w:true,turn:-1})
 drive(.1,{w:true})
 const a=p.a
 drive(.5,{w:true})
 assert.equal(p.a,a)
 return {change,brake,stop,emergency,first,extra}
}
const result=test(120)
for(const hz of [30,60])assert.deepEqual(test(hz),result)
console.log('PASS · 30/60/120 fps, distances in metres',result)

// No stale steering, even if the previous turn was held for seconds and
// the new key was only sampled for a single physics tick.
for(const kmh of [3.6,30,60,100])for(const side of [-1,1])for(const gap of [0,1,2,3,4,8]){
 const car=new SedanMotion()
 car.speed=kmh/3.6
 const tick=turn=>car.step(1/120,{...idle(),turn,w:true,slow:kmh===3.6,fast:kmh===100},world)
 for(let i=0;i<360;i++)tick(side)
 for(let i=0;i<gap;i++)tick(0)
 const a=car.a
 tick(-side)
 assert.ok(side*car.steer<0&&side*(car.a-a)<0)
}
console.log('PASS · both directions turn on first tick after 3 s of full lock')
