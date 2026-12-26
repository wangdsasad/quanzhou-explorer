// Node 24 supports type stripping. The simulation has no DOM or WebGL dependencies.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Locomotion,gaitSpeeds,lowObstacle} from '../src/locomotion.ts'
const flat=()=>0
function trial(fps=60,id=0,floor=flat){
 const m=new Locomotion(floor)
 let x=0,z=0,heading=0,slip=0,checks=0,maxY=0
 m.setStyle(id);m.reset(x,z,floor(x,z),heading)
 function play(seconds,f,s,top,wall=Infinity){
  for(let frame=0;frame<Math.round(fps*seconds);frame++){
   for(let remain=1/fps;remain>1e-8;remain-=1/120){
    const dt=Math.min(remain,1/120),before=m.feet.map(o=>({...o}))
    m.plan(dt,heading,s,f,top,floor(x,z))
    heading=m.heading
    const dx=m.vx*dt,dz=Math.min(wall-z,m.vz*dt)
    x+=dx;z+=dz
    m.commit(dt,x,z,floor(x,z),dx,dz)
    maxY=Math.max(maxY,m.height)
    assert.ok(Number.isFinite(m.speed+heading+x+z+m.height+m.beat))
    for(const [i,foot] of m.feet.entries()){
     assert.ok(Number.isFinite(foot.x+foot.y+foot.z+foot.yaw+foot.pitch))
     if(!foot.fixed||!before[i].fixed)continue
     checks++
     slip=Math.max(slip,Math.hypot(foot.x-before[i].x,foot.z-before[i].z))
    }
   }
  }
  return {x,z,heading,slip,checks,maxY}
 }
 return {m,play}
}
const summary=[]
for(const speed of [gaitSpeeds.walk,gaitSpeeds.jog,gaitSpeeds.run]){
 const {m,play}=trial(120)
 play(1,1,0,speed)
 let toeOff=0,flight=0
 for(let frame=0;frame<240;frame++){
  const before=m.feet.map(f=>({fixed:f.fixed,y:f.up,pitch:f.pitch+f.rock}))
  play(1/120,1,0,speed)
  if(m.feet.every(f=>!f.fixed))flight++
  for(const [i,f] of m.feet.entries()){
   if(before[i].fixed&&!f.fixed){
    assert.ok(Math.abs(f.up-before[i].y)<.001,'ankle height must be continuous at toe-off')
    assert.ok(Math.abs(f.pitch-before[i].pitch)<.001,'ankle rotation must be continuous at toe-off')
    toeOff++
   }
  }
 }
 assert.ok(toeOff>=3)
 if(speed===gaitSpeeds.walk)assert.equal(flight,0)
 else assert.ok(flight>0)
}
for(const [name,speed] of Object.entries(gaitSpeeds)){
 const distances=[]
 for(const fps of [30,60,120]){
  for(let id=0;id<5;id++){
   const {m,play}=trial(fps,id)
   const moving=play(2,1,0,speed)
   assert.ok(Math.abs(m.speed-speed)<1e-5)
   assert.ok(m.contacts>=3)
   const stop=play(.95,0,0,speed)
   const dist=stop.z-moving.z
   assert.ok(m.feet.every(f=>f.fixed),'feet planted at rest')
   assert.ok(m.speed===0&&m.mode==='idle')
   assert.ok(stop.checks>35&&stop.slip<.02)
   if(name==='walk')assert.ok(dist>.1&&dist<.18)
   if(name==='run')assert.ok(dist>.4&&dist<.65)
   distances.push(stop.z)
   if(fps===60&&id===0)summary.push({name,speed,brakingMetres:+dist.toFixed(4),lockedSlip:stop.slip})
  }
 }
 assert.ok(Math.max(...distances)-Math.min(...distances)<1e-5,'distance is independent of refresh and costume')
}
{
 const {m,play}=trial()
 const start=play(1,1,0,4.65)
 const turn=play(.1,-1,0,4.65)
 assert.ok(turn.z>start.z&&m.mode==='pivot','do not race backwards before turning')
 const planted=play(.12,-1,0,4.65)
 assert.ok(m.feet.some(f=>f.fixed)&&planted.slip<.02)
 const end=play(.9,-1,0,4.65)
 assert.ok(end.z<start.z-1.5&&Math.cos(end.heading)<-.99&&Math.abs(end.x)<.3)
}
{
 const {m,play}=trial()
 play(.75,1,0,4.65,1.65)
 assert.ok(m.stumble>.35&&m.impact>.1,'fast head-on collision triggers a catch step')
 play(.7,1,0,4.65,1.65)
 assert.ok(m.stumble<.001)
 assert.ok(m.brace>.9&&m.mode==='blocked')
 const {beat,contacts}=m
 const stopped=play(1,1,0,4.65,1.65)
 assert.equal(stopped.z,1.65)
 assert.equal(m.beat,beat);assert.equal(m.contacts,contacts)
}
{
 const {m,play}=trial()
 m.requestJump()
 play(.05,0,0,0);assert.ok(m.load>0&&m.height===0)
 const top=play(.4,0,0,0);assert.ok(top.maxY>.95&&m.mode==='jump'&&m.feet.every(f=>!f.fixed))
 play(.35,0,0,0);assert.ok(m.height===0&&m.landing>.45&&m.contacts===1)
 play(.5,0,0,0);assert.equal(m.mode,'idle')
}
{
 const low=d=>d>=.25&&d<1.54?'low':'free'
 const path=lowObstacle(0,low)
 assert.ok(path&&path.end>1.8)
 assert.equal(lowObstacle(0,d=>d>=1.74?'blocked':low(d)),undefined)
 assert.equal(lowObstacle(0,d=>d>.6?'low':'free'),undefined)
 assert.equal(lowObstacle(0,d=>d>.6?'blocked':'free'),undefined)
 const {m,play}=trial(120)
 m.requestJump(path)
 let landing,above=0
 for(let i=0;i<100;i++){
  landing=play(1/120,1,0,1.56)
  if(low(landing.z)==='low'){
   assert.ok(m.vault>0&&m.height>.92)
   above++
  }
 }
 assert.ok(above>20&&m.height===0&&landing.z>=path.end)
}
{
 const slope=(x,z)=>.13*z
 const {m,play}=trial(60,1,slope)
 play(2,1,0,1.56)
 assert.ok(m.slope>.1)
 for(const f of m.feet.filter(f=>f.fixed)){
  assert.ok(Math.abs(f.y-slope(f.x,f.z))<.001&&f.pitch<-.1)
 }
 m.reset(100,-200,0,0)
 assert.ok(m.speed===0&&m.height===0&&m.feet.every(f=>Math.abs(f.x-100)<.15&&f.fixed))
}
console.table(summary)
console.log('OK: 5 characters × 4 gaits × 3 frame rates, braking, pivot, collision, recovery, jump, vault, slope and reset.')

