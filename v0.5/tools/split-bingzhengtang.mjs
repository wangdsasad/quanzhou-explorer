// Run from v0.5. Preserve the source's triangles, quantized colours and pivots.
// Keep the archival single GLB outside public so a web release ships no duplicate.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer'
import catalog from '../src/detailCatalog.json' with {type:'json'}

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function decode(bytes){
 const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
 return gltf.scene
}
await MeshoptEncoder.ready
const src=await decode(await readFile('assets/source/bingzhengtang.glb'))
const ext='EXT_meshopt_compression'
const parts={street:['Far'],exterior:['House','Glass','Lanterns'],interior:['Hall','Lamps','Cup']}
let total=0
for(const [layer,names] of Object.entries(parts)){
 const doc={asset:{version:'2.0',generator:'Quanzhou / split-bingzhengtang'},scene:0,scenes:[{nodes:[]}],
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
 for(const name of names){
  const lamps=name==='Lanterns'||name==='Lamps'
  const original=src.getObjectByName(lamps?'Lamps':name)
  const {index,attributes:{position,color}}=original.geometry
  assert.ok(color.normalized&&color.itemSize===4&&color.array instanceof Uint16Array)
  const map=new Map(),positions=[],colors=[],indices=[]
  const min=[Infinity,Infinity,Infinity],max=min.map(v=>-v)
  for(let t=0;t<index.count;t+=3){
   const corners=index.array.subarray(t,t+3)
   if(lamps){
    const street=position.getZ(corners[0])>0
    assert.ok(corners.every(i=>(position.getZ(i)>0)===street))
    if(street!==(name==='Lanterns'))continue
   }
   for(const i of corners){
    if(!map.has(i)){
     map.set(i,map.size)
     for(let k=0;k<3;k++){
      const v=position.array[i*3+k]
      min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);positions.push(v)
     }
     colors.push(...color.array.subarray(i*4,i*4+4))
    }
    indices.push(map.get(i))
   }
  }
  assert.ok(indices.length)
  triangles+=indices.length/3
  const pos=stream(Float32Array.from(positions),'VEC3',3,{min,max})
  const rgb=stream(Uint16Array.from(colors),'VEC4',4,{normalized:true})
  const id=stream((map.size<65536?Uint16Array:Uint32Array).from(indices),'SCALAR',1)
  const n=doc.nodes.length
  doc.scenes[0].nodes.push(n)
  doc.nodes.push({name,mesh:n,translation:original.position.toArray()})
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
 for(const node of result.children)assert.ok(node.position.equals(src.getObjectByName(node.name==='Lanterns'?'Lamps':node.name).position))
 const file='public/landmarks/'+catalog.bingzhengtang[layer]+'.glb'
 if(process.argv.includes('--check'))assert.ok(bytes.equals(await readFile(file)),file+' needs regeneration')
 else await writeFile(file,bytes)
 console.log(layer,{triangles,bytes:bytes.length,geometry:raw})
 total+=triangles
}
assert.equal(total,67794)
