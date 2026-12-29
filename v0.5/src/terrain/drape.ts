import * as T from 'three'
import {relief,terrainY,fineCell,waterY,waterCell} from './height'
import {carvedStone} from './monument'
import {rigidHeights} from './foundation'

// Cut the *existing* indexed pavement, including junctions, painted lines and
// entrance links. Retain the original winding, local floor, UVs and colours.
// Each resulting triangle is in one plane of the foot solver's triangulation.
type Point={x:number,z:number,y:number,id:number}
type Poly=Point[]
export function drape(mesh:T.Mesh,all=false){
 if(mesh.userData.rigidDatum)return // Individual floor datums already baked in world space.
 const wet=mesh.userData.waterBody===true||mesh.userData.groundCover===true
 const elevation=wet?waterY:terrainY
 const detail=wet?waterCell:fineCell
 const geo=mesh.geometry,pos=geo.getAttribute('position') as T.BufferAttribute
 const index=geo.getIndex()
 if(!pos)return
 // Most of the old city's batches lie wholly on the authored flat platform.
 // Skip large vertex loops there, including the shadow and facade meshes.
 if(!all){
  if(!geo.boundingBox)geo.computeBoundingBox()
  const {min,max}=geo.boundingBox!
  if(min.x>=-1200&&max.x<=525&&min.z>=-600&&max.z<=600)return
 }
 const count=pos.count
 const indices:number[]=[],added:number[]=[]
 const attributes=Object.entries(geo.attributes).filter(([key])=>key!=='position').map(([key,attr])=>
  ({key,attr:attr as T.BufferAttribute,values:[] as number[]}))
 function point(id:number){return {id,x:pos.getX(id),z:pos.getZ(id),y:pos.getY(id)}}
 function cut(poly:Poly,axis:number,at:number,done:(p:Poly)=>void){
  const a:Poly=[],b:Poly=[]
  const distance=(p:Point)=>(axis===0?p.x:axis===1?p.z:p.x+p.z)-at
  let u=poly[poly.length-1],l=distance(u)
  for(const v of poly){
   const r=distance(v)
   if(l*r<0){
    const t=l/(l-r),q={x:u.x+(v.x-u.x)*t,z:u.z+(v.z-u.z)*t,y:u.y+(v.y-u.y)*t,id:count+added.length/3}
    // Pin intersections to the seam even for very long near-horizontal edges.
    if(axis===0)q.x=at
    if(axis===1)q.z=at
    added.push(q.x,q.y+elevation(q.x,q.z),q.z)
    for(const {attr,values} of attributes){
     const w=attr.itemSize
     for(let k=0;k<w;k++){
      const f=u.id<count?attr.array[u.id*w+k]:values[(u.id-count)*w+k]
      const g=v.id<count?attr.array[v.id*w+k]:values[(v.id-count)*w+k]
      values.push(f+(g-f)*t)
     }
    }
    a.push(q);b.push(q)
   }
   if(r<=0)a.push(v)
   if(r>=0)b.push(v)
   u=v;l=r
  }
  if(a.length>=3)done(a)
  if(b.length>=3)done(b)
 }
 function emit(p:Poly){
  for(let i=2;i<p.length;i++)indices.push(p[0].id,p[i-1].id,p[i].id)
 }
 function split(p:Poly,step:number){
  let x=Infinity,z=Infinity,u=-Infinity,v=-Infinity
  for(const q of p){x=Math.min(x,q.x);z=Math.min(z,q.z);u=Math.max(u,q.x);v=Math.max(v,q.z)}
  const i=Math.floor(x/step),j=Math.floor(z/step)
  if(u>(i+1)*step+1e-6){
   cut(p,0,Math.max(i+1,Math.round((u+x)/2/step))*step,a=>split(a,step));return
  }
  if(v>(j+1)*step+1e-6){
   cut(p,1,Math.max(j+1,Math.round((v+z)/2/step))*step,a=>split(a,step));return
  }
  if(step===25&&detail(i*25,j*25)){split(p,1);return}
  const diagonal=(i+j+1)*step
  if(p.some(q=>q.x+q.z>diagonal)&&p.some(q=>q.x+q.z<diagonal))cut(p,2,diagonal,emit)
  else emit(p)
 }
 if(index){
  const ids=index.array
  for(let k=0;k<ids.length;k+=3){
   const a=ids[k],b=ids[k+1],c=ids[k+2]
   const ya=pos.getY(a),yb=pos.getY(b),yc=pos.getY(c)
   if(all||(!geo.groups.length&&Math.max(ya,yb,yc)<.34&&Math.abs(ya-yb)+Math.abs(yb-yc)<.0001)){
    const x=pos.getX(a),z=pos.getZ(a)
    const xb=pos.getX(b),xc=pos.getX(c),zb=pos.getZ(b),zc=pos.getZ(c)
    if(all||Math.max(Math.abs(x-xb),Math.abs(x-xc),Math.abs(z-zb),Math.abs(z-zc))>.52){
     const X=25*Math.floor(x/25),Z=25*Math.floor(z/25),D=X+Z+25
     if(xb<X||xb>X+25||xc<X||xc>X+25||zb<Z||zb>Z+25||zc<Z||zc>Z+25||
        detail(X,Z)||(Math.min(x+z,xb+zb,xc+zc)<D&&Math.max(x+z,xb+zb,xc+zc)>D)){
      split([point(a),point(b),point(c)],25)
      continue
     }
    }
   }
   indices.push(a,b,c)
  }
 }
 const anchored=all?undefined:rigidHeights(mesh,pos)
 for(let k=0;k<count;k++)pos.setY(k,pos.getY(k)+(anchored?.get(k)??elevation(pos.getX(k),pos.getZ(k))))
 if(added.length){
  const p=new Float32Array(count*3+added.length)
  p.set(pos.array);p.set(added,count*3)
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  for(const {key,attr,values} of attributes){
   const a=new (attr.array.constructor as T.TypedArrayConstructor)(attr.array.length+values.length)
   a.set(attr.array);a.set(values,attr.array.length)
   geo.setAttribute(key,new T.BufferAttribute(a,attr.itemSize,attr.normalized))
  }
  geo.setIndex(indices)
 }else pos.needsUpdate=true
 geo.computeBoundingBox();geo.computeBoundingSphere()
}

