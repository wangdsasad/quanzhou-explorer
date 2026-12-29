import * as T from 'three'
import {eastShop as shop} from './foodSites'

// The long East Street arcade is also a surveyed building. Cut only the
// occupied bay from its ground floor, preserving its roof, neighbours, UVs
// and the original footage id. Pen geometry uses coordinates in world space.
export function openEastBay(root:T.Group){
 const side=(p:number[])=>shop.u(p[0],p[2]),depth=(p:number[])=>shop.d(p[0],p[2])
 const edges=[(p:number[])=>side(p)-shop.half-.085,(p:number[])=>-side(p)-shop.half-.085,
  (p:number[])=>depth(p)-shop.depth-.06,(p:number[])=>-depth(p)-3.08,
  (p:number[])=>p[1]-5.12,(p:number[])=>.108-p[1]]
 root.traverse(o=>{
  if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o.position.lengthSq()!==0)return
  const g:T.BufferGeometry=o.geometry,index=g.index,p=g.getAttribute('position')
  if(!index||!p)return
  const attr=Object.entries(g.attributes) as [string,T.BufferAttribute][]
  if(attr.some(([,a])=>!a.isBufferAttribute)||g.groups.length)return
  attr.sort(([a],[b])=>a==='position'?-1:b==='position'?1:0)
  const keep:number[]=[],extra:number[][]=[]
  for(let j=0;j<index.count;j+=3){
   const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2)
   if(Math.max(p.getX(a),p.getX(b),p.getX(c))<shop.x-12||Math.min(p.getX(a),p.getX(b),p.getX(c))>shop.x+12||
      Math.max(p.getZ(a),p.getZ(b),p.getZ(c))<shop.z-12||Math.min(p.getZ(a),p.getZ(b),p.getZ(c))>shop.z+12){
    keep.push(a,b,c);continue
   }
   let poly=[a,b,c].map(i=>attr.flatMap(([,v])=>Array.from({length:v.itemSize},(_,k)=>v.getComponent(i,k))))
   if(edges.some(fn=>poly.every(x=>fn(x)>=0))){keep.push(a,b,c);continue}
   for(const fn of edges){
    const visible:number[][]=[],rest:number[][]=[]
    for(let k=0;k<poly.length;k++){
     const v=poly[k],w=poly[(k+1)%poly.length],u=fn(v),t=fn(w)
     ;(u>=0?visible:rest).push(v)
     if((u>=0)!==(t>=0)){
      const q=v.map((x,i)=>x+(w[i]-x)*u/(u-t))
      visible.push(q);rest.push(q)
     }
    }
    const first=p.count+extra.length
    if(visible.length>2){
     extra.push(...visible)
     for(let i=2;i<visible.length;i++)keep.push(first,first+i-1,first+i)
    }
    poly=rest
    if(poly.length<3)break
   }
  }
  if(!extra.length&&keep.length===index.count)return
  const newGeo=new T.BufferGeometry()
  let offset=0
  for(const [name,v] of attr){
   const a=new T.BufferAttribute(new Float32Array((p.count+extra.length)*v.itemSize),v.itemSize)
   for(let i=0;i<p.count;i++)for(let j=0;j<v.itemSize;j++)a.setComponent(i,j,v.getComponent(i,j))
   for(let i=0;i<extra.length;i++)for(let j=0;j<v.itemSize;j++)a.setComponent(i+p.count,j,extra[i][offset+j])
   newGeo.setAttribute(name,a);offset+=v.itemSize
  }
  newGeo.setIndex(keep);o.geometry=newGeo;g.dispose()
 })
}
