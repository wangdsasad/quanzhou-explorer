import * as T from 'three'

export type Pair = [number,number]
export type V = [number, number, number]
export type House = [number,number,number,number,number,number]
export interface Region {
 roads:{n:string,id:string,w:number,p:Pair[],k:number}[], houses:House[], surface:number[][], trees:Pair[], temple:Pair[], limits:number[]
}
export const {cos,sin,PI,hypot,atan2,sqrt,min,max,abs}=Math
export const clamp=(x:number,a:number,b:number)=>max(a,min(b,x))
export function random(seed:number) {
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export const solid=new T.MeshLambertMaterial({vertexColors:true})
export const lit=new T.MeshBasicMaterial({vertexColors:true})
export const labels=new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.4})
export const glow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xff9349,blending:T.AdditiveBlending,opacity:0})
export const soft=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.53})
export const unitBox=new T.BoxGeometry()
const shapes=new Map<string,T.BufferGeometry>()
function shape(id:string,build:()=>T.BufferGeometry){
 if(!shapes.has(id))shapes.set(id,build())
 return shapes.get(id)!
}
const tint=new T.Color(), eul=new T.Euler(),sc=new T.Vector3(),v=new T.Vector3(),m=new T.Matrix4(),nm=new T.Matrix3(),rot=new T.Quaternion()
const Y=new T.Vector3(0,1,0)
const palette=new Map<number,number[]>()
class Batch {
 p:number[]=[];n:number[]=[];c:number[]=[];i:number[]=[];uv:number[]=[]
 constructor(public material:T.Material){}
 add(geo:T.BufferGeometry,color:number,matrix:T.Matrix4,uvRect?:number[]){
  const start=this.p.length/3, {position:p,normal:n,uv}=geo.attributes
  nm.getNormalMatrix(matrix)
  if(!palette.has(color))palette.set(color,tint.setHex(color).toArray())
  const [r,g,b]=palette.get(color)!
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(matrix)
   this.p.push(v.x,v.y,v.z)
   v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize()
   this.n.push(Math.round(v.x*127),Math.round(v.y*127),Math.round(v.z*127))
   this.c.push(r,g,b)
   if(uvRect)this.uv.push(uvRect[0]+uv.getX(i)*uvRect[2],uvRect[1]+uv.getY(i)*uvRect[3])
  }
  if(geo.index) for(const id of geo.index.array)this.i.push(start+id)
  else for(let i=0;i<p.count;i++)this.i.push(start+i)
 }
 finish(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  geo.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true))
  if(this.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  if((this.material as T.MeshLambertMaterial).vertexColors)geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  geo.setIndex(this.i)
  const mesh=new T.Mesh(geo,this.material)
  mesh.receiveShadow=this.material!==soft
  mesh.castShadow=this.material===solid||this.material.userData.leaves===true
  return mesh
 }
}
const plane=new T.PlaneGeometry()
/** Stamp local primitives into a shared, indexed mesh per material. Local front = +Z. */
export class Pen {
 private batches=new Map<T.Material,Batch>()
 vertexCount(mat:T.Material=solid){return (this.batches.get(mat)?.p.length??0)/3}
 private root=new T.Matrix4()
 private world=new T.Matrix4()
 at(x=0,z=0,angle=0,h=0){
  this.root.makeRotationY(-angle).setPosition(x,h,z)
  return this
 }
 point(x:number,z:number):Pair{
  const p=v.set(x,0,z).applyMatrix4(this.root)
  return [p.x,p.z]
 }
 private stamp(geo:T.BufferGeometry,col:number,mat:T.Material,uv?:number[]){
  if(!this.batches.has(mat))this.batches.set(mat,new Batch(mat))
  this.batches.get(mat)!.add(geo,col,this.world.multiplyMatrices(this.root,m),uv)
 }
 primitive(geo:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,col:number,rx=0,ry=0,rz=0,mat:T.Material=solid){
  m.compose(v.set(x,y,z),rot.setFromEuler(eul.set(rx,ry,rz,'YXZ')),sc.set(w,h,d))
  this.stamp(geo,col,mat,(mat as T.MeshLambertMaterial).map?[0,0,1,1]:undefined)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,col:number,rx=0,ry=0,rz=0,mat=solid as T.Material){
  this.primitive(unitBox,x,y,z,w,h,d,col,rx,ry,rz,mat)
 }
 cyl(x:number,y:number,z:number,top:number,bot:number,h:number,col:number,n=10,rx=0,ry=0,mat=solid as T.Material){
  const ratio=+(top/bot).toFixed(3)
  const geo=shape('c'+n+'-'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n))
  this.primitive(geo,x,y,z,bot,h,bot,col,rx,ry,0,mat)
 }
 ball(x:number,y:number,z:number,w:number,h:number,d:number,col:number,detail=0,mat=solid as T.Material,angle=0){
  const geo=shape('b'+detail,()=>new T.IcosahedronGeometry(1,detail))
  this.primitive(geo,x,y,z,w,h,d,col,0,angle,0,mat)
 }
 line(a:V,b:V,r:number,col:number,n=6,taper=1,mat=solid as T.Material){
  const len=v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).length()
  rot.setFromUnitVectors(Y,v.normalize())
  m.compose(v.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),rot,sc.set(r,len,r))
  this.stamp(shape('c'+n+'-'+taper,()=>new T.CylinderGeometry(taper,1,1,n)),col,mat)
 }
 sign(x:number,y:number,z:number,w:number,h:number,id:number,angle=0,cell=0,cols=1,rows=1){
  m.compose(v.set(x,y,z),rot.setFromEuler(eul.set(0,angle,0)),sc.set(w,h,1))
  const left=(cell%cols+.006)/cols,bottom=(Math.floor(cell/cols)+.985)/rows
  this.stamp(plane,0xffffff,labels,[(id%8+left)/8,1-(Math.floor(id/8)+bottom)/16,.988/(8*cols),.97/(16*rows)])
 }
 lightPool(x:number,z:number,w:number,d:number,y=.047){
  m.compose(v.set(x,y,z),rot.setFromEuler(eul.set(-PI/2,0,0)),sc.set(w,d,1))
  this.stamp(plane,0,glow,[0,0,1,1])
 }
 shade(x:number,z:number,w:number,d:number,y=.034){
  m.compose(v.set(x,y,z),rot.setFromEuler(eul.set(-PI/2,0,0)),sc.set(w,d,1))
  this.stamp(plane,0,soft,[0,0,1,1])
 }
 finish(){
  const group=new T.Group()
  for(const b of this.batches.values())group.add(b.finish())
  this.batches.clear()
  return group
 }
}
export interface Block {x:number,z:number,c:number,s:number,u:number,v:number,h:number}
export class Bounds {
 cells=new Map<number,Block[]>()
 add(x:number,z:number,w:number,d:number,a:number,h:number){
  const b={x,z,c:cos(a),s:sin(a),u:w/2,v:d/2,h}
  const R=hypot(w,d)/2+1.4
  for(let i=Math.floor((x-R)/12);i<=Math.floor((x+R)/12);i++)
   for(let j=Math.floor((z-R)/12);j<=Math.floor((z+R)/12);j++){
    const key=i*10000+j
    if(!this.cells.has(key))this.cells.set(key,[])
    this.cells.get(key)!.push(b)
   }
 }
 around(x:number,z:number){return this.cells.get(Math.floor(x/12)*10000+Math.floor(z/12))||[]}
 obstructed(x:number,z:number,y:number,r:number){
  for(const b of this.around(x,z)){
   if(y>b.h)continue
   const dx=x-b.x,dz=z-b.z
   if(abs(dx*b.c+dz*b.s)<b.u+r && abs(dz*b.c-dx*b.s)<b.v+r)return true
  }
  return false
 }
 solve(o:{x:number,z:number},r:number,y:number){
  for(const b of this.around(o.x,o.z)){
   if(y>b.h)continue
   const dx=o.x-b.x,dz=o.z-b.z,u=dx*b.c+dz*b.s,v=dz*b.c-dx*b.s
   const du=b.u+r-abs(u),dv=b.v+r-abs(v)
   if(du<=0||dv<=0)continue
   if(du<dv){o.x+=Math.sign(u)*du*b.c;o.z+=Math.sign(u)*du*b.s}
   else{o.x-=Math.sign(v)*dv*b.s;o.z+=Math.sign(v)*dv*b.c}
  }
 }
}

