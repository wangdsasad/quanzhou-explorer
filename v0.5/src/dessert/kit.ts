import {randomFor as random,oval,poly,line,clamp,tau as TAU,type Brush} from './food'
import {board,local,rect,shade,steel,metal} from './drawing'
import {friedTint,snackArt,pork} from './snack'
import type {Dish} from './game'
const pi=Math.PI
export function shaker(el:HTMLElement,i:number){
 const c=board(el,85,75),rand=random(i)
 oval(c,'#4128196e',43,67,33,6)
 rect(c,'#9e9381',16,16,54,49,9);rect(c,'#e5e2ce',18,14,50,49,9)
 rect(c,['#d0b37c','#d86a1f','#982f1f'][i],21,20,44,40,6)
 for(let n=0;n<46;n++)oval(c,n%3?['#fff3cc','#ffaf36','#d95b26'][i]:'#ffaa57',24+rand()*38,23+rand()*30,1+rand(),1.4)
 rect(c,'#fffbe086',23,23,4,30,2)
 steel(c,15,9,56,12,4);oval(c,'#f6f1e5',43,9,28,6)
 for(let j=-2;j<=2;j++)oval(c,'#5b5850',43+j*8,9+(j%2)*2,2.5,1.6)
}
function outerGlass(c:Brush,x:number,y:number,w:number,h:number){
 rect(c,'#fffdf051',x,y,w,h,10)
 rect(c,'#effbeec4',x+3,y+7,3,h-14,2)
 rect(c,'#ffffff69',x+w*.14,y+4,w*.075,h*.77,6)
 rect(c,'#ffffff90',x+w*.14,y+h*.84,w*.075,h*.1,5)
 rect(c,'#f4ffffa1',x+w-7,y+9,2.3,h-20,3)
}
export function tank(el:HTMLElement,id:number,level:number,open:boolean){
 const c=board(el,140,302)
 oval(c,'#41372e57',70,286,63,10)
 steel(c,15,221,110,62,12);oval(c,'#a69d8c',70,279,55,10)
 const bands=['#af5d32','#248671','#577e9d'],pal=[
  ['#945328','#d38852','#e5aa6f','#cb8348','#a86637'],
  ['#c8aa74','#f9e6b5','#fff3d4','#efdaaa','#c5ad81'],
  ['#afc3c6','#f1f3ec','#fffdf8','#dae8e8','#a7c1c8']
 ][id]
 rect(c,'#5f776c',9,41,122,184,16)
 rect(c,shade(c,12,116,['#84ab9c','#cbe3d3','#aecfc1','#89aa9d']),12,40,116,181,15)
 oval(c,'#b9ddd1',70,52,59,11)
 const top=207-level*165
 rect(c,shade(c,15,110,pal),14,top,112,216-top,8)
 oval(c,pal[2],70,top,56,12)
 oval(c,id===0?'#ecb678':id===1?'#fff4cf':'#f7ffff',70,top-2,52,9)
 oval(c,'#ffffff60',61,top-5,32,3.3)
 const rng=random(99+id)
 for(let i=0;i<26;i++){
  const x=21+rng()*96,y=top+13+rng()*(186-top),r=.9+rng()*2
  oval(c,'#ffffff55',x,y,r,r*.87)
 }
 outerGlass(c,11,40,118,181)
 for(let i=0;i<10;i++)line(c,'#54675bb0',1.35,i%3===0?102:107,68+i*14,116,68+i*14)
 for(let i=0;i<10;i++)line(c,'#fbfcf0c9',1,i%3===0?102:107,69+i*14,116,69+i*14)
 oval(c,'#f4e7ce',70,208,61,9);steel(c,8,208,124,26,7)
 oval(c,'#8b8173',70,232,61,7);oval(c,'#ccc6b7',70,228,62,9);rect(c,shade(c,8,124,metal),8,212,124,16)
 rect(c,bands[id],9,211,122,6,2)
 oval(c,'#6b6358',70,48,62,12);steel(c,7,28,126,18,6)
 oval(c,'#f2efdf',70,29,63,14);oval(c,'#b7b3a9',70,27,56,12)
 oval(c,'#e2ded2',70,24,49,10);oval(c,'#837c70',70,23,22,5);rect(c,'#353636',61,9,18,13,4)
 rect(c,'#302f2b',53,4,34,11,5);oval(c,'#62635b',70,5,16,3.5)
 oval(c,'#5b5249',70,232,18,19);oval(c,'#383c37',70,230,15,15)
 rect(c,'#343832',62,232,16,41,4);rect(c,'#6d7266',64,239,4,30,2)
 steel(c,58,250,24,13,2);oval(c,'#161e1d',70,272,8,2.3)
 rect(c,'#292f2c',54,231,32,17,5);rect(c,'#545951',58,234,21,6,2)
 const py=open?230:200
 line(c,'#24302d',7,65,234,56,py,84,py,75,234)
 line(c,'#6d776c',2,62,py+2,79,py+2)
 rect(c,bands[id],53,py-6,34,9,4);line(c,'#ffffff73',1.5,58,py-4,79,py-4)
}
export function honey(el:HTMLElement,p=0){
 const c=board(el,108,205)
 oval(c,'#4b372f55',50,194,45,8)
 rect(c,'#72583d',10,74,81,119,20);rect(c,'#fff1ca',12,72,77,119,19)
 rect(c,shade(c,16,69,['#a45311','#ffb31b','#f49b14','#ce6410','#a9430a']),16,87,69,99,13)
 oval(c,'#ffc348',50,88,34,9);rect(c,'#ffe49399',45,50,11,124,5)
 rect(c,'#fff0b894',22,88,7,85,4);rect(c,'#fff6dca1',28,79,15,5,3)
 rect(c,'#b9ae99',43,18+p*16,15,41,4);rect(c,'#fffcea',46,16+p*16,7,42,4)
 steel(c,28,50,45,26,7);oval(c,'#fffbea',50,51,22,5)
 rect(c,'#998977',28,6+p*16,70,16,6);rect(c,'#ece2ca',86,10+p*16,12,20,3);rect(c,'#fffcf0',26,5+p*16,71,13,7)
 oval(c,'#947444',92,30+p*16,6,2);oval(c,'#ffa200',92,33+p*16,3,4)
}
export function tap(el:HTMLElement){
 const c=board(el,110,205)
 oval(c,'#41433152',70,194,34,8)
 steel(c,47,159,47,36,8);oval(c,'#dbd6c6',70,160,23,6)
 for(const [i,col] of ['#696861','#bab6ac','#fdfbf1','#cdc9bd'].entries()){
  c.beginPath();c.moveTo(71-i,164);c.lineTo(71-i,58);c.bezierCurveTo(71-i,1,18-i,4,18-i,77)
  c.lineWidth=[24,19,9,3][i];c.strokeStyle=col;c.lineCap='round';c.stroke()
 }
 steel(c,4,67,28,24,4);oval(c,'#373d3a',18,91,14,4)
 rect(c,'#177567',5,73,26,6,2)
 oval(c,'#b9edf9',18,99,3.3,5);oval(c,'#fff',17,98,1.2,2)
}
export function cube(c:Brush,x:number,y:number,r:number,a:number,ice=false){
 local(c,x,y,a,r/18,()=>{
  poly(c,ice?'#799fac':'#d26909',-18,-9,5,-18,19,-10,17,10,-1,18,-17,10)
  poly(c,ice?'#a8dbe9':'#f09406',-18,-9,-1,-1,-1,18,-17,10)
  poly(c,ice?'#d3f2fb':'#ffb829',-1,-1,19,-10,17,10,-1,18)
  poly(c,ice?'#e7faff':'#ffd45a',-18,-9,5,-18,19,-10,-1,-1)
  line(c,ice?'#ffffff':'#ffefae',2,-15,-9,-2,-2,14,-8)
 })
}
export function well(el:HTMLElement,noScoop=false){
 const c=board(el,208,144),rng=random(124)
 steel(c,6,26,196,109,15);rect(c,'#71665a',2,11,204,99,15)
 rect(c,'#e8e5da',2,8,204,99,15);rect(c,'#597784',10,15,188,84,9)
 c.save();c.beginPath();c.roundRect(10,15,188,84,9);c.clip()
 for(let j=0;j<5;j++)for(let i=0;i<9;i++)cube(c,14+i*22+rng()*11,20+j*20+rng()*8,13+rng()*5,rng()*1.8-1,true)
 c.restore()
 if(!noScoop)local(c,110,69,-.7,.94,()=>scoop(c))
}
export function scoop(c:Brush){
 line(c,'#6e7776',13,26,0,98,0);line(c,'#f4efe1',8,26,-2,97,-2)
 line(c,'#065369',18,58,0,103,0);line(c,'#2086a0',10,57,-3,103,-3)
 oval(c,'#173b40',101,-1,4,4)
 poly(c,'#657377',-43,-15,10,-27,42,-18,44,17,-40,29)
 poly(c,'#eef4f0',-43,-21,17,-30,42,-18,39,11,-42,23)
 poly(c,'#8d9c9c',-41,-18,16,-25,33,-15,33,8,-39,19)
 cube(c,-25,-6,15,.2,true);cube(c,5,-12,14,-.21,true);cube(c,-8,6,14,.6,true)
}

