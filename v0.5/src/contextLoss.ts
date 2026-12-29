import * as T from 'three'

// Three creates new geometry, texture and VAO caches on restoration. Detach
// the old caches' disposal listeners *while the old context is lost*. Once
// restored, deleting an old handle through the new context is invalid.
// Keep all CPU arrays, images, materials and scene relationships for upload.
export function releaseSceneGPU(root:T.Object3D){
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),maps=new Set<T.Texture>()
 root.traverse(obj=>{
  if(obj instanceof T.Light&&obj.shadow)obj.shadow.dispose()
  if(obj instanceof T.InstancedMesh)obj.dispose()
  if(obj instanceof T.Mesh||obj instanceof T.Line||obj instanceof T.Points||obj instanceof T.Sprite){
   geometries.add(obj.geometry)
   if(Array.isArray(obj.material))for(const material of obj.material)materials.add(material)
   else materials.add(obj.material)
  }
 })
 for(const geometry of geometries)geometry.dispose()
 for(const material of materials){
  for(const value of Object.values(material))if(value instanceof T.Texture&&!value.isRenderTargetTexture)maps.add(value)
  material.dispose()
 }
 for(const map of maps)map.dispose()
}
