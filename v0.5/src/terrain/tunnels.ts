import * as T from 'three'
import {relief,terrainY} from './height'

// A visual lining for negative-layer ways. The original router, wall index,
// camera limits and floor continue to own underpass / overpass separation.
// Never add a second road surface or an invisible barrier at a crossing.
type Pair=[number,number]
type Section={x:number,z:number,y:number,rx:number,rz:number}
const span=5.3
function lining(id:number,width:number,path:Pair[],material:T.MeshLambertMaterial){
 const radius=width*.5+.34,rows:Section[]=[]
 for(let j=1;j<path.length;j++){
  const [x,z]=path[j-1],[a,b]=path[j],length=Math.hypot(a-x,b-z)
  const n=Math.ceil(length/2.25)
  for(let k=j===1?0:1;k<=n;k++){
   const u=x+(a-x)*k/n,v=z+(b-z)*k/n
   rows.push({x:u,z:v,y:terrainY(u,v),rx:0,rz:0})
  }
 }
 for(let i=0;i<rows.length;i++){
  const a=rows[Math.max(i-1,0)],b=rows[Math.min(rows.length-1,i+1)],q=rows[i]
  const length=Math.hypot(b.x-a.x,b.z-a.z)
  if(length<.01)return
  q.rx=(b.z-a.z)/length;q.rz=(a.x-b.x)/length
  // A sharp hairpin would turn the lining inside out. Skip that decoration.
  if(i&&q.rx*a.rx+q.rz*a.rz<.70)return
  q.y=Math.max(q.y,terrainY(q.x+radius*q.rx,q.z+radius*q.rz),terrainY(q.x-radius*q.rx,q.z-radius*q.rz))
 }
 const pos:number[]=[],rgb:number[]=[],idx:number[]=[],tone=new T.Color()
 const point=(q:Section,w:number,h:number):T.Vector3=>new T.Vector3(q.x+w*q.rx,q.y+h,q.z+w*q.rz)
 function quad(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,color:number){
  const n=pos.length/3
  tone.setHex(color)
  for(const p of [a,b,c,d]){
   pos.push(p.x,p.y,p.z)
   rgb.push(tone.r,tone.g,tone.b)
  }
  idx.push(n,n+1,n+2,n+2,n+3,n)
 }
 const high=Math.min(2.4,width*.19)
 // Keep an open lower side band for sight lines along connecting paths.
 // End rings stand outside the usable width. Intermediate ribs start overhead.
 for(let j=0;j<rows.length;j++){
  const q=rows[j],next=rows[j+1],portal=!j||!next
  const edge=(r:Section,k:number,d:number)=>{
   const f=Math.PI*k/12
   return point(r,(radius+d)*Math.cos(f),span+(high+d)*Math.sin(f))
  }
  for(let k=0;k<12;k++){
   if(next)quad(edge(q,k,0),edge(q,k+1,0),edge(next,k+1,0),edge(next,k,0),k===2||k===9?0xe1c68e:j%6===0?0x797975:0x585958)
   if(portal)quad(edge(q,k,0),edge(q,k+1,0),edge(q,k+1,.58),edge(q,k,.58),k%3===1?0xb3aa98:0xaba28f)
  }
  for(const sign of [-1,1]){
   const w=sign*radius
   if(next)quad(point(q,w,3.86),point(q,w,span),point(next,w,span),point(next,w,3.86),0x777876)
   if(!portal)continue
   const bottom=terrainY(q.x+q.rx*w,q.z+q.rz*w)-q.y-.32
   for(const [a,b,col] of [[bottom,.65,0x615e52],[.65,1.07,0xe0ae48],[1.07,1.45,0x444749],[1.45,span,0xaaa28e]]){
    quad(point(q,w,a),point(q,w,b),point(q,w+sign*.58,b),point(q,w+sign*.58,a),col)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
 const mesh=new T.Mesh(geo,material)
 mesh.name='隧道衬砌示意 · '+id
 mesh.receiveShadow=true
 return mesh
}

export function tunnelLining(scene:T.Scene){
 const entries=(relief?.covers??[]).map(([id,width,path])=>{
  const x=path.map(v=>v[0]),z=path.map(v=>v[1])
  return {id,width,path,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)}
 })
 const built=new Map<number,T.Mesh>()
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 let px=Infinity,pz=Infinity
 function update(x:number,z:number){
  if(Math.hypot(px-x,pz-z)<32)return
  px=x;pz=z
  for(let i=0;i<entries.length;i++){
   const e=entries[i],m=built.get(i)
   const d=Math.hypot(Math.max(e.x0-x,0,x-e.x1),Math.max(e.z0-z,0,z-e.z1))
   if(d<440&&!m){
    const mesh=lining(e.id,e.width,e.path,material)
    if(mesh){scene.add(mesh);built.set(i,mesh)}
   }else if(d>590&&m){
    scene.remove(m);m.geometry.dispose();built.delete(i)
   }
  }
 }
 return {update,get visible(){return [...built.keys()].map(i=>entries[i].id)}}
}
