import {Region,PI,Pair} from './geometry'
import {canvas} from './art'
export const places:[string,number,number,number][]=[['泉州钟楼',16.7,8.06,-1.718],['西街',-112,-15.6,-1.722],['小西埕',-227.1,-105.4,-.253],['开元寺',-562,-88.8,PI],['东塔',-530,-146,1.235],['西塔',-615,-148,-1.718]]
export const stops:Pair[]=[[-138,-22.56],[-562,-96.5]]
export function drawMaps(data:Region){
 const map=canvas(2600),c=(document.getElementById('radar') as HTMLCanvasElement).getContext('2d')!
 map.fillStyle='#d5c3a1';map.fillRect(0,0,2600,2600)
 map.scale(2,2);map.translate(975,690)
 map.fillStyle='#bfa787'
 for(const [x,z,w,d,a] of data.houses){
  map.save();map.translate(x,z);map.rotate(a);map.fillRect(-w/2,-d/2,w,d);map.restore()
 }
 map.fillStyle='#9aaf7b'
 map.beginPath();for(const [x,z] of data.temple)map.lineTo(x,z);map.closePath();map.fill()
 map.fillStyle='#b97b56'
 for(const [x,z] of [[-562,-109],[-564,-207],[-564,-251]])map.fillRect(x-18,z-10,36,20)
 map.lineJoin='round';map.lineCap='round'
 for(const pass of [0,1]){
  for(const road of data.roads){
   map.beginPath()
   for(const [x,z] of road.p)map.lineTo(x,z)
   map.lineWidth=Math.max(road.w,3.6)+(pass===0?3:1.3)
   map.strokeStyle=pass===0?'#ad936f':road.n==='西街'?'#ffe497':'#fff2d0'
   map.stroke()
  }
 }
 map.strokeStyle='#fff1d3';map.lineWidth=7;map.beginPath();map.moveTo(-562,-88);map.lineTo(-562,-181);map.moveTo(-674,-147);map.lineTo(-481,-147);map.lineTo(-471,-125);map.stroke()
 map.fillStyle='#84965e'
 map.beginPath();map.arc(0,0,5,0,2*PI);map.fill()
 return function update(x:number,z:number,yaw:number,stage:number,full=false){
  const g=full?(document.getElementById('bigmap') as HTMLCanvasElement).getContext('2d')!:c
  const w=g.canvas.width,h=g.canvas.height,k=full?.84:3.0
  const u=full?-325:x,v=full?-40:z
  const X=(a:number)=>w/2+(a-u)*k,Y=(a:number)=>h/2+(a-v)*k
  g.fillStyle='#d1be9d';g.fillRect(0,0,w,h)
  g.drawImage(map.canvas,X(-975),Y(-690),1300*k,1300*k)
  if(full){
   g.strokeStyle='#a87949';g.lineWidth=2;g.setLineDash([7,7]);g.strokeRect(X(-825),Y(-540),1000*k,1000*k);g.setLineDash([])
  }
  g.textAlign='center';g.lineJoin='round'
  function tag(s:string,xx:number,yy:number){
   g.font='bold '+(full?24:25)+'px Microsoft YaHei'
   g.strokeStyle='#fff1d9';g.lineWidth=5;g.strokeText(s,xx,yy);g.fillStyle='#53382a';g.fillText(s,xx,yy)
  }
  for(const [s,a,b] of [['钟楼',0,0],['开元寺',-564,-191],['镇国塔',-471,-125],['仁寿塔',-679,-157],['小西埕',-229,-102]] as const){
   const xx=X(a),yy=Y(b)
   g.fillStyle='#893d28';g.strokeStyle='#fff8db';g.lineWidth=3;g.beginPath();g.arc(xx,yy,8,0,PI*2);g.fill();g.stroke()
   tag(s,xx,yy-18)
  }
  if(full){
   tag('西　街',X(-331),Y(-63));tag('中山中路',X(-40),Y(230));tag('东街',X(98),Y(2));tag('北 ↑',1100,60)
   g.fillRect(45,790,84,4);tag('100 m',87,779)
  }else{
   for(const a of [-48,-158,-260,-370,-485,-603,-718])tag('西街',X(a),Y(a*.16+2)+9)
  }
  if(stops[stage]){
   const [tx,tz]=stops[stage]
   let dx=X(tx)-w/2,dz=Y(tz)-h/2
   const rad=Math.hypot(dx,dz)
   if(!full&&rad>175){dx*=175/rad;dz*=175/rad}
   g.save();g.translate(w/2+dx,h/2+dz);g.rotate(PI/4);g.fillStyle='#ffbd3a';g.strokeStyle='#925024';g.lineWidth=4;g.fillRect(-10,-10,20,20);g.strokeRect(-10,-10,20,20);g.restore()
   if(full)tag(stage?'送信':'取信',X(tx),Y(tz)+36)
  }
  g.save();g.translate(X(x),Y(z));g.rotate(PI-yaw)
  g.beginPath();g.moveTo(0,-25);g.lineTo(16,16);g.lineTo(0,10);g.lineTo(-16,16);g.closePath()
  g.strokeStyle='#fff9e8';g.lineWidth=6;g.shadowColor='#263835a8';g.shadowBlur=7;g.stroke();g.fillStyle='#147e82';g.fill();g.restore()
 }
}
