import * as T from 'three'
import {Pen,Region,Bounds,House,Pair,V,random,lit,PI,cos,sin,hypot,atan2,max,min,abs} from './geometry'
import {paving,accents} from './art'
const ivory=0xffe4ba,iron=0x354545,wood=0x753b2a,tile=0xad4328
const pick=(a:number[],r:()=>number)=>a[Math.floor(r()*a.length)]
export function tree(p:Pen,x:number,z:number,s:number,r:()=>number,detail=true){
 const bark=0x664431
 p.shade(x,z,s*6,s*5)
 p.cyl(x,1.85*s,z,.14*s,.255*s,3.7*s,bark,7)
 const greens=r()<.7?[0x478555,0x699f4d,0x8ba847,0x4c8852,0x92b455]:[0x397c61,0x6c9d47,0x527f4d,0x48865b,0x80aa52]
 for(let j=0;j<(detail?9:4);j++){
  const a=j*2.4,k=(j===0?0:.8+r()*.95)*s,xx=x+k*cos(a),zz=z+k*sin(a),y=(j===0?5.95:4.1+r()*1.45)*s
  if(j<5&&detail)p.line([x,s*(2.1+r()),z],[xx,y,zz],.14*s,bark,6,.52)
  const size=(1.18+r()*.68)*s
  p.ball(xx,y,zz,size,size*.85,size,pick(greens,r),detail?1:0,undefined,a)
  if(detail)p.ball(xx+.28*s,y+size*.55,zz+.2*s,size*.76,size*.55,size*.73,pick([0x83af4b,0xabc155,0x75a453],r),0,undefined,a)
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
 lantern(p,x,4.03,z,.95)
}
function pot(p:Pen,x:number,z:number,s:number,r:()=>number){
 p.cyl(x,s*.25,z,.332*s,.21*s,.5*s,0xa8583c,8)
 p.cyl(x,s*.47,z,.365*s,.365*s,.115*s,0xdf9568,8)
 for(let j=0;j<6;j++){
  const a=j*2.4
  p.ball(x+cos(a)*s*.23,s*(.63+r()*.35),z+sin(a)*s*.24,s*.26,s*.3,s*.22,j===5?0xe75e68:pick([0x466949,0x6e9743,0x4c8843],r))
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
 const col=brick?pick([0xb95c42,0xc7674f,0xc77452,0xbf5b38],r):pick([0xf2d4a6,0xf8e7c7,0xe2d9c0,0xe9b784,0xdbcab3,0xdfc091],r)
 const frame=pick([ivory,0xf6dcba,0xf1ca92,0xffebc9],r)
 const height=l*3.28+.94,b=d/2,front=arcade?b-1.35:b,half=w/2,roof=old?pick([0x9e4935,0xb95334,0xa64927,0x854532],r):pick([0x526264,0x72695d,0x874c3e],r)
 const number=id===16?0:id<5?16+id:(id*13+Math.floor(id/32)*5+7)%32,windowId=(arcade?72:76)+Math.floor(r()*4)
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
  p.sign(0,3.36,front+.25,min(4.7,w-.5),.88,number)
 }
 if(!rich)return
 p.shade(0,front,w*1.7,3)
 for(const s of [-1,1]){
  p.box(s*(half-.17),1.57,front+.105,.33,3.14,.34,old?wood:frame)
  if((k<=2&&id%4!==2)||id%5===0)lantern(p,s*(half-.56),2.43,front+.76,.84)
  for(let i=1;i<l;i++){
   for(let j=-1;j<=1;j++)p.sign(s*(half+.02),i*3.28+2,j*d*.26,1.37,1.92,76+id%4,s*PI/2)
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
  for(const sz of [-1,1])lantern(p,wall+side*.34,2.66,sz*2.4-.5,.85)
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
  p.box(t,5.88,b+.61,.1,.095,1.4,iron)
  p.box(t,4.79,b+.86,.115,2.06,.71,wood)
  for(const s of [-1,1])p.sign(t+s*.065,4.79,b+.86,.68,2.02,(number<16?48:86)+number%16,s*PI/2)
 }
 if(id%2===0||k===1&&id%5===1)pot(p,-half+.54,front+.59,.85+r()*.64,r)
 if(id%3===0){
  const cx=half-1.42,zz=front+.57
  p.box(cx,.46,zz,1.57,.88,.75,wood)
  p.box(cx,.92,zz,1.72,.08,.85,0xe7b676)
  for(let i=0;i<3;i++){
   p.cyl(cx+.5*(i-1),1.03,zz,.239,.2,.16,0xd98b47)
   for(let j=0;j<4;j++)p.ball(cx+.5*(i-1)+cos(j*1.57)*.111,1.14,zz+sin(j*1.57)*.11,.107,.105,.117,[0xffbf49,0xe77336,0xf4d58c][i])
  }
 }
}
function ground(data:Region,scene:T.Scene){
 const geo=new T.PlaneGeometry(1650,1650)
 geo.attributes.uv.array.forEach((q,i,a)=>a[i]=q*250)
 const land=new T.Mesh(geo,paving(4));land.rotation.x=-PI/2;land.position.set(-330,-.021,-42);land.receiveShadow=true;scene.add(land)
 data.surface.forEach((arr,k)=>{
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
 const cells=new Map<number,Cell>()
 function cell(x:number,z:number){
  const i=Math.floor(x/46),j=Math.floor(z/46),key=i*10000+j
  if(!cells.has(key))cells.set(key,{x:i*46+23,z:j*46+23,ids:[],trees:[],lod:-1})
  return cells.get(key)!
 }
 data.houses.forEach((h,i)=>{
  const [x,z,w,d,a,k]=h
  cell(x,z).ids.push(i)
  walls.add(x,z,w,d,a,floors(h,i)*3.28+1.1)
  if(k<=3){
   const [u,v]=new Pen().at(x,z,a).point(w/2-1.42,d/2+.57)
   if(i%3===0&&k!==2)walls.add(u,v,1.65,.85,a,1.1)
  }
 })
 data.trees.forEach(t=>{cell(...t).trees.push(t);walls.add(...t,.4,.4,0,4)})
 const p=new Pen()
 const r=random(684)
 function streetTree(x:number,z:number,s:number){
  p.at();tree(p,x,z,s,r);walls.add(x,z,.46,.46,0,3.5)
  p.cyl(x,.14,z,.85,.92,.28,0x998779,10)
  p.cyl(x,.29,z,.72,.72,.05,0x6c8a48)
 }
 for(const [x,z,s] of [[-10,7.45,1.22],[-9.7,-9.55,1.15],[10.7,-8.15,1.32],[10.8,16.3,1.51],[23.6,15.85,1.33],[23,-4.6,1.36],[-32,1,1.14],[-42,-9.6,1.33]])streetTree(x,z,s)
 for(const [x,z] of [[-12.1,4.88],[-12.9,-6],[8.5,13.4],[11.8,-6.9],[20.3,14.65],[19.7,-3.25]]){
  lamp(p,x,z);walls.add(x,z,.3,.3,0,6)
 }
 // Crosswalks and markings at the four arms of the junction
 for(const [x,z,a,width] of [[17,6.55,.23,13],[-14,-.26,.17,7.2],[-4.3,16.6,1.82,12.5],[4.1,-16.5,1.82,12.5]]){
  p.at(x,z,a)
  for(let i=-Math.floor(width/1.5);i<=Math.floor(width/1.5);i++)p.box(0,.012,i*.71,3,.014,.36,0xf8efcf)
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
   for(let j=5;j<dist;j+=6){
    p.at(x+j*cos(a),z+j*sin(a),a)
    const [cx,cz]=p.point(0,0)
    if(hypot(cx,cz)<24)continue
    if(!west&&road.n!=='东街'){
     p.box(0,.01,0,6,.016,.13,0xe7b757)
     for(const side of [-1,1])p.box(0,.01,side*3.15,3,.016,.12,0xffedce)
    }
    if(!west&&hypot(cx,cz)>106)continue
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
 for(const xx of [-23,-39,-82,-117,-148,-189,-245,-295,-336,-390,-440,-504,-615,-659]){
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
 p.at(-15,3.9,.17);p.cyl(0,1.86,0,.05,.067,3.72,iron);p.box(0,3.43,0,.12,.72,2.2,iron)
 p.sign(.066,3.43,0,2.2,.69,35,PI/2)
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
 let lastX=Infinity,lastZ=Infinity
 return (x:number,z:number)=>{
  if(hypot(x-lastX,z-lastZ)<5)return
  lastX=x;lastZ=z
  for(const c of cells.values()){
   const d=hypot(x-c.x,z-c.z)
   const lod=d<79?2:d<145?1:d<246?0:-1
   if(lod===c.lod)continue
   if(c.group){
    scene.remove(c.group)
    for(const mesh of c.group.children)(mesh as T.Mesh).geometry.dispose()
    c.group=undefined
   }
   c.lod=lod
   if(lod<0)continue
   const pen=new Pen()
   for(const i of c.ids)house(pen,data.houses[i],i,lod)
   const rng=random(56)
   pen.at()
   for(const [u,v] of c.trees)tree(pen,u,v,.75+rng()*.64,rng,lod===2)
   c.group=pen.finish()
   scene.add(c.group)
  }
 }
}

