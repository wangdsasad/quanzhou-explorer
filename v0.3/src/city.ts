import {Survey,frontage,streetBounds} from './street'
import * as T from 'three'
import {oldFront} from './rideOld'
import {rideReserve} from './ridePath'
import {Pen,Region,Bounds,House,Pair,V,random,lit,PI,cos,sin,hypot,atan2,max,min,abs} from './geometry'
import {paving,accents} from './art'
const ivory=0xddd2bf,iron=0x354545,wood=0x753b2a,tile=0xad4328
const pick=(a:number[],r:()=>number)=>a[Math.floor(r()*a.length)]
const plane=new T.PlaneGeometry()
function leafCluster(){
 const image=document.createElement('canvas')
 image.width=image.height=384
 const c=image.getContext('2d')!,r=random(756487)
 c.lineCap='round'
 function twig(x:number,y:number,a:number,h:number,k:number){
  const u=x+h*cos(a),v=y+h*sin(a)
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
  c.strokeStyle=k?'#695b40':'#68703e';c.lineWidth=k*.3+.65;c.stroke()
  if(k>0){
   for(const s of [-1,0,1])twig(u,v,a+(.5+r()*.3)*s+(r()-.5)*.46,h*(.56+.18*r()),k-1)
  }else{
   for(let j=0;j<9;j++){
    const b=a+(r()-.5)*3.5,d=h*(.04+r()*1.63)
    c.save();c.translate(u+d*cos(b),v+d*sin(b));c.rotate(b)
    c.fillStyle=['#a4ae77','#bac87c','#b4c374','#85974e','#73873f','#ccda87','#92a45b'][Math.floor(7*r())]
    c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(2,-6,9+r()*5,0);c.quadraticCurveTo(1,6,-7,0);c.fill();c.restore()
   }
  }
 }
 for(let i=0;i<37;i++){
  const a=r()*PI*2,k=r()**.76*108,x=192+cos(a)*k,y=192+sin(a)*k
  twig(x,y,a+r()*2-1,16+r()*12,2)
 }
 const tex=new T.CanvasTexture(image);tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map:tex,vertexColors:true,alphaTest:.38,side:T.DoubleSide})
 mat.userData.leaves=true
 mat.emissiveMap=tex;mat.emissive.setHex(0x3a432e)
 return mat
}
const canopy=leafCluster()
export function shrub(p:Pen,x:number,y:number,z:number,w:number,h:number,r:()=>number,n=9){
 for(let j=0;j<n;j++){
  const a=2.4*j,off=(.08+r()*.29)*w
  p.primitive(plane,x+cos(a)*off,y+h*(r()-.5)*.39,z+sin(a)*off,w*(.72+r()*.37),h,1,
   pick([0x729849,0x50724c,0x54703b,0x6e8a56,0x708745],r),-.3-r()*1.1,a,r()*5,canopy)
 }
}
export function tree(p:Pen,x:number,z:number,s:number,prng:()=>number,detail=true){
 const r=random(Math.floor(prng()*1e6)),bark=0x51463b
 p.shade(x,z,s*7,s*5)
 const origin:V=[x,0,z],fork:V=[x+s*.14,s*2.38,z+s*.064]
 p.line(origin,fork,.228*s,bark,10,.77)
 for(let i=0;i<7&&detail;i++){
  const a=i*2.4
  p.line([x+cos(a)*.37*s,.018,z+sin(a)*.37*s],[x,.97*s,z],.111*s,0x554c40,7,.77)
 }
 for(let j=0;j<(detail?9:6);j++){
  const a=j*2.4+r()*.5,h=(j<3?5.9+r()*.7:3.9+r()*1.66)*s,d=(j<3?.5+r()*.55:1.7+r()*1.32)*s
  const mid:V=[fork[0]+cos(a)*d*.53,h*.57+.52*s,fork[2]+sin(a)*d*.53],tip:V=[x+cos(a)*d,h,z+sin(a)*d]
  p.line([fork[0],fork[1]-(j%4)*.109*s,fork[2]],mid,(j<3?.137:.093)*s,bark,7,.62)
  p.line(mid,tip,.064*s,bark,6,.29)
  for(let k=0;k<(detail?8:2);k++){
   const b=k*2.4+a,dist=(.19+r()*1.33)*s
   const end:V=[tip[0]+cos(b)*dist,tip[1]+(r()-.46)*1.54*s,tip[2]+sin(b)*dist]
   if(detail){
    const join:V=[(mid[0]+tip[0])/2,(mid[1]+tip[1])/2,(mid[2]+tip[2])/2]
    p.line(join,end,.026*s,bark,5,.25)
   }
   const size=s*(detail?1.94+r()*1.58:4.8)
   for(let n=0;n<2;n++)p.primitive(plane,...end,size,size*(.74+r()*.26),1,pick([0x98a679,0x82995b,0x829b57,0x779369,0xa9b884,0xc5ce98],r),n===0?-.36-r()*.4:-1.27+r()*.35,b+n*1.57,r()*2,canopy)
  }
 }
}

