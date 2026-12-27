import * as T from 'three'
import {terrainY as y} from './height'
import {HikeBatch,seeded,TAU,type XYZ,type Gap} from './hikeBatch'
import {granite,Understory,leafyMaterial} from './hikeForest'

export const gorgeClearings:Gap[]=[
 {x:1067,z:-3764,radius:10},{x:1452,z:-3643,radius:8},
 {x:1422,z:-3562,radius:8},{x:1438,z:-3645,radius:6},
 {x:1819.6,z:-4205.7,radius:21},{x:1834,z:-4204,radius:20},
 {x:1803,z:-4208,radius:14},{x:968,z:-3733,radius:7},
 {x:819,z:-3579,radius:15}
]
const trig=(n:number)=>[Math.cos(n),Math.sin(n)]
const colors=[0x466436,0x365935,0x344e31,0x6e803d,0x4d6839,0x3d5829]
type Faces={x:number,z:number,w:number,d:number}
const blocks:Faces[]=[
 {x:1067,z:-3764,w:5.6,d:6.2},{x:1452,z:-3643,w:3.3,d:3.4},
 {x:1422,z:-3562,w:1.35,d:1.48},{x:1420,z:-3590,w:3.1,d:4.1}
]
export const gorgeBlocked=(x:number,z:number)=>blocks.some(f=>((x-f.x)/f.w)**2+((z-f.z)/f.d)**2<=1)

function lettering(text:string,horizontal=false){
 if(typeof document==='undefined')return
 const c=document.createElement('canvas')
 c.width=256*(horizontal?text.length:1);c.height=256*(horizontal?1:text.length)
 const ctx=c.getContext('2d')
 if(!ctx)return
 ctx.font='bold 217px KaiTi, STKaiti, Noto Serif SC, serif';ctx.textAlign='center';ctx.textBaseline='middle'
 for(let i=0;i<text.length;i++){
  ctx.save();ctx.translate(horizontal?(text.length-i-1)*256:0,horizontal?-i*256:0)
  ctx.fillStyle='#edb289';ctx.fillText(text[i],131,134+i*256)
  ctx.fillStyle='#5b271d';ctx.fillText(text[i],126,124+i*256)
  ctx.fillStyle='#b52f20';ctx.fillText(text[i],128,128+i*256);ctx.restore()
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return new T.MeshLambertMaterial({map:t,alphaTest:.34,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})
}

// A broad, uneven rock face, with inlaid calligraphy on its own central facet.
// The same basis defines the face, the upper lip, and the attachment of roots.
function cliff(group:T.Group,b:HikeBatch,x:number,z:number,w:number,h:number,d:number,angle:number,title:string){
 const level=y(x,z)-h*.24,c=Math.cos(angle),s=Math.sin(angle)
 const at=(r:number,v:number,t:number):XYZ=>[x+c*r+s*t,level+v,z-s*r+c*t]
 const rings=[[0,.88,1],[.34,1,1],[.79,.9,1],[.98,.75,.73],[1.04,.48,.25],[1.07,.01,.01]]
 const base=[[-.33,1],[.33,1],[.78,.76],[.98,.34],[.94,-.47],[.51,-.83],[-.2,-1],[-.76,-.6],[-1,-.09],[-.91,.65]]
 function pt(j:number,k:number):XYZ{
  const [v,a,t]=rings[j],[u,r]=base[k%base.length],edge=k%base.length>1
  return at(w*u*a,h*(v+(edge?.038*Math.sin(j*7+k):0)),d*t*r)
 }
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<base.length;k++)
  b.quad(pt(j,k),pt(j,k+1),pt(j+1,k+1),pt(j+1,k),k===0?0x9a948a:0x837e70,.83+j*.036+(k===0?0:.081*Math.sin(k+j)))
 const mat=lettering(title)
 if(mat){
  const ht=Math.min(h*.48,w*.55*title.length)
  const a=new T.Mesh(new T.PlaneGeometry(ht/title.length,ht),mat)
  a.position.set(...at(0,h*.5,d+.024));a.rotation.y=angle;a.name=title;group.add(a)
 }
 for(let j=0;j<5;j++){
  const p=at((j-2)*w*.27,h*.97,d*.39)
  b.rock(...p,w*.22,h*.08,d*.38,0x666c45,j,0,true)
 }
}

