// Offline only. Reuse the source vertices, UVs and bone weights in all LODs.
import {MeshoptSimplifier} from 'meshoptimizer'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
await MeshoptSimplifier.ready
const base='src/clockreal/'
const assets=await readFile(base+'assets.ts','utf8')
const names=[...assets.matchAll(/const (outfits|vehicles|bicycles)=\[([^\]]+)\]/g)]
const result={}
for(const [,type,list] of names)for(const [,name] of list.matchAll(/'([^']+)'/g)){
 const glb=await readFile(base+'art/'+name+'.glb')
 const end=20+glb.readUInt32LE(12),g=JSON.parse(glb.subarray(20,end).toString())
 const obj=g.meshes[0].primitives[0]
 function attribute(key,n){
  const attr=g.accessors[key],view=g.bufferViews[attr.bufferView]
  const C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[attr.componentType]
  assert.ok(C&&(!view.byteStride||view.byteStride===n*C.BYTES_PER_ELEMENT))
  const offset=end+8+view.byteOffset+(attr.byteOffset??0)
  return new C(glb.buffer,glb.byteOffset+offset,n*attr.count)
 }
 const vertices=attribute(obj.attributes.POSITION,3),idx=new Uint32Array(attribute(obj.indices,1))
 const [small,error]=MeshoptSimplifier.simplify(idx,vertices,3,(type==='outfits'?2250:3200)*3,.017)
 assert.ok(vertices.length/3<65536&&small.length%3===0&&small.every(i=>i<vertices.length/3))
 const bytes=Buffer.from(new Uint16Array(small).buffer)
 result[name]=[vertices.length/3,idx.length,bytes.toString('base64')]
 console.log(name,idx.length/3,'=>',small.length/3,error.toFixed(5))
}
assert.equal(Object.keys(result).length,15)
await writeFile(base+'actorLod.json',JSON.stringify(result)+'\n')