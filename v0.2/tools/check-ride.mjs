import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import lib from './ride-test-lib.mjs'

const {Scene,Bounds,city,clockTower,monastery,letterBox,streetLife,regionWorld,rideOld,rideNorth,
 rideStreet,busStops,Cycling,places,connector,local}=lib
const load=async id=>JSON.parse(await readFile('public/'+id+'.json','utf8'))

async function verify(){
 const town=await load('west'),area=await load('region')
 const scene=new Scene(),quarter=new Scene(),walls=new Bounds()
 scene.add(quarter)
 city(quarter,town,walls)
 clockTower(quarter,walls)
 monastery(quarter,town,walls)
 const {floor,cameraWall}=regionWorld(scene,walls,area)
 const sections=[rideStreet,rideOld,rideNorth].map(section=>section(town,area,walls,scene))
 sections.push(busStops(scene,walls),lib.rideKerbs(scene,walls))
 letterBox(quarter,walls)
 streetLife(quarter,town,walls)
 const trip=new Cycling(area.sites[0],walls,floor),path=trip.way
 assert.ok(path.size>2750&&path.size<2800)
 assert.deepEqual(places[0].slice(1,3),path.points[0])
 const [u,v]=local(area.sites[0],...trip.end)
 assert.ok(Math.abs(u)<.01&&Math.abs(v-92.6)<.01)
 assert.ok(trip.cues.every((c,i)=>!i||c.at>trip.cues[i-1].at))
 console.log('Route metres:',path.size.toFixed(2),trip.cues.map(c=>c.name+' '+Math.round(c.at)).join(' → '))
 const camera=new lib.PerspectiveCamera(60,16/9,.075,2580)
 const follow=new lib.FollowCamera(camera,walls,cameraWall)
 const checked=new Set()
 for(let station=0;station<path.size;station+=25){
  const [x,z]=path.sample(station)
  for(const stream of sections)stream(x,z)
  scene.traverseVisible(o=>{
   const geo=o.geometry
   if(!geo||checked.has(geo))return
   geo.computeBoundingSphere()
   assert.ok(Number.isFinite(geo.boundingSphere.radius),'invalid geometry at '+station)
   checked.add(geo)
  })
  for(const overhead of [false,true]){
   follow.follow(x,z,path.angle(station),0,true,1,overhead)
   assert.ok(camera.position.toArray().every(Number.isFinite))
   assert.ok(overhead?camera.position.y>25:camera.position.y<8,'follow height at '+station)
  }
 }
 console.log('Checked',checked.size,'geometries along the route and both camera modes')
 let last=0
 for(let i=0;i<=Math.ceil(path.size*10);i++){
  const p=path.sample(i*.1),h=floor(...p)
  assert.ok(h!==null&&Math.abs(h-last)<.54,'ground at '+i/10)
  assert.ok(!walls.obstructed(...p,0,.85),'clearance at '+i/10+' '+p)
  last=h
 }
 for(const auto of [true,false]){
  let [,x,z,a]=places[0],speed=0,maxError=0,at=-1,step=0
  const visited=new Set()
  trip.start(x,z)
  for(;step<90*360;step++){
   const dt=1/90
   trip.locate(x,z)
   visited.add(trip.street)
   assert.ok(trip.at>=at-.001&&trip.at-at<1.1,'station discontinuity '+at+' -> '+trip.at)
   at=trip.at
   maxError=Math.max(maxError,trip.away)
   const next=trip.drive(x,z,a,speed,dt,auto)
   a=next.heading;speed=next.speed
   const p={x:x+Math.sin(a)*speed*dt,z:z+Math.cos(a)*speed*dt}
   for(const d of [0,-.55,.55]){
    const dx=Math.sin(a)*d,dz=Math.cos(a)*d
    p.x+=dx;p.z+=dz;walls.solve(p,.336,0);p.x-=dx;p.z-=dz
   }
   assert.ok(Math.hypot(p.x-x,p.z-z)<.14,'unexpected jump')
   for(const d of [-.56,0,.56]){
    const u=p.x+d*Math.sin(a),v=p.z+d*Math.cos(a)
    assert.ok(!walls.obstructed(u,v,0,.34)&&floor(u,v)!==null,'blocked at '+at)
   }
   x=p.x;z=p.z
   if(trip.finish(x,z))break
  }
  assert.ok(trip.arrived&&trip.distance===0&&step<90*360&&maxError<1.6,'failed to reach the plaza: '+at+' max deviation '+maxError)
  assert.ok(!trip.finish(x,z),'arrival should only be announced once')
  assert.deepEqual([...visited],['泉州钟楼','中山北路','北门街','朝天门环岛','泉山路','北清东路','馆前广场'])
  console.log(auto?'F':'W',Math.round(step/90),'seconds, maximum lateral error',maxError.toFixed(3),'m')
 }
 // A rider on the opposite side of the clock junction can rejoin the road
 // without warping. A solid forces the general path finder to go around it.
 trip.start(16,0)
 assert.ok(trip.join&&trip.join.size>5)
 assert.deepEqual(trip.join.points[0],[16,0])
 let x=16,z=0,heading=0,speed=0
 for(let k=0;k<90*18;k++){
  trip.locate(x,z)
  const v=trip.drive(x,z,heading,speed,1/90,true)
  heading=v.heading;speed=v.speed
  x+=Math.sin(heading)*speed/90;z+=Math.cos(heading)*speed/90
  assert.ok(!walls.obstructed(x,z,0,.4)&&floor(x,z)!==null)
 }
 assert.ok(!trip.join&&trip.away<1&&trip.at>40,'failed to resume from adjacent road')
 const blocks=new Bounds()
 blocks.add(5,0,2,4,0,8)
 const link=connector(0,0,[12,0],blocks,()=>0)
 assert.ok(link.length>2)
 assert.deepEqual(link.at(-1),[12,0])
 trip.clear()
 assert.ok(!trip.active&&!trip.join&&!trip.arrived)
 console.log('PASS: merged scenery, roadway, vehicle, both control modes and recovery')
}
verify().catch(e=>{console.error(String(e.stack).replace(/data:text[^\s)]+?:(\d+):(\d+)/g,'bundle:$1:$2').slice(0,1000));process.exitCode=1})