function tree(b:HikeBatch,x:number,z:number,height:number,seed:number,old=false){
 const rand=seeded(seed),base=y(x,z),wide=height*.035*(old?1.86:1),tone=old?0x655340:0x524639
 const xyz=(a:number,h:number,d:number):XYZ=>[x+a,base+h,z+d]
 const shift=(rand()-.5)*height*.139
 const fork=xyz(shift,height*.39,.39)
 b.pole(xyz(0,-.86,0),fork,wide*1.75,tone)
 const n=old?9:5
 for(let k=0;k<n;k++){
  const [c,s]=trig(k*TAU/n+.22),r=height*(.151+rand()*.164)
  const knee=xyz(shift*.44+c*wide*.75,height*.18,s*wide*.73)
  const main=xyz(shift+c*r*.47,height*(.44+rand()*.26),s*r*.47)
  const top=xyz(shift+c*r,height*(.61+rand()*.19),s*r)
  b.pole(xyz(c*.45*wide,-.47,s*.45*wide),knee,wide*.78,tone)
  b.pole(knee,main,wide*.56,tone);b.pole(main,top,wide*.36,tone)
  for(let t=0;t<3;t++){
   const [a,q]=trig(k+t*2.3),length=.1*height
   const end:XYZ=[top[0]+a*length,top[1]+length*(.4+rand()),top[2]+q*length]
   b.pole(top,end,wide*.14,0x554332)
   const leaves=trees.get(b)!
   leaves.tuft(end[0],end[1]-height*.14,end[2],height*.43,height*.34,colors[Math.floor(rand()*6)],k,true)
  }
  if(old){
   const edge:XYZ=[x+c*1.9*wide,y(x+c*1.9*wide,z+s*1.9*wide)+.24,z+s*1.9*wide]
   const root=[knee]
   for(let j=1;j<=12;j++){
    const u=j/12,r=wide*(.73+u*(2.1+rand()*.23)),l=Math.sin(u*5.47+k)*wide*.23
    const X=x+c*r+l*s,Z=z+s*r-l*c
    root.push([X,y(X,Z)+Math.pow(1-u,4)*height*.165+.12-u*.21,Z])
   }
   b.root(root,wide*.34,.042,0x66513e)
   b.root([knee,edge,[edge[0]-.33*s,edge[1]-.16,edge[2]+.48*c]],wide*.16,.073,0x554432)
  }
 }
}

