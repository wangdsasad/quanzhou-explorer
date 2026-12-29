import * as T from 'three'
import {linesAt} from './planner'
import type {BusLine} from './routes'

type Ink=CanvasRenderingContext2D
export type ScreenStyle='wide'|'compact'|'directory'
const white='#fffdf5',gold='#ffda89',blue='#9ee9ff'
const font='"Microsoft YaHei","PingFang SC",sans-serif'

function label(g:Ink,s:string,x:number,y:number,size:number,width:number,color=white,align:CanvasTextAlign='center'){
 g.fillStyle=color
 g.textBaseline='middle'
 g.textAlign=align
 g.font='bold '+size+'px '+font
 g.fillText(s,x,y,width)
}
function block(g:Ink,x:number,y:number,w:number,h:number,r:number,color:string){
 g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
}
function disc(g:Ink,x:number,y:number,r:number,color:string){
 g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
function busMark(g:Ink,x:number,y:number,scale:number,color:string){
 g.save();g.translate(x,y);g.scale(scale,scale)
 block(g,-35,-37,70,68,12,white)
 for(const dx of [-23,23])block(g,dx-6,24,12,15,4,white)
 block(g,-15,-31,30,5,2,color)
 block(g,-29,-21,58,30,5,color)
 for(const dx of [-22,22])disc(g,dx,20,5,color)
 g.restore()
}
function glass(g:Ink){
 const {width:w,height:h}=g.canvas
 const shine=g.createLinearGradient(0,0,w,h)
 shine.addColorStop(0,'#ddf6ff23');shine.addColorStop(.33,'#ebfaff08')
 shine.addColorStop(.331,'#c2eeff00');shine.addColorStop(.83,'#e3f3ff00')
 shine.addColorStop(1,'#a3d0ec13')
 g.fillStyle=shine;g.fillRect(0,0,w,h)
 // Fine sub-pixel lines disappear in the mip levels seen from the street.
 for(let y=1;y<h;y+=4)block(g,0,y,w,1,0,'#020b1924')
}
function arrow(g:Ink,x:number,y:number){
 g.save();g.translate(x,y)
 g.strokeStyle=gold;g.lineWidth=5;g.lineJoin='round';g.lineCap='round'
 for(let i=0;i<2;i++){
  g.rotate(Math.PI)
  g.beginPath();g.moveTo(-24,-7);g.lineTo(24,-7);g.lineTo(13,-18);g.stroke()
 }
 g.restore()
}

// The two ends match the selectable in-game section shown by the journey planner.
function departures(g:Ink,name:string,services:BusLine[],minute:number,compact:boolean,page:number,pages:number){
 const {width:w,height:h}=g.canvas
 const bar=compact?178:126
 const bg=g.createLinearGradient(0,0,w,h)
 bg.addColorStop(0,'#5c1427');bg.addColorStop(.54,'#390e1d');bg.addColorStop(1,'#250d1a')
 g.fillStyle=bg;g.fillRect(0,0,w,h)
 const head=g.createLinearGradient(0,0,w,0)
 head.addColorStop(0,'#a61d32');head.addColorStop(1,'#741328')
 g.fillStyle=head;g.fillRect(0,0,w,bar)
 block(g,0,bar-4,w,4,0,gold)
 busMark(g,compact?55:68,compact?56:61,compact?.87:1.06,'#93152b')
 label(g,name,compact?105:135,compact?56:62,compact?68:82,compact?w-130:w-444,white,'left')
 const clock=[Math.floor(minute/60),minute%60].map(n=>String(n).padStart(2,'0')).join(':')
 const cy=compact?134:63
 if(compact)label(g,'泉 州 公 交',28,cy,34,248,gold,'left')
 if(pages>1)label(g,(page+1)+'/'+pages,w-(compact?228:260),cy,40,74,white)
 else for(let i=0;i<4;i++)block(g,w-(compact?231:270)+13*i,cy+12-i*9,8,12+i*9,2,gold)
 label(g,clock,w-24,cy,compact?56:68,compact?150:184,gold,'right')
 const row=(h-bar)/Math.max(2,services.length)
 const top=bar
 services.forEach(({id,color,stops,loop},i)=>{
  const y=top+(i+.5)*row
  if(i)block(g,27,y-row/2,w-54,2,0,'#eaa69480')
  const a=loop?'单向环线':stops[0],b=loop?stops[(stops.indexOf(name)+1)%stops.length]:stops.at(-1)!
  if(compact){
   block(g,17,y-47,160,94,10,color)
   label(g,id,97,y,45,148)
   label(g,a,209,y-38,42,w-228,white,'left')
   label(g,b,209,y+38,42,w-228,white,'left')
   block(g,189,y-37,4,74,0,gold)
   for(const d of [-38,38])disc(g,191,y+d,6,gold)
  }else{
   block(g,21,y-43,219,86,10,color)
   label(g,id,130,y,59,199)
   label(g,a,409,y,54,282)
   if(loop)label(g,'→',596,y,56,66,gold)
   else arrow(g,596,y)
   label(g,b,784,y,54,281)
  }
 })
 if(services.length===1){
  const stops=services[0].stops,index=stops.indexOf(name)
  const adjacent=services[0].loop?[stops[(index+1)%stops.length]]:[stops[index-1],stops[index+1]].filter(Boolean)
  const y=bar+row*1.5
  block(g,26,bar+row,w-52,2,0,'#eaa69480')
  label(g,'下一站',compact?w/2:130,compact?y-46:y,compact?43:48,200,gold)
  label(g,adjacent.join('  /  '),compact?w/2:594,compact?y+36:y,compact?48:56,compact?w-52:664)
 }
 glass(g)
}

// The curbside display cycles through every service, one route at a time.
function directory(g:Ink,name:string,services:BusLine[],page:number){
 const {width:w,height:h}=g.canvas
 const {id,color,stops,loop}=services[page]
 block(g,0,0,w,h,0,'#061322')
 block(g,0,0,w,86,0,'#142b41')
 busMark(g,50,43,.72,'#183446')
 label(g,'泉 州 公 交',220,44,49,260)
 block(g,0,86,w,85,0,color)
 label(g,id,24,128,56,191,white,'left')
 label(g,loop?'单向环线':'沿途站点',w-20,127,30,134,white,'right')
 const n=stops.length,dy=Math.min(84,(h-222)/n),top=171+(h-220-n*dy)/2+dy/2
 block(g,34,top,6,(n-1)*dy,0,'#709fc0')
 stops.forEach((stop,i)=>{
  const here=stop===name,y=top+dy*i
  if(here)block(g,8,y-dy*.46,w-16,dy*.92,7,gold)
  disc(g,37,y,here?16:10,here?'#172335':blue)
  disc(g,37,y,here?7:5,here?gold:'#091b2e')
  label(g,stop,65,y,Math.min(here?46:39,dy*.77),w-83,here?'#101e2c':white,'left')
 })
 if(services.length===1)label(g,'●   本 站',w/2,h-26,24,210,gold)
 else{
  const step=Math.min(64,(w-32)/services.length)
  services.forEach((_,i)=>block(g,w/2+(i-services.length/2)*step+4,h-31,step-8,9,4,i===page?gold:'#516579'))
 }
 glass(g)
}

function surface(width:number,height:number){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return {g:canvas.getContext('2d')!,material:new T.MeshBasicMaterial({map})}
}

export function stationScreen(name:string,style:ScreenStyle){
 const services=linesAt(name),compact=style==='compact'
 const {g,material}=style==='directory'?surface(384,672):compact?surface(576,768):surface(960,480)
 // At most three rows on either board size. Divide 4/5 services as 2+2
 // or 2+3, so a single remaining row never masquerades as a one-line stop.
 const pages=style==='directory'?services.length:Math.ceil(services.length/3)
 let previous=-1
 function refresh(hour:number,time:number){
  const minute=Math.floor(hour*60),page=Math.floor(time/6)%pages
  const value=style==='directory'?page:minute*pages+page
  if(value===previous)return
  previous=value
  if(style==='directory')directory(g,name,services,page)
  else{
   const first=Math.floor(page*services.length/pages),end=Math.floor((page+1)*services.length/pages)
   departures(g,name,services.slice(first,end),minute,compact,page,pages)
  }
  material.map!.needsUpdate=true
 }
 return {g,material,refresh}
}

export function canopyLetters(){
 const {g,material}=surface(768,96)
 for(const [i,char] of Array.from('泉州公交').entries()){
  label(g,char,96+i*192,50,75,110,'#e4faff')
 }
 material.transparent=true;material.depthWrite=false
 return material
}

export function roofBadge(){
 const {g,material}=surface(512,72)
 block(g,0,0,512,72,0,'#192c42')
 busMark(g,45,36,.72,'#192c42')
 label(g,'QUANZHOU BUS',287,36,49,391)
 return material
}