// The estuary and the nearshore band span many towns. Their enclosing
// rectangles can include the old city, even when all of their water is far
// off screen. Split their existing faces before doing any terrain work.
// Keeping the original triangles preserves the island holes and coastlines.
function sheetTiles(source:T.Mesh){
 const size=1000,g=source.geometry,idx=g.index,p=g.getAttribute('position')
 const tiles=new Map<number,number[]>()
 type Vertex=[number,number,number]
 const point=(i:number):Vertex=>[p.getX(i),p.getZ(i),p.getY(i)]
 function partition(poly:Vertex[]){
  let x=Infinity,z=Infinity,u=-Infinity,v=-Infinity
  for(const a of poly){x=Math.min(x,a[0]);z=Math.min(z,a[1]);u=Math.max(u,a[0]);v=Math.max(v,a[1])}
  const i=Math.floor(x/size),j=Math.floor(z/size)
  const axis=u>(i+1)*size+.0001?0:v>(j+1)*size+.0001?1:-1
  if(axis!==-1){
   const at=size*Math.max((axis===0?i:j)+1,Math.round((axis===0?u+x:v+z)/(2*size)))
   const low:Vertex[]=[],high:Vertex[]=[]
   let a=poly[poly.length-1]
   for(const b of poly){
    const d=a[axis]-at,e=b[axis]-at
    if(d*e<0){
     const f=d/(d-e),p:Vertex=[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])]
     p[axis]=at
     low.push(p);high.push(p)
    }
    if(e<=0)low.push(b)
    if(e>=0)high.push(b)
    a=b
   }
   if(low.length>2)partition(low)
   if(high.length>2)partition(high)
   return
  }
  const key=i+j*4096,tile=tiles.get(key)??[]
  for(let k=2;k<poly.length;k++)for(const v of [poly[0],poly[k-1],poly[k]])tile.push(v[0],v[2],v[1])
  tiles.set(key,tile)
 }
 if(idx)for(let k=0;k<idx.count;k+=3)partition([point(idx.getX(k)),point(idx.getX(k+1)),point(idx.getX(k+2))])
 const parts:T.Mesh[]=[]
 for(const arr of tiles.values()){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(arr,3))
  geo.setIndex(Array.from({length:arr.length/3},(_,i)=>i));geo.computeVertexNormals()
  const m=new T.Mesh(geo,source.material)
  m.userData.waterBody=source.userData.waterBody
  m.userData.groundCover=source.userData.groundCover
  m.name=source.name;m.receiveShadow=source.receiveShadow;parts.push(m)
 }
 return parts
}

