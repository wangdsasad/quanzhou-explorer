import * as T from 'three'
import {relief} from './height'
import {drape} from './drape'
import {createLinkTiles} from '../sceneLinks'
import type {PackedTile,PreparedLinks} from './linkTiles'

// Run the same tessellator and elevation solver on the original survey.
// A station that changes even one queried cell invalidates its whole tile.
function calculate(){
 const survey=relief
 if(!survey)throw Error('Missing pavement survey')
 const {tiles,count}=createLinkTiles(survey.campus)

 function pack(geo:T.BufferGeometry){
  const {position,normal,uv,color}=geo.attributes
  const data:PackedTile={
   position:position.array as Float32Array,normal:normal.array as Float32Array,
   color:color?.array as Float32Array,uv:uv?.array as Float32Array,
   index:geo.index!.array as Uint16Array|Uint32Array
  }
  return data
 }
 const mesh=new T.Mesh()
 const reply:PreparedLinks={count,tiles:tiles.map(({key,ids,geometry})=>{
  const cells=new Set<number>()
  survey.trace(cells)
  mesh.geometry=geometry.clone()
  drape(mesh,true)
  return {key,ids,source:pack(geometry),fitted:pack(mesh.geometry),cells:[...cells]}
 })}
 survey.trace()
 // Transfer two allocations rather than one ownership record per
 // attribute of every source and fitted mesh. Keep the source pool
 // independent so all temporary flat coordinates can be reclaimed.
 function pool(side:'source'|'fitted'){
  let length=0
  for(const tile of reply.tiles)for(const a of Object.values(tile[side]))if(a)length+=(a.byteLength+3)&~3
  const slab=new ArrayBuffer(length)
  let offset=0
  function append<A extends Float32Array|Uint16Array|Uint32Array>(array:A){
   const view=new (array.constructor as {new(b:ArrayBuffer,offset:number,n:number):A})(slab,offset,array.length)
   view.set(array)
   offset+=(array.byteLength+3)&~3
   return view
  }
  for(const tile of reply.tiles){
   const group=tile[side]
   group.position=append(group.position)
   group.normal=append(group.normal)
   group.index=append(group.index)
   if(group.uv)group.uv=append(group.uv)
   if(group.color)group.color=append(group.color)
  }
  return slab
 }
 self.postMessage(reply,{transfer:[pool('source'),pool('fitted')]})
}
calculate()
