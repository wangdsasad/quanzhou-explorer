import {randomFor as random,oval,poly,line,tau as TAU,type Brush} from './food'
import {board,local,rect,shade} from './drawing'

function ball(c:Brush,x:number,y:number,r:number,pal:string[],stretch=1){
 c.save();c.translate(x,y);c.scale(r/20,r*stretch/20)
 poly(c,pal[0],-19,-5,-12,-16,2,-20,16,-12,20,1,15,14,3,20,-12,17,-20,6)
 poly(c,pal[1],-19,-5,-12,-16,2,-20,16,-12,18,1,9,11,-4,14,-15,8)
 poly(c,pal[2],-18,-6,-12,-16,2,-20,15,-12,6,-3,-5,2,-15,-1)
 poly(c,'#fffbe385',-13,-8,-8,-14,-2,-15,-5,-10,-12,-6);c.restore()
}
const amber=['#a54d16','#e99229','#ffc654'],donut=['#984116','#c97222','#fcae43'],rice=['#c3a58a','#f0dac2','#fff6e3']
function crumbs(c:Brush,rng:()=>number,w:number,h:number,n:number,kind=false){
 for(let i=0;i<n;i++){
  const a=rng()*TAU,k=Math.sqrt(rng())*.9
  oval(c,kind?'#fff1af':i%3?'#ffdf87bc':'#99411369',Math.cos(a)*w*k,Math.sin(a)*h*k,1+rng()*1.9,1+rng(),a)
 }
}
export function pork(c:Brush,x:number,y:number,a:number,k:number,seed:number){
 const rng=random(seed)
 local(c,x,y,a,k,()=>{
  oval(c,'#66230b52',1,8,27,13)
  poly(c,'#984218',-28,3,-22,-8,-9,-12,4,-10,14,-15,26,-10,30,1,23,11,6,13,-8,18,-23,13)
  poly(c,'#df7020',-28,0,-22,-10,-9,-12,5,-11,17,-17,27,-9,29,-2,19,7,6,8,-11,14,-24,9)
  poly(c,'#f79926',-26,-3,-21,-12,-10,-15,1,-10,15,-16,23,-13,27,-6,17,1,-3,5,-16,10)
  poly(c,'#ffc34b',-22,-5,-11,-14,1,-10,13,-14,21,-13,12,-6,4,-6,-7,2,-14,3)
  for(let j=0;j<11;j++){
   const x=-21+j*4,y=-8+rng()*14-x*.16,r=2+rng()*3.2
   ball(c,x,y,r,j%2?amber:donut,.8)
  }
  crumbs(c,rng,26,13,16)
 })
}
export function snackArt(c:Brush,id:number,x:number,y:number,w:number,season=-1){
 const rng=random(id+99)
 local(c,x,y,0,w/160,()=>{
  function disc(x:number,y:number,inside:string,z=1){
   local(c,x,y,-.32,z,()=>{
    oval(c,'#934214',0,8,43,29);oval(c,'#df771f',0,3,43,29)
    oval(c,'#ffbf54',0,-1,42,27);oval(c,inside,0,-2,35,22);crumbs(c,rng,39,24,20)
   })
  }
  function roll(x:number,y:number,cut:boolean){
   local(c,x,y,-.59,1,()=>{
    rect(c,'#8b3b12',-51,-15,102,42,15);rect(c,'#d36b16',-50,-19,101,42,15)
    rect(c,shade(c,-21,38,['#da7422','#ffd165','#f8a936','#b45719'],true),-49,-21,98,38,14)
    poly(c,'#ffe3998f',-39,-11,29,-16,38,-9,-15,-3)
    if(!cut)line(c,'#c36e1f9c',2,30,-17,2,4,-9,18)
    oval(c,'#ac5019',-38,2,14,20);oval(c,cut?'#f2bd72':'#e58a23',-39,1,11.4,16)
    if(cut){for(let j=0;j<11;j++)oval(c,j%2?'#86351c':'#c77834',-45+rng()*13,-9+rng()*21,2.3,2.6)}
    else line(c,'#b65719',3,-46,-8,-34,-1,-42,9)
    crumbs(c,rng,45,16,17)
   })
  }
  if(id===0){
   const bits=[[-34,-23,.24],[17,-27,-.26],[45,-6,.6],[-44,7,-.68],[-2,-3,.14],[-20,25,.37],[32,22,-.37]]
   bits.forEach((v,i)=>pork(c,v[0],v[1],v[2],1+i%2*.09,i+5))
  }else if(id===1){
   for(let j=0;j<3;j++)local(c,[-32,28,-9][j],[9,13,-17][j],[-.31,.16,-.14][j],1,()=>{
    rect(c,'#9d511f',-38,-19,77,45,6);rect(c,'#dc9439',-38,-24,77,44,6)
    rect(c,'#ffda8a',-38,-25,78,37,6);rect(c,'#ffe6ad',-35,-23,72,30,5);crumbs(c,rng,34,19,21)
   })
  }else if(id===2){
   for(let j=0;j<10;j++)local(c,0,0,j*.63,.82,()=>{
    const p=[-44,-6,-22,-31,6,-20,33,-31,54,-17]
    line(c,'#9c4613',14,...p);line(c,j%2?'#ef8c24':'#ffb735',11,...p);line(c,'#ffdc76',3,...p)
   })
  }else if(id===3||id===7){roll(-18,-13,id===3);roll(21,13,id===3)}
  else if(id===4||id===6){
   for(let j=0;j<3;j++)local(c,[0,-31,31][j],[-20,13,14][j],0,1,()=>{
    ball(c,0,0,31,id===4?['#292c1d','#4c4e2d','#7e713d']:amber,.94)
    crumbs(c,rng,31,28,37,id===6)
    if(id===4)for(let i=0;i<10;i++)line(c,'#1e3227',3,-21+rng()*37,-19+rng()*36,-18+rng()*37,-16+rng()*35)
   })
  }else if(id===5){disc(24,-11,'#ae7196');disc(-26,11,'#d695ba')}
  else if(id===8){
   for(let j=0;j<14;j++)ball(c,42*Math.cos(j*.45),26*Math.sin(j*.45),15,donut)
   disc(0,0,'#f2a032',1.18)
   for(let i=0;i<18;i++)local(c,rng()*76-38,rng()*41-19,rng()*2,1,()=>i%3?rect(c,'#408145',-3,-4,10,6,2):ball(c,0,-2,8,['#805e36','#bc9a61','#ffe3a1'],.69))
  }else{
   for(let i=0;i<3;i++){
    const x=35-i*35,y=-17+i*17
    disc(x,y,'#f4c987',.83)
    for(let k=0;k<7;k++)oval(c,k%2?'#dc7a32':'#ad5937',x-18+rng()*37,y-11+rng()*21,3.4,3.8)
   }
  }
  if(season>=0)for(let j=0;j<72;j++){
   const a=rng()*TAU,r=Math.sqrt(rng())
   oval(c,j%5?['#fff2ba','#ef6927','#c73826'][season]:'#ffe9a6',r*46*Math.cos(a),r*28*Math.sin(a),1+rng()*1.7,1.7)
  }
 })
}
export function paperBoat(c:Brush,x:number,y:number,w:number,full:boolean,id:number,season:number,progress:number){
 local(c,x,y,-.037,w/217,()=>{
  oval(c,'#49261045',1,31,90,17)
  poly(c,'#af7846',-104,-27,-68,-51,74,-46,105,-30,82,41,-78,44)
  poly(c,'#fff0ce',-103,-31,-67,-52,73,-48,105,-31,80,36,-78,40)
  poly(c,'#dcc095',-87,-23,-63,-43,73,-39,93,-24,73,26,-71,32)
  poly(c,'#fff8e2',-81,-10,-42,-49,81,-28,66,29,-75,14)
  if(full){
   c.save();c.filter=friedTint(progress)
   snackArt(c,id,0,-12,171,season);c.restore()
  }
  poly(c,'#d8ae7a',-104,-31,-77,3,-61,40,-78,39)
  poly(c,'#cd9558',105,-31,83,6,67,37,82,37)
  poly(c,'#ffe6b8',-87,5,88,2,81,39,-76,42)
  line(c,'#fff7d8',3,-86,5,87,2)
  for(let i=0;i<11;i++){const x=-70+i*14;poly(c,'#ae412c',x,15,x+7,15,x+4,23,x-3,23)}
  line(c,'#c25839',2,-75,29,78,26)
 })
}

export function friedTint(p:number){
 return 'brightness('+Math.max(.4,1.29-.38*p-2.75*Math.max(0,p-.9))+') saturate('+Math.min(1.2,.42+1.15*p)+')'
}
export function fillSnack(el:HTMLElement,n:number,season:number){
 snackArt(board(el,166,112),n,83,56,156,season)
}
