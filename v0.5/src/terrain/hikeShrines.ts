import * as T from 'three'
import {terrainY} from './height'

// Reference set: 清源山还原研究 F09–F25, P02, G03-28…30, G03-71.
// The map marks points on trails. These are separate, estimated building
// centres, facing a nearby path (+Z in the local frame). Never edit the
// road or the original point to make it coincide with a building.
type Site={
 id:string, name:string, x:number,z:number,yaw:number, r:number,
 width:number, depth:number, apron:number, end:number, stair:number
}
const sites:Site[]=[
 {id:'pagoda',name:'弘一法师舍利塔',x:1278,z:-3577,yaw:-1.23,r:10,width:4.6,depth:3.9,apron:2.8,end:7.36,stair:2.18},
 {id:'master',name:'弘一法师坐像',x:1262,z:-3597,yaw:1.535,r:5,width:4.1,depth:3.6,apron:0,end:0,stair:0},
 {id:'zhenyi',name:'振衣亭',x:1313,z:-3536,yaw:1.57,r:7,width:5.4,depth:5.4,apron:2.7,end:4.94,stair:2.3},
 {id:'first',name:'第一山碑',x:1266,z:-3516,yaw:-.20,r:4,width:3.6,depth:3.2,apron:0,end:0,stair:0},
 {id:'qianshou',name:'千手岩',x:1233,z:-3543,yaw:-.65,r:10,width:10.8,depth:3.6,apron:2.9,end:8.5,stair:1.94},
 {id:'mituo',name:'弥陀岩',x:1384,z:-3539,yaw:-.74,r:10,width:6.7,depth:4.6,apron:3.05,end:6.32,stair:1.9},
 {id:'bixiao',name:'碧霄岩 · 三世佛',x:1521.6,z:-2992.5,yaw:-1.40,r:11,width:8.2,depth:5.6,apron:3.58,end:7.35,stair:1.83},
 {id:'ruixiang',name:'瑞像岩',x:1637,z:-2899,yaw:-1.07,r:11,width:7.1,depth:4.6,apron:3.51,end:7.97,stair:1.95},
 {id:'wangzhou',name:'望洲亭',x:1602,z:-2841,yaw:-1.10,r:7,width:4.52,depth:4.52,apron:2.26,end:6.08,stair:1.62}
]
export const shrineClearings=sites.map(({x,z,r})=>({x,z,radius:r}))

const tau=Math.PI*2,cos=Math.cos,sin=Math.sin
function fit(s:Site){
 const u=cos(s.yaw),v=sin(s.yaw)
 const ground=(x:number,z:number)=>terrainY(s.x+x*u+z*v,s.z-x*v+z*u)
 const w=s.width/2,d=s.depth/2,open=s.id==='wangzhou'||s.id==='zhenyi'
 const y=s.apron===0?ground(0,0):
  open?Math.max(ground(w,d),ground(-w,d),ground(w,-d),ground(-w,-d),ground(0,s.end))+.19:
  Math.max(ground(-w,d),ground(0,d),ground(w,d))+.12
 // Only the short flight from the apron to the roadside is synthetic.
 // Its last nosing stops outside the 3.1 m mapped path.
 const foot=ground(0,s.end)+.05
 const n=s.stair?Math.max(1,Math.ceil((y-foot)/.177),Math.ceil((s.end-s.apron)/.48)):0
 const rise=n?(y-foot)/n:0,pitch=n?(s.end-s.apron)/n:0
 return {...s,u,v,w,d,y,ground,n,rise,pitch,open}
}
type Plot=ReturnType<typeof fit>
let plots:Plot[]|undefined
const getSites=()=>plots??=sites.map(fit)
// The upper hall at Bixiao faces a drop. Access uses a separate return
// along its right flank. The solid front rail separates the two walk levels.
const upper=3.13, turn=-.57, end=6.1, width=1.762
function sideStairs(p:Plot){
 const drop=p.y+upper-p.ground(5.02,end)-.056
 const n=Math.ceil(drop/.175)
 return {n,pitch:(end-turn)/n,rise:drop/n}
}
function sample(x:number,z:number,floor:number,collision:boolean){
 if(x<1219||x>1651||z< -3608||z> -2829)return floor
 for(const p of getSites()){
  const dx=x-p.x,dz=z-p.z
  if(Math.abs(dx)>p.r||Math.abs(dz)>p.r)continue
  const u=dx*p.u-dz*p.v,a=Math.abs(u),b=dx*p.v+dz*p.u
  if(collision){
   if(p.id==='pagoda'&&u< -1.54&&u> -3.121&&b>4.43&&b<5.52)return 1
   for(const [lx,lz,w,d] of cliffs[p.id])if(((u-lx)/w)**2+((b-lz)/d)**2<.73)return 1
   if(!p.apron){
    if((a/p.w)**2+(b/p.d)**2<.95)return 1
   }else if(!p.open){
    if(p.id==='bixiao'){
     if(a<4.26&&b>2.82&&b<3.34)return 1
     if(a<2.949&&b<-.37&&b> -3.402)return 1
     if(a<4.25&&a>3.765&&b> -2.395&&b<3.21&&(u<0||b>-.736))return 1
     if(u>=-4.26&&u<6&&b< -2.144&&b> -3.452)return 1
     if(u>5.692&&u<6.128&&b> -2.387&&b<end)return 1
     if((Math.abs(a-1.57)<.276||Math.abs(a-3.48)<.276)&&Math.abs(b-2.129)<.276)return 1
    }else if(a<p.w-.05&&b<p.d+.16&&b> -p.d-.14)return 1
   }else if(a*a+b*b>(p.w-.7)**2&&a*a+b*b<p.w**2&&(b<0||a>1.05))return 1
  }else if(p.apron){
   if(p.id==='bixiao'){
    if(a<=4.14&&b>=-2.284&&b<=3.105)return Math.max(floor,p.y+upper)
    if(u>4.14&&u<=4.14+width&&b>=-2.284&&b<=end){
     if(b<=turn)return Math.max(floor,p.y+upper)
     const {n,rise,pitch}=sideStairs(p)
     return Math.max(floor,p.y+upper-Math.min(n,1+Math.floor((b-turn)/pitch))*rise)
    }
   }
   if(b>p.apron&&b<=p.end&&a<=p.stair/2){
    const j=Math.min(p.n,1+Math.floor((b-p.apron)/p.pitch))
    return Math.max(floor,p.y-j*p.rise)
   }
   if(b>=-p.d&&b<=p.apron&&a<=p.w)
    return Math.max(floor,p.y)
  }
 }
 return floor
}
export const shrineFloor=(x:number,z:number,floor:number)=>sample(x,z,floor,false)
export const shrineBlocked=(x:number,z:number)=>sample(x,z,0,true)===1

