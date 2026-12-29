import * as T from 'three'
import {relief} from './height'

export type PackedTile={
 position:Float32Array,normal:Float32Array,
 uv?:Float32Array,color?:Float32Array,
 index:Uint16Array|Uint32Array
}
export type PreparedLinks={
 count:number,
 tiles:{key:string,ids:string[],source:PackedTile,fitted:PackedTile,cells:number[]}[]
}
function validMesh(mesh:PackedTile){
 if(!mesh||!(mesh.position instanceof Float32Array))return false
 const n=mesh.position.length
 return n>0&&n%3===0&&mesh.normal instanceof Float32Array&&mesh.normal.length===n&&
  (mesh.index instanceof Uint16Array||mesh.index instanceof Uint32Array)&&mesh.index.length>0&&mesh.index.length%3===0&&
  (mesh.uv?mesh.uv instanceof Float32Array&&mesh.uv.length===n/3*2:mesh.color instanceof Float32Array&&mesh.color.length===n)
}
export async function linkTiles(){
 const pending=(globalThis as typeof globalThis & {__qzData?:{links?:Promise<PreparedLinks|undefined>}}).__qzData?.links
 if(!pending)return
 const reply=await pending
 const field=relief
 if(!field||!reply)return
 const {count,tiles}=reply
 // Reject the entire reply before publishing even one incomplete mesh.
 // installSceneLinks will rebuild all tiles from the original street data.
 if(!Number.isSafeInteger(count)||count<=0||!Array.isArray(tiles)||!tiles.length||
    !tiles.every(t=>t&&typeof t.key==='string'&&Array.isArray(t.ids)&&t.ids.length&&Array.isArray(t.cells)&&
     validMesh(t.source)&&validMesh(t.fitted))){
  console.warn('Pavement worker returned invalid tiles, using the main thread.')
  return
 }
 const prepared=new WeakMap<T.BufferGeometry,()=>T.BufferGeometry|undefined>()
 function unpack({position,normal,uv,color,index}:PackedTile){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(position,3))
  if(uv)geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(color)geo.setAttribute('color',new T.BufferAttribute(color,3))
  geo.setAttribute('normal',new T.BufferAttribute(normal,3))
  geo.setIndex(new T.BufferAttribute(index,1))
  return geo
 }
 return {count,prepared,tiles:tiles.map(({key,ids,source,fitted,cells})=>{
  const geometry=unpack(source)
  prepared.set(geometry,()=>{
   if(cells.some(field.edited))return
   const result=unpack(fitted)
   result.computeBoundingBox();result.computeBoundingSphere()
   return result
  })
  return {key,ids,geometry,tiled:!!source.uv}
 })}
}
