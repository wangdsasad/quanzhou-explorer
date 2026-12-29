// node --experimental-strip-types --test src/transit/lifecycle.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {Group,Mesh,MeshBasicMaterial,PlaneGeometry,Scene,Texture,Vector3} from 'three'
import {releaseSceneGPU} from '../contextLoss.ts'

const hooks=registerHooks({
 resolve(id,context,next){
  if(id==='../streets'||id==='./villageStops')return {url:'fixture:'+id,shortCircuit:true}
  return next(['./height','./monument','./foundation','./terraces'].includes(id)?id+'.ts':id,context)
 },
 load(url,context,next){
  if(url==='fixture:./villageStops')return {shortCircuit:true,format:'module',source:'export const villageStops=new Set(["诗南村"])'}
  if(url==='fixture:../streets')return {shortCircuit:true,format:'module',source:'export const closestStreet=()=>({street:1}),streetDistanceAt=(_,x,z)=>Math.abs(z-25)'}
  if(url.endsWith('/height.json?raw'))return {shortCircuit:true,format:'module',source:'export default '+JSON.stringify(readFileSync(new URL(url),'utf8'))}
  const mod=next(url,context)
  return url.endsWith('/height.ts')?{...mod,source:String(mod.source).replace('import.meta.env.VITE_WEST100','undefined')}:mod
 }
})
const {fitPlatforms}=await import('./platformGround.ts')
const {alignWorld}=await import('../terrain/drape.ts')
const {relief}=await import('../terrain/height.ts')
hooks.deregister()

test('丢失上下文时共享资源只释放一次，保留重新上传所需的场景、属性和原图',()=>{
 const scene=new Scene(),geometry=new PlaneGeometry(13,7),image={width:16,height:8}
 const map=new Texture(image),a=new MeshBasicMaterial({map}),b=new MeshBasicMaterial({map})
 const counts=new Map()
 for(const item of [geometry,map,a,b])item.addEventListener('dispose',()=>counts.set(item,(counts.get(item)??0)+1))
 const positions=geometry.attributes.position.array.slice()
 scene.add(new Mesh(geometry,[a,b]),new Mesh(geometry,a))
 releaseSceneGPU(scene)
 for(const item of [geometry,map,a,b])assert.equal(counts.get(item),1)
 assert.equal(scene.children.length,2)
 assert.deepEqual(geometry.attributes.position.array,positions)
 assert.equal(a.map.image,image)
 assert.equal(b.map.image,image)
})

test('两侧站台、村口和重叠站台倒序加载时，全部米网格与整图预先整平一致',()=>{
 const stops=[{name:'诗南村',x:505,z:-390,heading:.3},
  {name:'甲',x:24.5,z:27,heading:0},{name:'甲',x:25,z:23,heading:Math.PI},
  {name:'乙',x:25.1,z:27.2,heading:.25,span:3.6,directory:4.2}]
 const eager=new Map(),deferred=new Map()
 const sample=(x,z)=>z*.35-x*.15+Math.sin(z*.2)
 const surface={sample,patch:()=>undefined,setPatch:(x,z,g)=>eager.set(x+','+z,g)}
 fitPlatforms(stops,surface)
 fitPlatforms(stops,{...surface,setPatch:()=>assert.fail('不应预先生成'),deferPatch:(x,z,build)=>deferred.set(x+','+z,build)})
 assert.ok(eager.size>4&&deferred.size>=eager.size)
 for(const [id,build] of [...deferred].reverse()){
  assert.deepEqual(build(sample),eager.get(id),id)
  eager.delete(id)
 }
 assert.equal(eager.size,0)
})

test('水面和地面离开范围后释放，邻近往返不反复生成，再访顶点、UV 和索引一致',()=>{
 const scene=new Scene(),region=new Group()
 region.name='泉州 · 百镇漫游'
 scene.add(region)
 for(const waterBody of [true,false]){
  const mesh=new Mesh(new PlaneGeometry(80,80),new MeshBasicMaterial())
  mesh.rotation.x=-Math.PI/2
  mesh.position.set(2125,waterBody?-.016:.03,2500)
  mesh.userData.waterBody=waterBody
  region.add(mesh)
 }
 const stream=alignWorld(scene,new WeakSet())
 const visit=x=>stream(new Vector3(x,0,2500),500)
 const sources=region.children.map(m=>m.geometry)
 visit(2125)
 let disposed=0
 const active=region.children.map(m=>{
  assert.ok(m.visible&&m.geometry.attributes.position.count>4)
  m.geometry.addEventListener('dispose',()=>disposed++)
  return m.geometry
 })
 visit(2700)
 assert.ok(region.children.every(m=>!m.visible))
 assert.equal(disposed,0)
 visit(3125)
 assert.equal(disposed,2)
 region.children.forEach((m,i)=>assert.equal(m.geometry,sources[i]))
 visit(2125)
 region.children.forEach((m,i)=>{
  assert.ok(m.visible&&m.geometry!==active[i])
  for(const key in active[i].attributes)assert.deepEqual(m.geometry.attributes[key].array,active[i].attributes[key].array)
  assert.deepEqual(m.geometry.index.array,active[i].index.array)
 })
})

test('地基按块读取时相邻块始终读取原始地面，重复访问不重新生成',()=>{
 const x=-25,z=-25
 const edge=relief.sample(x+25,z)
 let builds=0
 relief.deferPatch(x+25,z,sample=>{
  builds++
  const a=Float32Array.from({length:676},(_,i)=>sample(x+25+i%26,z+Math.floor(i/26)))
  a[0]+=3
  return a
 })
 relief.deferPatch(x,z,sample=>{
  builds++
  assert.equal(sample(x+25,z),edge)
  return undefined
 })
 assert.equal(builds,0)
 for(let i=0;i<2;i++){
  assert.equal(relief.sample(x+25,z),Math.fround(edge+3))
  relief.sample(x,z)
 }
 assert.equal(builds,2)
})