// One shared texture. Granite grain and the glyphs are drawn locally, so
// there are no image requests, font downloads or baked-in photograph shadows.
const engravings=['弘一大师之塔','振衣亭','千手岩','第一山','弥陀岩','瑞像岩','望洲亭','碧霄岩']
const glyphs=[...new Set(engravings.join(''))]
const vermilion='弘一法师舍利塔'
const redStart=glyphs.length
glyphs.push(...vermilion)
function stoneAtlas(){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const g=canvas.getContext('2d')
 if(!g)return null
 const grain=g.createImageData(512,512)
 let seed=2171
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  const i=(y*512+x)*4,n=seed/4294967296
  const v=231+21*n-(n<.075?45:0)+5*sin(x*.23+y*.04)+4*cos(y*.115+sin(x*.5))
  grain.data[i]=grain.data[i+1]=grain.data[i+2]=v
  grain.data[i+3]=255
 }
 g.putImageData(grain,0,0)
 g.textAlign='center';g.textBaseline='middle';g.font='bold 55px KaiTi, STKaiti, SimSun, serif'
 for(let i=0;i<glyphs.length;i++){
  const x=256+(i%4)*64,y=Math.floor(i/4)*64,s=glyphs[i]
  const gold=i<redStart&&'振衣亭弘一大师之塔望洲'.includes(s)
  g.fillStyle=gold?'#43302a':'#c6bcaa'
  g.fillRect(x,y,64,64)
  g.fillStyle=gold?'#f3cd76':'#af3422'
  g.fillText(s,x+32,y+34,60)
 }
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
type P=[number,number,number]
const stone=0xbcb4a3,mortar=0x716c61,grey=0x807c71,ivory=0xd2c9b9,umber=0x503728,
 wood=0x69382a,red=0x94472d,ochre=0xa67437,brass=0xd2a548,dark=0x302722,slate=0x514d47,clay=0xb25b32
const lerp=(a:P,b:P,t:number):P=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]

// Dressed slabs, columns, sculpted forms, tiled roof surfaces and inscriptions
// share a single indexed draw per landmark. All vertices are local to the plot.
class Carver{
 pos:number[]=[];rgb:number[]=[];uv:number[]=[];tri:number[]=[]
 color=new T.Color()
 seed=7431
 rand(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}
 vert(p:P,c:number,v=1,u=.15,w=.15){
  this.color.setHex(c)
  this.pos.push(...p)
  this.rgb.push(this.color.r*v,this.color.g*v,this.color.b*v);this.uv.push(u,w)
 }
 face(a:P,b:P,c:P,d:P,t:number,l=1,glyph=-1){
  const i=this.pos.length/3
  const u=glyph>=0?.5+(glyph%4)*.125+.004:.02+this.rand()*.15
  const v=glyph>=0?1-Math.floor(glyph/4)*.125-.004:.9-this.rand()*.2
  const f=glyph>=0?.117:.24
  this.vert(a,t,l,u,v-f);this.vert(b,t,l,u+f,v-f)
  this.vert(c,t,l,u+f,v);this.vert(d,t,l,u,v)
  this.tri.push(i,i+1,i+2,i,i+2,i+3)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,t:number){
  const l=x-w/2,r=x+w/2,b=y-h/2,a=y+h/2,u=z-d/2,v=z+d/2
  this.face([l,b,v],[r,b,v],[r,a,v],[l,a,v],t)
  this.face([r,b,u],[l,b,u],[l,a,u],[r,a,u],t,.92)
  this.face([l,b,u],[l,b,v],[l,a,v],[l,a,u],t,.9)
  this.face([r,b,v],[r,b,u],[r,a,u],[r,a,v],t,.95)
  this.face([l,a,v],[r,a,v],[r,a,u],[l,a,u],t,1.05)
  this.face([l,b,u],[r,b,u],[r,b,v],[l,b,v],t,.7)
 }
 rod(a:P,b:P,r:number,t:number,k=6,r2=r){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start)
  if(dir.lengthSq()<.0000001)return
  dir.normalize()
  const right=new T.Vector3(0,1,0)
  if(Math.abs(dir.y)>.98)right.set(1,0,0)
  right.cross(dir).normalize()
  const up=new T.Vector3().crossVectors(dir,right)
  const i=this.pos.length/3
  for(let j=0;j<k;j++){
   const alpha=tau*(j+.5)/k,v=right.clone().multiplyScalar(cos(alpha)).addScaledVector(up,sin(alpha))
   this.vert(start.clone().addScaledVector(v,r).toArray(),t,.93)
   this.vert(end.clone().addScaledVector(v,r2).toArray(),t)
   const s=i+2*j,f=i+2*((j+1)%k)
   this.tri.push(s,f,f+1,s,f+1,s+1)
   if(j>0&&j<k-1)this.tri.push(i,f,s,i+1,s+1,f+1)
  }
 }
 line(path:P[],r:number,t:number,k=5){
  for(let i=1;i<path.length;i++)this.rod(path[i-1],path[i],r,t,k)
 }
 round(x:number,y:number,z:number,w:number,h:number,d:number,t:number,k=9,rough=0){
  const start=this.pos.length/3,n=Math.max(4,Math.ceil(k/2))
  for(let j=0;j<=n;j++){
   const a=Math.PI*j/n,ry=-cos(a)
   for(let i=0;i<k;i++){
    const b=tau*i/k,f=j===0||j===n?1:1+rough*(this.rand()-.5)
    this.vert([x+w*sin(a)*cos(b)*f,y+h*ry*f,z+d*sin(a)*sin(b)*f],t,(.93+.11*ry)*f,.205+.177*cos(b)*sin(a),.45+.29*ry+.029*sin(b)*sin(a))
    if(j<n){
     const p=start+j*k+i,q=start+j*k+(i+1)%k
     if(j>0)this.tri.push(p,p+k,q)
     if(j<n-1)this.tri.push(q,p+k,q+k)
    }
   }
  }
 }
 text(s:string,x:number,y:number,z:number,size:number,vertical=false){
  const half=size*.5
  for(let i=0;i<s.length;i++){
   const m=(i-(s.length-1)/2)*size,h=vertical?x:x+m,v=vertical?y-m:y
   this.face([h-half,v-half,z],[h+half,v-half,z],[h+half,v+half,z],[h-half,v+half,z],0xffffff,1,s===vermilion?redStart+i:s==='第一山'&&s[i]==='一'?redStart+1:glyphs.indexOf(s[i]))
  }
 }
 mesh(material:T.Material){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  geometry.setIndex(this.tri);geometry.computeVertexNormals();geometry.computeBoundingSphere()
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=true;mesh.receiveShadow=true
  return mesh
 }
}

