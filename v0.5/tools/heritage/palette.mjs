// Convert constant Blender base colours into COLOR_0 before Meshopt merges
// primitives. Only coalesce opaque entries with otherwise identical PBR
// parameters. Textures, glass highlights and named illumination are retained.
export function palette(raw) {
 const jsonSize=raw.readUInt32LE(12)
 const gltf=JSON.parse(raw.subarray(20,20+jsonSize))
 const groups=new Map()
 const primitives=gltf.meshes.flatMap(m=>m.primitives)
 for (const part of primitives) {
  const mat=gltf.materials[part.material],pbr=mat?.pbrMetallicRoughness
  if (!pbr?.baseColorFactor || mat.alphaMode || pbr.baseColorTexture ||
      mat.normalTexture || mat.extensions || part.attributes.COLOR_0!==undefined ||
      /lantern|opal|gold|glasslit|clockArm|^podRide|^qzCeiling/i.test(mat.name)) continue
  const {name,pbrMetallicRoughness,...common}=mat
  const {baseColorFactor,...parameters}=pbr
  const key=JSON.stringify([common,parameters])
  if (!groups.has(key)) groups.set(key,[])
  groups.get(key).push(part)
 }
 const binary=raw.subarray(28+jsonSize)
 let offset=binary.length
 const chunks=[binary]
 for (const parts of groups.values()) {
  if (new Set(parts.map(p=>p.material)).size<2)continue
  const material=structuredClone(gltf.materials[parts[0].material])
  delete material.pbrMetallicRoughness.baseColorFactor
  material.name='Minnan_'+gltf.materials.length
  const index=gltf.materials.push(material)-1
  const shared=new Map()
  for (const part of parts) {
   const count=gltf.accessors[part.attributes.POSITION].count
   const key=part.material+'-'+count
   if (!shared.has(key)) {
    const rgba=gltf.materials[part.material].pbrMetallicRoughness.baseColorFactor
    const pixel=Buffer.from(rgba.map(v=>Math.max(0,Math.min(255,Math.round(255*v)))))
    const buffer=Buffer.alloc(count*4,pixel)
    const bufferView=gltf.bufferViews.push({buffer:0,byteOffset:offset,byteLength:buffer.length,target:34962})-1
    const accessor=gltf.accessors.push({bufferView,count,type:'VEC4',componentType:5121,normalized:true})-1
    chunks.push(buffer)
    offset+=buffer.length
    shared.set(key,accessor)
   }
   part.material=index
   part.attributes.COLOR_0=shared.get(key)
  }
 }
 if (chunks.length===1)return raw
 gltf.buffers[0].byteLength=offset
 const string=Buffer.from(JSON.stringify(gltf))
 const length=Math.ceil(string.length/4)*4
 const head=Buffer.alloc(28+length,32)
 head.writeUInt32LE(0x46546c67,0)
 head.writeUInt32LE(2,4)
 head.writeUInt32LE(head.length+offset,8)
 head.writeUInt32LE(length,12)
 head.writeUInt32LE(0x4e4f534a,16)
 string.copy(head,20)
 head.writeUInt32LE(offset,20+length)
 head.writeUInt32LE(0x004e4942,24+length)
 return Buffer.concat([head,...chunks])
}
