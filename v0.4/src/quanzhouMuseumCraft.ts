/** Small, local construction helpers for the two West Lake landmarks.
 * No downloaded imagery: the tiles, timber and inscriptions are generated here.
 */
import * as T from 'three'
import {Pen,PI,sin,cos,random,solid,type V} from './geometry'

export type Detail=0|1|2

// Six courses of cover and pan tiles. Mipmaps preserve the same average
// terracotta colour while the individual rolls become subpixel in the distance.
function makeTile(){
 const size=256, bytes=new Uint8Array(size*size*4), rng=random(867)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const s=(y*6/size)%1,u=(x/32)%1
  const roll=cos(u*2*PI), seam=s<.038?-.19:s<.08?.058:0
  const shade=.864+.055*roll+.064*sin(u*2*PI)+seam+(rng()-.5)*.04
  const i=(y*size+x)*4
  bytes[i]=Math.min(255,Math.round(shade*255))
  bytes[i+1]=Math.min(255,Math.round((shade+.014)*255))
  bytes[i+2]=Math.min(255,Math.round((shade+.028)*255))
  bytes[i+3]=255
 }
 const tex=new T.DataTexture(bytes,size,size)
 tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.anisotropy=4
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,vertexColors:true})
}
const tile=makeTile()
const double=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})

export function panel(p:Pen,nx:number,ny:number,get:(u:number,v:number)=>V,
 col:number,uw=0,vh=0){
 const pos:number[]=[],uv:number[]=[],idx:number[]=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny
  pos.push(...get(u,v))
  if(uw)uv.push(u*uw,v*vh)
  if(i&&j){
   const a=j*(nx+1)+i
   idx.push(a-nx-2,a-nx-1,a,a-nx-2,a,a-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 if(uw)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 g.computeVertexNormals()
 p.primitive(g,0,0,0,1,1,1,col,0,0,0,uw?tile:double)
}

/** An uncapped moulding running along a sampled ridge. This avoids hundreds of
 * tiny cylinders and lets the carved fascia follow the upturn at each end. */
export function mould(p:Pen,n:number,get:(u:number)=>V,r:number,col:number,depth=1){
 const points:V[]=[]
 for(let i=0;i<=n;i++)points.push(get(i/n))
 const pos:number[]=[],norm:number[]=[],idx:number[]=[]
 const t=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),up=new T.Vector3(0,1,0)
 for(let i=0;i<=n;i++){
  t.fromArray(points[Math.min(n,i+1)]).sub(c.fromArray(points[Math.max(0,i-1)])).normalize()
  a.crossVectors(up,t).normalize()
  b.crossVectors(t,a).normalize()
  for(let k=0;k<4;k++){
   const sa=k===0||k===3?1:-1,sb=k<2?1:-1
   c.fromArray(points[i]).addScaledVector(a,r*sa).addScaledVector(b,r*sb*depth)
   pos.push(c.x,c.y,c.z)
   c.copy(a).multiplyScalar(sa).addScaledVector(b,sb).normalize()
   norm.push(c.x,c.y,c.z)
   if(i){
    const first=4*i+k,last=4*i+((k+1)%4)
    idx.push(first-4,last-4,last,first-4,last,first)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setIndex(idx)
 p.primitive(g,0,0,0,1,1,1,col)
}

const plaques=new Map<string,T.Material>()
const plane=new T.PlaneGeometry()
export function tablet(p:Pen,label:string,x:number,y:number,z:number,width:number,height:number,ry=0){
 const c=cos(ry),s=sin(ry)
 p.box(x,y,z,width+.22,height+.22,.19,0x8c5531,0,ry)
 p.box(x+.102*s,y,z+.102*c,width+.1,height+.1,.05,0xd3a45c,0,ry)
 if(typeof document==='undefined'){
  p.box(x+.14*s,y,z+.14*c,width,height,.02,0x1f373d,0,ry)
  return
 }
 let mat=plaques.get(label)
 if(!mat){
  const can=document.createElement('canvas')
  can.width=label.length*192+90
  can.height=236
  const ctx=can.getContext('2d')!
  ctx.fillStyle='#163035'
  ctx.fillRect(0,0,can.width,can.height)
  ctx.strokeStyle='#deb572'
  ctx.lineWidth=5
  ctx.strokeRect(8,8,can.width-16,can.height-16)
  ctx.lineWidth=2
  ctx.strokeRect(17,17,can.width-34,can.height-34)
  for(const i of [30,can.width-30])for(const j of [30,can.height-30])ctx.strokeRect(i-12,j-12,24,24)
  ctx.font='bold 156px KaiTi, STKaiti, "Songti SC", SimSun, serif'
  ctx.textBaseline='middle'
  ctx.textAlign='center'
  ctx.shadowColor='#0d1918'
  ctx.shadowBlur=4
  ctx.shadowOffsetY=4
  const grad=ctx.createLinearGradient(0,22,0,210)
  grad.addColorStop(0,'#efb258')
  grad.addColorStop(.45,'#fff0a2')
  grad.addColorStop(1,'#ce8731')
  ctx.fillStyle=grad
  Array.from(label).forEach((letter,i)=>ctx.fillText(letter,141+192*i,128))
  const tx=new T.CanvasTexture(can)
  tx.colorSpace=T.SRGBColorSpace
  tx.anisotropy=4
  mat=new T.MeshLambertMaterial({map:tx})
  plaques.set(label,mat)
 }
 p.primitive(plane,x+.135*s,y,z+.135*c,width,height,1,0xffffff,0,ry,0,mat)
}

/** Keep the same geometry batches for each material, with draw counts and
 * local bounding spheres ready for the city's LOD and frustum tests. */
export function finish(p:Pen,name:string,level:Detail){
 const g=p.finish()
 g.name=name+' · '+['近景','中景','远景'][level]
 let triangles=0
 for(const obj of g.children){
  const mesh=obj as T.Mesh<T.BufferGeometry,T.Material>
  if(mesh.material===tile||mesh.material===double||mesh.material===solid)mesh.castShadow=true
  mesh.geometry.computeBoundingSphere()
  triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3
 }
 g.userData={lod:level,triangles}
 return g
}