// A separate terrace and side masonry follow the local grade. Stair heights
// come from the same plan as shrineFloor. No tread is laid over a path.
function terrace(b:Carver,p:Plot){
 const {w,d,apron:f,y,stair}=p
 const bottom=Math.min(...[-w,0,w].flatMap(x=>[-d,f].map(z=>p.ground(x,z)-y)))-.35
 b.box(0,bottom/2-.04,(f-d)/2,2*w,-bottom-.08,d+f,mortar)
 const rows=Math.ceil(-bottom/.36)
 for(let j=0;j<rows;j++)for(let i=0;i<Math.ceil(w*2/.76);i++){
  const nx=Math.ceil(w*2/.76),h=-bottom/rows,dx=2*w/nx
  const x=-w+(i+.5)*dx,v=-.06-(j+.5)*h
  if(v+h/2<p.ground(x,f)-y||Math.abs(x)<stair/2-.4)continue
  b.box(x,v,f+.012,dx-.018,h-.014,.07,[0xa39c8e,0x968e7a,0x847f69][(j*13+i*5+i*j)%3])
 }
 b.box(0,-.091,(f-d)/2,2*w+.09,.155,f+d+.05,grey)
 if(!p.open&&p.id!=='pagoda')for(const side of [-1,1]){
  const x=side*(w-.707),z=f+.452,h=p.ground(x,z)-p.y
  b.round(x,h-.185,z,.768,.835,.721,0x777160,11,.363)
  b.round(x-side*.483,h+.042,z+.027,.462,.422,.41,0x697344,9,.272)
 }
 const n=Math.ceil(w*2/.7)
 for(let j=0;j<3;j++)for(let i=0;i<n;i++){
  const dx=w*2/n,dz=(f-d+.21)/3,x=-w+(i+.5)*dx,z=f-(j+.5)*dz
  b.box(x,-.025,z,dx-.012,.062,dz-.009,[0xb9b4a8,0xbeb7a3,0xb9b098,0xb0ab9f][(j*5+i*3)%4])
 }
 for(let i=0;i<p.n;i++){
  const z=f+(i+.5)*p.pitch,t=-(i+1)*p.rise
  const low=Math.min(...[-.5,0,.5].map(k=>p.ground(stair*k,z+p.pitch*.5)-y))- .16
  const base=Math.min(low,t-.28)
  b.box(0,(t+base)/2,z,stair,t-base,p.pitch+.002,grey)
  b.box(0,t-.033,z+.01,stair+.03,.066,p.pitch-.006,i%2?0xb3ad9f:0xa8a294)
  if(p.n>8)for(const s of [-1,1])b.box(s*(stair/2+.061),t-.076,z,.12,.27,p.pitch-.002,mortar)
 }
}

function roof(b:Carver,y:number,w:number,d:number,rise:number,tile:number,frame:number,crest:number,up:number){
 // Four swept slopes. End ridges stop short of the wing corners. The upper
 // ridge, cap tiles and visible soffit follow the same curved profile.
 const corners:P[]=[[-w/2,y,d/2],[w/2,y,d/2],[w/2,y,-d/2],[-w/2,y,-d/2]]
 for(let i=0;i<4;i++){
  const a=corners[i],c=corners[(i+1)%4]
  const point=(s:number,h:number):P=>{
   const x=a[0]*(1-s)+c[0]*s,z=a[2]*(1-s)+c[2]*s
   const ridge=(Math.sign(a[0])*(1-s)+Math.sign(c[0])*s)*crest
   return [x*(1-h)+h*ridge,y+rise*(.4*h+.6*h*h)+up*Math.pow(2*s-1,4)*(1-h),z*(1-h)]
  }
  const nx=Math.max(6,Math.ceil((i%2?d:w)/.21)),ny=5
  for(let j=0;j<nx;j++){
   const s=j/nx,e=(j+1)/nx,left=point(s,0),right=point(e,0)
   for(let k=0;k<ny;k++){
    const lo=k/ny,hi=(k+1)/ny
    b.face(point(s,lo),point(e,lo),point(e,hi),point(s,hi),tile,.88+.04*((2*j+3*k)%5))
   }
   const down=(p:P):P=>[p[0],p[1]-.18,p[2]]
   b.face(down(left),down(right),right,left,frame)
   b.face(down(left),down(right),[point(e,1)[0],y+rise-.21,0],[point(s,1)[0],y+rise-.21,0],frame,.6)
   b.rod(left,right,.045,tile,5)
   const roll=[0,.3,.65,1].map(h=>point(s,h))
   b.line(roll,.026,j%2?tile:frame,4)
  }
  const outer=point(0,0),tip:P=[outer[0]*1.048,outer[1]+up*.64+.075,outer[2]*1.05]
  b.line([tip,outer,point(0,.32),point(0,.64),point(0,1)],.069,frame,7)
  if(up>.31)b.rod(tip,[tip[0]*1.035,tip[1]+.26,tip[2]*1.035],.072,frame,6,.01)
 }
 if(crest>.05){
  b.rod([-crest,y+rise,0],[crest,y+rise,0],.105,frame,8)
  for(const side of [-1,1])b.rod([side*crest,y+rise,0],[side*(crest+.23),y+rise+.25,0],.104,frame,7,.035)
 }
}
function finial(b:Carver,y:number,r:number,t:number){
 b.rod([0,y-.04,0],[0,y+r*.55,0],r,t,10,r*.71)
 b.round(0,y+r*.92,0,r*.64,r*.64,r*.64,t)
 b.rod([0,y+r*1.38,0],[0,y+r*2.05,0],r*.38,t,9,.02)
}

function lantern(b:Carver,x:number,y:number,z:number){
 b.rod([x,y+.15,z],[x,y+.42,z],.012,dark)
 b.round(x,y,z,.168,.205,.168,0xd34023,12)
 for(const s of [-1,1])b.rod([x,y+s*.18,z],[x,y+s*.208,z],.1,brass,8)
 b.rod([x,y-.19,z],[x,y-.36,z],.027,0xe89a25)
}
function balustrade(b:Carver,a:P,c:P,n:number){
 for(let j=0;j<=n;j++){
  const [x,y,z]=lerp(a,c,j/n)
  b.box(x,y+.45,z,.17,.9,.17,stone)
  b.box(x,y+.895,z,.19,.065,.19,ivory)
  b.rod([x,y+.93,z],[x,y+1.02,z],.092,stone,5,.06)
  if(j===n)continue
  const end=lerp(a,c,(j+1)/n)
  for(const h of [.15,.36,.704])b.rod([x,y+h,z],[end[0],y+h,end[2]],h===.36?.122:.075,stone,4)
 }
}