function plateau(g:T.Group,b:HikeBatch){
 const rand=seeded(652)
 function point(u:number,v:number,lift=0):XYZ{
  const x=1819.6+u*.968+v*.251,z=-4205.7-u*.251+v*.968
  return [x,y(x,z)+lift,z]
 }
 const n=96,m=21
 function rock(i:number,j:number){
  const a=i*TAU/n,u=Math.cos(a),v=Math.sin(a)
  const scale=(1+.043*Math.cos(7*a)+.024*Math.sin(13*a))*j/m
  return point(33*u*scale,14.7*v*scale,.032+.019*Math.sin(j*.74+7*a))
 }
 for(let j=1;j<=m;j++)for(let i=0;i<n;i++)
  b.quad(rock(i,j),rock(i,j-1),rock(i+1,j-1),rock(i+1,j),0x948675,.93+.07*rand())
 const mat=lettering('百丈坪')
 if(mat){
  const p=new T.PlaneGeometry(2.25,6.75,5,18),a=p.getAttribute('position')
  for(let i=0;i<a.count;i++)a.setXYZ(i,...point(a.getX(i)-5,-a.getY(i),.112))
  p.computeVertexNormals();const text=new T.Mesh(p,mat);text.name='百丈坪 · 天然岩面地刻';g.add(text)
 }
 let prev:XYZ|undefined
 for(let i=-4;i<=11;i++){
  const a=i*.128,p=point(30.5*Math.cos(a),13.4*Math.sin(a))
  b.box(p[0],p[1]+.44,p[2],.29,1.18,.29,0x938d81)
  b.box(p[0],p[1]+1.05,p[2],.33,.11,.33,0xa7a296)
  if(prev){
   const q=prev
   const cable=(t:number):XYZ=>[q[0]+t*(p[0]-q[0]),q[1]+.89+t*(p[1]-q[1])-Math.sin(t*Math.PI)*.34,q[2]+t*(p[2]-q[2])]
   for(let k=1;k<=8;k++)b.pole(cable((k-1)/8),cable(k/8),.045,0x433c33)
  }
  prev=p
 }
}
const trees=new WeakMap<HikeBatch,Understory>()
export function hikeValley(occupied:(x:number,z:number,pad:number)=>boolean){
 const all=new T.Group();all.name='清源山 · 林岩与古道'
 const stone=granite(),leaves=leafyMaterial()
 function add(name:string,fn:(g:T.Group,b:HikeBatch)=>void){
  const b=new HikeBatch(),g=new T.Group()
  const crown=new Understory();trees.set(b,crown)
  g.name=name;fn(g,b)
  const mesh=b.mesh(name+' · 山石木构',stone);mesh.castShadow=true;g.add(mesh)
  const treeScreen=crown.mesh(leaves)
  if(treeScreen.geometry.index?.count){treeScreen.castShadow=true;g.add(treeScreen)}
  else treeScreen.geometry.dispose()
  all.add(g)
 }
 add('老君岩 · 树屏',(_,b)=>{
  const rand=seeded(82)
  for(let i=0;i<32;i++){
   const a=-1.47+i*.102,d=13+rand()*9
   const x=819+Math.sin(a)*d,z=-3579-Math.cos(a)*d
   if(occupied(x,z,1))continue
   const h=8.8+rand()*7.25
   if(Math.abs(a)<.47&&i%3!==0)continue
   tree(b,x,z,h*(Math.abs(a)<.5?.48:1),30+i)
   for(let j=0;j<4;j++)b.rock(x+rand()*2,y(x,z)+.46,z+rand()*2,1.15,1.31,1.16,colors[j],i)
  }
  for(const [x,z] of [[805,-3573],[833,-3570],[802,-3562],[837,-3566]])tree(b,x,z,13.7,x,true)
 })
 add('元元洞天 · 巨岩洞口',(g,b)=>{
  // At this bend the real path and the game guide share a centreline.
  // Leave an open passage with clearance for the existing follow camera.
  const x=958,z=-3728.94,h=y(x,z),a=.48
  for(const s of [-1,1]){
   const X=x+Math.cos(a)*s*5.24,Z=z+Math.sin(a)*s*5.24
   b.monolith(X,y(X,Z)+1.55,Z,2.77,4.96,4.1,s>0?0x847e70:0x867e74,.43)
  }
  b.monolith(x,h+6.85,z,6.54,1.94,4.19,0x857d72,-.46,.1)
  const m=lettering('元元洞天',true)
  if(m){
   const sign=new T.Mesh(new T.PlaneGeometry(2.96,.74),m)
   sign.position.set(x-1.6,h+6.22,z+3.91);sign.rotation.order='YXZ';sign.rotation.y=-.46
   g.add(sign)
  }
  tree(b,950,-3718,12,991)
 })
 add('见龙台 · 攀石老根',(g,b)=>{
  cliff(g,b,1067,-3764,6.15,9.5,4.8,-1.84,'見龍臺')
  const h=y(1067,-3764)
  tree(b,1068,-3767,15,239,true)
  const rand=seeded(324),c=Math.cos(-1.84),s=Math.sin(-1.84)
  for(let i=0;i<13;i++){
   const side=i<10?-1:1,phase=rand()*6.28,spread=rand()
   const root:XYZ[]=[]
   for(let k=0;k<=38;k++){
    const t=k/38,v=8.06-10.27*t
    const a=side*(1.28+.54*spread+.14*Math.sin(9*t+phase)+.29*Math.sin(6*t)+Math.max(0,t-.69)*(spread*6-.65))
    const b=4.96+.09*Math.sin(16*t+phase)-Math.max(0,v-5.16)*.78-Math.max(0,Math.abs(a)-2)*.29+Math.max(0,t-.72)*4*spread
    root.push([1067+a*c+b*s,h+v,-3764-a*s+b*c])
   }
   b.root(root,.047+rand()*.18,.028+rand()*.04,[0x4b3b2d,0x5d4a39,0x766147][i%3])
   if(i%2===1){
    const fork=root.slice(21).map(([x,y,z],k):XYZ=>[x-k*.032,y,z+side*.063*k+.117*Math.sin(k*.3)])
    b.root(fork,.066,.012,0x534432)
   }
  }
  for(let i=0;i<=8;i++){
   const z=-3766+i*.53
   b.box(1064,h+8.08,z,.128,1.45,.13,0x674a34)
   if(i===0)for(const lift of [7.88,8.6])b.box(1064,h+lift,-3763.9,.143,.125,4.45,0x755339)
  }
 })
 add('弥陀岩 · 盘根与古阶',(g,b)=>{
  tree(b,1422,-3562,14.8,411,true)
  cliff(g,b,1420,-3590,4.6,6.2,3.88,1.13,'一嘯臺')
  for(let j=0;j<8;j++){
   const x=1416+Math.sin(j*2.1)*2,z=-3565-j*2
   b.monolith(x,y(x,z),z,2.6,2.7,3.4,0x777367,j*.2)
  }
 })
 add('将军石 · 岩下望城',(_,b)=>{
  const x=1452,z=-3643,h=y(x,z)
  b.monolith(x,h+.18,z,3.42,2.16,3.6,0x67665c,.4)
  b.monolith(x-.14,h+1.54,z,2.2,1.41,2.44,0x58544a,.36)
  b.monolith(x-.47,h+4.62,z,3.98,3.59,3.42,0x948b7f,-.14,-.215)
  b.monolith(x+1.2,h+6.86,z,2.17,1.22,2.23,0x837e71,.14)
  const rand=seeded(744)
  for(let j=0;j<68;j++){
   const a=j*2.39,u=x+Math.sin(a)*(3.25+rand()*4.63),v=z+Math.cos(a)*(3.32+rand()*4.45)
   if(occupied(u,v,1.28))continue
   const r=rand()+.56
   if(j%5===0)b.rock(u,y(u,v)-.21,v,r*1.2,r*.81,r,0x82786a,a)
   trees.get(b)!.tuft(u,y(u,v)-.25,v,r*1.99,r*1.39,colors[j%6],a)
  }
  tree(b,1457,-3647,14.1,302)
  tree(b,1432,-3641,10.2,828)
 })
 add('百丈坪 · 岩台',plateau)
 add('东线 · 岩后山林',(_,b)=>{
  const rand=seeded(41389)
  for(const [cx,cz] of [[1637,-2899],[1602,-2841],[1522,-2993],[1384,-3539],[1233,-3543]]){
   for(let i=0;i<60;i++){
    const a=rand()*3.89-1.94,dist=12+rand()*25
    const x=cx+Math.cos(a)*dist,z=cz+Math.sin(a)*dist
    if(occupied(x,z,2.9))continue
    const h=y(x,z),r=2+rand()*2
    const s=trees.get(b)!
    if(i%4===0){
     const u=x+rand()*1.3,v=z+.81,t=h+5.2+r
     b.pole([x,h-.63,z],[u,t,v],.38,0x53402e)
     s.tuft(u,t-3.23,v,r*3.14,r*2.45,colors[i%6],a,true)
    }
    s.tuft(x,h-.42,z,r*1.63,r,colors[i%6],a)
    if(i%5===0)b.rock(x,h-.54,z,r*.77,r*.61,r,0x76705f,a)
   }
  }
 })
 return all
}
