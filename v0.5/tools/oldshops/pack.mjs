import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer'
import catalog from '../../src/detailCatalog.json' with {type:'json'}

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function decode(bytes){
 const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 return gltf.scene
}
await MeshoptEncoder.ready
const root=process.argv[2]
if(!root)throw Error('Pass the directory of Blender output files')
const parts=JSON.parse(await readFile(root+'/parts.json','utf8'))
const ext='EXT_meshopt_compression'
const files=new Set(Object.values(catalog).slice(1).flatMap(p=>Object.values(p)))
let total=0,compressed=0
for(const [layer,groups] of Object.entries(parts)){
 assert.ok(files.delete(layer),layer)
 const doc={asset:{version:'2.0',generator:'Quanzhou / street shops'},scene:0,scenes:[{nodes:[]}],
  nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[],extensionsUsed:[ext],extensionsRequired:[ext]}
 const blocks=[]
 let packed=0,raw=0,triangles=0
 function stream(array,type,dimension,extras={}){
  const byteStride=array.BYTES_PER_ELEMENT*dimension,count=array.length/dimension
  const mode=type==='SCALAR'?'TRIANGLES':'ATTRIBUTES'
  const bytes=MeshoptEncoder.encodeGltfBuffer(new Uint8Array(array.buffer,array.byteOffset,array.byteLength),count,byteStride,mode)
  const index=doc.accessors.length
  doc.bufferViews.push({buffer:1,byteOffset:raw,byteLength:array.byteLength,...(dimension>1?{byteStride}:{}),
   extensions:{[ext]:{buffer:0,byteOffset:packed,byteLength:bytes.byteLength,byteStride,count,mode}}})
  doc.accessors.push({bufferView:index,componentType:array instanceof Float32Array?5126:array instanceof Uint32Array?5125:5123,type,count,...extras})
  blocks.push(bytes,Buffer.alloc((-bytes.length)&3))
  packed+=(bytes.length+3)&~3
  raw+=(array.byteLength+3)&~3
  return index
 }

 for(const [name,size] of Object.entries(groups)){
  const b=await readFile(root+'/'+layer+'-'+name+'.bin')
  assert.equal(b.length,size*72)
  const data=new Float32Array(b.buffer,b.byteOffset,b.length/4)
  const map=new Map(),positions=[],colors=[],indices=[]
  const min=[Infinity,Infinity,Infinity],max=min.map(v=>-v)
  for(let i=0;i<data.length;i+=6){
   const p=[0,1,2].map(k=>Math.round(data[i+k]*4096)/4096)
   const c=[3,4,5].map(k=>Math.round(data[i+k]*65535))
   const key=p.join(',')+':'+c.join(',')
   if(!map.has(key)){
    map.set(key,map.size)
    for(let k=0;k<3;k++){
     min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k])
    }
    positions.push(...p);colors.push(...c,65535)
   }
   indices.push(map.get(key))
  }
  assert.ok(indices.length)
  triangles+=indices.length/3
  const pos=stream(Float32Array.from(positions),'VEC3',3,{min,max})
  const rgb=stream(Uint16Array.from(colors),'VEC4',4,{normalized:true})
  const id=stream((map.size<65536?Uint16Array:Uint32Array).from(indices),'SCALAR',1)
  const n=doc.nodes.length
  doc.scenes[0].nodes.push(n)
  doc.nodes.push({name,mesh:n,translation:[0,0,0]})
  doc.materials.push({name,doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.85},
   ...(name==='Glass'?{alphaMode:'BLEND',pbrMetallicRoughness:{baseColorFactor:[1,1,1,.14],metallicFactor:0}}:{})})
  doc.meshes.push({name,primitives:[{attributes:{POSITION:pos,COLOR_0:rgb},indices:id,material:n}]})
 }
 doc.buffers=[{byteLength:packed},{byteLength:raw,extensions:{[ext]:{fallback:true}}}]
 const data=Buffer.from(JSON.stringify(doc))
 const json=Buffer.concat([data,Buffer.alloc((-data.length)&3,32)])
 const header=Buffer.alloc(20),bin=Buffer.alloc(8)
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+packed,8)
 header.writeUInt32LE(json.length,12);header.write('JSON',16)
 bin.writeUInt32LE(packed);bin.write('BIN',4)
 const bytes=Buffer.concat([header,json,bin,...blocks]),result=await decode(bytes)
 assert.equal(result.children.reduce((sum,o)=>sum+o.geometry.index.count/3,0),triangles)
 const file='public/landmarks/'+layer+'.glb'
 if(process.argv.includes('--check'))assert.ok(bytes.equals(await readFile(file)),file+' needs regeneration')
 else await writeFile(file,bytes)
 console.log(layer,{triangles,bytes:bytes.length})
 total+=triangles;compressed+=bytes.length
}
assert.equal(files.size,0)
console.log('Total',total,compressed)