// Split robes, carved eyes, crossed knees and a descending strand of beads.
// All measurements below are relative to the plinth under the sculpture.
function statue(b:Carver,x:number,y:number,z:number,s:number,mode:'master'|'seated'|'standing',t:number){
 const master=mode==='master',standing=mode==='standing',hip=standing?1.08:.37
 const at=(a:number,h:number,f:number):P=>[x+s*a,y+s*h,z+s*f]
 const mass=(a:number,h:number,f:number,w:number,r:number,d:number,tint=t)=>b.round(...at(a,h,f),s*w,s*r,s*d,tint,10)
 const line=(v:P[],r:number,c=t)=>b.line(v.map(p=>at(...p)),s*r,c)
 const face=hip+.89
 if(standing){
  b.rod(at(0,.1,0),at(0,hip,0),s*.41,t,13,s*.34)
  for(let j=-3;j<=3;j++)line([[j*.088,.1,.433-Math.abs(j)*.034],[j*.071,.45,.401-Math.abs(j)*.026],[j*.062,.94,.36-Math.abs(j)*.018]],.014,ochre)
  for(let j=0;j<3;j++)line([[-.332,.81+j*.105,.167],[-.132,.59+j*.115,.351],[.052,.558+j*.115,.39],[.242,.635+j*.103,.295],[.315,.831+j*.11,.166]],.012,brass)
  for(const side of [-1,1])mass(side*.16,.075,.12,.165,.088,.28)
 }else{
  mass(0,.115,.16,.59,.125,.42)
  for(const side of [-1,1])mass(side*.247,.245,.28,.343,.154,.26)
  line([[-.49,.2,.436],[-.23,.214,.535],[0,.278,.516],[.32,.296,.487],[.48,.22,.451]],.035)
 }
 mass(0,hip+.19,0,.393,.46,.254)
 mass(0,hip+.42,0,.391,.213,.21)
 mass(0,hip+.667,0,.102,.19,.123)
 mass(0,face,0,.174,.219,.172)
 mass(0,face-.056,.071,.144,.139,.119)
 mass(0,face-.012,.188,.024,.055,.029)
 for(const side of [-1,1]){
  mass(side*.171,face-.018,0,.035,.076,.04)
  mass(side*.069,face+.015,.163,.045,.009,.017,master?0x706758:0x67503a)
  const hand: P=standing?(side===1?[.33,.96,.17]:[-.21,1.51,.34]):[side*.043,.403,.386]
  const elbow:P=[side*.394,hip+.045,.1]
  b.rod(at(side*.312,hip+.479,0),at(...elbow),.119*s,t,9,.126*s)
  b.rod(at(...elbow),at(...hand),.127*s,t,8,.076*s)
  mass(...hand,.09,.05,.08)
 }
 mass(0,face-.094,.185,.058,.008,.008,master?0x796f67:0x885733)
 if(!master){
  mass(0,face+.129,-.013,.181,.126,.168,standing?0x373d53:t)
  mass(0,face+.239,-.014,.071,.05,.066,standing?0x373d53:t)
 }
 line([[-.225,hip+.585,.14],[-.09,hip+.415,.228],[.17,hip+.25,.23],[.31,hip+.22,.174]],.028)
 line([[.205,hip+.542,.14],[.082,hip+.384,.24],[-.154,hip+.206,.236],[-.29,hip+.19,.19]],.019)
 if(master){
  line([[-.335,.86,.114],[-.242,.961,.109],[-.158,1.04,.055],[-.079,.962,.177],[.172,.831,.245],[.364,.737,.095]],.027)
  for(const side of [-1,1]){
   // Brow, nostril, small earlobe, layered sleeve and folded lap.
   mass(side*.074,face+.036,.148,.067,.023,.021)
   mass(side*.023,face-.047,.19,.014,.008,.012,0x968e7e)
   mass(side*.167,face-.046,.016,.026,.047,.033)
   mass(side*.33,.686,.053,.143,.229,.125)
   line([[side*.45,.456,.184],[side*.31,.417,.359],[side*.231,.337,.426],[side*.12,.264,.51]],.024)
   line([[side*.51,.251,.384],[side*.361,.236,.526],[side*.278,.186,.513]],.013)
  }
  line([[-.139,.446,.374],[-.075,.442,.439],[.124,.42,.438],[.192,.377,.364]],.033)
 }
 if(master)for(let j=0;j<29;j++){
  const a=Math.PI*j/28
  mass(.22*cos(a),hip+.552-.462*sin(a),.187+.131*sin(a),.022,.022,.022,grey)
 }
}

function masterAndStele(b:Carver,master:boolean){
 b.round(0,-.55,0,master?2.3:1.95,master?2.41:1.46,master?1.98:1.69,grey,14,.21)
 b.round(-.43,-.08,.27,1.5,.89,1.34,0x928978,10,.27)
 if(master){
  b.round(0,1.41,0,1.716,.553,1.409,0x8a7d6b,15,.155)
  statue(b,0,1.839,0,1.35,'master',0xbab9ad)
 }else{
  b.box(.06,1.35,.08,.639,1.783,.425,0x9e9687)
  b.box(.06,2.277,.08,.64,.09,.43,0xaca18a)
  b.text('第一山',.06,1.546,.298,.456,true)
 }
}

