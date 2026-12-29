// Node 24. No renderer: exercise ownership, cancellation and all 500 independent
// decodes separately from the real-game frame measurements in bench-detail-buildings.
import assert from 'node:assert/strict'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {detailBuildings} from '../src/detailBuildings.ts'
import catalog from '../src/detailCatalog.json' with {type:'json'}

const eye=new T.Vector3(),scene=new T.Scene()
const tick=()=>new Promise(r=>setImmediate(r))
const site=(id,x,z,assets)=>({id,center:new T.Vector3(x,0,z),root:new T.Group(),assets})
const proxy={key:'proxy',local:true,load:()=>new T.Group()}
let geometry=0,materials=0,textures=0
function instance(){
 const g=new T.BoxGeometry(),tex=new T.Texture(),mat=new T.MeshBasicMaterial({map:tex})
 g.addEventListener('dispose',()=>geometry++)
 mat.addEventListener('dispose',()=>materials++)
 tex.addEventListener('dispose',()=>textures++)
 const mesh=new T.Mesh(g,mat)
 return new T.Group().add(mesh,mesh.clone())
}
{
 // A late decode after an away-and-back jump cannot replace the new owner.
 const stream=detailBuildings(scene,()=>{})
 const work=[]
 const slow={key:'late',load:signal=>new Promise(resolve=>work.push({signal,resolve}))}
 const item=stream.register(site('A',0,0,{proxy,street:slow,exterior:slow}))
 stream.update(eye.set(80,0,0),15)
 stream.update(eye.set(800,0,0),15)
 assert.ok(work[0].signal.aborted)
 stream.update(eye.set(80,0,0),15)
 work[1].resolve(instance())
 await tick()
 stream.update(eye,15)
 const valid=item.models.street
 assert.ok(valid)
 work[0].resolve(instance())
 await tick()
 stream.update(eye,15)
 assert.equal(item.models.street,valid)
 assert.deepEqual([geometry,materials,textures],[1,1,1])
 const second=stream.register(site('B',0,0,{proxy,street:slow,exterior:slow}))
 stream.update(eye,15)
 assert.equal(work.length,2)
 assert.equal(second.models.street.children[0].geometry,valid.children[0].geometry)
 item.unregister();stream.update(eye,15)
 assert.equal(geometry,1)
 second.unregister();stream.update(eye,15)
 assert.deepEqual([geometry,materials,textures],[2,2,2])
 assert.equal(stream.snapshot().bytes,0)
 stream.dispose()
}
{
 // Sweep across the hysteresis bands and verify that jumping away overrides
 // the retention timer. The avatar in the doorway outranks the distant camera.
 const stream=detailBuildings(scene,()=>{})
 const a=key=>({key,load:()=>instance()})
 const shop=site('A',0,0,{proxy,street:a('s'),exterior:a('e'),interior:a('i')})
 shop.contains=(x,z)=>Math.abs(x)<3&&Math.abs(z)<3
 const item=stream.register(shop)
 const move=(d,ms=0)=>stream.update(eye.set(d,0,0),12,undefined,ms)
 move(310);assert.equal(item.visible,undefined)
 move(240);assert.equal(item.visible,'proxy')
 move(115);assert.ok(item.models.street);assert.equal(item.visible,'proxy')
 move(95);assert.equal(item.visible,'street')
 move(104);assert.equal(item.visible,'street')
 move(43);assert.ok(item.models.exterior);assert.equal(item.visible,'street')
 move(30);assert.equal(item.visible,'exterior')
 move(35);assert.equal(item.visible,'exterior')
 move(15);assert.ok(item.models.interior);assert.equal(item.room,false)
 move(10);assert.equal(item.room,true)
 move(13);assert.equal(item.room,true)
 move(15);assert.equal(item.room,false)
 move(21,2499);assert.ok(item.models.interior)
 move(21,2500);assert.ok(!item.models.interior)
 stream.update(eye.set(1000,0,0),12,new T.Vector3(1,0,1),3000)
 assert.equal(item.room,true)
 move(29,3001);assert.ok(!item.models.interior)
 move(70,3002);assert.ok(!item.models.exterior)
 move(165,3003);assert.ok(!item.models.street)
 move(321,3004);assert.equal(item.visible,undefined)
 assert.equal(stream.snapshot().templates,0)
 stream.dispose()
}
{
 // A dense pile is synthetic. It checks admission limits and queue draining.
 const stream=detailBuildings(scene,()=>{})
 for(let i=0;i<500;i++){
  const a=k=>({key:k+i,load:async()=>instance()})
  stream.register(site(String(i),0,0,{proxy,street:a('s'),exterior:a('e'),interior:a('i')}))
 }
 for(let i=0;i<20;i++){stream.update(eye.set(0,0,0),12);await tick()}
 const active=stream.snapshot()
 assert.equal(active.registered,500)
 assert.equal(active.peakPending,2)
 assert.equal(active.queued,0)
 assert.equal(active.visible.interior,2)
 assert.equal(active.visible.exterior,6)
 assert.ok(active.templates<=33)
 stream.dispose()
 assert.equal(scene.children.length,0)
}
const files={},out='验收/精细建筑按需加载'
for(const [key,name] of Object.entries(catalog.bingzhengtang)){
 const bytes=await readFile('public/landmarks/'+name+'.glb')
 files[key]=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
}
const stream=detailBuildings(scene,()=>{}),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
let decoded=0,disposed=0,processedBytes=0,peakBytes=0,peakQueries=0
const points=[]
for(let i=0;i<500;i++){
 const asset=layer=>({key:layer+i,load:async()=>{
  const {scene}=await loader.parseAsync(files[layer],'')
  decoded++;processedBytes+=files[layer].byteLength
  scene.traverse(m=>{if(m.isMesh)m.geometry.addEventListener('dispose',()=>disposed++)})
  return scene
 }})
 const x=(i%25-12)*520,z=(Math.floor(i/25)-10)*520
 points.push([x,z])
 stream.register(site(String(i),x,z,{proxy,street:asset('street'),exterior:asset('exterior'),interior:asset('interior')}))
}
const start=performance.now(),checkpoints=[]
for(let i=0;i<points.length;i++){
 const [x,z]=points[i]
 for(const d of [81,7]){
  eye.set(x,2,z+d)
  let s
  do{
   stream.update(eye,15)
   s=stream.snapshot()
   peakBytes=Math.max(peakBytes,s.bytes)
   peakQueries=Math.max(peakQueries,s.visited)
   assert.ok(!s.failures&&s.active===1)
   await tick()
  }while(s.queued||s.running)
  if(d===7)assert.equal(s.visible.interior,1)
 }
 if((i+1)%100===0)checkpoints.push({visited:i+1,decoded,disposed,bytes:stream.snapshot().bytes})
}
stream.update(eye.set(30000,0,30000),15)
const end=stream.snapshot()
assert.equal(end.bytes,0);assert.equal(end.templates,0)
assert.equal(decoded,1500)
assert.equal(disposed,3000+500) // Far, House, Glass, Lanterns, Hall, Lamps, Cup.
assert.equal(scene.children.length,0)
const result={locations:500,decoded,disposed,processedBytes,peakBytes,peakQueries,checkpoints,final:end,
 durationMs:Math.round(performance.now()-start),node:process.version}
await mkdir(out,{recursive:true})
await writeFile(out+'/lifecycle.json',JSON.stringify(result,null,2))
console.log(result)