// World-scale grain. Each material samples a tiled, multi-octave noise field
// at the same physical scale, including the painted stripes on the asphalt.
const grainMap=(()=>{
 const s=256,raw=new Uint8Array(s*s*4),r=random(1991)
 for(let i=0;i<raw.length;i+=4){
  raw[i]=Math.floor(256*r());raw[i+1]=Math.floor(256*r());raw[i+2]=Math.floor(256*r());raw[i+3]=255
 }
 const t=new T.DataTexture(raw,s,s)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.needsUpdate=true
 return t
})()
export function surface(mat:T.MeshLambertMaterial){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.grainMap={value:grainMap}
  shader.vertexShader='varying vec3 coord;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    coord=(modelMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='varying vec3 coord;uniform sampler2D grainMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=coord.xz+coord.y*vec2(-.71,.85);
    float cloud=texture2D(grainMap,p*.005).r-.5;
    float moss=texture2D(grainMap,p*.022).r-.5;
    float grit=texture2D(grainMap,p*.27).g-.5;
    float rough=texture2D(grainMap,p*.076).b-.5;
    float rain=texture2D(grainMap,(coord.xz+coord.y*vec2(.052))*.038).g;
    float base=1.-smoothstep(.033,.74,coord.y);
    diffuseColor.rgb*=1.+cloud*.085+moss*.078+rough*.08+grit*.16-(.057+.23*base)*max(0.,rain-.38);
    if(coord.y>.034)diffuseColor.rgb*=1.-.16*base;
    if(coord.y>.016&&coord.y<.021 && diffuseColor.g>.38){
     float wear=smoothstep(.16,.66,grit*.83+moss*.41+rough*.66);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125),wear*.93);
    }
   `)
 }
 return mat
}
surface(solid)