// Stone chamber with a true semicircular opening, recessed niche and gate.
function chamber(b:Carver,p:Plot,setting:Carver){
 const hong=p.id==='pagoda',rui=p.id==='ruixiang'
 const w=p.w-.31,d=p.d-.14,wall=hong?ivory:rui?0xb3ae9e:0xc8b79c
 const h=hong?3.31:rui?4.86:5.34
 const r=hong?.61:rui?.79:.92,spring=hong?1.55:rui?1.97:2.29
 const cut=spring+r,edge=.47
 const l=(w-r)/2
 for(const s of [-1,1]){
  b.box(s*(r+l),h/2,d-.21,2*l,h,.42,wall)
  b.box(s*(w-.21),h/2,-.21,.42,h,2*d-.42,wall)
  // Pilasters with raised mouldings and recessed panels.
  b.rod([s*(w-.16),.03,d],[s*(w-.16),h,d],.143,wall,10,.133)
  b.box(s*(w-.16),.095,d,.365,.166,.33,stone)
  b.box(s*(w-.16),h-.107,d,.357,.164,.331,stone)
  for(const a of [.18,.83,h-.49])b.box(s*(r+l),a,d+.026,2*l,.08,.079,stone)
  for(const a of [r+.065,w-.334])b.box(s*a,(h-.64)/2+.18,d+.025,.066,h-.63,.055,stone)
 }
 b.box(0,h/2,-d+.12,2*w,h,.24,mortar)
 b.box(0,(h+cut)/2,d-.21,2*r,h-cut,.42,wall)
 const arc=(a:number,z:number,extra=0):P=>[(r+extra)*cos(a),spring+(r+extra)*sin(a),z]
 for(let i=0;i<18;i++){
  const a=Math.PI*i/18,c=Math.PI*(i+1)/18
  const f=arc(a,d),g=arc(c,d)
  b.face(g,f,[f[0],cut,d],[g[0],cut,d],wall)
  b.face(f,g,arc(c,d-edge),arc(a,d-edge),grey)
  b.face(arc(a,d+.014),arc(c,d+.014),arc(c,d+.014,.079),arc(a,d+.014,.079),stone)
 }
 b.box(0,.09,d+.016,2*r,.175,.31,stone)
 if(hong){
  b.box(0,h/2,.02,w*2-.72,h,.17,0x302d26)
  b.box(0,.61,.763,.576,1.2,.578,grey)
  b.rod([0,1.19,.76],[0,1.62,.76],.29,stone,6,.09)
  finial(b,1.63,.109,stone)
 }else{
  b.box(0,h*.49,-.67,2*w-.72,h,.41,0x6b2722)
  b.rod([0,h*.807,-.451],[0,h*.807,-.413],h*.177,brass,20)
  const base=rui?.18:Math.max(.36,p.ground(0,d-.55)-p.y+.17)
  // Cover the rock under the image with a dark recessed podium. The wall
  // projects the height of the figure above the arched opening.
  b.box(0,base/2,d-.62,2.2,base,1.18,0x493730)
  b.box(0,base-.053,d-.62,2.18,.106,1.12,0x724328)
  b.box(0,base+.671,d-1.126,2.18,1.385,.073,0x5a251e)
  statue(b,0,base,.73,(rui?4.4:5.0)/2.25,'standing',0x996327)
 }
 // The red double leaf gate belongs to the tower. The two cliff shrines
 // have different dark metalwork and contour.
 const gate=hong?0xa53526:0x463b33
 for(let i=-6;i<=6;i++){
  const x=i*r/6.5,t=(hong?1.06:1.27)+.21*cos(x/r*Math.PI)
  b.rod([x,.13,d-.113],[x,t,d-.113],.018,gate)
  if(i%2===0)b.round(x,t+.025,d-.113,.035,.035,.035,gate,6)
 }
 for(const a of [.233,.56,.86]){
  const path:P[]=[]
  for(let j=-6;j<=6;j++)path.push([j*r/6,a+.152*cos(Math.PI*j/6),d-.101])
  b.line(path,.022,gate,4)
 }
 if(!hong)for(let i=0;i<4;i++){
  const y=h-.527-i*.242
  b.box(0,y,d+.008,2*w-.357,.012,.018,0x837865)
  for(let j=-2;j<=2;j++)b.box(1.013*j+(i%2)*.465,y+.117,d+.009,.011,.227,.018,0x837865)
 }
 b.box(0,h-.12,d+.054,2*w+.15,.14,.18,wall)
 for(const side of [-1,1]){
  const x=side*(w-.46)
  b.box(x,h*.51,d+.07,.102,h*.651,.078,stone)
  b.box(x,.176,d+.123,.262,.112,.243,grey)
 }
 for(const s of [-1,1]){
  b.box(0,h+.28,s*(d-.11),w*2,.55,.34,0x3b3027)
  b.box(s*(w-.11),h+.28,0,.34,.55,2*d,0x42382e)
  for(let i=0;i<5;i++){
   const x=(w-.17)*(i/2-1),z=(d-.15)*(i/2-1)
   for(let j=0;j<3;j++){
    const r=.315+j*.14
    b.box(x,h+.08+j*.184,s*(d+.159),.235,.183,r+.22,wall)
    b.box(s*(w+.159),h+.08+j*.184,z,r+.22,.183,.235,wall)
   }
  }
 }
 roof(b,h+.67,2*w+1.41,2*d+1.43,hong?.51:1.143,hong?grey:slate,grey,hong?.16:w*.48,hong?.232:.46)
 if(hong){
  b.box(0,h+.077,d+.454,.313,.748,.559,umber)
  b.text('弘一大师之塔',0,h+.077,d+.741,.121,true)
  b.rod([0,h+.831,0],[0,h+1.49,0],1.47,wall,6,1.36)
  for(let i=0;i<6;i++){
   const v=(i+.5)*tau/6
   b.rod([1.46*cos(v),h+1.09,1.46*sin(v)],[1.61*cos(v),h+1.57,1.61*sin(v)],.085,wall,5)
  }
  pavilionRoof(b,h+1.52,1.8,.55,6,grey,stone,.248)
  finial(b,h+2.07,.306,wall)
  // A pair of conifers frame the short stairs in F09.
  for(const k of [-1,1])for(let j=0;j<2;j++){
   const x=k*(2.76+.46*j),z=3.13+1.83*j,y=p.ground(x,z)-p.y,h=4.05+.66*j
   setting.rod([x,y-.3,z],[x,y+h,z],.135,umber,7,.039)
   for(let l=0;l<4;l++)setting.round(x+.118*sin(l*3),y+h*(.41+.16*l),z,.96-.147*l,.93,.941-.13*l,[0x314e32,0x436739,0x405b36,0x507038][l],10,.32)
  }
 }else{
  b.box(0,h+.26,d+.399,1.79,.434,.68,umber)
  b.text(rui?'瑞像岩':'弥陀岩',0,h+.26,d+.744,.382)
  for(const s of [-1,1]){
   b.box(s*(w+r)*.5,spring+.137,d+.058,.733,.434,.07,s===-1?0xbd984e:0xe9dbbb)
   if(!rui)b.box(s*(w-.693),spring-.077,d+.066,.167,1.837,.047,red)
  }
  if(rui){
   const a=h+1.393
   b.box(0,a+.541,0,1.67,1.27,1.54,wall)
   b.box(0,a+.53,.78,.39,.53,.066,ochre)
   roof(b,a+1.225,2.196,2.09,.449,slate,grey,.13,.156)
   finial(b,a+1.678,.21,stone)
   for(const s of [-1,1])balustrade(b,[s*1.12,0,p.apron-.14],[s*(p.w-.145),0,p.apron-.14],2)
  }
  if(!rui)for(const side of [-1,1]){
   const x=side*(p.w-.357),z=p.apron-.18
   b.box(x,.154,z,.68,.308,.71,grey)
   for(let j=0;j<5;j++){
    const radius=.298-j*.029,h=.308+j*.526
    b.rod([x,h,z],[x,h+.372,z],radius,stone,6,radius*.933)
    b.rod([x,h+.372,z],[x,h+.41,z],radius*1.559,grey,6)
    b.rod([x,h+.41,z],[x,h+.526,z],radius*1.558,stone,6,radius*.823)
   }
   b.round(x,3.087,z,.185,.181,.185,stone)
   b.rod([x,3.205,z],[x,3.501,z],.137,stone,6,.022)
  }
  // Uncut granite rises behind the stone room. It stays behind the gate.
  for(const side of [-1,1]){
   const x=side*(p.w*.8),z=-d-1.46
   setting.round(x,.32,z,2.367,rui?7.8:6.5,1.866,0x776f61,14,.21)
   setting.round(x*.57,2.23,z-1.412,2.904,rui?6.653:4.306,1.776,0x837b6f,12,.137)
  }
 }
}

