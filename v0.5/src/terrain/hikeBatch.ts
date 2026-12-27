import * as T from 'three'

export type XYZ=[number,number,number]
export type XZ=[number,number]
export type Gap={x:number,z:number,radius:number}
export const TAU=2*Math.PI
export const seeded=(seed:number)=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export const clamp=(t:number)=>Math.min(1,Math.max(0,t))

// A single batch per visible trail cell. All coordinates use the same east / south
// frame as the street mesh. No collection of per-leaf Object3Ds is retained.
export class HikeBatch{
 private p:number[]=[]
 private c:number[]=[]
 private faces:number[]=[]
 private color=new T.Color()
 private m=new T.Matrix4()
 private q=new T.Quaternion()
 private e=new T.Euler()
 private scale=new T.Vector3()
 private a=new T.Vector3()
 private b=new T.Vector3()
 private v=new T.Vector3()
 private up=new T.Vector3(0,1,0)
 private boxGeo=new T.BoxGeometry()
 private logGeo=new T.CylinderGeometry(.5,.55,1,7)
 private stoneGeo=new T.IcosahedronGeometry(1,1)
 private leafGeo=new T.IcosahedronGeometry(1,0)
 get size(){return this.faces.length/3}
 private add(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,tint:number,noise=0){
  this.m.compose(this.a.set(x,y,z),this.q,this.scale.set(w,h,d))
  this.color.setHex(tint)
  const at=g.getAttribute('position'),ix=g.index,start=this.p.length/3
  for(let i=0;i<at.count;i++){
   this.v.fromBufferAttribute(at,i)
   const k=1+noise*(.11*Math.sin(this.v.x*3.6+this.v.z*1.5+x)+.082*Math.cos(z+this.v.z*3+this.v.y*5))
   this.v.multiplyScalar(k).applyMatrix4(this.m)
   const light=1+noise*(.10*Math.sin(this.v.x*4+this.v.z*2.6)+.08*Math.cos(this.v.y*1.4)+.23*at.getY(i))
   this.p.push(this.v.x,this.v.y,this.v.z)
   this.c.push(this.color.r*light,this.color.g*light,this.color.b*light)
  }
  for(let i=0;i<(ix?.count??at.count);i++)this.faces.push(start+(ix?ix.getX(i):i))
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,yaw=0,tilt=0){
  this.q.setFromEuler(this.e.set(tilt,yaw,0,'YXZ'))
  this.add(this.boxGeo,x,y,z,w,h,d,tint)
 }
 rock(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,yaw=0,tilt=0,rough=false){
  this.q.setFromEuler(this.e.set(tilt,yaw,.1*Math.sin(x),'YXZ'))
  this.add(rough?this.leafGeo:this.stoneGeo,x,y,z,w,h,d,tint,1)
 }
 // Joined vertices form continuous weathered surfaces. Flatten the crown,
 // darken the underside and let the upper half overhang the lower shoulder.
 monolith(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,yaw=0,lean=0){
  const n=42,m=24,start=this.p.length/3,c=Math.cos(yaw),s=Math.sin(yaw)
  const pow=(v:number,e:number)=>Math.sign(v)*Math.pow(Math.abs(v),e)
  this.color.setHex(tint)
  for(let j=0;j<=m;j++){
   const t=Math.PI*(j/m-.5),v=pow(Math.sin(t),.78),r=pow(Math.cos(t),.73)
   for(let k=0;k<n;k++){
    const a=TAU*k/n
    const ecc=1+.053*Math.cos(3*a+v+x)+.039*Math.sin(a*5+z+2*v)+.026*Math.cos(9*a+v*4)
    const u=pow(Math.cos(a),.85)*r*ecc,l=pow(Math.sin(a),.84)*r*ecc
    const q=w*u+lean*v*w
    const yv=v+.092*u+.038*Math.sin(6*u+z+2*v)+.029*Math.cos(4*l+u*3)
    this.p.push(x+q*c+d*l*s,y+h*yv,z-q*s+d*l*c)
    const o=.42+.61*clamp((v+.85)*1.22)+.039*Math.cos(v*8+u*6)
    this.c.push(this.color.r*o,this.color.g*o,this.color.b*o)
    const p=start+j*n+k,b=start+j*n+(k+1)%n
    if(j>0)this.faces.push(p-n,p,b,b,b-n,p-n)
   }
  }
 }
 root(path:XYZ[],start:number,end:number,tint:number){
  const step=7,i0=this.p.length/3
  this.color.setHex(tint)
  const angles=new T.Vector3(),normal=new T.Vector3(),cross=new T.Vector3()
  for(let i=0;i<path.length;i++){
   this.a.fromArray(path[Math.max(0,i-1)])
   angles.fromArray(path[Math.min(path.length-1,i+1)]).sub(this.a).normalize()
   normal.set(0,0,1).cross(angles).normalize()
   cross.copy(angles).cross(normal)
   const radius=(start+(end-start)*i/(path.length-1))*(1+.087*Math.cos(2*i))
   for(let k=0;k<step;k++){
    const a=TAU*k/step
    this.v.fromArray(path[i]).addScaledVector(normal,Math.cos(a)*radius).addScaledVector(cross,Math.sin(a)*radius)
    this.p.push(this.v.x,this.v.y,this.v.z)
    this.c.push(this.color.r,this.color.g,this.color.b)
    const p=i0+i*step+k,b=i0+i*step+(k+1)%step
    if(i)this.faces.push(p-step,b-step,b,b,p,p-step)
   }
  }
 }
 pole(a:XYZ,b:XYZ,diam:number,tint:number){
  this.b.fromArray(b).sub(this.a.fromArray(a))
  const span=this.b.length()
  if(span<.001)return
  this.q.setFromUnitVectors(this.up,this.b.normalize())
  this.add(this.logGeo,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,diam,span,diam,tint)
 }
 quad(a:XYZ,b:XYZ,c:XYZ,d:XYZ,tint:number,k=1){
  const i=this.p.length/3
  this.color.setHex(tint)
  for(const p of [a,b,c,d]){
   this.p.push(...p)
   this.c.push(this.color.r*k,this.color.g*k,this.color.b*k)
  }
  this.faces.push(i,i+1,i+2,i,i+2,i+3)
 }
 mesh(name:string,material?:T.Material){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  geo.setIndex(this.faces);geo.computeVertexNormals();geo.computeBoundingSphere()
  const m=new T.Mesh(geo,material??new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  m.name=name;m.receiveShadow=true
  this.boxGeo.dispose();this.logGeo.dispose();this.stoneGeo.dispose();this.leafGeo.dispose()
  return m
 }
}
