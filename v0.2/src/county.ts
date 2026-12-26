import * as T from 'three'
import {Pen,Bounds,Pair,V,House,PI,sin,cos,hypot,abs,atan2,random,surface} from './geometry'
import {foliage} from './foliage'
import {northFront} from './rideNorth'
import {oldFront} from './rideOld'
import {rideReserve} from './ridePath'
export type Area={
 sites:V[], water:Pair[][][], parks:Pair[][][], lots:House[],trees:V[],
 roads:[number,number,number,Pair[]][]
}
export function local(p:V,x:number,z:number):Pair{
 const [ox,oz,a]=p,c=cos(a),s=sin(a)
 return [(x-ox)*c-(z-oz)*s,(x-ox)*s+(z-oz)*c]
}
export function worldPoint(p:V,x:number,y:number,z:number){
 const [ox,oz,a]=p,c=cos(a),s=sin(a)
 return new T.Vector3(ox+x*c+z*s,y,oz-x*s+z*c)
}
function contains(loop:Pair[],x:number,z:number){
 let inside=false
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const [u,v]=loop[i],[a,b]=loop[j]
  if((v>z)!==(b>z)&&x<(a-u)*(z-v)/(b-v)+u)inside=!inside
 }
 return inside
}
const flat=new T.PlaneGeometry()
function sheet(rings:Pair[][],mat:T.Material,h:number){
 const points=(ring:Pair[])=>ring.map(([x,z])=>new T.Vector2(x,-z))
 const shape=new T.Shape(points(rings[0]))
 shape.holes=rings.slice(1).map(r=>new T.Path(points(r)))
 const mesh=new T.Mesh(new T.ShapeGeometry(shape),mat)
 mesh.rotation.x=-PI/2;mesh.position.y=h;mesh.receiveShadow=true
 return mesh
}
function facadeMaterial(){
 // One small repeating procedural facade. UVs follow each wall's actual metric dimensions.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const c=canvas.getContext('2d')!,r=random(293)
 c.fillStyle='#fff';c.fillRect(0,0,256,256)
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=i*64,y=j*64
  c.fillStyle='#d1c7b9';c.fillRect(x,y,64,3)
  c.fillStyle='#918679';c.fillRect(x+9,y+14,44,37)
  c.fillStyle=r()>.5?'#576f7d':'#788e93';c.fillRect(x+11,y+17,40,32)
  c.fillStyle='#dae2de';c.fillRect(x+30,y+16,2,34);c.fillRect(x+10,y+25,42,1)
  c.fillStyle='#d6d7cf';c.fillRect(x+7,y+50,48,4)
 }
 const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map:tex,vertexColors:true})
 mat.userData.leaves=true
 mat.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=abs(normal.y)>.5?vec2(.01):vec2(dot(position.xz,vec2(-normal.z,normal.x))/12.,position.y/12.8);')
 }
 return mat
}
function textureWater(isRiver:boolean){
 const mat=new T.MeshPhongMaterial({color:isRiver?0x849383:0x5b9787,specular:0x89978c,shininess:22})
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 surfacePoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n surfacePoint=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 surfacePoint;\n'+s.fragmentShader.replace('#include <color_fragment>',[
   '#include <color_fragment>',
   'vec3 look=normalize(cameraPosition-surfacePoint);',
   'vec2 w=surfacePoint.xz;',
   'float b=sin(w.y*2.63+sin(w.x*.84)*3.3)+sin(w.x*1.17+w.y*4.2)+sin(w.y*.36-w.x*.84+sin(w.y*1.1));',
   'float f=1.-smoothstep(280.,730.,length(cameraPosition-surfacePoint));',
   'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.74,.8),.62*pow(1.-max(0.,look.y),3.));',
   'diffuseColor.rgb+=f*(.006*b+.068*pow(max(0.,b/3.),12.));'
  ].join('\n'))
 }
 return mat
}
type Cell={x:number,z:number,lots:House[],trees:V[],rd:number[][],mode:number,obj?:T.Group}
export function county(scene:T.Scene,walls:Bounds,data:Area){
 const group=new T.Group()
 group.name='泉州 · 西湖至洛阳江'
 scene.add(group)
 const [river]=data.water
 const lawn=surface(new T.MeshLambertMaterial({color:0x99a77b}))
 const land=sheet([[[-4500,-8300],[15800,-8300],[15800,4550],[-4500,4550]],river[0]],lawn,-.073)
 group.add(land)
 const water=textureWater(false),tide=textureWater(true)
 data.water.forEach((sh,i)=>group.add(sheet(sh,i===0?tide:water,i===0?-1.4:-.016)))
 const green=surface(new T.MeshLambertMaterial({color:0x8cab65}))
 for(const rings of data.parks)group.add(sheet(rings,green,-.048))
 const bank=new Pen()
 for(const [i,body] of data.water.slice(0,2).entries())for(const ring of body){
  for(let j=1;j<ring.length;j++){
   const [x,z]=ring[j-1],[u,v]=ring[j],n=hypot(u-x,v-z)
   if(!n||n>1100)continue
   bank.at((x+u)/2,(z+v)/2,atan2(v-z,u-x))
   if(i===0){
    bank.box(0,-.81,0,n+.3,1.59,1.3,0x877d6a)
    bank.box(0,-.04,0,n+.32,.22,1.54,0xb5ab91)
   }else bank.box(0,.02,0,n+.24,.15,.68,0xc7b797)
  }
 }
 group.add(bank.finish())
 const cells=new Map<number,Cell>()
 function cell(x:number,z:number){
  const i=Math.floor(x/192),j=Math.floor(z/192),key=i*1000+j
  if(!cells.has(key))cells.set(key,{x:i*192+96,z:j*192+96,mode:-1,lots:[],trees:[],rd:[]})
  return cells.get(key)!
 }
 for(const lot of data.lots){
  const [x,z,w,d,a,h]=lot
  if(oldFront(x,z,w,d)||northFront(x,z,w,d)||rideReserve(x,z,w,d))continue
  cell(x,z).lots.push(lot)
  walls.add(x,z,w,d,a,h)
 }
 for(const tree of data.trees){
  const [x,z]=tree
  if(oldFront(x,z,0,0)||northFront(x,z,0,0)||rideReserve(x,z))continue
  cell(x,z).trees.push(tree)
 }
 const spans:number[][]=[]
 for(const [w,k,b,points] of data.roads){
  for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[u,v]=points[j],a=atan2(v-z,u-x),n=hypot(u-x,v-z)
   if(n<.1)continue
   if(b)spans.push([x,z,cos(a),sin(a),n,w/2])
   const count=Math.ceil(n/90)
   for(let q=0;q<count;q++){
    const f=(q+.5)/count,cx=x+(u-x)*f,cz=z+(v-z)*f
    cell(cx,cz).rd.push([cx,cz,a,n/count,w,k,b])
   }
  }
 }
 const facade=facadeMaterial()
 const palette=[0xf1e7d5,0xe5d4b9,0xeee2d0,0xbba795,0xd4c5b4,0xd5b1a0,0xf3ecdf,0xd1d3cc]
 const leaves=[0x709847,0x648a41,0x558444,0x88ad4c,0x6c994f,0x417b49,0x9da550]
 const {near:crown,far:shrub}=foliage()
 const roofs=[0xa45a43,0xc17b5b,0xa45946,0x8c6453,0x858782,0xb2a28c]
 function build(c:Cell,detail:boolean){
  const p=new Pen(),r=random(c.x*1951+c.z*1181)
  for(const [x,z,a,n,w,k,b] of c.rd){
   const top=b?.079:.002+k*.006
   p.at(x,z,a)
   if(b)p.box(0,top-.26,0,n+.23,.5,w+.26,0xa59c8a)
   p.primitive(flat,0,top,0,n+Math.min(w*.52,.95),w,1,k===2?0x7e8485:k===1?0xa7a398:0xd4c9b2,-PI/2)
   if(k===2){
    p.primitive(flat,0,top+.012,0,n,.122,1,0xf0d391,-PI/2)
    if(detail)for(const s of [-1,1])p.primitive(flat,0,top+.012,s*w*.44,n,.106,1,0xf5f0e5,-PI/2)
   }
   if(b)for(const s of [-1,1]){
    p.box(0,top+.81,s*w*.48,n+.11,.13,.17,0xd1c3a3)
    p.box(0,top+.25,s*w*.48,n+.11,.41,.24,0xad9e85)
    for(let i=-n/2;i<n/2;i+=2.9)p.box(i,top+.59,s*w*.48,.24,1.18,.24,0xccc1ac)
   }
  }
  for(const [x,z,w,d,a,h] of c.lots){
   p.at(x,z,a)
   const col=palette[Math.floor(r()*palette.length)],roof=roofs[Math.floor(r()*roofs.length)]
   p.box(0,h*.5-.06,0,w,h+.13,d,col,0,0,0,facade)
   if(h<16&&w<43&&d<39){
    const t=.27
    for(const sign of [-1,1])p.box(0,h+d*.064,sign*d*.25,w+.92,.28,d*.528+.48,roof,t*sign)
    if(detail)p.box(0,h+d*.135,0,w+1.04,.26,.4,0xe5c3a3)
   }else{
    p.box(0,h+.18,0,w+.42,.47,d+.42,0xbdb4aa)
    p.box(w*.16,h+1.24,0,w*.29,2.18,d*.45,col)
    if(detail){
     p.box(0,1.3,0,w+.24,2.67,d+.24,0xa39988)
     for(let i=4.2;i<h;i+=3.2)p.box(0,i,0,w+.32,.14,d+.32,col)
    }
   }
  }
  for(const [x,z,h] of c.trees){
   const k=Math.floor(r()*leaves.length),s=h*(.46+r()*.21)
   p.at(x,z,r()*PI)
   const n=detail?5:3
   for(let j=0;j<n;j++){
    const tilt=(j%2?-1:1)*(j===2?1.21:.31+j*.117)
    p.primitive(flat,0,h*.632,0,s*2,h*.84,1,leaves[k],tilt,j*PI/n,0,detail?crown:shrub)
   }
   if(detail){
    p.cyl(0,h*.28,0,h*.021,h*.039,h*.61,0x705640,5)
    for(const u of [-1,1]){
     p.line([0,h*.29,0],[s*.47*u,h*.58,s*.22],h*.02,0x695443,4,.49)
     p.primitive(flat,s*.51*u,h*.52,s*.15,s*1.14,h*.49,1,leaves[(k+1)%7],-.5*u,.35,0,crown)
    }
    p.shade(0,0,s*2.4,s*2.3,.025)
   }else p.primitive(flat,0,h*.275,0,h*.045,h*.55,1,0x745e47,0,0,0)
  }
  return p.finish()
 }
 const fields=data.water.map(r=>{
  const xs=r[0].map(p=>p[0]),zs=r[0].map(p=>p[1])
  return {r,x1:Math.min(...xs),x2:Math.max(...xs),z1:Math.min(...zs),z2:Math.max(...zs)}
 })
 function blocked(x:number,z:number){
  for(const f of fields){
   if(x<f.x1||x>f.x2||z<f.z1||z>f.z2||!contains(f.r[0],x,z)||f.r.some((ring,i)=>i>0&&contains(ring,x,z)))continue
   for(const [u,v,c,s,n,w] of spans){
    const d=(x-u)*c+(z-v)*s
    if(d>=-1&&d<=n+1&&abs((z-v)*c-(x-u)*s)<w-.12)return false
   }
   return true
  }
  return false
 }
 let lastX=Infinity,lastZ=Infinity,lastRange=-1
 function stream(x:number,z:number,range:number){
  if(hypot(x-lastX,z-lastZ)<16&&range===lastRange)return
  lastX=x;lastZ=z;lastRange=range
  for(const c of cells.values()){
   const d=hypot(x-c.x,z-c.z)
   const mode=d>range+130?-1:d<(c.mode===1?320:288)?1:0
   if(c.mode===mode)continue
   if(c.obj){
    group.remove(c.obj)
    c.obj.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    c.obj=undefined
   }
   c.mode=mode
   if(mode>=0){c.obj=build(c,mode===1);group.add(c.obj)}
  }
 }
 return {stream,blocked}
}