function pavilionRoof(b:Carver,y:number,r:number,h:number,n:number,t:number,c:number,up:number){
 for(let i=0;i<n;i++){
  const a=(i-.5)*tau/n,e=(i+.5)*tau/n
  const point=(u:number,v:number):P=>{
   const x=r*((1-u)*sin(a)+u*sin(e)),z=r*((1-u)*cos(a)+u*cos(e))
   return [x*(1-v),y+h*(.21*v+.79*v*v)+up*(1-v)*(2*u-1)**4,z*(1-v)]
  }
  for(let j=0;j<10;j++){
   const u=j/10,v=(j+1)/10
   for(let k=0;k<4;k++)b.face(point(u,k/4),point(v,k/4),point(v,(k+1)/4),point(u,(k+1)/4),t,k%2?.914:1)
   b.rod(point(u,0),point(v,0),.085,c,6)
   if(j%2===0)b.line([point(u,0),point(u,.36),point(u,.7),point(u,1)],.034,c,5)
  }
  const x=point(0,0)
  b.line([[x[0]*1.06,x[1]+up*.72,x[2]*1.06],x,point(0,.37),point(0,.72),point(0,1)],.072,c,6)
 }
}

function pavilion(b:Carver,p:Plot){
 const zhen=p.id==='zhenyi',n=6,r=p.w*.91,h=2.86
 const at=(v:number,d:number):P=>[r*sin(v),d,r*cos(v)]
 for(let j=0;j<n;j++){
  const a=(j-.5)*tau/n,c=(j+.5)*tau/n
  const [x,,z]=at(a,0)
  b.rod(at(a,0),at(a,.26),.197,stone,8,.174)
  b.rod(at(a,.26),at(a,h+.164),.119,wood,10)
  for(let i=0;i<3;i++){
   b.rod(at(a,h-.184+i*.154),at(c,h-.184+i*.154),.132,i===1?umber:wood,4)
   b.box(x,h-.35+i*.104,z,.353+i*.175,.121,.353+i*.175,wood)
  }
  for(const s of [a,c])b.rod(at(s,h-.669),lerp(at(a,h-.169),at(c,h-.169),s===a?.226:.774),.087,umber,5)
  if(j===0)continue
  b.rod(at(a,.44),at(c,.44),.217,wood,4)
  b.rod(at(a,.894),at(c,.894),.062,wood,6)
  for(let k=1;k<=7;k++){
   const top=lerp(at(a,.9),at(c,.9),k/8),bot=lerp(at(a,.38),at(c,.38),k/8)
   b.rod(bot,top,.033,umber)
  }
 }
 b.box(0,h-.202,r*.866+.111,1.261,.401,.105,umber)
 b.text(zhen?'振衣亭':'望洲亭',0,h-.177,r*.866+.17,.29)
 pavilionRoof(b,h+.206,r+.797,1.291,n,zhen?slate:clay,umber,.55)
 finial(b,h+1.496,.235,slate)
}

function brickGate(b:Carver,p:Plot){
 const {w,d}=p,h=4.09
 b.box(0,h*.5,-d+.14,w*2,h,.28,0x633c2e)
 b.box(0,1.46,d-.678,2.32,2.92,.185,0x2c201d)
 b.box(0,.12,d-.25,1.763,.243,.96,stone)
 for(let i=0;i<9;i++)b.box((i-4)*.203,1.544,d-.554,.18,2.648,.095,0x3d2820)
 b.box(0,1.08,d-.491,1.783,.084,.131,wood)
 for(const s of [-1,1]){
  b.box(s*(w-.127),h/2,0,.26,h,2*d,0x804732)
  b.box(s*(w+.86)*.5,h/2,d-.19,w-.91,h,.344,0xbe9983)
  b.box(s*.934,1.463,d+.063,.176,2.88,.29,stone)
  b.box(s*(w-.18),h/2,d,.32,h,.259,0x8f4b35)
  const x=s*2.921
  b.box(x,2.153,d+.026,1.18,1.16,.113,dark)
  for(const side of [-1,1]){
   b.box(x+side*.593,2.153,d+.125,.098,1.248,.086,stone)
   b.box(x,2.153+side*.59,d+.125,1.254,.096,.086,stone)
   for(let j=-5;j<=5;j++){
    const t=j*.176
    b.rod([x+Math.max(-.54,t-.54),2.153+side*Math.min(.54,t+.54),d+.142],
      [x+Math.min(.54,t+.54),2.153+side*Math.max(-.54,t-.54),d+.142],.022,0xbd7a54,5)
   }
  }
  b.box(s*1.56,2.213,d+.16,.637,.436,.068,brass)
 }
 b.box(0,3.5,d-.192,2.058,1.14,.366,wood)
 b.box(0,2.9,d+.065,2.016,.187,.248,stone)
 b.box(0,3.239,d+.045,1.568,.426,.129,stone)
 b.text('千手岩',0,3.246,d+.117,.396)
 // Alternating stretcher courses above a diagonal mosaic of granite blocks.
 const brick=[0xb3634c,0xb8563f,0xa94f37,0xb66444,0xc17458]
 for(let j=0;j<16;j++){
  const y=.961+.188*j
  for(let i=0;i<26;i++){
   const x=-w+.32+(j%2)*.199+i*.403
   if(x>w-.179||Math.abs(x)<1.056&&y<3.51||Math.abs(Math.abs(x)-2.921)<.713&&Math.abs(y-2.15)<.681)continue
   b.face([x-.195,y-.087,d+.02],[x+.195,y-.087,d+.02],[x+.195,y+.087,d+.02],[x-.195,y+.087,d+.02],brick[(i*7+j*3+i*j)%5])
  }
 }
 for(const side of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<11;i++){
  const x=side*(1.03+i*.381),y=j*.29
  const lt=j===0?0:.12*sin(i*1.4+j),rt=j===0?0:.12*sin((i+1)*1.4+j)
  const lu=j===2?0:.12*sin(i*1.4+j+1),ru=j===2?0:.12*sin((i+1)*1.4+j+1)
  b.face([x,y+lt,d+.04],[x+side*.374,y+rt,d+.04],[x+side*.374,y+.28+ru,d+.04],[x,y+.28+lu,d+.04],[0xb1a596,0xcdbc9c,0xb39a78,0xa09c90][(i+j*7)%4])
 }
 b.box(0,3.973,d+.064,w*2,.22,.31,umber)
 for(let i=-4;i<=4;i++)b.box(i*1.169,3.89,d+.275,.159,.267,.721,umber)
 roof(b,4.268,2*w+1.411,2*d+1.285,1.18,clay,wood,w-.793,.112)

}

