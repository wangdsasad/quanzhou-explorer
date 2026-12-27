// node --experimental-strip-types --test src/terrain/foundation.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {Float32BufferAttribute, Group, Mesh, BufferGeometry, Scene, Shape, ShapeGeometry, MeshLambertMaterial, Vector3} from 'three'
import {retainingWall} from './terraces.ts'

const hooks=registerHooks({
 resolve(specifier,context,next){
  if(specifier==='../streets'||specifier==='./villageStops')return {url:'test:'+specifier,shortCircuit:true}
  return next(['./height','./terraces','./monument','./foundation'].includes(specifier)?specifier+'.ts':specifier,context)
 },
 load(url,context,next){
  if(url==='test:./villageStops')return {shortCircuit:true,format:'module',source:'export const villageStops=new Set(["诗南村"])'}
  if(url==='test:../streets')return {shortCircuit:true,format:'module',source:'export const closestStreet=()=>undefined,streetDistanceAt=()=>0'}
  if(url.endsWith('/height.json?raw'))return {shortCircuit:true,format:'module',source:'export default '+JSON.stringify(readFileSync(new URL(url),'utf8'))}
  const mod=next(url,context)
  return url.endsWith('/height.ts')?{...mod,source:String(mod.source).replace('import.meta.env.VITE_WEST100','undefined')}:mod
 }
})
const {rigidHeights,plotStats}=await import('./foundation.ts')
const {terrainY,waterY,relief}=await import('./height.ts')
const {fitPlatforms}=await import('../transit/platformGround.ts')
const {alignWorld}=await import('./drape.ts')
hooks.deregister()

test('内外环方向都生成带退台和入口的地基，底部埋入坡面，材质随网格释放',()=>{
 const pts=[[0,0],[0,50],[100,50],[100,0]]
 for(const ring of [pts,pts.toReversed()]){
  const {mesh,stats}=retainingWall(ring,19.55,x=>x*.2,[8,-1.2])
  assert.equal(stats.tiers,8)
  assert.ok(stats.footGap<=-.299)
  assert.ok(stats.porch.clearance>=.7)
  const a=mesh.geometry.attributes
  assert.ok(a.position.array.every(Number.isFinite)&&a.normal.array.every(Number.isFinite))
  assert.equal(a.color.count,a.position.count)
  let disposed=false
  mesh.material.addEventListener('dispose',()=>disposed=true)
  mesh.geometry.dispose()
  assert.ok(disposed)
 }
})
test('无效轮廓及不确定地面不生成墙体',()=>{
 const pts=[[0,0],[0,5],[5,0]]
 assert.equal(retainingWall([],23,()=>1),undefined)
 assert.equal(retainingWall([...pts,pts[0]],23,()=>1),undefined)
 assert.equal(retainingWall(pts,23,()=>NaN),undefined)
 assert.equal(retainingWall(pts,23,()=>28),undefined)
})
test('七条坡地记录共六组，重复建筑和材质不会重复造墙，单元重新加载后可恢复',()=>{
 const plots=relief.benches.filter(([id])=>['base-lot:1798','base-lot:1830','base-lot:2029','base-lot:2030','q5-p-6d34428d6d73a16d','q5-p-7a34d69d9e3ea2e1','q5-p-cfe94e3edda8bfc2'].includes(id))
 assert.equal(plots.length,7)
 for(let reload=0;reload<2;reload++){
  const owner=new Group()
  for(const [,points] of [...plots,...plots]){
   const positions=new Float32BufferAttribute(points.flatMap(([x,z])=>[x,10,z,x,0,z]),3)
   const mesh=new Mesh(new BufferGeometry().setAttribute('position',positions))
   owner.add(mesh)
   const fixes=rigidHeights(mesh,positions)
   const roof=points.map((p,i)=>fixes.get(i*2))
   assert.equal(new Set(roof).size,1)
   assert.ok(roof.every(Number.isFinite))
  }
  assert.equal(owner.children.flatMap(m=>m.children).length,6)
  const rows=plotStats().filter(t=>t.terrace)
  assert.equal(rows.length,6)
  assert.equal(rows.filter(t=>t.terrace.porch).length,3)
  assert.ok(rows.every(t=>t.terrace.footGap<0&&t.error<.001))
  owner.traverse(m=>m.geometry?.dispose())
 }
})
test('诗南村远角的湿地网格不阻止站场找平，河岸与拼缝保持原状',()=>{
 const x=-18530.2287,z=-25282.9811
 const remote=terrainY(-18599,-25349)
 assert.ok(relief.patch(-18600,-25350))
 fitPlatforms([{x,z,name:'诗南村',heading:0}],relief)
 for(const [a,b]of [[-21,-17],[32,-17],[-21,32],[32,32],[13,9],[2,-2],[1.9,-.38]]){
  assert.ok(Math.abs(terrainY(x+a,z+b)-terrainY(x,z))<.001)
 }
 assert.equal(terrainY(-18599,-25349),remote)
 assert.ok(relief.inspectSeams().worst<.001)
})
test('处于站场及边坡过渡带内的真实细节仍受保护',()=>{
 for(const [dx,dz] of [[5,0],[0,52],[-47,0]]){
  const tile=x=>Math.floor(x/25)*25,tx=tile(dx),tz=tile(dz)
  const data=new Float32Array(676);data[(dz-tz)*26+dx-tx]=2
  const surface={sample:()=>0,coarse:()=>0,patch:(a,b)=>a===tx&&b===tz?data:undefined,setPatch:()=>assert.fail('不能改动站内既有高程')}
  fitPlatforms([{x:0,z:0,name:'诗南村',heading:0}],surface)
 }
})

