import * as T from 'three'
import {seeded,type XYZ} from './hikeBatch'

// All of the variation is tied to ground coordinates, so markings on exposed
// granite and the forest floor stay put while walking or orbiting.
export const qNoise=/* glsl */ `
float qhash(vec2 p) {
 vec3 f=fract(vec3(p.xyx)*vec3(.1022,.11369,.13787));
 f+=dot(f,f.yzx+31.41);
 return fract((f.x+f.y)*f.z);
}
float qgrain(vec2 p) {
 vec2 i=floor(p),a=fract(p);
 a=a*a*(3.-2.*a);
 return mix(mix(qhash(i),qhash(i+vec2(1.,0.)),a.x),
            mix(qhash(i+vec2(0.,1.)),qhash(i+vec2(1.,1.)),a.x),a.y);
}
`
export const landCover=/* glsl */ `
vec2 qedge=abs((land.xz-vec2(1260.,-3900.))/vec2(1030.,1230.));
float qblend=(1.-smoothstep(.68,1.,max(qedge.x,qedge.y)))*smoothstep(26.,62.,land.y);
if(qblend>.001){
 vec2 v=land.xz+land.y*vec2(.19,.071);
 float grove=qgrain(v*.107)*.62+qgrain(v*.43)*.38;
 float mulch=qgrain(v*1.94);
 float dry=smoothstep(.28,.78,grove*.71+mulch*.29);
 vec3 bed=mix(vec3(.031,.056,.018),vec3(.156,.119,.067),dry);
 float fern=smoothstep(.53,.83,mulch*.55+grove*.45);
 bed=mix(bed,vec3(.089,.136,.033),fern);
 float dust=1.-smoothstep(13.,54.,ld);
 if(dust>.0){
  float leaves=qgrain(v*10.8)*.69+qgrain(v*28.7)*.31;
  bed*=1.+dust*(1.12*(leaves-.5)+.47*(qhash(floor(v*74.))-.5));
  bed+=dust*vec3(.108,.08,.037)*smoothstep(.711,.9,leaves);
 }
 float slope=smoothstep(.074,.35,granite+.1*grove+.095*mulch-.102);
 vec3 crag=vec3(.163,.14,.107)*(.59+.52*grove+.51*mulch+.094*vein);
 vec3 mountainBed=mix(bed,crag,slope);
 diffuseColor.rgb=mix(diffuseColor.rgb,mountainBed,qblend*(.98-.37*smoothstep(70.,400.,ld)));
}
`

export function granite(){
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 qRock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nqRock=position;')
  s.fragmentShader='varying vec3 qRock;\n'+qNoise+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 st=qRock.xz+qRock.y*vec2(.49,.91);
   float farRock=1.-smoothstep(20.,98.,distance(cameraPosition,qRock));
   if(farRock>.0){
    float b=qgrain(st*.68)*.62+qgrain(st*2.9)*.38;
    float a=qgrain(st*13.1);
    float mottle=(a-.5)*.28+(b-.5)*.61;
    float n=qhash(floor(st*88.));
    float damp=qgrain(st*vec2(2.7,.36)+.36*a);
    float seam=1.-smoothstep(.003,.025,abs(b-.479+.042*a));
    float weather=(1.+mottle+.46*(n-.5)-.18*seam-.34*smoothstep(.57,.91,damp));
    vec3 colour=diffuseColor.rgb*weather;
    colour=mix(colour,colour*vec3(.54,.74,.26),smoothstep(.58,.84,b+.17*(a-.5)));
    diffuseColor.rgb=mix(diffuseColor.rgb,colour,farRock);
   }`)
 }
 return material
}

// A small shared alpha atlas, drawn with separate stems and paired leaves.
// Reuse it for the layered evergreen understorey along the stone stairs.
export function partLeaves<TMaterial extends T.Material>(m:TMaterial){
 // The follow camera sits several metres behind the walker. On steep turns
 // a branch near the lens can otherwise occupy the entire screen.
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   if(cameraPosition.x>200.&&cameraPosition.x<2320.&&cameraPosition.z< -2530.&&cameraPosition.z> -5130.){
    float d=length(vViewPosition);
    if(d<3.65)discard;
    if(d<5.1){
     float a=fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984)));
     if(a>smoothstep(3.65,5.1,d))discard;
    }
   }`)
 }
 return m
}
export function leafyMaterial(){
 if(typeof document==='undefined')return new T.MeshLambertMaterial({vertexColors:true})
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=512
 const c=canvas.getContext('2d')!,rand=seeded(10821)
 c.lineCap='round'
 for(let n=0;n<64;n++){
  const a=(rand()-.5)*2.62,length=135+rand()*216
  const x=251+(rand()-.5)*117,y=510,ex=256+Math.sin(a)*length*.68,ey=y-length*(.62+.78*Math.cos(a)*.49)-rand()*29
  const bend=71+rand()*77
  function p(t:number){return [x+(ex-x)*t,y+(ey-y)*t-Math.sin(t*Math.PI)*bend*.53]}
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((ex+x)*.5,(ey+y)*.5-bend,ex,ey)
  c.lineWidth=2.2;c.strokeStyle='#655e35';c.stroke()
  for(let j=0;j<14;j++)for(const sign of [-1,1]){
   const t=.18+.061*j,[u,v]=p(t),[q,r]=p(t+.02),angle=Math.atan2(r-v,q-u)+sign*(.39+rand()*.87)
   const len=(12+rand()*24)*(1.19-t*.47),w=len*(.14+rand()*.17)
   const shade=Math.floor(79+rand()*92+t*78)
   c.save();c.translate(u,v);c.rotate(angle)
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(len*.3,w*.98,len*.65,w,len,0)
   c.bezierCurveTo(len*.77,-w,len*.34,-w,0,0)
   c.fillStyle='rgb('+shade+','+Math.min(255,shade+9)+','+(shade-15)+')'
   c.fill();c.restore()
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 return partLeaves(new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:.36}))
}

export class Understory{
 private p:number[]=[]
 private c:number[]=[]
 private uv:number[]=[]
 private ix:number[]=[]
 tuft(x:number,y:number,z:number,w:number,h:number,tint:number,spin:number,canopy=false){
  const colour=new T.Color(tint)
  for(let j=0;j<3;j++){
   const a=spin+j*1.047,dx=Math.cos(a),dz=Math.sin(a),d=w*.53
   const lx=dz*h*.31,lz=-dx*h*.31
   const o=this.p.length/3
   const point=(u:number,v:number):XYZ=>[x+d*dx*u+lx*v,y+h*v,z+d*dz*u+lz*v]
   for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
    this.p.push(...point(u,v))
    const k=canopy?.88+.31*v:.41+.97*v
    this.c.push(colour.r*k,colour.g*k,colour.b*k)
    this.uv.push((u+1)*.5,v)
   }
   this.ix.push(o,o+1,o+2,o,o+2,o+3)
  }
 }
 mesh(material:T.Material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.ix);g.computeVertexNormals()
  const m=new T.Mesh(g,material)
  m.name='清源山 · 林下灌丛';m.receiveShadow=true
  return m
 }
}
