import {Region,PI,Pair,hypot} from './geometry'
import {canvas} from './art'

export const places:[string,number,number,number][]=[
 ['泉州钟楼',16.7,8.06,-1.718],['西街',-92,-12.53,-1.7184],['小西埕',-227.1,-105.4,-.253],
 ['开元寺',-562,-88.8,PI],['东塔',-530,-146,1.235],['西塔',-615,-148,-1.718]
]
export const stops:Pair[]=[[-138,-22.56],[-562,-96.5]]
export const destinations:Pair[]=[[6,5.98],[-92,-12.53],[-227.1,-105.4],[-562,-96.5],[-485,-130],[-663,-154]]
const sites:[string,number,number,number,number][]=[
 ['钟楼',0,0,0,-24],['开元寺',-564,-206,0,-24],['镇国塔',-471,-125,40,-24],
 ['仁寿塔',-679,-157,-22,-23],['小西埕',-229,-102,0,-24]
]
export function drawMaps(data:Region){
 const map=canvas(2700),c=(document.getElementById('radar') as HTMLCanvasElement).getContext('2d')!
 map.fillStyle='#e2dbc7';map.fillRect(0,0,2700,2700)
 map.scale(2,2);map.translate(1000,715)
 map.fillStyle='#c9bca5'
 for(const [x,z,w,d,a] of data.houses){
  map.save();map.translate(x,z);map.rotate(a);map.fillRect(-w/2,-d/2,w,d);map.restore()
 }
 map.fillStyle='#a5b995'
 map.beginPath();for(const [x,z] of data.temple)map.lineTo(x,z);map.closePath();map.fill()
 map.fillStyle='#ae6c4d'
 for(const [x,z] of [[-562,-109],[-564,-207],[-564,-251]])map.fillRect(x-18,z-10,36,20)
 map.lineJoin='round';map.lineCap='round'
 for(const pass of [0,1]){
  for(const road of data.roads){
   map.beginPath()
   for(const [x,z] of road.p)map.lineTo(x,z)
   map.lineWidth=Math.max(road.w,3.2)+(pass===0?2.45:1.35)
   map.strokeStyle=pass===0?'#bbab90':road.n==='西街'?'#f7d695':'#fffaeb'
   map.stroke()
  }
 }
 map.strokeStyle='#fff3df';map.lineWidth=7;map.beginPath();map.moveTo(-562,-88);map.lineTo(-562,-181);map.moveTo(-674,-147);map.lineTo(-481,-147);map.lineTo(-471,-125);map.stroke()
 map.fillStyle='#fff9e9';map.beginPath();map.arc(0,0,10,0,2*PI);map.fill()
 map.fillStyle='#82986a';map.beginPath();map.arc(0,0,4.5,0,2*PI);map.fill()
 const big=(document.getElementById('bigmap') as HTMLCanvasElement)?.getContext('2d')
 return function update(x:number,z:number,yaw:number,stage:number,full=false,path:Pair[]=[],target:Pair|null|undefined=stops[stage]){
  const g=full&&big?big:c,w=g.canvas.width,h=g.canvas.height,k=full?(h-42)/1000:3.55
  const u=full?-325:x,v=full?-40:z
  const X=(a:number)=>w/2+(a-u)*k,Y=(a:number)=>h/2+(a-v)*k
  g.fillStyle='#e2dbc7';g.fillRect(0,0,w,h)
  g.drawImage(map.canvas,X(-1000),Y(-715),1350*k,1350*k)
  g.lineCap='round';g.lineJoin='round';g.textAlign='center'
  if(full){
   g.beginPath();g.rect(0,0,w,h);g.rect(X(-825),Y(-540),1000*k,1000*k)
   g.fillStyle='#f3ecdaba';g.fill('evenodd')
   g.strokeStyle='#a9987d';g.lineWidth=2;g.setLineDash([7,7]);g.strokeRect(X(-825),Y(-540),1000*k,1000*k);g.setLineDash([])
  }
  if(path.length>1){
   g.beginPath()
   for(const [a,b] of path)g.lineTo(X(a),Y(b))
   g.lineWidth=full?11:15;g.strokeStyle='#fbfff1';g.stroke()
   g.lineWidth=full?6.5:9;g.strokeStyle='#258b7d';g.stroke()
  }
  function tag(s:string,xx:number,yy:number,size=26,color='#423d34'){
   g.font='bold '+size+'px "Microsoft YaHei",sans-serif'
   g.strokeStyle='#fff9ea';g.lineWidth=6;g.strokeText(s,xx,yy);g.fillStyle=color;g.fillText(s,xx,yy)
  }
  function dot(xx:number,yy:number,r:number,color:string){
   g.fillStyle=color;g.strokeStyle='#fff9e6';g.lineWidth=3;g.beginPath();g.arc(xx,yy,r,0,PI*2);g.fill();g.stroke()
  }
  for(const [name,a,b,dx,dy] of sites){
   const xx=X(a),yy=Y(b)
   if(!full&&(xx<42||xx>w-42||yy<54||yy>h-34))continue
   dot(xx,yy,full?9:10,'#99402d')
   if(full||hypot(a-x,b-z)>12)tag(name,xx+(full?dx:0),yy+dy,full?26:29)
  }
  if(full){
   const street=(name:string,a:number,b:number,angle=0)=>{
    g.save();g.translate(X(a),Y(b));g.rotate(angle);tag(name,0,0,23,'#75664c');g.restore()
   }
   street('西　街',-338,-18,.16);street('中山中路',-43,223,-1.32)
   street('中山北路',92,-256,-1.32);street('东街',104,56,.23)
   street('新街',-219,-236,-1.38);street('旧馆驿古街巷',-464,91,-1.48)
   street('裴巷',-294,-257,-1.47);street('台魁巷',-408,-210,-1.48)
   g.fillStyle='#274741';g.fillRect(26,h-43,100*k,4);g.fillRect(26,h-49,3,10);g.fillRect(26+100*k,h-49,3,10)
   tag('100 m',26+50*k,h-62,22)
   tag('北',w-63,57,22)
   g.beginPath();g.moveTo(w-63,71);g.lineTo(w-48,120);g.lineTo(w-63,110);g.lineTo(w-78,120);g.closePath();g.fill()
  }else{
   for(const a of [-40,-125,-225,-344,-462,-605,-713]){
    const xx=X(a),yy=Y(a*.16+11)
    if(xx>36&&xx<w-36&&yy>32&&yy<h-22&&hypot(xx-w/2,yy-h/2)>50)tag('西街',xx,yy,27)
   }
  }
  if(target){
   const [tx,tz]=target
   let dx=X(tx)-w/2,dz=Y(tz)-h/2
   if(!full){
    const f=Math.max(1,Math.abs(dx)/(w*.43),Math.abs(dz)/(h*.43))
    dx/=f;dz/=f
   }
   const xx=w/2+dx,yy=h/2+dz
   g.save();g.translate(xx,yy);g.rotate(PI/4);g.fillStyle='#e57943';g.strokeStyle='#fff7de';g.lineWidth=4
   g.fillRect(-12,-12,24,24);g.strokeRect(-12,-12,24,24);g.restore()
   if(full&&target===stops[stage])tag(stage?'送信':'取信',xx,yy+43,23,'#99402d')
  }
  g.save();g.translate(X(x),Y(z));g.rotate(PI-yaw)
  if(!full){
   const cone=g.createRadialGradient(0,0,10,0,0,107)
   cone.addColorStop(0,'#00726c70');cone.addColorStop(1,'#00726c00')
   g.fillStyle=cone;g.beginPath();g.moveTo(0,0);g.arc(0,0,107,-2.36,-.78);g.closePath();g.fill()
  }
  g.beginPath();g.moveTo(0,-28);g.lineTo(18,19);g.lineTo(0,11);g.lineTo(-18,19);g.closePath()
  g.strokeStyle='#fff9e8';g.lineWidth=6;g.shadowColor='#183e3ca8';g.shadowBlur=7;g.stroke();g.fillStyle='#114b4b';g.fill();g.restore()
 }
}