// Lower masonry bay and an upper open hall against the outcrop. Looking
// through the front rail reveals three carvings with a higher central figure.
function bixiao(b:Carver,p:Plot){
 const y=upper
 const {n,rise,pitch}=sideStairs(p)
 const left=4.14,mid=left+width/2,right=left+width
 b.box(mid,y-.183,(-2.29+turn)/2,width,.366,turn+2.29,grey)
 b.box(mid,y-1.128,-2.08,width,1.966,.326,mortar)
 balustrade(b,[right-.075,y,-2.149],[3.625,y,-2.149],2)
 balustrade(b,[right-.075,y,-2.149],[right-.075,y,turn],1)
 for(let i=0;i<n;i++){
  const z=turn+(i+.5)*pitch,t=y-rise*(i+1)
  const low=Math.min(p.ground(left,z),p.ground(right,z))-p.y-.325
  b.box(mid,(t+low)/2,z,width,t-low,pitch+.001,grey)
  b.box(mid,t-.042,z+.004,width+.03,.084,pitch-.004,i%3?stone:0xa09c8f)
  for(const x of [left+.049,right-.074])if(i%5===0||i===n-1){
   b.rod([x,t,z],[x,t+.886,z],.054,grey,6)
  }
 }
 for(const x of [left+.049,right-.074])for(const h of [.462,.817]){
  b.rod([x,y+h,turn],[x,y-n*rise+h,end],.055,stone,6)
 }
}
function upperCourt(b:Carver,setting:Carver){
 const y=upper
 b.box(0,y/2,-.36,6.298,y,5.236,0x784732)
 b.box(0,1.043,2.28,1.179,2.13,.097,dark)
 b.box(0,2.431,2.265,6.39,.23,.23,grey)
 b.box(0,y-.182,0,8.318,.366,6.421,0x9e9a8e)
 for(const side of [-1,1]){
  for(const x of [.928,2.99]){
   b.box(x*side,y/2,2.316,.338,y,.336,stone)
   b.box(x*side,.271,2.316,.465,.535,.519,grey)
  }
  balustrade(b,[side*3.996,y,3.051],[side*3.996,y,side<0?-2.283:turn],side<0?4:3)
  balustrade(b,[side*3.996,y,3.051],[0,y,3.051],3)
  for(const x of [1.57,3.48])for(const z of [-1.61,2.129]){
   b.box(side*x,y+1.937,z,.226,3.874,.226,ivory)
   b.box(side*x,y+3.488,z,.279,1.094,.279,wood)
   b.box(side*x,y+.12,z,.336,.24,.336,stone)
   for(let j=0;j<3;j++)b.box(side*x,y+3.51+j*.14,z,.317+j*.167,.147,.321+j*.224,wood)
  }
  if(side===1)for(const z of [-1.71,2.14]){
   b.box(0,y+3.937,z,7.434,.282,.341,wood)
   b.box(0,y+3.719,z,7.222,.125,.296,red)
  }
  b.box(side*3.49,y+3.932,.25,.344,.271,4.76,wood)
  b.rod([side*3.49,y+3.059,2.131],[side*2.76,y+3.757,2.131],.085,wood)
  setting.round(side*2.5,.714,-3.98,2.32,5.57,1.591,mortar,12,.25)
  b.box(side*2.648,y+1.751,-1.114,.172,3.501,.29,red)
  lantern(b,side*.927,y+3.092,-.346)
  lantern(b,side*2.654,y+3.215,2.166)
 }
 b.box(0,y+1.681,-1.413,5.299,3.35,.43,0x91806c)
 b.box(0,y+3.121,-1.117,5.407,.224,.263,red)
 b.box(0,y+.303,-.744,5.297,.611,1.321,stone)
 for(const i of [-1,0,1]){
  const x=i*1.661,s=i===0?1.43:1.23
  b.rod([x,y+1.863,-1.179],[x,y+1.863,-1.128],.596,0xb09e80,19)
  statue(b,x,y+.6,-.758,s,'seated',0xc1b69f)
 }
 roof(b,y+4.257,9.48,7.632,1.467,clay,wood,1.818,.615)
 roof(b,y+5.136,6.691,4.218,1.112,clay,wood,1.778,.478)
}


