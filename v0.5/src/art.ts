import {streetArt} from './streetArt'
import frontUrl from './front.png'
import food from './fronts/food.webp'
import craft from './fronts/craft.webp'
import neighborhood from './fronts/neighborhood.webp'
import servicesUrl from './fronts/services.webp'
import homes from './fronts/homes.webp'
import {shops,services} from './shopPlan'
import {prepareStorefronts} from './storefront'
import {prepareArcades} from './junction/materials'
import {prepare as prepareStreetscape} from './streetscape/materials'
import * as T from 'three'
import {PI,random,soft,labels,glow,surface} from './geometry'
export function canvas(w:number,h=w){
 const a=document.createElement('canvas')
 a.width=w;a.height=h
 return a.getContext('2d')!
}
function tex(ctx:CanvasRenderingContext2D){
 const t=new T.CanvasTexture(ctx.canvas)
 t.colorSpace=T.SRGBColorSpace
 t.anisotropy=4
 return t
}
export {shops}
export const accents=[0x973e27,0x285d58,0xbe5230,0x31505d,0xa43b27,0x446b54,0x92412a,0xac6232]
export async function prepareArt(){
 const [images]=await Promise.all([Promise.all([food,craft,neighborhood,servicesUrl,homes,frontUrl].map(async url=>{
  const img=new Image();img.src=url;await img.decode();return img
 })),prepareArcades(),prepareStreetscape()])
 prepareStorefronts(images)
 const c=canvas(4096,4096),rng=random(22)
 function rect(x:number,y:number,w:number,h:number,col:string){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function start(id:number,w=512,h=128){
  c.setTransform(512/w,0,0,256/h,(id%8)*512,Math.floor(id/8)*256)
  c.beginPath();c.rect(0,0,w,h);c.save();c.clip()
 }
 function letters(s:string,x:number,y:number,size:number,col:string,font='KaiTi',gap=0){
  c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px '+font+',serif';c.fillStyle=col
  Array.from(s).forEach((a,i)=>c.fillText(a,x+(i-(s.length-1)/2)*(size+gap),y))
 }
 function border(x:number,y:number,w:number,h:number,col:string,line=2){
  c.strokeStyle=col;c.lineWidth=line;c.strokeRect(x,y,w,h)
 }
 const signs=[...shops,'大开元寺','大雄宝殿','甘露戒坛','西　街','中山中路','小西埕','泉州','西街邮局','開　元','花巷','茶','福','春','囍','古城漫游','西街见']
 signs.forEach((s,id)=>{
  start(id)
  if(id<32){
   // Ink on limewash, lacquered wood, enamel and painted metal shop boards.
   const palettes=[
    ['#812d22','#f4d99a'],['#f3e4c8','#822e20'],['#244940','#f2d69b'],['#224965','#fff2d2'],
    ['#54372a','#efca83'],['#dad4bd','#284c45'],['#36332e','#faefda'],['#b14729','#fff0c5']
   ]
   const style=[0,1,3,7,5,0,4,6,2,3,2,0,6,5,1,4,7,6,5,0,1,7,4,3,0,4,3,1,6,4,2,5][id]
   const [bg,fg]=palettes[style]
   rect(0,0,512,128,bg)
   for(let i=0;i<98;i++)rect(rng()*72-72,rng()*128,576,1,i%2?'#fff6ca0a':'#2a0d0a0c')
   const wood=[0,2,4].includes(style)
   if(wood){
    border(10,9,492,110,fg,2)
    if(style!==2)for(const x of [11,481])for(const y of [10,98])border(x,y,20,20,fg,2)
   }else if(style===1||style===3){
    for(const y of [9,116])rect(11,y,490,3,fg)
   }else if(style===5){
    for(const x of [26,486]){
     c.beginPath();c.arc(x,64,5,0,PI*2);c.fillStyle='#896447';c.fill()
    }
   }
   const font=wood||style===1?'KaiTi, STKaiti':style===5?'SimSun, serif':'Microsoft YaHei'
   const size=wood?78:style===6?65:72,gap=style===6?22:wood?9:12
   letters(s,257,70,size,'#20170e45',font,gap)
   letters(s,256,67,size,fg,font,gap)
   c.restore();return
  }
  const bg=id>=32&&id<=34?'#202f2d':id===35||id===36?'#245e68':'#'+accents[id%8].toString(16)
  rect(0,0,512,128,bg)
  for(let i=0;i<100;i++)rect(0,rng()*128,512,1,'#ffffff07')
  if(id%3!==1){border(9,8,494,112,'#e6b474',3);border(15,14,482,100,'#dab377',1)
  for(const x of [18,476])for(const y of [17,91])border(x,y,18,18,'#f7ca82',3)}
  letters(s,256,70,Math.min(id%3===0?76:68,350/s.length),id%2?'#f1e3c5':'#e6c88d',id%3===1?'Microsoft YaHei':'KaiTi',7)
  c.restore()
 })
 services.forEach(([name],i)=>{
  start(64+i)
  const base=['#31596c','#924433','#48605d','#f2e8d3','#602e2b','#376b84','#a1352b','#41674b'][i]
  rect(0,0,512,128,base)
  const ink=i===3?'#284655':'#fff4d4'
  if(i%2===0)border(10,10,492,108,ink,2)
  letters(name,256,67,72,ink,i===4?'KaiTi':'Microsoft YaHei',11)
  c.restore()
 })
 // Painted vertical hanging signs
 for(let i=0;i<32;i++){
  start(i<16?48+i:86+i-16,96,320)
  rect(0,0,96,320,i%3===0?'#df4724':i%3===1?'#ffe3a3':'#1b605a')
  border(6,7,84,306,'#f1b658',3)
  const s=shops[i]
  Array.from(s).forEach((a,j)=>letters(a,48,165+(j-(s.length-1)/2)*68,62,i%3===1?'#9e3322':'#fff2cd'))
  c.restore()
 }
 for(let id=0;id<8;id++){
  start(72+id,160,240)
  const arch=id<4
  c.beginPath()
  if(arch)c.arc(80,80,76,PI,2*PI)
  else {c.moveTo(4,4);c.lineTo(156,4)}
  c.lineTo(156,236);c.lineTo(4,236);c.closePath();c.clip()
  rect(0,0,160,240,'#d7c8b3')
  const g=c.createLinearGradient(0,0,0,240)
  g.addColorStop(0,['#203843','#275152','#38373c','#4a3a30'][id%4]);g.addColorStop(1,['#77928e','#668585','#756e64','#605651'][id%4])
  c.fillStyle=g;c.fillRect(13,13,134,215)
  const color=id%2?'#633c27':'#bdb7a7'
  for(const x of [13,46,78,112,143])rect(x,18,5,210,color)
  for(const y of [78,123,186,225])rect(10,y,140,5,color)
  if(arch){c.beginPath();c.arc(80,80,69,PI,PI*2);c.lineWidth=8;c.strokeStyle=color;c.stroke()}
  c.restore()
 }
 for(let id=0;id<4;id++){
  start(80+id,512,384)
  rect(0,0,512,384,'#af9784')
  for(let j=0;j<48;j++)for(let i=-1;i<23;i++){
   const q=rng()*16
   rect(i*24+(j%2)*12,j*8,23,7.25,'rgb('+(144+q+id*7)+','+(70+q+id*7)+','+(55+q+id*6)+')')
  }
  c.restore()
 }
 start(84,256,256)
 c.translate(128,128)
 c.fillStyle='#fffae5';c.beginPath();c.arc(0,0,126,0,2*PI);c.fill()
 for(let i=0;i<60;i++){
  rect(-1,-118,2,5,'#423433')
  if(i%5===0)rect(-3,-118,6,13,'#273138')
  c.rotate(PI/30)
 }
 for(let i=1;i<=12;i++){
  c.font='bold 30px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#202a33';c.fillText(['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][i],Math.sin(i*PI/6)*84,-Math.cos(i*PI/6)*84+2)
 }
 c.restore()
 start(85,512,240)
 rect(0,0,512,240,'#f9e8c6')
 letters('泉州',245,92,128,'#ab3728','KaiTi',25)
 letters('一生至少来一次',250,195,36,'#3a3735','KaiTi',9)
 c.restore()
 start(103)
 rect(0,0,512,128,'#ebebdd');rect(5,5,502,118,'#12626a')
 letters('西 街',258,48,64,'#f8f6e7','Microsoft YaHei',7)
 letters('XI  JIE',258,101,23,'#e7f1eb','Arial',3)
 for(const s of [-1,1]){
  letters(s===1?'东':'西',255+s*199,57,31,'#f6f1dd','Microsoft YaHei')
  letters(s===1?'E':'W',255+s*199,96,21,'#f6f1dd','Arial')
 }
 c.restore()
 streetArt(c)
 labels.map=tex(c)
 const a=canvas(128),gradient=a.createRadialGradient(64,64,0,64,64,64)
 gradient.addColorStop(0,'#291b21');gradient.addColorStop(.46,'#3217259e');gradient.addColorStop(1,'#35202d00')
 a.fillStyle=gradient;a.fillRect(0,0,128,128);soft.map=tex(a)
 const lamp=canvas(128),gl=lamp.createRadialGradient(64,64,0,64,64,64)
 gl.addColorStop(0,'#fff');gl.addColorStop(.45,'#fff7');gl.addColorStop(1,'#fff0')
 lamp.fillStyle=gl;lamp.fillRect(0,0,128,128);glow.map=tex(lamp)
}
export function paving(kind:number){
 const c=canvas(512),rng=random(893+kind)
 const base=[[159,151,144],[96,99,101],[155,150,146],[179,167,150],[157,152,138]][kind]
 c.fillStyle='rgb('+base.join(',')+')';c.fillRect(0,0,512,512)
 if(kind!==1){
  const w=kind===3?64:128,h=kind===3?64:64
  for(let i=0;i<512/h;i++)for(let j=-1;j<512/w;j++){
   const x=j*w+(i%2)*w/2,y=i*h
   c.fillStyle='rgba(72,50,46,.36)';c.fillRect(x,y,w,1.7);c.fillRect(x,y,1.8,h)
   c.fillStyle='rgba(255,249,230,.28)';c.fillRect(x+2,y+2,w-2,1)
   const off=rng()*16-8
   c.fillStyle='rgba('+base.map(n=>n+off).join(',')+',.92)';c.fillRect(x+2,y+3,w-2,h-3)
  }
 }
 const im=c.getImageData(0,0,512,512)
 for(let j=0;j<im.data.length;j+=4){
  const d=(rng()-.5)*(kind===1?53:26)
  for(let k=0;k<3;k++)im.data[j+k]+=d
 }
 c.putImageData(im,0,0)
 const t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping
 return surface(new T.MeshLambertMaterial({map:t,side:T.DoubleSide}))
}


