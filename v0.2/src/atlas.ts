import {Area} from './county'
import {Pair,Region,PI} from './geometry'
import {sites} from './views'
// Orthographic north-up overview and local radar share the same metre coordinates.
export function atlas(area:Area,old:Region,go:(index:number)=>void){
 const all=document.getElementById('cityPlan') as HTMLCanvasElement
 const mini=document.getElementById('radar') as HTMLCanvasElement
 const marks=[...area.sites.map(([x,z])=>[x,z] as Pair),[0,0] as Pair,[-562,-109] as Pair]
 const labels=[...sites.map(s=>s.short),'泉州钟楼','开元寺']
 const zones:{x:number,y:number,w:number,i:number}[]=[]
 const canvas=document.createElement('canvas')
 canvas.width=3660;canvas.height=2190
 const pen=canvas.getContext('2d')!
 const px=(v:number)=>(v+1900)*.3,pz=(v:number)=>(v+5880)*.3
 pen.scale(.3,.3);pen.translate(1900,5880)
 pen.fillStyle='#eae3d1';pen.fillRect(-1900,-5880,12200,7300)
 const line=(c:CanvasRenderingContext2D,p:Pair[])=>{
  p.forEach(([x,z],i)=>i===0?c.moveTo(x,z):c.lineTo(x,z))
 }
 function polygon(list:Pair[][][],color:string){
  pen.fillStyle=color
  for(const shape of list){
   pen.beginPath()
   for(const ring of shape){line(pen,ring);pen.closePath()}
   pen.fill('evenodd')
  }
 }
 polygon(area.parks,'#bed0ae')
 polygon(area.water,'#86bdbf')
 pen.fillStyle='#d1c4ae'
 for(const [x,z,w,d,a] of [...area.lots,...old.houses]){
  pen.save();pen.translate(x,z);pen.rotate(a);pen.fillRect(-w/2,-d/2,w,d);pen.restore()
 }
 pen.lineJoin='round';pen.lineCap='round'
 for(const [w,k,,p] of area.roads){
  pen.beginPath();line(pen,p);pen.lineWidth=w+(k===2?6:2)
  pen.strokeStyle=k===2?'#fff9e9':'#fff9ea';pen.stroke()
 }
 for(const r of old.roads){pen.beginPath();line(pen,r.p);pen.lineWidth=r.w;pen.strokeStyle='#fffdf3';pen.stroke()}
 pen.beginPath();pen.moveTo(8855,-4010);pen.lineTo(9246,-4629);pen.lineWidth=17;pen.strokeStyle='#9e6a50';pen.stroke()
 pen.fillStyle='#af7050'
 for(const [i,[x,z,a]] of area.sites.entries()){
  if(i===3)continue
  pen.save();pen.translate(x,z);pen.rotate(-a)
  pen.fillRect(i===2?-18:-66,i===2?-18:-62,i===2?36:132,i===2?36:124);pen.restore()
 }
 const dot=(c:CanvasRenderingContext2D,x:number,y:number,r:number,col:string)=>{
  c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill();c.strokeStyle='#fff';c.lineWidth=4;c.stroke()
 }
 const cursor=(c:CanvasRenderingContext2D,x:number,z:number,yaw:number)=>{
  c.save();c.translate(x,z);c.rotate(PI-yaw)
  c.beginPath();c.moveTo(0,-25);c.lineTo(15,16);c.lineTo(0,10);c.lineTo(-15,16);c.closePath()
  c.fillStyle='#24675c';c.strokeStyle='#fff';c.lineWidth=5;c.fill();c.stroke();c.restore()
 }
 function radar(x:number,z:number,yaw:number){
  const c=mini.getContext('2d')!,scale=.88
  c.fillStyle='#eae3d1';c.fillRect(0,0,400,400)
  c.drawImage(canvas,px(x)-200*.3/scale,pz(z)-200*.3/scale,400*.3/scale,400*.3/scale,0,0,400,400)
  for(const [i,[u,v]] of marks.entries()){
   const a=200+(u-x)*scale,b=200+(v-z)*scale
   if(a< -60||b<0||a>460||b>377)continue
   dot(c,a,b,9,'#a9422c')
   c.font='bold 22px Microsoft YaHei, sans-serif';c.textAlign='center'
   c.lineWidth=5;c.strokeStyle='#fcf5e2';c.strokeText(labels[i],a,b-17);c.fillStyle='#733b2e';c.fillText(labels[i],a,b-17)
  }
  cursor(c,200,200,yaw)
 }
 function draw(x:number,z:number,yaw:number,active=-1){
  const c=all.getContext('2d')!,sx=1460/3660,sy=sx,pad=(1000-2190*sy)/2
  c.fillStyle='#eae3d1';c.fillRect(0,0,1460,1000)
  c.drawImage(canvas,0,pad,1460,2190*sy)
  c.font='600 28px Microsoft YaHei, sans-serif';c.textAlign='center'
  const offsets=[[140,-68],[-52,-124],[130,18],[-145,64],[123,66],[-80,103]]
  zones.length=0
  for(const [i,[u,v]] of marks.entries()){
   const tx=px(u)*sx,tz=pz(v)*sy+pad,[dx,dz]=offsets[i],a=tx+dx,b=tz+dz
   const w=c.measureText(labels[i]).width+40,color=i===active?'#ab412b':'#234942'
   c.beginPath();c.moveTo(tx,tz);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=3;c.stroke()
   dot(c,tx,tz,11,color);c.beginPath();c.roundRect(a-w/2,b-27,w,54,12)
   c.fillStyle=color;c.fill();c.fillStyle='#fffaee';c.fillText(labels[i],a,b+10)
   zones.push({x:a,y:b,w,i})
  }
  c.fillStyle='#436a63';c.font='bold 32px Microsoft YaHei, sans-serif';c.fillText('清 源 山',530,206)
  c.fillStyle='#396d76';c.fillText('洛 阳 江',1311,485)
  c.fillStyle='#284740';c.font='bold 28px Arial';c.fillText('N',1382,76)
  c.beginPath();c.moveTo(1382,90);c.lineTo(1397,134);c.lineTo(1382,125);c.lineTo(1367,134);c.fill()
  c.textAlign='left';c.fillRect(54,928,1000*.3*sx,6);c.fillText('1 km',54,913)
  cursor(c,px(x)*sx,pz(z)*sy+pad,yaw)
 }
 const zone=(e:MouseEvent)=>{
  const p=all.getBoundingClientRect(),x=(e.clientX-p.left)*1460/p.width,y=(e.clientY-p.top)*1000/p.height
  return zones.find(g=>Math.abs(g.x-x)<g.w/2&&Math.abs(g.y-y)<29)
 }
 all.onclick=e=>{const g=zone(e);if(g)go(g.i)}
 all.onmousemove=e=>{all.style.cursor=zone(e)?'pointer':'default'}
 return {draw,radar}
}