export function alignWorld(scene:T.Scene,links:WeakSet<T.Object3D>,prepared?:WeakMap<T.BufferGeometry,()=>T.BufferGeometry|undefined>){
 if(!relief)return ()=>{}
 // The map team owns the streaming / LOD lifecycle. Rebuilt cells and
 // reloaded landmarks get processed once, without retaining disposed meshes.
 const region=scene.getObjectByName('泉州 · 百镇漫游')
 if(!region)throw Error('Missing county ground')
 const extras=region.getObjectByName('程序化示意补景 · 未计入 OSM')
 const done=new WeakSet<T.Object3D>()
 const sheets:{mesh:T.Mesh,box:T.Box3,source:T.BufferGeometry}[]=[]
 function defer(mesh:T.Mesh){
  mesh.geometry.computeBoundingBox()
  sheets.push({mesh,box:mesh.geometry.boundingBox!,source:mesh.geometry})
  mesh.visible=false;done.add(mesh)
 }
 for(const item of [...region.children]){
  if(!(item instanceof T.Mesh))continue
  if(item.geometry instanceof T.ShapeGeometry&&item.position.y<-.06&&item.material instanceof T.MeshLambertMaterial){
   item.visible=false;done.add(item);continue
  }
  // A forest/park polygon may span a stream. Its negative local offset
  // must stay below the water even where the walkable bank is higher.
  // Mark before the matrix is baked and carry it through sheetTiles.
  if(item.geometry instanceof T.ShapeGeometry&&item.position.y<-.016&&!item.userData.waterBody)
   item.userData.groundCover=true
  item.updateMatrix()
  item.geometry.applyMatrix4(item.matrix)
  item.rotation.set(0,0,0);item.position.set(0,0,0)
  item.geometry.computeBoundingBox()
  const {min,max}=item.geometry.boundingBox!
  if(item.geometry.index&&(max.x-min.x>2200||max.z-min.z>2200)){
   const parts=sheetTiles(item)
   region.remove(item);item.geometry.dispose()
   for(const part of parts){region.add(part);defer(part)}
  }else defer(item)
 }
 for(const item of scene.children)if(links.has(item))item.traverse(o=>{
  // The alignment inspector casts rays across town boundaries even when the
  // camera is still in the old city. Keep the original static link coverage.
  if(o instanceof T.Mesh&&o.userData.linkIds){
   // Fall back to the original local geometry whenever a newly installed
   // platform touches the survey cells used for this particular slab.
   const fitted=prepared?.get(o.geometry)?.()
   if(fitted)o.geometry=fitted
   else drape(o,true)
  }
  if(o instanceof T.Group&&o.userData.layerId){
   // Passage slabs are defined relative to their first point, with their
   // own ramps and vertical clearance. Bake the translation exactly once.
   for(const child of o.children)if(child instanceof T.Mesh){
    child.geometry.translate(o.position.x,0,o.position.z)
    drape(child,true)
   }
   o.position.set(0,0,0)
  }
  if(o instanceof T.Group&&o.userData.buildingId)o.position.y+=terrainY(o.position.x,o.position.z)
 })
 function align(item:T.Object3D){
  if(done.has(item)||item===extras)return
  done.add(item)
  if(item.userData.placeId==='fz-qingyuan')carvedStone(item)
  if(item.userData.placeId||item.position.x||item.position.z){
   item.position.y+=terrainY(item.position.x,item.position.z)
  }else if(item instanceof T.Mesh)drape(item)
  else for(const child of item.children)align(child)
 }
 let x=Infinity,z=Infinity,lastRange=0,staged=false
 type Sheet=typeof sheets[number]
 const pending:{s:Sheet,d:number}[]=[]
 function fitSheet({mesh,source}:Sheet){
  mesh.geometry=new T.BufferGeometry().copy(source)
  drape(mesh,true);mesh.userData.fitted=true;mesh.visible=true
 }
 return (eye:T.Vector3,range:number,stageFar=false)=>{
  if(range!==lastRange||staged!==stageFar||Math.abs(x-eye.x)+Math.abs(z-eye.z)>120){
   x=eye.x;z=eye.z;lastRange=range;staged=stageFar
   pending.length=0
   for(const s of sheets){
    const {mesh,box,source}=s
    const near=box.max.x>x-range&&box.min.x<x+range&&box.max.z>z-range&&box.min.z<z+range
    // Keep the compact, unmodified triangulation for the return journey.
    // Dispose distant metre meshes and their GPU bindings. Two movement
    // thresholds of slack avoid recreating a sheet at the visibility edge.
    if(near&&!mesh.userData.fitted){
     if(stageFar){
      // Distance to the nearest point, including sheets spanning the eye.
      // Close sheets are always ready for the very first frame.
      const d=Math.max(x-box.max.x,box.min.x-x,z-box.max.z,box.min.z-z)
      if(d>790){mesh.visible=false;pending.push({s,d});continue}
     }
     fitSheet(s)
    }else if(mesh.userData.fitted&&!near&&(box.max.x<x-range-240||box.min.x>x+range+240||
     box.max.z<z-range-240||box.min.z>z+range+240)){
     mesh.geometry.dispose()
     mesh.geometry=source
     delete mesh.userData.fitted
    }
    mesh.visible=near
   }
   if(pending.length)pending.sort((a,b)=>b.d-a.d)
  }else if(pending.length){
   const end=performance.now()+1.05
   do{fitSheet(pending.pop()!.s)}while(pending.length&&performance.now()<end)
  }
  for(const item of region.children)align(item)
  if(extras)for(const item of extras.children)align(item)
  for(const item of scene.children){
   if(!(item instanceof T.Group)||!item.visible)continue
   if(item.name==='北门以北 · 泉山路及北清东路'){
    for(const cell of item.children)align(cell)
   }else if(/ · (近|中|远)$|^(钟楼至闽台缘 · |北行街景 · |中山北路与北门街 )/.test(item.name))align(item)
  }
 }
}