// F09, F10, F15, F19, F22 and F24: the foundation is set into a hill,
// with broken granite shoulders on the uphill side. Each outcrop is fitted
// to its local terrain, separately from the roof and level terrace.
type Rock=[number,number,number,number,number]
const cliffs:Record<string,Rock[]>={
 pagoda:[[-3.6,-1.6,2.19,2.36,1.27],[3.59,.24,1.63,1.93,1.09],[-1.25,-3.68,2.41,1.8,1.67]],
 master:[[-1.87,-.551,1.417,1.71,1.52],[1.51,-1.09,1.66,1.352,1.53]],
 first:[[-1.23,-.974,1.62,1.23,.74]],
 qianshou:[[-5,1.3,1.62,2.27,2.33],[-4.33,3.14,1.92,1.557,1.14],[5.76,-1.092,1.358,1.532,1.49]],
 mituo:[[-4.324,-1.039,2.529,2.757,4.824],[3.67,-1.771,1.923,2.51,5.52],[-5.03,2.36,2.164,1.831,2.117],[4.108,2.067,1.231,1.686,1.763]],
 bixiao:[[-5.12,-3.172,3.21,3.013,6.754],[-5.58,-.285,2.11,2.943,3.723],[-3.19,2.832,1.759,1.616,1.59],[1.355,-5.009,3.941,2.529,5.718],[6.49,-3.744,2.43,1.626,3.77],[7.08,.43,1.057,2.385,1.87]],
 ruixiang:[[-4.452,-1.936,2.492,3.32,5.992],[4.597,-2.119,2.261,2.461,5.119],[.246,-5.43,4.026,2.326,8.35],[-5.834,2.117,1.996,2.22,2.27],[3.116,3.267,1.487,1.529,1.99]],
 wangzhou:[[-2.26,-.39,1.714,2.473,1.326],[2.547,-1.158,1.644,1.367,1.06]],
 zhenyi:[[-3.182,.46,1.462,1.672,1.313],[2.41,-1.642,1.634,1.58,1.413]]
}
function outcrop(b:Carver,p:Plot,[x,z,w,d,h]:Rock){
 const y=p.ground(x,z)-p.y
 const ring:P[][]=[]
 const tones=[0x847c68,0x766f5f,0x8e866f,0x8c8069,0x857b68,0x756e5e]
 const faceColor=tones[Math.floor(b.rand()*tones.length)]
 const n=9,lean=.36*(b.rand()-.5)
 const radius=Array.from({length:n},()=>.887+.224*b.rand())
 const crown=Array.from({length:n},()=>.89+.134*b.rand())
 for(const [layer,scale] of [[-.16,.88],[.246,1],[.771,.832],[.936,.583]]){
  const row:P[]=[]
  for(let i=0;i<n;i++){
   const a=tau*(i+.21)/n,r=radius[i]*scale
   const u=x+w*(r*cos(a)+lean*layer),v=z+d*(sin(a)*r-.146*layer)
   row.push([u,layer<0?Math.min(y,p.ground(u,v)-p.y)-.7:y+layer*crown[i]*h,v])
  }
  ring.push(row)
 }
 for(let i=0;i<n;i++){
  const f=(i+1)%n
  for(let j=0;j<3;j++){
   const r=ring[j],s=ring[j+1],factor=.638+.121*j+.206*b.rand()
   b.face(r[i],r[f],s[f],s[i],faceColor,factor)
  }
  b.face(ring[3][i],ring[3][f],[x+w*lean,y+h,z-d*.19],[x+w*lean,y+h,z-d*.19],faceColor,1.021)
  if(h>2.6&&i%3===0){
   b.line([ring[1][i],ring[2][i],ring[3][i]],.019,0x554e40,4)
   const [a,r,c]=ring[2][i]
   b.round(a,r,c,.28,.119,.25,0x647049,7,.15)
  }
 }
}
// Measured intersection with the 3.1 m path edge at the left and right of
// each apron. These thin, draped paving stones only bridge the grass gap.
const rims:Record<string,[number,number]>={
 pagoda:[7.91,8.78],zhenyi:[6.19,6.19],qianshou:[10.47,9.19],
 mituo:[7.71,6.879],bixiao:[7.96,8.72],ruixiang:[10.12,8.19],wangzhou:[7.55,6.75]
}
function approach(b:Carver,p:Plot){
 const rim=rims[p.id]
 if(!rim)return
 const half=p.stair/2
 const point=(t:number,f:number):P=>{
  const x=half*(t*2-1),z=p.end+f*(rim[0]*(1-t)+rim[1]*t-p.end)
  return [x,p.ground(x,z)-p.y+.044,z]
 }
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const a=i/4+.005,c=(i+1)/4-.005,start=j/4+.006,finish=(j+1)/4-.006
  const l=point(a,start),r=point(c,start),m=point(c,finish),n=point(a,finish)
  const tint=[0x9e9786,0xb8b09e,0xa39b8d,0xafa693,0x948c7b][(j*7+i*3)%5]
  b.face(l,r,m,n,tint)
  b.face(n,m,[m[0],m[1]-.085,m[2]],[n[0],n[1]-.085,n[2]],mortar)
 }
 // Dark weathered cheek stones hold the slope beside each flight.
 if(p.n>4)for(const side of [-1,1]){
  const n=Math.max(2,Math.round((p.end-p.apron)/.643))
  for(let i=0;i<n;i++){
   const a=(i+.007)/n,c=(i+.993)/n
   const at=(t:number,u:number):P=>[side*(half+u),.101-p.rise*p.n*t,p.apron+(p.end-p.apron)*t]
   const l=at(a,.041),r=at(c,.041),m=at(c,.241),o=at(a,.241)
   const low=(v:P):P=>[v[0],Math.min(v[1]-.282,p.ground(v[0],v[2])-p.y-.16),v[2]]
   b.face(l,r,m,o,i%3?0x97907c:0x827d6c)
   b.face(m,o,low(o),low(m),0x666650)
   b.face(l,r,low(r),low(l),0x817b66)
   b.face(r,m,low(m),low(r),grey)
  }
 }
 if(p.id==='pagoda'){
  // F10. Two offset markers of different aspect and stone colour.
  for(const [x,z,w,h,t] of [[-1.936,5.24,.58,1.18,0x847f74],[-2.718,4.659,.49,.99,0xaea68b]]){
   const y=p.ground(x,z)-p.y
   b.box(x,y+.051,z,w+.176,.426,.39,grey)
   b.box(x,y+.226+h/2,z,w,h,.173,t)
   b.box(x,y+h+.245,z,w-.085,.062,.167,t)
   b.text('弘一法师舍利塔',x,y+.24+h/2,z+.096,h*.121,true)
  }
 }
}

export function hikeShrines(){
 const group=new T.Group()
 group.name='清源山 · 山腰与东线'
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:stoneAtlas()})
 for(const p of getSites()){
  const b=new Carver(),setting=new Carver()
  if(p.apron)terrace(setting,p)
  switch(p.id){
   case 'master':case 'first':masterAndStele(b,p.id==='master');break
   case 'zhenyi':case 'wangzhou':pavilion(b,p);break
   case 'qianshou':brickGate(b,p);break
   case 'bixiao':bixiao(setting,p);upperCourt(b,setting);break
   default:chamber(b,p,setting)
  }
  approach(setting,p)
  for(const rock of cliffs[p.id])outcrop(setting,p,rock)
  const node=new T.Group()
  node.name=p.name
  node.position.set(p.x,p.y,p.z);node.rotation.y=p.yaw
  const mesh=b.mesh(material);mesh.name=p.name+' · 实景参照'
  const ground=setting.mesh(material);ground.name=p.name+' · 崖石与踏道'
  node.userData.placeId='qingyuan:'+p.id
  mesh.userData.heritagePart='qingyuan-'+p.id
  node.add(mesh,ground);group.add(node)
 }
 return group
}
