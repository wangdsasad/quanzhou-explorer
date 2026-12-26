import * as T from 'three'
import {Pair,Region,PI,cos,sin,hypot,clamp,min,max} from './geometry'
import {Cycling,metres,Maneuver,deltaAngle} from './ridePath'
import type {Area} from './county'
const $=(id:string)=>document.getElementById(id)!
const put=(id:string,s:string)=>{const el=$(id);if(el.textContent!==s)el.textContent=s}
const paths:Record<Maneuver,string>={
 right:'M10 38V22Q10 13 19 13H38M29 4l9 9-9 9',
 left:'M34 38V22Q34 13 25 13H6M15 4l-9 9 9 9',
 straight:'M22 38V6M10 18 22 6l12 12',
 circle:'M16 39v-9a12 12 0 1 1 14-1M25 21l3 9 9-3',
 leave:'M17 38V27a10 10 0 1 0 5-18L14 4M17 13 14 4l10-1',
 back:'M9 36V18a13 13 0 0 1 26 0v14M27 24l8 8 8-8',
 finish:'M12 39V6M12 8q7-4 13 0t12 0v16q-5 4-12 0t-13 0'
}
function strip(group:T.Group,width:number,color:number,alpha:number,y:number,order:number){
 const g=new T.BufferGeometry(),xy=new T.BufferAttribute(new Float32Array(2*81*3),3),idx=[]
 for(let j=0;j<80;j++){
  const i=j*2;idx.push(i,i+1,i+3,i,i+3,i+2)
 }
 g.setAttribute('position',xy);g.setIndex(idx)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity:alpha,side:T.DoubleSide}))
 mesh.frustumCulled=false;mesh.renderOrder=order;group.add(mesh)
 return (p:Pair[],heights:number[])=>{
  for(let j=0;j<p.length;j++){
   const [x,z]=p[j],a=p[max(0,j-1)],b=p[min(j+1,p.length-1)]
   const dx=b[0]-a[0],dz=b[1]-a[1],w=width/(2*(hypot(dx,dz)||1))
   xy.setXYZ(j*2,x+dz*w,y+heights[j],z-dx*w)
   xy.setXYZ(j*2+1,x-dz*w,y+heights[j],z+dx*w)
  }
  g.setDrawRange(0,max(0,p.length-1)*6);xy.needsUpdate=true
 }
}
// Markings stay on the actual 3D road. They are depth tested behind walls, curbs and steps.
export function trail(scene:T.Scene,ride:Cycling,ground:(x:number,z:number)=>number|null){
 const g=new T.Group();scene.add(g)
 const base=strip(g,.46,0x12584e,.67,.074,4),fill=strip(g,.31,0x4adfba,.92,.081,5)
 const s=new T.Shape()
 s.moveTo(0,.92);s.lineTo(.89,-.18);s.lineTo(.89,-.68);s.lineTo(0,.27);s.lineTo(-.89,-.68);s.lineTo(-.89,-.18);s.closePath()
 const chev=new T.InstancedMesh(new T.ShapeGeometry(s).rotateX(PI/2),new T.MeshBasicMaterial({color:0xf8ffe4,side:T.DoubleSide,transparent:true,opacity:.98,depthWrite:false}),18)
 chev.frustumCulled=false;chev.renderOrder=6;g.add(chev)
 const ring=new T.Mesh(new T.RingGeometry(1.52,1.83,64),new T.MeshBasicMaterial({color:0xffbd57,side:T.DoubleSide,transparent:true,opacity:.96}))
 ring.rotation.x=-PI/2;ring.position.set(ride.end[0],.218,ride.end[1]);g.add(ring)
 const flag=new T.Matrix4()
 return (x:number,z:number,visible:boolean)=>{
  g.visible=visible&&ride.active&&!ride.arrived&&(!!ride.join||ride.away<=5.5)
  if(!g.visible)return
  const maxD=ride.join?ride.distance:ride.way.size-ride.at
  const p:Pair[]=[[x,z]]
  const y=[ground(x,z)??0]
  for(let j=1;j<=80;j++){
   const d=Math.min(j,maxD),q=ride.sample(d)
   p.push(q);y.push(ground(...q)??0)
   if(d===maxD)break
  }
  base(p,y);fill(p,y)
  let n=0
  for(let m=4+(maxD%9);m<min(79,maxD-1.85);m+=9)for(const h of [0,1.15]){
   const [a,b]=ride.sample(m+h),[c,d]=ride.sample(m+h+.8)
   flag.makeRotationY(Math.atan2(c-a,d-b)).setPosition(a,(ground(a,b)??0)+.095,b)
   chev.setMatrixAt(n++,flag)
  }
  chev.count=n;chev.instanceMatrix.needsUpdate=true;ring.visible=maxD<98
 }
}
const landmarks:[string,number,number][]=[
 ['泉州钟楼',0,0],['威远楼',66,-276],['华侨新村',123,-510],
 ['朝天门',91.85,-1076.4],['普明村',168,-1411],['西湖公园',-207,-1756],['闽台缘博物馆',-111,-2556]
]
function paint(c:CanvasRenderingContext2D,p:Pair[],color:string,w:number){
 c.lineJoin=c.lineCap='round';c.beginPath()
 for(const [x,z] of p)c.lineTo(x,z)
 c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
function pin(c:CanvasRenderingContext2D,x:number,z:number,r:number,col:string){
 c.beginPath();c.arc(x,z,r,0,PI*2);c.fillStyle=col;c.fill();c.lineWidth=r*.3;c.strokeStyle='white';c.stroke()
}
function outline(c:CanvasRenderingContext2D,name:string,x:number,y:number,color:string){
 c.lineWidth=6;c.strokeStyle='#f8f5e6';c.strokeText(name,x,y);c.fillStyle=color;c.fillText(name,x,y)
}
function pointer(c:CanvasRenderingContext2D,x:number,y:number,yaw:number){
 c.save();c.translate(x,y);c.rotate(PI-yaw)
 c.beginPath();c.moveTo(0,-22);c.lineTo(15,15);c.lineTo(0,10);c.lineTo(-15,15);c.closePath()
 c.fillStyle='#174b42';c.strokeStyle='#fff';c.lineWidth=5;c.fill();c.stroke();c.restore()
}
export function rideGuide(trip:Cycling,area:Area,town:Region){
 const radar=($('radar') as HTMLCanvasElement).getContext('2d')!
 const map=($('ridePlan') as HTMLCanvasElement).getContext('2d')!
 const canvas=document.createElement('canvas')
 // The route strip is a crop of the two actual map layers in their common metre frame.
 const res=1.3,offsetX=1300,offsetZ=2990
 canvas.width=2340;canvas.height=4433
 const c=canvas.getContext('2d')!
 c.scale(res,res);c.translate(offsetX,offsetZ)
 c.fillStyle='#e7e3d3';c.fillRect(-offsetX,-offsetZ,1800,3410)
 for(const [shapes,color] of [[area.parks,'#b4c9a3'],[area.water,'#8dbec3']] as const){
  c.fillStyle=color
  for(const poly of shapes){
   c.beginPath()
   for(const ring of poly){c.moveTo(...ring[0]);for(const [a,b] of ring)c.lineTo(a,b);c.closePath()}
   c.fill('evenodd')
  }
 }
 c.fillStyle='#cfc7b8'
 for(const [x,z,w,d,a] of [...area.lots,...town.houses]){
  if(x>510||x< -1330||z< -3020||z>435)continue
  c.save();c.translate(x,z);c.rotate(a);c.fillRect(-w/2,-d/2,w,d);c.restore()
 }
 for(const [w,k,,p] of area.roads){
  if(p.every(([x,z])=>x>560||x< -1340||z>450||z< -3050))continue
  paint(c,p,'#fffcf2',k===2?w+3:w)
 }
 for(const v of town.roads)paint(c,v.p,'#fffdf4',v.w)
 paint(c,trip.way.points,'#fffdf4',13)
 c.fillStyle='#b17956'
 for(const [i,[x,z,a]] of area.sites.slice(0,3).entries()){
  c.save();c.translate(x,z);c.rotate(-a)
  c.fillRect(i===2?-18:-66,i===2?-18:-62,i===2?36:132,i===2?36:124);c.restore()
 }
 c.fillRect(74,-1085,34,17)
 function marker(ctx:CanvasRenderingContext2D,x:number,z:number,s:number){
  ctx.save();ctx.translate(x,z);ctx.scale(s,s)
  ctx.beginPath();ctx.moveTo(0,4);ctx.bezierCurveTo(-29,-26,-14,-37,0,-37);ctx.bezierCurveTo(14,-37,29,-26,0,4)
  ctx.fillStyle='#b94529';ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();ctx.fill()
  pin(ctx,0,-21,6,'#fff4db');ctx.restore()
 }
 function mini(x:number,z:number,yaw:number){
  const t=radar,k=1.82
  t.save();t.setTransform(1,0,0,1,0,0);t.fillStyle='#e7e3d3';t.fillRect(0,0,400,400)
  const tx=(u:number)=>200+(u-x)*k,tz=(v:number)=>212+(v-z)*k
  t.drawImage(canvas,(offsetX+x-200/k)*res,(offsetZ+z-212/k)*res,400/k*res,400/k*res,0,0,400,400)
  t.save();t.translate(200,212);t.scale(k,k);t.translate(-x,-z)
  const way=trip.way
  paint(t,way.points,'#faf9f0',7.6);paint(t,way.points,'#859b95',4.35)
  const rest=[way.sample(trip.join?trip.joinEnd:trip.at),...way.points.filter((_,i)=>way.distance[i]>(trip.join?trip.joinEnd:trip.at))]
  paint(t,rest,'#00896b',5.25)
  if(trip.join)paint(t,trip.join.points,'#d5772c',4.75)
  t.restore()
  t.font='bold 21px Microsoft YaHei, sans-serif';t.textAlign='center'
  for(const [name,u,v] of landmarks){
   const a=tx(u),b=tz(v)
   if(a< -50||a>450||b<13||b>363||hypot(u-x,v-z)<8)continue
   pin(t,a,b,7,'#b75137');outline(t,name,clamp(a,54,346),b-18,'#6d4a33')
  }
  const [u,v]=trip.end
  if(hypot(u-x,v-z)<138)marker(t,tx(u),tz(v),1.2)
  pointer(t,200,212,yaw);t.restore()
 }
 function overview(x:number,z:number,yaw:number){
  const t=map,s=.284,ox=412,oz=798
  const tx=(u:number)=>ox+u*s,tz=(v:number)=>oz+v*s
  t.fillStyle='#e7e3d3';t.fillRect(0,0,720,872)
  t.drawImage(canvas,tx(-offsetX),tz(-offsetZ),canvas.width*s/res,canvas.height*s/res)
  t.save();t.translate(ox,oz);t.scale(s,s)
  const way=trip.way
  paint(t,way.points,'white',35);paint(t,way.points,'#86a19a',20)
  const start=trip.active?trip.at:0
  paint(t,[way.sample(start),...way.points.filter((_,i)=>way.distance[i]>start)],'#008867',22)
  if(trip.active&&trip.join)paint(t,trip.join.points,'#d17728',18)
  t.restore()
  for(const [i,[name,u,v]] of landmarks.entries()){
   const a=tx(u),b=tz(v)
   t.textAlign=i===5||i===1?'right':'left';t.font='bold 24px Microsoft YaHei,sans-serif'
   if(i!==5)pin(t,a,b,8.5,i===6?'#b94529':'#304f46')
   outline(t,name,a+(i===1||i===5?-21:22),b+(i===2?-5:8),i===5?'#386f70':'#234a42')
  }
  marker(t,tx(trip.end[0]),tz(trip.end[1]),1.1)
  if(trip.active)pointer(t,tx(x),tz(z),yaw)
  t.textAlign='center';t.font='bold 21px Microsoft YaHei'
  for(const [label,u,v] of [['中山北路',-140,-135],['北门街',-51,-824],['泉山路',344,-1652],['北清东路',-272,-2159]] as const)
   outline(t,label,tx(u),tz(v),'#6d7263')
  t.fillStyle='#26443f';t.fillText('N',60,46);t.beginPath();t.moveTo(60,57);t.lineTo(49,92);t.lineTo(60,85);t.lineTo(71,92);t.fill()
  t.fillText('500 m',114,812);t.fillRect(43,825,500*s,5)
  put('rideLength',metres(trip.way.size));put('rideBalance',trip.active?'还剩 '+metres(trip.distance):'从钟楼出发')
  const labels=['泉州钟楼 · 中山北路','爱国路口 · 北门街','朝天门环岛 · 泉山路','西湖街口','左转北清东路','闽台缘博物馆']
  const dist=[0,...[1,2,4,5,8].map(i=>trip.cues[i].at)]
  $('itinerary').replaceChildren()
  for(const [i,name] of labels.entries()){
   const row=document.createElement('li')
   row.className=!trip.active?'':trip.at>=(dist[i+1]??Infinity)-1?'passed':trip.at>=dist[i]-1?'current':''
   const title=document.createElement('span'),detail=document.createElement('small')
   title.textContent=name;detail.textContent=metres(dist[i]);row.append(title,detail);$('itinerary').append(row)
  }
 }
 function update(x:number,z:number,yaw:number,speed:number,auto:boolean,mounted:boolean){
  if(!trip.active)return
  mini(x,z,yaw)
  const next=trip.next,remaining=trip.distance
  const a=trip.sample(6),reverse=!trip.arrived&&absAngle(yaw,Math.atan2(a[0]-x,a[1]-z))>2.14
  const soon=next.at-trip.at
  const icon=trip.arrived?'finish':reverse?'back':next.move
  $('rideArrow').setAttribute('d',paths[icon])
  put('rideTurn',trip.arrived?'已抵达':reverse?'请掉头':next.move==='back'?'已偏航':soon<5?'现在':metres(soon)+' 后')
  put('rideInstruction',trip.arrived?'闽台缘博物馆':reverse?'沿引导线回到骑行方向':next.title)
  put('rideRemaining',trip.arrived?'全程 '+metres(trip.way.size):'剩余 '+metres(remaining))
  put('rideStatus',trip.arrived?'骑行完成':!mounted?'步行导航':auto?'自动巡航':'手动骑行')
  $('rideProgress').style.transform='scaleX('+(trip.arrived?1:clamp(trip.at/trip.way.size,0,1))+')'
  put('rideSpeed',String(Math.round(Math.abs(speed)*3.6)))
 }
 return {update,overview}
}
const absAngle=(a:number,b:number)=>Math.abs(deltaAngle(a,b))