export function lantern(p:Pen,x:number,y:number,z:number,s=1){
 p.cyl(x,y+.48*s,z,.018*s,.018*s,.5*s,iron,5)
 p.ball(x,y,z,.335*s,.375*s,.335*s,0xec3821,1,lit)
 for(const i of [-1,1])p.cyl(x,y+i*.32*s,z,.16*s,.16*s,.08*s,0xf6af3a,10)
 p.cyl(x,y-.48*s,z,.035*s,.062*s,.25*s,0xf3a025,7,0,0,lit)
}
export function lamp(p:Pen,x:number,z:number){
 p.lightPool(x,z,11,11)
 p.cyl(x,2.65,z,.052,.082,5.3,iron)
 p.cyl(x,.4,z,.12,.22,.8,iron)
 for(const y of [.18,.77,4.64,5.2])p.cyl(x,y,z,.128,.128,.065,0xc58b49)
 for(const i of [-1,1]){
  p.line([x,4.6,z],[x+i*.67,5.12,z],.045,iron)
  p.box(x+i*.62,5.14,z,.55,.105,.55,iron)
  p.cyl(x+i*.62,5.45,z,.252,.182,.55,0xffecab,6,0,0,lit)
  p.cyl(x+i*.62,5.83,z,.045,.435,.27,iron,6)
  p.ball(x+i*.62,6.01,z,.066,.115,.066,0xdaa849)
 }
 if(x<-40)lantern(p,x,4.03,z,.72)
}
function pot(p:Pen,x:number,z:number,s:number,r:()=>number){
 p.cyl(x,s*.25,z,.303*s,.186*s,.5*s,0x994e34,14)
 p.cyl(x,s*.47,z,.324*s,.32*s,.063*s,0xc4845c,14)
 shrub(p,x,.747*s,z,.86*s,.92*s,r,16)
 for(let j=0;j<10;j++){
  const u=x+cos(j*2.4)*.246*s,v=z+sin(j*2.4)*.26*s,y=s*(.75+r()*.28)
  p.ball(u,y,v,.035*s,.044*s,.035*s,0xc34d51,1)
 }
  p.shade(x,z,1.4,1)
}
export function ridge(p:Pen,y:number,w:number,col=tile){
 p.box(0,y,0,w,.21,.23,col)
 for(const s of [-1,1]){
  let last:V=[s*(w/2-1.45),y+.06,0]
  for(let j=1;j<=6;j++){
   const t=j/6
   const end:V=[s*(w/2-1.45+2.13*t),y+.06+1.36*t*t*t,0]
   p.line(last,end,.135-.012*j,col,6,.92)
   p.line([last[0],last[1]+.105,0],[end[0],end[1]+.105,0],.045,ivory)
   if(j===4)p.line(end,[end[0]+s*.9,end[1]+.22,0],.076,col,5,.08)
   last=end
  }
 }
}
function floors(h:House,id:number){
 const r=random(Math.imul(id+3,1737108777)),k=h[5]
 return k===1?(r()<.24?1:r()<.85?2:3):k===2?(r()<.55?3:2):k===5?1+Math.floor(r()*4):2+Math.floor(r()*3)
}
function house(p:Pen,h:House,id:number,detail:number){
 const [x,z,w,d,a,k]=h,l=floors(h,id),r=random(Math.imul(id+1,2654435761))
 const arcade=k===2,old=k===1||(k>=3&&l===2&&r()<.6)
 const brick=old||r()<.41
 const col=brick?pick([0x985a48,0xab6951,0xad7359,0x9f583c],r):pick([0xd0c6b3,0xe0daca,0xbabdb4,0xd7bb9b,0xc0bcb3,0xc0b098],r)
 const frame=pick([ivory,0xe3d9c5,0xcbbb9d,0xedeadf],r)
 const height=l*3.28+.94,b=d/2,front=arcade?b-1.35:b,half=w/2,roof=old?pick([0x9e4935,0xb95334,0xa64927,0x854532],r):pick([0x526264,0x72695d,0x874c3e],r)
 // Keep the pinned letter shop distinct from background signs.
 const shop=(id*13+Math.floor(id/32)*5+7)%32
 const number=id===16?0:id<5?16+id:shop||10,windowId=(arcade?72:76)+Math.floor(r()*4)
 p.at(x,z,a)
 p.box(0,height/2,(front-b)/2,w,height,b+front,col)
 if(arcade)p.box(0,(height+3.95)/2,b-.675,w,height-3.95,1.35,col)
 p.box(0,height-.06,0,w+.32,.27,d+.35,old?wood:frame)
 if(old){
  const pitch=atan2(1.74,b+.5)
  for(const s of [-1,1])p.box(0,height+.87,s*(b+.5)/2,w+.14,.2,hypot(1.74,b+.5)+.08,roof,s*pitch)
  if(detail)ridge(p,height+1.87,w,roof)
 }else{
  p.box(0,height+.16,0,w,.25,d,roof)
  p.box(0,height+.44,b-.1,w,.55,.24,col)
 }
 if(!detail)return
 const rich=detail===2
 const business=k<=3
 const columns=max(2,Math.round(w/2.35)), span=w/columns
 p.box(0,.32,front,w,.64,.18,0x7e6e60)
 if(brick&&l>1)p.sign(0,(height+3.86)/2,b+.014,w-.04,height-3.86,80+id%4)
 for(let floor=1;floor<l;floor++){
  const yy=floor*3.28+1.97
  p.box(0,yy-1.29,b+.04,w+.07,.2,.29,frame)
  for(let j=0;j<columns;j++){
   const xx=-half+span*(j+.5)
   p.sign(xx,yy+.21,b+.045,span*.66,2.18,windowId)
   if(rich){
    p.box(xx,yy-.9,b+.135,span*.75,.13,.29,frame)
    if(!arcade&&id%2===0)p.box(xx,yy+1.33,b+.06,span*.81,.16,.25,frame)
   }
  }
  if(rich&&id%3===0){
   p.box(0,yy-.98,b+.41,w-.46,.16,.91,frame)
   p.box(0,yy-.12,b+.82,w-.49,.075,.1,iron)
   for(let j=-half+.32;j<half-.2;j+=.31)p.box(j,yy-.55,b+.82,.042,.84,.04,iron)
  }
 }
 for(let j=0;j<=columns;j++){
  const xx=-half+.17+j*(w-.34)/columns
  if(arcade||j===0||j===columns){
   const bot=arcade?0:3.76
   p.box(xx,(height+bot)/2,b+.06,.31,height-bot,.25,frame)
   if(arcade){
    p.box(xx,.45,b,.42,.86,.48,0x918173)
    p.box(xx,3.49,b,.55,.25,.48,frame)
    p.box(xx,1.98,b,.34,3.21,.36,frame)
    if(j<columns)for(const s of [-1,1])p.box(xx+span/2+s*span*.34,3.78,b,span*.46,.32,.31,frame,0,0,s*-.67)
   }
  }
 }
 if(rich&&l>1){
  const c=0x98948a,xx=half-.38
  p.cyl(xx,(height+3.55)*.5,b+.256,.052,.052,height-3.55,c,8)
  for(let y=3.8;y<height;y+=2.3)p.cyl(xx,y,b+.256,.068,.068,.054,iron,8)
  if(id%4!==2){
   const u=half-1.02,y=4.55
   p.box(u,y,b+.35,.87,.54,.43,0xcfcab9)
   p.line([u-.12,y,b+.56],[u-.12,y,b+.59],.219,0x424847,16)
   for(let j=-4;j<=4;j++)p.box(u-.12,y+.043*j,b+.595,.43,.012,.02,0xd3cfc5)
   for(const s of [-1,1])p.box(u+s*.33,y-.305,b+.34,.048,.068,.52,iron)
   p.box(u+.294,y+.15,b+.568,.14,.062,.027,0x758294)
  }
  if(id%3===1){
   let prev:V=[-half,4.93,b+.44]
   for(let i=1;i<=8;i++){const next:V=[-half+w*i/8,4.93-.36*sin(i*PI/8),b+.44];p.line(prev,next,.013,iron,5);prev=next}
  }
 }
 if(rich&&!old){
  p.box(0,height+.51,b,w+.22,.16,.42,frame)
  for(let i=-half+.2;i<half;i+=.64)p.box(i,height-.32,b,.16,.27,.32,frame)
  if(arcade){
   p.box(0,height+.76,b,w*.45,.72,.3,frame)
   p.box(0,height+.78,b+.07,w*.36,.48,.24,col)
   p.ball(0,height+1.13,b,.44,.45,.17,frame,1)
  }
 }
 p.box(0,3.94,b+.1,w+.08,.22,.48,frame)
 p.sign(0,1.49,front+.115,w-.43,2.93,64+id%8)
 if(business){
  p.box(0,3.36,front+.105,w-.24,.94,.26,wood)
  p.sign(0,3.36,front+.25,min(4.27,w-.5),.82,number)
 }
 if(!rich)return
 p.shade(0,front,w*1.7,3)
 for(const s of [-1,1]){
  p.box(s*(half-.17),1.57,front+.105,.33,3.14,.34,old?wood:frame)
  if(id%11===0)lantern(p,s*(half-.56),2.43,front+.76,.84)
  for(let i=1;i<l;i++){
   for(let j=-1;j<=1;j++)p.sign(s*(half+.02),i*3.28+2,j*d*.26,1.37,1.92,76+id%4,s*PI/2)
  }
 }
 if(old&&business){
  for(const s of [-1,1]){
   p.sign(s*(half+.013),1.7,0,d-.02,3.35,80+id%4,s*PI/2)
   p.box(s*(half+.025),.286,0,.07,.57,d,0x938678)
  }
 }
 if(arcade&&hypot(x,z)<33){
  // Wrap the corner shophouses around the intersection
  const side=(x<0?-1:1)*(cos(a)>0?-1:1)
  const wall=side*(half+.022)
  p.box(wall,3.87,-.62,.19,.23,d-1.31,frame)
  p.box(wall,.3,-.62,.21,.55,d-1.31,0x8d7766)
  if(brick)p.sign(wall,2,-.63,d-1.39,3.7,81,side*PI/2)
  p.sign(wall+side*.027,1.67,-.5,4.9,2.68,64+id%8,side*PI/2)
  p.sign(wall+side*.031,3.37,-.5,4.94,.82,number,side*PI/2)
  if(id%3===0)for(const sz of [-1,1])lantern(p,wall+side*.34,2.66,sz*2.4-.5,.85)
 }
 if(!business)return
 p.lightPool(0,front+.28,w*1.49,7.7)
 if(!arcade && !(abs(x+562)<8 && z>-85 && z<-70)){
  if(id%4!==0){
   const count=9,strip=(w-.55)/count
   for(let i=0;i<count;i++){
    const xx=(i-(count-1)/2)*strip,clr=i%2===0||id%3===0?accents[number%8]:ivory
    p.box(xx,2.87,b+.77,strip+.005,.068,1.42,clr,.245)
    p.box(xx,2.6,b+1.435,strip+.005,.24,.055,clr)
   }
  }else p.box(0,3,b+.44,w-.19,.126,1.14,roof,.21)
 }
 if(id%3!==1){
  const t=half-.38
  p.box(t,5.94,b+.87,.1,.095,1.89,iron)
  p.box(t,4.79,b+1.39,.115,2.06,.71,wood)
  for(const s of [-1,1])p.sign(t+s*.065,4.79,b+1.39,.59,1.87,(number<16?48:86)+number%16,s*PI/2)
 }
 if(id%2===0||k===1&&id%5===1)pot(p,-half+.54,front+.59,.85+r()*.64,r)
 if(id%3===0){
  const cx=half-1.42,zz=front+.57
  p.box(cx,.46,zz,1.57,.88,.75,0x6c4634)
  for(let j=-5;j<=5;j++)p.box(cx+j*.139,.458,zz+.38,.13,.79,.033,j%3?0x855840:0x905e41)
  for(const y of [.12,.79])p.box(cx,y,zz+.413,1.62,.055,.049,wood)
  p.box(cx,.92,zz,1.72,.08,.85,0xb68b60)
  for(let i=0;i<3;i++){
   p.cyl(cx+.5*(i-1),1.03,zz,.239,.2,.16,0xad794b)
   for(let j=0;j<12;j++)p.ball(cx+.5*(i-1)+cos(j*2.4)*(j<7?.156:.081),1.09+(j>=7?.065:0),zz+sin(j*2.4)*(j<7?.156:.081),.064,.063,.065,[0xe6aa48,0xd0612c,0xe1c783][i],1)
  }
 }
}
function ground(data:Region,scene:T.Scene){
 const geo=new T.PlaneGeometry(1650,1650)
 geo.attributes.uv.array.forEach((q,i,a)=>a[i]=q*250)
 const land=new T.Mesh(geo,paving(4));land.rotation.x=-PI/2;land.position.set(-330,-.021,-42);land.receiveShadow=true;scene.add(land)
 // OSM 166164157 marks asphalt. Both the TV and walking records show a
 // smooth grey carriageway between the slab footways in this eastern section.
 const groundLayers=data.surface.map(layer=>layer.slice())
 const triangles=groundLayers[0];groundLayers[0]=[]
 for(let i=0;i<triangles.length;i+=6){
  const x=(triangles[i]+triangles[i+2]+triangles[i+4])/3
  groundLayers[x>-139?1:0].push(...triangles.slice(i,i+6))
 }
 groundLayers.forEach((arr,k)=>{
  const pts=[],uv=[]
  for(let i=0;i<arr.length;i+=2){
   const x=arr[i],z=arr[i+1]
   pts.push(x,0,z);uv.push((x*.988+z*.155)/5,(z*.988-x*.155)/5)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,paving(k));mesh.receiveShadow=true;scene.add(mesh)
 })
}
type Cell={x:number,z:number, ids:number[],trees:Pair[],lod:number,group?:T.Group}
export function city(scene:T.Scene,data:Region,walls:Bounds){
 ground(data,scene)
 const survey=data as Survey
 const addStreet=streetBounds(walls)
 const oldID=(i:number)=>survey.seedIds?.[i]??i
 const cells=new Map<number,Cell>()
 function cell(x:number,z:number){
  const i=Math.floor(x/46),j=Math.floor(z/46),key=i*10000+j
  if(!cells.has(key))cells.set(key,{x:i*46+23,z:j*46+23,ids:[],trees:[],lod:-1})
  return cells.get(key)!
 }
 data.houses.forEach((h,i)=>{
  const [x,z,w,d,a,k]=h
  if(k<100&&oldFront(x,z,w,d))return
  cell(x,z).ids.push(i)
  const f=survey.fronts?.[k-100]
  if(f){addStreet(h,f);return}
  const id=oldID(i)
  walls.add(x,z,w,d,a,floors(h,id)*3.28+1.1)
  if(k<=3){
   const [u,v]=new Pen().at(x,z,a).point(w/2-1.42,d/2+.57)
   if(id%3===0&&k!==2)walls.add(u,v,1.65,.85,a,1.1)
  }
 })
 data.trees.forEach(t=>{
  if(oldFront(...t,0,0)||rideReserve(...t))return
  cell(...t).trees.push(t);walls.add(...t,.4,.4,0,4)
 })
 const p=new Pen()
 const r=random(684)
 function streetTree(x:number,z:number,s:number){
  p.at();tree(p,x,z,s,r);walls.add(x,z,.46,.46,0,3.5)
  p.cyl(x,.104,z,.85,.875,.218,0x938e83,24)
  p.cyl(x,.202,z,.741,.75,.045,0x574537,24)
  const pr=random(Math.floor(x*9023))
  for(let i=0;i<9;i++)shrub(p,x+.504*cos(i*.698),.312,z+.504*sin(i*.698),.486,.33,pr,3)
 }
 // The approach to West Street is open. The main canopy is beyond the bakery.
 const local=(u:number,v:number)=>p.at(0,0,.15).point(u,v)
 for(const [u,v,scale] of [[-73,-5.9,1.36],[-79.3,-9.9,1.57],[-85.1,-5.6,1.27],
    [-90.5,-10.2,1.26],[-99.9,-3.92,.97],[-120.8,-3.42,.92],[40,-5.71,1.08],
    [49.75,-5.13,1.33],[12.4,-32.9,1.12],[-10.6,29,1.09],[19.4,20.55,.87]]){
  const [x,z]=local(u,v)
  if(!walls.obstructed(x,z,0,.88)){
   streetTree(x,z,scale);walls.add(x,z,1.43,1.43,0,.26)
  }
 }
 for(const [u,v] of [[-28.9,-5.25],[-57.7,-5.12],[-84.9,6.24],[-116,-3.09],[10.3,-20.6],[30.9,13.1]]){
  const [x,z]=local(u,v)
  p.at(x,z,.15)
  p.cyl(0,3.68,0,.062,.099,7.36,0x87847c,10)
  p.cyl(0,.432,0,.128,.19,.86,0x716e67,10)
  const side=v>0?-1:1
  p.line([0,7.34,0],[0,7.61,1.52*side],.048,0x807e79,8)
  p.box(0,7.57,1.593*side,.33,.118,.79,0x747067)
  p.box(0,7.514,1.593*side,.225,.064,.59,0xf9e9c3,0,0,0,lit)
  p.lightPool(0,1.6*side,11,11);walls.add(x,z,.32,.32,.15,7.4)
 }
 const [sx,sz]=local(-28.9,-5.25)
 p.at(sx,sz,.15-PI/2)
 p.box(0,3.39,.136,2.19,.62,.074,0x404643)
 p.sign(0,3.39,.179,2.16,.59,103)
 p.at()
 for(const [x,z] of [[12.45,10.16],[2.33,9.65],[7.2,-5.52],[-4.21,-6.31]]){
  p.at(x,z,.17)
  p.cyl(0,.007,0,.364,.366,.014,0x444241,32)
  p.cyl(0,.014,0,.321,.329,.01,0x636261,32)
  for(let i=-5;i<=5;i++){
   const w=.55*Math.sqrt(1-(i/5.6)**2)
   p.box(0,.021,i*.05,w,.008,.014,0x454746)
  }
  for(const side of [-1,1])p.box(side*.203,.025,0,.018,.009,.39,0x373835)
 }
 // Polished stone balls at the pedestrian entry. Two gaps align with the route.
 for(const v of [-4.5,-3.12,-1.74,-.36,3.38,4.76,6.14,7.52]){
  const [x,z]=local(-23.58,v)
  p.at(x,z,.15);p.cyl(0,.083,0,.249,.311,.166,0x8d857a,18)
  p.ball(0,.424,0,.323,.323,.323,0xbeb7aa,2)
  p.shade(0,0,1.2,1.1);walls.add(x,z,.58,.58,0,.746)
 }
 // The two signs share a pole. Keep the clear lane through the stone balls.
 {
  const [x,z]=local(-22.35,-5.22)
  p.at(x,z,.15-PI/2)
  p.cyl(0,2.344,0,.04,.064,4.688,iron)
  p.box(0,4.39,0,1.91,.066,.11,iron)
  p.sign(.465,4.408,.088,.834,.834,39)
  p.cyl(-.465,4.408,.067,.423,.423,.09,0xba3123,40,PI/2)
  p.cyl(-.465,4.408,.124,.356,.356,.045,0x2b4380,40,PI/2)
  p.box(-.465,4.408,.166,.753,.073,.044,0xb93324,0,0,.79)
  walls.add(x,z,.153,.153,0,4.68)
 }
 const [ax,az]=local(-16.89,-7.535)
 p.at(ax,az,-.635)
 p.box(0,.226,0,3.9,.41,.682,0x854039)
 p.box(0,1.405,0,3.77,2.267,.281,0x383737)
 p.sign(0,1.405,.155,3.594,2.112,40)
 p.sign(0,1.405,-.155,3.594,2.112,40,PI)
 walls.add(ax,az,3.94,.679,-.635,2.53)
 const plant=random(4051)
 for(const [u,v,width,angle] of [[-19.22,6.92,3.2,.15],[-29.4,7.52,2.82,.15],[-21.74,-7.69,2.55,-.35],[-34.85,-8.91,2.58,.15],[-78.2,-5.76,2.83,.15]]){
  const [x,z]=local(u,v)
  p.at(x,z,angle)
  for(let i=0;i<5;i++)p.box(0,.055+i*.087,0,width,.082,.6,0x8e3e2a+i*0x030101)
  p.box(0,.455,0,width+.084,.065,.656,0x70382b)
  for(let i=-3;i<=3;i++){
   shrub(p,i*width/7,.68,0,.537,.56,plant,5)
   for(let j=0;j<6;j++)p.ball((i+plant()-.5)*width/7,.77+plant()*.159,plant()*.48-.24,.056,.04,.054,j%3?0xbd405a:0xf3aaa3)
  }
  p.shade(0,0,width*1.48,1.33);walls.add(x,z,width,.657,angle,.893)
 }
 // A low rail returns from the north side of the crossing.
 for(const [u,v,m] of [[-38,-4.2,14],[-51,-4.2,10]]){
  const [x,z]=local(u,v)
  p.at(x,z,.15)
  for(let j=0;j<m;j++){
   const k=(j-(m-1)*.5)*.852
   for(const s of [-1,1]){
    p.cyl(k+s*.363,.372,0,.022,.022,.697,0xe1ded3,6)
    p.box(k+s*.344,.665,0,.05,.146,.051,0xbf3324)
   }
   p.box(k,.724,0,.765,.05,.044,0xe4e1d8)
  }
  walls.add(x,z,.852*m,.061,.15,.75)
 }
 // Crosswalks and markings at the four arms of the junction
 for(const [x,z,a,width] of [[17,6.55,.23,13],[-18.92,-1.42,.17,11.2],[-4.3,16.6,1.82,12.5],[4.1,-16.5,1.82,12.5]]){
  p.at(x,z,a)
  for(let i=-Math.floor(width/1.5);i<=Math.floor(width/1.5);i++)p.box(0,.012,i*.71,3,.014,.36,0xdddcd0)
 }
 for(const road of data.roads){
  if(!['东街','中山中路','中山北路','西街'].includes(road.n))continue
  const west=road.id==='166164157'
  for(let i=1;i<road.p.length;i++){
   const [x,z]=road.p[i-1],[xx,zz]=road.p[i],a=atan2(zz-z,xx-x),dist=hypot(xx-x,zz-z)
   if(west){
    p.at(x,z,a)
    for(const s of [-1,1]){
     p.box(dist/2,.009,3.28*s,dist,.012,.13,0x948274)
     p.box(dist/2,.009,3.49*s,dist,.014,.21,0xd5c1a8)
    }
   }
   if(west&&x>-139){
    p.at(x,z,a)
    for(const s of [-1,1])for(let m=4;m<dist;m+=9.65){
     const v=3.094*s
     p.box(m,.011,v,.812,.012,.238,0x6b6962)
     for(let g=-7;g<=7;g++)p.box(m+g*.05,.022,v,.028,.007,.183,0x272b2b)
    }
   }
   for(let j=5;j<dist;j+=6){
    p.at(x+j*cos(a),z+j*sin(a),a)
    const [cx,cz]=p.point(0,0)
    if(hypot(cx,cz)<24||west&&cx>-137)continue
    if(!west&&road.n!=='东街'){
     p.box(0,.01,0,6,.016,.13,0xe7b757)
     for(const side of [-1,1])p.box(0,.01,side*3.15,3,.016,.12,0xffedce)
    }
    if(!west&&(hypot(cx,cz)>106||hypot(cx,cz)<57))continue
    if(j%18===5){
     const off=(west?4.24:road.w/2+1.1)*(r()<.5?1:-1)
     const [tx,tz]=p.point(0,off)
     if(walls.obstructed(tx,tz,0,.53)||tx<-532&&tx>-588)continue
     if(r()<.58)streetTree(tx,tz,.85+r()*.35)
     else{lamp(p,0,off);walls.add(tx,tz,.24,.24,a,5)}
    }
   }
  }
 }
 // Suspended festival lanterns leave headroom for riders
 const west=data.roads.find(s=>s.id==='166164157')!
 for(const xx of [-245,-390,-615]){
  const i=west.p.findIndex(t=>t[0]<xx)
  const [x,z]=west.p[i-1],[ex,ez]=west.p[i],a=atan2(z-ez,x-ex)
  p.at(xx,z+(xx-x)*Math.tan(a),a)
  let prev:V=[0,6.15,-6]
  for(let j=-5;j<=6;j++){
   const next:V=[0,5.04+j*j*.031,j]
   p.line(prev,next,.023,iron,5)
   if(!j)p.lightPool(0,0,10,13)
   if(abs(j)<=4&&j%2===0)lantern(p,0,next[1]-.54,j,.91)
   prev=next
  }
 }
 p.at(-229,-99.35,.21);p.box(0,1.96,0,9,4,.4,0xa94431);p.sign(0,2.07,-.22,6.2,3.14,85,PI);p.box(0,4.13,0,9.4,.28,.87,iron)
 walls.add(-229,-99.35,9,.4,.21,4.3)
 for(const s of [-1,1]){
  lantern(p,s*3.83,3.31,-.52,1.26)
  p.box(3.99*s,1.96,-.25,.23,3.98,.21,wood)
  p.box(s*3.96,.31,-.41,.58,.62,.62,0x948477)
  for(let j=0;j<4;j++)pot(p,s*(2.05+j*.45),-.92,.72+.23*j,r)
 }
 for(let k=0;k<25;k++)p.line([k*.38-4.55,4.28,-.56],[k*.38-4.55,4.38,.46],.083,0x536360)
 p.at(-235,-102);tree(p,0,0,.96,r);walls.add(-235,-102,.51,.51,0,5.7)
 scene.add(p.finish())
 let lastX=Infinity,lastZ=Infinity,wasAerial=false
 return (x:number,z:number,aerial=false)=>{
  if(hypot(x-lastX,z-lastZ)<5&&aerial===wasAerial)return
  lastX=x;lastZ=z;wasAerial=aerial
  for(const c of cells.values()){
   const d=hypot(x-c.x,z-c.z)
   const lod=d<79?2:d<145?1:d<(aerial?875:246)?0:-1
   if(lod===c.lod)continue
   if(c.group){
    scene.remove(c.group)
    for(const mesh of c.group.children)(mesh as T.Mesh).geometry.dispose()
    c.group=undefined
   }
   c.lod=lod
   if(lod<0)continue
   const pen=new Pen()
   for(const i of c.ids){
    const h=data.houses[i],elevation=survey.fronts?.[h[5]-100]
    if(elevation)frontage(pen,h,elevation,lod)
    else house(pen,h,oldID(i),lod)
   }
   const rng=random(56)
   pen.at()
   for(const [u,v] of c.trees)tree(pen,u,v,.75+rng()*.64,rng,lod===2)
   c.group=pen.finish()
   scene.add(c.group)
  }
 }
}

