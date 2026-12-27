// Run with Node 22.15+ from v0.4. No browser, generated files or dev server.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import ts from 'typescript'
import {Scene} from 'three'
import data from '../public/west.json' with {type:'json'}
import area from '../public/region.json' with {type:'json'}

// Resolve Vite's extensionless TS imports and remove imports used as types.
const loader=registerHooks({
 resolve(specifier,context,next){
  if(specifier.startsWith('.')&&!/\.\w+$/.test(specifier))specifier+='.ts'
  return next(specifier,context)
 },
 load(url,context,next){
  if(!url.endsWith('.ts'))return next(url,context)
  const source=ts.transpileModule(readFileSync(new URL(url),'utf8'),{
   compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}
  }).outputText
  return {shortCircuit:true,format:'module',source}
 }
})
const {Bounds}=await import('../src/geometry.ts')
const {createContact}=await import('../src/car/contact.ts')
const {rideStreet}=await import('../src/rideStreet.ts')
const {clockTower}=await import('../src/belfry.ts')
const {museumWay,Alignment}=await import('../src/ridePath.ts')
const {westEntrance}=await import('../src/clockJunction.ts')
loader.deregister()

const {PI,cos,sin}=Math
const limits=[-10000,-10000,10000,10000]
const flat=()=>0
const scene=new Scene(),walls=new Bounds()
clockTower(scene,walls)
rideStreet(data,area,walls,scene)
const contact=createContact(walls,flat,limits,data)
// Isolate road barriers from buildings, crowds and streaming, which are
// covered by the full game trial. This also checks all junction cuts.
let probes=0
for(const route of [museumWay(area.sites[0]).route,new Alignment(data.roads.find(r=>r.id==='1563209192').p)]){
 for(let d=0;d<route.size;d+=.125){
  const [x,z]=route.sample(d)
  assert.equal(contact.test(x,z,route.angle(d)),'',`blocked at ${x}, ${z}`)
  probes++
 }
}
for(let j=0;j<360;j++){
 const a=j*PI/180
 const hit=r=>contact.test(91.85+r*cos(a),-1076.4+r*sin(a),PI-a)
 for(const r of [20,26.27,33])assert.equal(hit(r),'')
 assert.match(hit(19),/环岛/)
}
const west=westEntrance(data.roads.find(r=>r.id==='166164157'))
const westAt=d=>contact.test(...west.point(d,0),PI/2-west.crossing.angle)
assert.equal(westAt(4.9),'')
assert.match(westAt(5.2),/西街步行区/)
assert.match(contact.test(0,0,0),/墙体/)
assert.match(contact.test(92.36,-1037.5,0),/分隔带/)
// The car must be stopped by a raised pavement edge without turning it
// into a wall for other modes.
const kerb=[133.52+6.3,-450.65]
assert.match(contact.test(...kerb,0),/路缘/)
assert.equal(walls.obstructed(...kerb,0,.31),false)

// Bumper reaches a block across the 12 m grid boundary, outside the
// neighbouring cell's default pedestrian collision margin.
const world=new Bounds()
world.add(13.8,100,.1,.1,0,.6)
const testWorld=floor=>createContact(world,floor,limits,data)
const bumper=testWorld(flat)
assert.equal(bumper.test(11.95,100,0),'')
assert.match(bumper.test(11.95,100,PI/2),/墙体/)
assert.ok(bumper.normal.x<-.999)
assert.equal(bumper.test(11.4,100,PI/2),'')
assert.deepEqual(bumper.normal,{x:0,z:0})
assert.ok(bumper.test(11.4,100,PI/2,.1))
assert.ok(testWorld((x,z)=>z>1.3?null:0).test(0,0,0))
assert.ok(testWorld((x,z)=>z< -1.2?.4:0).test(0,0,0))
assert.ok(testWorld((x,z)=>x>.84?null:0).test(0,0,0))
assert.ok(testWorld((x,z)=>z>2.1&&Math.abs(x)<.15?null:0).test(0,0,0))
assert.ok(bumper.test(9999,100,PI/2))
// A yawed wall's bounding box overlaps the car even when its face is clear.
const angle=.71,cs=cos(angle),sn=sin(angle)
world.add(30,10,.1,8,-angle,2)
assert.equal(bumper.test(30+cs,10-sn,angle),'')
assert.ok(bumper.test(30+cs*.9,10-sn*.9,angle))
assert.ok(Math.abs(bumper.normal.x-cs)<1e-6&&Math.abs(bumper.normal.z+sn)<1e-6)
console.log(`PASS · ${probes} road samples, 360 ring angles, kerbs, collision normals, water and deck edges`)
