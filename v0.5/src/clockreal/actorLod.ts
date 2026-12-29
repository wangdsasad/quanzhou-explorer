import * as T from 'three'
import indices from './actorLod.json'

// One compact index per original asset. No extra materials, poses or bone buffers.
// Loaded only after the full-resolution resident meshes have been rigged.
const lods=new WeakMap<T.BufferGeometry,T.BufferGeometry>()
const tables=indices as Record<string,(number|string)[]>
function distanceMesh(full:T.BufferGeometry){
 let low=lods.get(full)
 if(low)return low
 const data=tables[full.name]
 if(!data||full.attributes.position.count!==data[0]||full.index?.count!==data[1])return full
 const raw=atob(String(data[2]))
 const bytes=new Uint8Array(raw.length)
 for(let j=0;j<bytes.length;j++)bytes[j]=raw.charCodeAt(j)
 low=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(full.attributes))low.setAttribute(name,attr)
 low.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer),1))
 low.boundingBox=full.boundingBox;low.boundingSphere=full.boundingSphere
 lods.set(full,low)
 return low
}

export function actorLevel(mesh:T.Mesh,full:T.BufferGeometry,range:number,near:number){
 if(import.meta.env.VITE_REAL_WORLD!=='on')return
 const detailed=range<near+(mesh.geometry===full?1.75:-1.75)
 mesh.geometry=detailed?full:distanceMesh(full)
 // The contact shadow remains attached at every distance.
 mesh.castShadow=range<near*2.45
}