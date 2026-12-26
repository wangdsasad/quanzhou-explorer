import * as T from 'three'

export const PI = Math.PI, TAU = PI * 2, { sin, cos, sqrt, abs, pow } = Math
export const mix = (a,b,t) => a+(b-a)*t
export const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x))
export function rng(seed) {
  return (a=0,b=1) => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return mix(a,b,seed/4294967296)
  }
}
export const rand = rng(3421)
export const choose = list => list[Math.floor(rand(0,list.length))]
const colors = new Map()
function ink(c) {
  if(c?.isColor) return c
  if(!colors.has(c)) colors.set(c,new T.Color(c))
  return colors.get(c)
}
export const tint = (color,f) => ink(color).clone().multiplyScalar(f)
const delta = (u,v) => Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2])
const V = (p) => new T.Vector3(...p)
const up = new T.Vector3(0,1,0)
const cyl = new Map()
const shapes=[0,1,2].map(n=>new T.IcosahedronGeometry(1,n))

// Static surfaces share vertex buffers by material. Dimensions and texture pitch are in metres.
export class Batch {
  constructor(parent, materials, name, shadows=true, receive=true){
    this.parent=new T.Group()
    this.parent.name=name
    parent.add(this.parent)
    this.mats=materials
    this.buffers={}
    this.shadows=shadows
    this.receive=receive
  }
  group(m='plain'){
    return this.buffers[m]??={p:[],n:[],uv:[],rgb:[],i:[]}
  }
  quad(a,b,c,d,color,m='plain',uv) {
    const o=this.group(m), j=o.p.length/3, col=ink(color)
    const ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2]
    const bx=d[0]-a[0], by=d[1]-a[1], bz=d[2]-a[2]
    let x=ay*bz-az*by, y=az*bx-ax*bz, z=ax*by-ay*bx
    const l=Math.hypot(x,y,z)
    if(l<1e-9) return
    x/=l;y/=l;z/=l
    o.p.push(...a,...b,...c,...d)
    for(let i=0;i<4;i++) {
      o.n.push(x,y,z)
      o.rgb.push(col.r,col.g,col.b)
    }
    if(uv) o.uv.push(...uv)
    else {
      const u=delta(a,b), v=delta(a,d)
      o.uv.push(0,0,u,0,u,v,0,v)
    }
    o.i.push(j,j+1,j+2,j,j+2,j+3)
  }
  // Horizontally oriented textured rectangle, +Z is the front of the museum.
  floor(x,y,z,w,d,c,m,angle=0,uv){
    const p=(u,v)=>[x+cos(angle)*u+sin(angle)*v,y,z-sin(angle)*u+cos(angle)*v]
    this.quad(p(-w/2,d/2),p(w/2,d/2),p(w/2,-d/2),p(-w/2,-d/2),c,m,uv)
  }
  face(x,y,z,w,h,c,m,angle=0,uv){
    const p=(u,v)=>[x+cos(angle)*u,y+v,z-sin(angle)*u]
    this.quad(p(-w/2,-h/2),p(w/2,-h/2),p(w/2,h/2),p(-w/2,h/2),c,m,uv)
  }
  box(x,y,z,w,h,d,c,m,angle=0){
    const dx=cos(angle)*w/2,dz=-sin(angle)*w/2,ex=-sin(angle)*d/2,ez=-cos(angle)*d/2
    const a=[x-dx-ex,y-h/2,z-dz-ez],b=[x+dx-ex,y-h/2,z+dz-ez],
      f=[x+dx+ex,y-h/2,z+dz+ez],g=[x-dx+ex,y-h/2,z-dz+ez]
    const A=[a[0],y+h/2,a[2]],B=[b[0],y+h/2,b[2]],F=[f[0],y+h/2,f[2]],G=[g[0],y+h/2,g[2]]
    this.quad(a,b,B,A,c,m)
    this.quad(b,f,F,B,c,m)
    this.quad(f,g,G,F,c,m)
    this.quad(g,a,A,G,c,m)
    this.quad(A,B,F,G,c,m)
    this.quad(g,f,b,a,c,m)
  }
  addGeo(geo,c,m,mat) {
    const o=this.group(m),j=o.p.length/3, {position:p,normal:n,uv}=geo.attributes
    const t=ink(c),v=new T.Vector3(), norm=mat?new T.Matrix3().getNormalMatrix(mat):null
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i)
      if(mat) v.applyMatrix4(mat)
      o.p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(n,i)
      if(norm) v.applyNormalMatrix(norm)
      o.n.push(v.x,v.y,v.z)
      o.rgb.push(t.r,t.g,t.b)
      o.uv.push(uv?.getX(i)??0,uv?.getY(i)??0)
    }
    if(geo.index) for(const i of geo.index.array) o.i.push(j+i)
    else for(let i=0;i<p.count;i++) o.i.push(j+i)
  }
  rod(a,b,r,c,n=8,m='plain',r2=r) {
    const s=V(a), e=V(b), dir=e.clone().sub(s), len=dir.length()
    if(len<0.0001) return
    const key=n+':'+(r2/r).toFixed(3)
    if(!cyl.has(key)) cyl.set(key,new T.CylinderGeometry(r2/r,1,1,n))
    const q=new T.Quaternion().setFromUnitVectors(up,dir.normalize())
    this.addGeo(cyl.get(key),c,m,new T.Matrix4().compose(s.lerp(e,.5),q,new T.Vector3(r,len,r)))
  }
  column(x,y,z,r,h,c,n=24,m,r2=r){
    this.rod([x,y,z],[x,y+h,z],r,c,n,m,r2)
  }
  blob(x,y,z,w,h,d,c,n=0,m='plain',angle=0){
    this.addGeo(shapes[n],c,m,new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z))
  }
  pipe(points,r,c,n=6,m='plain',closed=false,segments=points.length*2){
    const path=new T.CatmullRomCurve3(points.map(V),closed)
    this.addGeo(new T.TubeGeometry(path,segments,r,n,closed),c,m)
  }
  annulus(x,y,z,r,R,c,m,n=96,start=0,end=TAU,stretch=1){
    const p=(t,l)=>[x+cos(t)*l,y,z+sin(t)*l*stretch]
    for(let i=0;i<n;i++){
      const a=mix(start,end,i/n),b=mix(start,end,(i+1)/n)
      this.quad(p(a,r),p(b,r),p(b,R),p(a,R),c,m)
    }
  }
  lathe(x,z,profile,c,m,n=128){
    const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n)
    geo.translate(x,0,z)
    this.addGeo(geo,c,m)
  }
  flush(){
    for(const [name,o] of Object.entries(this.buffers)){
      if(!o.i.length)continue
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(o.p,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(o.n,3))
      g.setAttribute('color',new T.Float32BufferAttribute(o.rgb,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2))
      g.setIndex(o.i)
      const mat=this.mats[name]
      if(!mat)throw new Error('Unknown material '+name)
      const mesh=new T.Mesh(g,mat)
      mesh.name=this.parent.name+' / '+name
      mesh.castShadow=this.shadows&&!mat.transparent&&!mat.isMeshBasicMaterial
      mesh.receiveShadow=this.receive&&!mat.isMeshBasicMaterial
      mesh.matrixAutoUpdate=false
      this.parent.add(mesh)
    }
    this.buffers={}
    return this.parent
  }
}

export const unitUV=[0,0,1,0,1,1,0,1]