// A single cached layer is color-graded as the snack fries.
const basketFood=document.createElement('canvas')
let cachedFood=-1
function foodLayer(n:number){
 if(n===cachedFood)return
 const c=board(basketFood,375,219)
 if(n===0){
  const a=[[90,62,-.35],[161,59,.3],[235,62,-.38],[292,81,.79],[95,118,.35],[173,115,-.33],[248,120,.29],[128,87,-.5],[205,88,.3]]
  a.forEach((v,i)=>pork(c,v[0],v[1],v[2],1.09+(i%3)*.05,i+12))
 }else{snackArt(c,n,134,91,166);snackArt(c,n,243,97,151)}
 cachedFood=n
}
export function oilPaint(wok:HTMLCanvasElement,t:number,d:Dish,dropAt:number,liftAt:number,shakeStart:number,reduced:boolean){
 const c=board(wok,375,219)
 const cooking=d.frying&&dropAt<0,bubbling=cooking&&!reduced
 const theta=reduced?0:t/1000
 const hot=d.heat
 const k=clamp((t-shakeStart)/400)
 const shake=Math.sin(k*pi*4)*Math.sin(pi*k)
 const rise=liftAt>=0?clamp((t-liftAt)/730):0
 const lift=Math.sin(rise*pi)
 steel(c,5,15,365,198,17)
 rect(c,'#68625d',1,6,373,183,22);rect(c,shade(c,2,370,metal),2,2,371,182,21)
 rect(c,'#fff7e5',11,11,354,165,17)
 rect(c,'#6a5645',13,14,350,160,15)
 rect(c,'#964b13',18,22,340,146,14)
 rect(c,shade(c,22,146,['#a04b11','#e88711','#f3af27','#d68213'],true),19,23,338,144,13)
 const rng=random(22)
 c.save();c.beginPath();c.roundRect(21,25,334,140,13);c.clip()
 for(let i=0;i<84;i++){
  const x=rng()*338+19,y=rng()*136+27,w=4+rng()*24
  oval(c,'#ffd25b66',x,y,w,1+rng()*3)
 }
 c.restore()
 c.save();c.translate(4*shake,-26*lift+shake*5);c.translate(186,99);c.rotate(.06*lift);c.translate(-186,-99)
 rect(c,'#82521955',38,28,298,132,15)
 for(let x=45;x<332;x+=12)line(c,'#ffe3a290',1.8,x,28,x,157)
 for(let y=34;y<155;y+=10)line(c,'#fff0baa8',1.45,37,y,337,y)
 for(let j=0;j<3;j++){
  c.beginPath();c.roundRect(36,25-j,303,135,13);c.lineWidth=[10,6,2][j];c.strokeStyle=['#776047','#d5c5a1','#fff3d4'][j];c.stroke()
 }
 line(c,'#5c5851',8,164,160,168,187,207,187,210,160)
 line(c,'#fff2d2',2,165,160,169,185,205,185,209,160)
 rect(c,'#252822',161,175,52,43,9);rect(c,shade(c,163,48,['#1c2824','#4e6255','#303a33','#151f1c']),163,174,48,38,8)
 for(let j=0;j<3;j++)line(c,'#89938488',2,174,184+j*7,200,184+j*7)
 if(cooking||rise>0&&rise<.66){
  c.save()
  c.filter=friedTint(d.doneness)
  const bob=bubbling?Math.sin(theta*3.6)*1.5:0
  foodLayer(d.snack);c.drawImage(basketFood,0,bob,375,219)
  c.restore()
 }
 c.restore()
 if(cooking){
  for(let i=0;i<65+hot*22;i++){
   const q=(theta*(.87+.32*hot)+rng()*7)%1,rad=(1.2+4*q)*(.6+rng()*.72)
   const x=46+rng()*279+Math.cos(9*q)*2,y=40+rng()*113-10*q
   c.globalAlpha=.18+.72*Math.sin(q*pi)
   oval(c,'#ffda6b70',x,y,rad,rad*.8)
   c.beginPath();c.ellipse(x,y,rad,rad*.8,0,0,TAU);c.lineWidth=1.55;c.strokeStyle='#fff4b6';c.stroke()
   oval(c,'#fffef2',x-rad*.27,y-rad*.36,1.2,1)
  }
  c.globalAlpha=1
  for(let i=0;i<5;i++){
   const u=(theta*.68+i*.43)%1,x=80+i*55+6*Math.cos(u*7+i)
   c.globalAlpha=Math.sin(u*pi)*.27
   c.strokeStyle=d.doneness>.9?'#44372e':'#fffbe2';c.lineWidth=5+i%3
   c.beginPath();c.moveTo(x,70-u*37);c.bezierCurveTo(x-23,56-u*36,x+22,39-u*32,x,24-u*35);c.stroke()
  }
  c.globalAlpha=1
 }
 if(rise>0)for(let i=0;i<10;i++){
  const u=clamp((rise-.05-i*.026)/.59)
  if(u>0&&u<1)oval(c,'#ffdf78',64+i*27,140-13*lift+32*u*u,2.6,4.8)
 }
 for(const x of [26,351])for(const y of [13,174]){oval(c,'#756e63',x,y,3.4,3.4);line(c,'#eee8d5',1,x-2,y-1,x+2,y+1)}
 for(let i=0;i<7;i++)rect(c,'#635f55',267+i*10,195,4,11,2)
}
