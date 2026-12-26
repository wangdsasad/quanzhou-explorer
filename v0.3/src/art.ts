import {streetArt} from './streetArt'
import frontUrl from './front.png'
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
export const shops=['西街茶铺','古早味','面线糊','润饼菜','刺桐花事','泉州好礼','元妙书局','老巷咖啡','四果汤','土笋冻','闽南茶庄','春生药房','海丝绸缎','阿嬷的店','花生汤','红砖小馆','钟楼肉粽','小城故事','山海陶坊','桐花客栈','簪花围','炸醋肉','沙茶面','芋头饼','手作花灯','清源茶室','巷口冰室','小西埕','南音阁','承天香铺','水丸汤','旧时光']
export const accents=[0x973e27,0x285d58,0xbe5230,0x31505d,0xa43b27,0x446b54,0x92412a,0xac6232]
export async function prepareArt(){
 const img=new Image();img.src=frontUrl;await img.decode()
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
  const bg=id>=32&&id<=34?'#202f2d':id===35||id===36?'#245e68':'#'+accents[id%8].toString(16)
  rect(0,0,512,128,bg)
  for(let i=0;i<100;i++)rect(0,rng()*128,512,1,'#ffffff07')
  if(id%3!==1){border(9,8,494,112,'#e6b474',3);border(15,14,482,100,'#dab377',1)
  for(const x of [18,476])for(const y of [17,91])border(x,y,18,18,'#f7ca82',3)}
  letters(s,256,70,Math.min(id%3===0?76:68,350/s.length),id%2?'#f1e3c5':'#e6c88d',id%3===1?'Microsoft YaHei':'KaiTi',7)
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
  start(64+id,256,256)
  rect(0,0,256,256,'#392a28')
  const wood=['#84432b','#773723','#723323','#51352a','#824722','#426263','#7d452e','#a04724'][id]
  // Display windows, shelves of tea tins, ceiling lamps, carved doors
  for(let j=0;j<4;j++){
   const left=j*64
   rect(left+2,2,60,254,wood)
   rect(left+6,7,52,239,'#442620')
   for(let i=0;i<4;i++)rect(left+8+i*12,9,9,26,'#ffc577')
   const g=c.createLinearGradient(0,43,0,202)
   g.addColorStop(0,['#e49b50','#409992','#696269','#86533a','#c79067','#26383d','#7d311e','#b59861'][id]);g.addColorStop(1,'#48271f')
   c.fillStyle=g;c.fillRect(left+7,44,50,159)
   if(j===0||j===3){
    for(let k=0;k<3;k++){
     for(let t=0;t<5;t++){
      let x=left+9+9*t,y=104+36*k,h=12+rng()*13
      rect(x,y-h,7,h,['#cb672d','#e9b159','#823720','#f9d798','#525d41'][Math.floor(rng()*5)])
      rect(x,y-h/1.5,7,6,'#ffe0a4')
     }
     rect(left+6,104+k*36,52,5,'#583929')
    }
   }else{
    rect(left+10,57,44,8,'#ffe5a6')
    rect(left+10,142,44,3,wood);rect(left+31,42,3,162,wood)
    rect(left+(j===1?50:4),131,4,20,'#ffdf98')
   }
   rect(left+8,210,48,36,wood);border(left+11,213,42,30,'#c8874a')
  }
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
 for(let i=0;i<8;i++){
  start(64+i,512,256)
  c.drawImage(img,(i%2)*img.width/2,Math.floor(i/2)*img.height/4,img.width/2,img.height/4,0,0,512,256);c.restore()
 }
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


