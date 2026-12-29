import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'

const webBuffers=new Map<string,ArrayBuffer>()
function bytes(name:string){
 const data=webBuffers.get(name)
 if(data){webBuffers.delete(name);return data}
 const el=document.getElementById('cr-'+name)
 if(!el)throw Error('缺少写实版内嵌资源 '+name)
 const encoded=el.textContent!.trim()
 el.remove()
 if(import.meta.env.VITE_KAIYUAN100==='on'){
  const bytes=Uint8Array as typeof Uint8Array&{fromBase64?:(s:string)=>Uint8Array<ArrayBuffer>}
  if(bytes.fromBase64)return bytes.fromBase64(encoded).buffer
 }
 const raw=atob(encoded)
 const out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return out.buffer
}

const outfits=['chinese-man-in-casual-clothes','woman-in-casual-clothes','realistic-young-asian-man',
 'chinese-woman-in-casual-clothes','man-in-casual-clothes','realistic-middle-aged-woman','realistic-old-man']
const vehicles=['realistic-modern-car','blue-hatchback-car','black-sedan-car','silver-sedan-car']
const bicycles=['delivery-rider-on-scooter','electric-scooter-rider','woman-riding-a-bicycle','cyclist-riding-road-bike']
const sets=['asphalt_02','concrete_pavers_02','grey_plaster']
const channels=['Diffuse','nor_gl','Rough']
export type Model=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
const cache=new Map<string,T.Texture>()
export function tex(key:string){
 const m=cache.get(key)
 if(!m)throw Error('Missing surface '+key)
 return m
}
async function texture(key:string){
 const image=await createImageBitmap(new Blob([bytes(key+'.jpg')],{type:'image/jpeg'}))
 const t=new T.Texture(image)
 t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 if(!key.endsWith('_nor_gl')&&!key.endsWith('Rough'))t.colorSpace=T.SRGBColorSpace
 t.needsUpdate=true
 cache.set(key,t)
}
const loader=new GLTFLoader()
async function model(key:string){
 const gltf=await loader.parseAsync(bytes(key+'.glb'),'')
 const mesh=gltf.scene.children[0] as Model
 mesh.geometry.name=key
 mesh.geometry.computeBoundingBox()
 const box=mesh.geometry.boundingBox!,s=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3())
 const v=vehicles.indexOf(key)
 if(v<0){
  const rider=bicycles.indexOf(key)
  const r=(rider<0?[1.76,1.67,1.8,1.64,1.79,1.63,1.71][outfits.indexOf(key)]:[1.72,1.86,1.73,1.54][rider])/s.y
  mesh.geometry.translate(-c.x,-box.min.y,-c.z).scale(r,r,r)
 }else{
  mesh.geometry.translate(-c.x,-box.min.y,-c.z).scale([1.81,1.77,1.88,1.83][v]/s.x,[1.47,1.54,1.5,1.5][v]/s.y,[4.54,3.97,4.65,4.61][v]/s.z)
 }
 mesh.geometry.computeBoundingSphere()
 mesh.castShadow=mesh.receiveShadow=true
 mesh.material.envMapIntensity=.52
 return mesh
}

// Quantized vertices of the two tree species. UVs keep the original
// Poly Haven atlas coordinates. Each material has a separate index buffer.
function timber(name:string){
 const b=bytes(name+'.bin')
 let off=0
 const geom:T.BufferGeometry[]=[]
 for(let i=0;i<3;i++){
  const [count,n]=new Uint32Array(b,off,2);off+=8
  const pos=new Float32Array(new Int16Array(b,off,count*3));off+=count*6
  const normals=new Int8Array(b,off,count*3);off+=(count*3+1)&~1
  const uv=new Float32Array(new Int16Array(b,off,count*2));off=(off+count*4+3)&~3
  for(let j=0;j<pos.length;j++)pos[j]/=4500
  for(let j=0;j<uv.length;j++)uv[j]/=8192
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3,true))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(new T.BufferAttribute(new Uint32Array(b,off,n),1));off+=n*4
  geom.push(g)
 }
 return geom
}
export async function loadArt(){
 if(import.meta.env.VITE_REAL_WEB==='on'){
  const {readStreetArt}=await import('./webArt')
  await readStreetArt(webBuffers)
 }
 const names=[...sets.flatMap(i=>channels.map(j=>i+'_'+j)),'aerial_asphalt_01_Diffuse',
  ...['elm','bay'].flatMap(i=>['0_diff','0_nor_gl','1_diff','2_diff'].map(k=>i+k))]
 const [people,cars,riders]=await Promise.all([Promise.all(outfits.map(model)),Promise.all(vehicles.map(model)),Promise.all(bicycles.map(model)),Promise.all(names.map(texture))])
 const h=new HDRLoader().parse(bytes('sky.hdr'))
 const sky=new T.DataTexture(h.data,h.width,h.height,T.RGBAFormat,h.type)
 sky.flipY=true;sky.colorSpace=T.LinearSRGBColorSpace
 sky.mapping=T.EquirectangularReflectionMapping
 sky.magFilter=sky.minFilter=T.LinearFilter
 sky.needsUpdate=true
 return {people,cars,riders,sky,trees:{elm:timber('elm'),bay:timber('bay')}}
}
export type Art=Awaited<ReturnType<typeof loadArt>>
