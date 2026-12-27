import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const loader=registerHooks({
 resolve(name,context,next){
  return next(name.startsWith('.')&&!/\.\w+$/.test(name)?name+'.ts':name,context)
 }
})
const {trafficFlow}=await import('../../v0.4/src/traffic/flow.ts')
const {townLanes}=await import('../../v0.4/src/traffic/towns.ts')
const {footpaths}=await import('../src/crowd/paths.ts')
const {crowdFlow,density}=await import('../src/crowd/flow.ts')
loader.deregister()
const walls={obstructed:()=>false},floor=()=>0
const axis=[[2000,3000],[6000,3000]]
const map={roads:[[10,1,0,axis]],cuts:new Map(),offset:0,corridors:[{points:axis}],floor}
const local=townLanes(map,walls)
function routes(x,z){
 const batch=local(x,z)
 let it
 do{it=batch.next()}while(!it.done)
 return it.value
}
function seed(s){return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
const traffic=trafficFlow([],walls,seed(11))
const paths=footpaths({streets:traffic.streets,platforms:[],alleys:[],floor,
 streetAt:()=>({street:{district:'丰泽区',buildings:Array(12),width:10}})},walls)
const crowd=crowdFlow(paths,walls,seed(83))
const ctx={player:{x:4000,z:3000},legacy:[],people:[],hour:17,low:false,ride:false,town:true,floor,vehicles:traffic.active}
const dt=1/30,styles=new Set(),acts=new Set()
let anchor=0
function tick(){
 if(Math.abs(ctx.player.x-anchor)>46){
  anchor=ctx.player.x
  traffic.setRoutes(routes(anchor,ctx.player.z))
 }
 const list=crowd.tick(dt,ctx)
 ctx.people.length=0
 assert.ok(list.length<=crowd.target)
 for(const p of list){
  styles.add(p.style);acts.add(p.act);ctx.people.push(p.root)
  assert.ok(Math.hypot(p.position.x-ctx.player.x,p.position.z-ctx.player.z)<(ctx.low?52:76))
 }
 traffic.tick(dt,ctx)
 return list
}
function ride(kmh){
 let overlap=0,waiting=0,walks=0,minimum=32,closest=Infinity,bikes=0
 const n=1800
 for(let i=0;i<n;i++){
  ctx.player.x+=dt*kmh/3.6
  const list=tick()
  minimum=Math.min(minimum,list.length)
  for(const v of traffic.active){
   if(v.car)continue
   if(v.speed<.2)waiting++
   bikes++
   for(const p of list){
    const dx=v.x-p.position.x,dz=v.z-p.position.z
    if(Math.abs(dx)>3||Math.abs(dz)>3)continue
    const side=Math.abs(v.dz*dx-v.dx*dz),front=Math.abs(v.dx*dx+v.dz*dz)
    if(front<.94)closest=Math.min(closest,side)
    if(side<.54&&front<.93)overlap++
   }
  }
  walks+=list.length
 }
 console.log({kmh,minimum,avg:walks/n,waiting:waiting/bikes,overlap,closest})
 assert.ok(minimum>0&&waiting/bikes<.22)
 assert.equal(overlap,0)
}
ride(0)
ride(36)
for(let i=0;i<16;i++){
 ctx.player.x=i%2?4600:3900
 tick()
}
console.log({styles:[...styles],actions:[...acts]})
assert.equal(styles.size,6)
for(const action of ['walk','pair','talk','shop','phone'])assert.ok(acts.has(action))
for(const [hour,low,n] of [[2,true,2],[7,false,19],[12,false,18],[18,true,12],[23,false,12]]){
 ctx.hour=hour;ctx.low=low
 for(let i=0;i<30;i++)tick()
 assert.equal(crowd.target,n)
}
assert.equal(density('scenic',18,false),32)
assert.equal(density('town',18,false),6)
assert.equal(density('country',18,false),3)
ctx.player.x=8000
assert.equal(tick().length,0)
assert.equal(traffic.active.length,0)
ctx.player.x=3800
ctx.legacy.push({position:{x:3802,z:3005}},{position:{x:3801,z:3005}})
assert.equal(tick().length,10)
crowd.clear()
assert.equal(ctx.people.filter(p=>p.visible).length,0)
console.log('PASS · crowd and rider coexistence, travel, pooling and time of day')