// Exercise the rendered rig as well as the foot planner. A locked foot can
// have zero drift while an overextended leg still snaps the torso upwards.
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const {protagonist}=await server.ssrLoadModule('/src/actors.ts')
 const rows=[],dt=1/120
 for(let id=0;id<5;id++){
  const actor=protagonist(id),chest=actor.root.getObjectByName('chest'),hips=actor.root.getObjectByName('pelvis')
  let jogPeak=0
  for(const gait of ['jog','run']){
   const speed=gaitSpeeds[gait],{m,play}=trial(120,id)
   play(1.5,1,0,speed)
   let previous,hipDelta=0,peak=0,peakPhase=0,reach=0
   for(let frame=0;frame<360;frame++){
    play(dt,1,0,speed)
    actor.perform(m)
    const pose=actor.jointState()
    if(previous)hipDelta=Math.max(hipDelta,Math.abs(pose.hip-previous.hip))
    previous=pose
    for(const [i,foot] of m.feet.entries()){
     const phase=(m.beat+i)%2,shoe=pose.shoes[i]
     reach=Math.max(reach,shoe.reach)
     if(shoe.world[1]>peak){peak=shoe.world[1];peakPhase=phase}
     if(foot.fixed&&phase<.04){
      assert.ok(foot.forward<.25&&Math.abs(foot.lateral)<.075,'strike under the hips')
      assert.ok(chest.rotation.y*hips.rotation.y<0&&foot.side*hips.rotation.y<0,'opposite shoulder leads')
     }
    }
   }
   assert.ok(hipDelta<.008&&reach<.82,'soft landing without a locked knee or a pelvis pop')
   assert.ok(peakPhase>.8&&peakPhase<1.14,'heel recovers before the knee passes the hip')
   if(gait==='jog')jogPeak=peak
   else assert.ok(peak>jogPeak+.07,'sprint has a stronger heel recovery')
   rows.push({id,gait,maxHipStepMM:+(hipDelta*1000).toFixed(2),anklePeakM:+peak.toFixed(3),maxLegM:+reach.toFixed(3)})
   // Interrupt different parts of the stride, including double flight.
   for(const frame of [127,143,151,161,167])for(const action of ['walk','stop','reverse']){
    const next=trial(120,id)
    next.play(frame*dt,1,0,speed)
    actor.perform(next.m)
    let y=hips.position.y
    for(let k=0;k<100;k++){
     next.play(dt,action==='stop'?0:action==='reverse'?-1:1,0,action==='walk'?gaitSpeeds.walk:speed)
     actor.perform(next.m)
     assert.ok(Math.abs(hips.position.y-y)<.02,`${id} ${gait}→${action} at ${frame}+${k}: hip discontinuity`)
     y=hips.position.y
    }
    if(action==='stop')assert.ok(next.m.feet.every(f=>f.fixed)&&next.m.mode==='idle')
   }
  }
 }
 console.table(rows)
 console.log('OK: running pose, knee reach, heel recovery, shoulder timing and interrupted strides.')
}finally{await server.close()}
