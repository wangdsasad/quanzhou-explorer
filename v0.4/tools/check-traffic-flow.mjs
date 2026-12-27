import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import district from '../public/west.json' with {type:'json'}
const loader=registerHooks({
 resolve(name,context,next){
  return next(name.startsWith('.')&&!/\.\w+$/.test(name)?name+'.ts':name,context)
 }
})
const {trafficFlow,fleet,capacity}=await import('../src/traffic/flow.ts')
const {oldTownLanes}=await import('../src/traffic/lanes.ts')
const {outerLanes}=await import('../src/traffic/outerLanes.ts')
const {townLanes}=await import('../src/traffic/towns.ts')
loader.deregister()
let seed=86094
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const walls={obstructed:()=>false}
const routes=oldTownLanes(district,outerLanes(walls),walls)
const pick=fleet(rand)
for(let i=0;i<50;i++)assert.equal(new Set(Array.from({length:5},pick.color)).size,5)
for(const [hour,want] of [[15,[3,1,5,4,5,2]],[12,[5,2,3,3,5,2]],[7,[3,1,8,3,3,2]]]){
 const counts=[0,0,0,0,0,0]
 for(let i=0;i<20;i++)counts[pick.model(hour)]++
 assert.deepEqual(counts,want)
}
const flow=trafficFlow(routes,walls,rand)
const ctx={player:{x:16.7,z:8.06},ride:true,hour:15,low:false,people:[]}
const step=(dt=1/30)=>flow.tick(dt,ctx)
for(const [x,z] of [[16.7,8.06],[45,11.62],[137.75,-470],[97.5,-988],[169.5,-1498],[-92,-12.53],[-370,-55],[-8000,7200]]){
 flow.clear()
 ctx.player={x,z}
 const data=step(0),cars=data.filter(a=>a.car).length
 console.log('Spawn',x,z,cars,data.length-cars,data.filter(a=>a.path.kind==='walk').length)
 if(x>=0){assert.equal(cars,capacity/2);assert.equal(data.length,capacity)}
 if(x===-8000)assert.equal(data.length,0)
}
function run(label,x,z,low=false){
 ctx.player={x,z}
 ctx.low=low
 ctx.car=label==='Drive'||low?{x,z,a:-1.785,speed:0}:undefined
 flow.clear()
 const n=3600
 let cars=0,bikes=0,walk=0,waiting=0,high=0,frames=0,empty=0,collisions=0
 const colors=new Set(),times=[]
 for(let f=0;f<n;f++){
  const t=performance.now()
  const list=step()
  times.push(performance.now()-t)
  high=Math.max(high,list.length)
  let c=0,b=0
  for(const a of list){
   assert.ok(Number.isFinite(a.x+a.z+a.y+a.speed+a.yaw))
   if(a.car)c++
   else{
    b++
    if(a.shape===1)colors.add(a.paint)
    if(a.path.kind==='walk')walk++
   }
   if(a.wait>5)waiting++
   if((x-a.x)**2+(z-a.z)**2<(a.width+.32)**2)collisions++
  }
  if(c!==b)frames++
  if(!list.length)empty++
  cars+=c;bikes+=b
 }
 times.sort((a,b)=>a-b)
 const avg=k=>+(k/n).toFixed(3)
 console.log(label,{cars:avg(cars),bikes:avg(bikes),walk:avg(walk),waiting:avg(waiting),high,unbalanced:frames,colors:[...colors],empty,collisions,p95:times[n*.95].toFixed(4)+'ms'})
 assert.ok(high<=capacity)
 assert.equal(empty,0)
 assert.equal(collisions,0)
 if(x>=0){
  assert.ok(frames<n*.01&&walk>bikes/2&&waiting<n*.2)
  assert.equal(high,low?16:28)
 }else assert.equal(cars,0)
}
run('Clock',16.7,8.06)
run('Drive',45,11.62)
run('Low',45,11.62,true)
run('Approach',97.5,-988)
run('West Street',-200,-32)
// Continuous travel, teleports and a distant view must keep the pool bounded.
flow.clear()
ctx.player={x:16.7,z:8}
ctx.hour=18
const liveries=new Set()
for(let i=0;i<100;i++){
 flow.clear()
 for(const a of step(0))if(!a.car&&a.shape===1)liveries.add(a.paint)
}
assert.equal(liveries.size,5)
for(let i=0;i<400;i++){
 ctx.player.x=16.7+i*.35
 ctx.player.z=8+i*.078
 assert.ok(step().length<=capacity)
}
ctx.player={x:-8100,z:9000}
assert.equal(step().length,0)
console.log('PASS · ordinary, meal, morning, all five paints, moving pool and teleports')

// The same source line crosses several grid cells, with a cut in its middle.
// Neither a survey vertex nor a downloaded traffic graph is required nearby.
const axis=[[-1200,3000],[1200,3000]]
const dry={roads:[[8,1,0,axis]],offset:0,cuts:new Map(),floor:()=>0,corridors:[{points:axis}]}
function townPaths(changes={},x=0,z=3000){
 const build=townLanes({...dry,...changes},walls)(x,z)
 let part
 do{part=build.next()}while(!part.done)
 return part.value
}
const cars=lanes=>lanes.filter(l=>l.kind==='car')
assert.equal(cars(townPaths()).length,2)
assert.equal(cars(townPaths({roads:[[5,0,0,axis]]})).length,1)
assert.equal(cars(townPaths({roads:[[4,0,0,axis]]})).length,0)
assert.equal(townPaths({roads:[[8,1,1,axis]]}).length,0)
assert.equal(townPaths({access:new Uint8Array([2])}).length,0)
assert.equal(townPaths({floor:()=>null}).length,0)
assert.equal(townPaths({},0,8000).length,0)
for(const d of [1,-1]){
 const ways=townPaths({directions:new Int8Array([d])})
 assert.equal(cars(ways).length,1)
 for(const {points} of ways)assert.equal(Math.sign(points.at(-1)[0]-points[0][0]),d)
}
const cut=new Map([[0,new Map([[0,[{start:1180,end:1220}] ]])]])
const divided=townPaths({cuts:cut})
assert.equal(cars(divided).length,4)
for(const {points} of divided)assert.ok(points.every(([x])=>x<=-20)||points.every(([x])=>x>=20))
const local=trafficFlow(townPaths(),walls,rand)
const town={town:true,player:{x:0,z:3000},people:[],low:false,hour:15,ride:false}
for(const [low,hour,limit] of [[false,15,14],[true,15,8],[true,0,6],[false,0,8],[false,12,14]]){
 town.low=low;town.hour=hour
 for(let k=0;k<300;k++){
  const list=local.tick(1/30,town)
  assert.ok(list.length<=limit)
  assert.ok(list.every(v=>Math.hypot(v.x,v.z-3000)<(low?85:110)))
 }
 assert.equal(local.active.length,limit)
 assert.equal(local.active.filter(v=>v.car).length,limit/2)
 assert.ok(local.active.filter(v=>v.path.kind==='walk').length>limit/4)
}
console.log('PASS · town widths, cuts, directions, local bounds, sidewalk mix and density changes')