test('独立水面不会改写桥上高程，换片后复用新地面，校舍路径与墙基吻合',()=>{
 const {campus,waterCount}=relief
 assert.ok(waterCount>0)
 const raw=JSON.parse(readFileSync(new URL('./height.json',import.meta.url),'utf8'))
 const [x,z]=raw.patches.sheets.origins.find(([x,z])=>{
  const wet=relief.waterPatch(x,z)
  return wet.some((v,i)=>i%26>0&&i%26<25&&i>25&&i<650&&terrainY(x+i%26,z+Math.floor(i/26))-v>.2)
 })
 const ground=relief.patch(x,z)??Float32Array.from({length:676},(_,i)=>terrainY(x+i%26,z+Math.floor(i/26)))
 const before=ground.slice(),wet=relief.waterPatch(x,z)
 const i=wet.findIndex((v,i)=>i%26>0&&i%26<25&&i>25&&i<650&&ground[i]-v>.2)
 assert.ok(i>=0&&wet!==ground&&wet.every((v,k)=>v<=ground[k]+.0001))
 const a=x+i%26,b=z+Math.floor(i/26)
 assert.equal(waterY(a,b),wet[i])
 assert.deepEqual(ground,before)
 const edited=before.slice()
 edited[i]+=1
 try{
  relief.setPatch(x,z,edited)
  assert.ok(Math.abs(waterY(a,b)-wet[i]-1)<.0001)
  assert.equal(terrainY(a,b),edited[i])
 }finally{relief.setPatch(x,z,ground)}
 assert.equal(waterY(a,b),wet[i])
 if(campus){
  assert.deepEqual(relief.gates[campus.id],campus.path[0])
  assert.deepEqual(relief.benches.find(([id])=>id===campus.id)[1],campus.ring)
  assert.ok(campus.ring.length>4&&campus.path.length>2)
 }
})

test('同一网格的绿地位于水面下，桥面仍对齐可走地面',()=>{
 const {origins}=JSON.parse(readFileSync(new URL('./height.json',import.meta.url),'utf8')).patches.sheets
 const [x,z]=origins.find(([x,z])=>relief.waterPatch(x,z).some((v,i)=>terrainY(x+i%26,z+Math.floor(i/26))-v>.5))
 const scene=new Scene(),region=new Group()
 region.name='泉州 · 百镇漫游'
 scene.add(region)
 function sheet(offset,waterBody=false){
  const outline=new Shape()
  outline.moveTo(x,-z)
  outline.lineTo(x+25,-z)
  outline.lineTo(x+25,-z-25)
  outline.lineTo(x,-z-25)
  outline.closePath()
  const mesh=new Mesh(new ShapeGeometry(outline),new MeshLambertMaterial())
  mesh.position.y=offset
  mesh.rotation.x=-Math.PI/2
  mesh.userData.waterBody=waterBody
  region.add(mesh)
  return mesh
 }
 const water=sheet(-.016,true),park=sheet(-.048),bridge=sheet(.079)
 alignWorld(scene,new WeakSet())(new Vector3(x,0,z),500)
 assert.equal(park.userData.groundCover,true)
 assert.ok(!bridge.userData.groundCover)
 const positions=m=>m.geometry.getAttribute('position')
 const w=positions(water),p=positions(park),b=positions(bridge)
 assert.ok(w.count>625&&w.count===p.count)
 let gap=0
 for(let i=0;i<w.count;i++){
  assert.ok(Math.abs(w.getY(i)-p.getY(i)-.032)<.0002)
  gap=Math.max(gap,terrainY(w.getX(i),w.getZ(i))-w.getY(i))
 }
 assert.ok(gap>.5)
 for(let i=0;i<b.count;i++)assert.ok(Math.abs(b.getY(i)-terrainY(b.getX(i),b.getZ(i))-.079)<.0002)
})
