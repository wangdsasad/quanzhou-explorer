import {spot} from './bowl'
import {clamp,type Brush,granular,line,mix,morsel,oval,panel,poly,tau,widthOf} from './food'
import type {Dish} from './game'

function handle(c:Brush){
 line(c,'#64645d',12,0,0,43,2,118,2);line(c,'#e8e4d9',9,0,-2,41,0,115,0)
 line(c,'#155447',18,65,1,119,1);line(c,'#3a937b',10,66,-3,119,-3)
 oval(c,'#283737',118,0,4,4)
}
function scoop(c:Brush){
 oval(c,'#686d6a',0,6,47,24);oval(c,'#f9f4de',0,0,48,24)
 oval(c,'#b3b9b3',0,0,43,20);oval(c,'#838e8a',3,3,37,15)
}
const ease=(x:number)=>{x=clamp(x);return x*x*(3-2*x)}
const pulse=(p:number)=>Math.sin(Math.PI*clamp(p))
export function actionArt(root:HTMLElement){
 const get=(sel:string)=>root.querySelector<HTMLElement>(sel)!
 const canvas=get('#kitchenFX') as HTMLCanvasElement,c=canvas.getContext('2d')!
 const box=(sel:string)=>get(sel).getBoundingClientRect()
 const at=(r:DOMRect,x=.5,y=.5)=>({x:r.left+r.width*x,y:r.top+r.height*y})
 const button=(id:string,n:number)=>box('[data-do="'+id+'"][data-val="'+n+'"]')
 let scale=1,bowl:DOMRect,dirty=false
 function clear(){
  if(dirty){c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height)}
  dirty=false
 }
 function begin(){
  clear()
  const w=root.clientWidth,h=root.clientHeight,k=Math.min(devicePixelRatio,1.5,1920/Math.max(w,h))
  if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){
   canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
  }
  c.setTransform(k,0,0,k,0,0);dirty=true
  scale=Math.max(.4,Math.min(w/1180,h/760,1.5))
  bowl=box('#soupBowl')
 }
 function local(x:number,y:number,k:number,rotation:number){
  c.save();c.translate(x,y);c.scale(k,k);c.rotate(rotation)
 }
 function hand(){
  panel(c,'#145848',0,-20,37,41,8)
  panel(c,'#398673',0,-20,37,15,6)
  panel(c,'#fff1cb',9,-20,6,40,2)
  panel(c,'#b96b47',-36,-19,41,40,11)
  panel(c,'#eda971',-33,-23,43,39,10)
  for(let i=0;i<4;i++){
   const x=-37+9*i,y=2+Math.abs(i-1)*2
   panel(c,'#bc6e49',x,y,11,20,5);panel(c,'#f2b87f',x,y-2,10,19,4)
  }
  line(c,'#ffca90',15,-33,-14,-41,-3,-33,2)
 }
 function scoopFood(d:Dish,id:number,p:number){
  const from=button('item',id),s=at(from,.5,.42)
  const [bx,by]=spot(d.items.indexOf(id),d.size),target=at(bowl,bx/640,by/470)
  const k=Math.min(scale,bowl.width/200),dir=target.x>=s.x?1:-1
  const travel=ease((p-.14)/.51),tilt=ease((p-.58)/.22),out=ease((p-.8)/.2)
  const lift=(82*travel+62*pulse(travel)-13*pulse(p/.18)+28*out)*k
  const x=mix(s.x,target.x,travel)-dir*(24*travel+out*54)*k,y=mix(s.y,target.y,travel)-lift
  const loaded=ease((p-.045)/.115),count=id===21?1:granular(id)?12:id===4?3:5
  const size=(Math.min(52,widthOf(id)*.88))*k
  const angle=dir*(-.18+.16*pulse(travel)+.86*tilt)
  const alpha=ease(p/.07)*(1-out)
  c.save();c.globalAlpha=alpha
  oval(c,'#35251e3d',x,y+lift+16*k,42*k,12*k)
  local(x,y,k,angle)
  c.scale(-dir,1);handle(c)
  c.save();c.translate(110,-2);hand();c.restore()
  c.scale(1,1-.39*tilt);scoop(c)
  c.restore();c.restore()
  for(let j=0;j<count;j++){
   const a=j*2.4,r=Math.sqrt(j/count),t=clamp((p-.608-.081*j/count)/.168)
   if(t===1||!loaded)continue
   const fall=t*t,dx=Math.cos(a)*r,dy=Math.sin(a)*r
   const xx=mix(x+dx*27*k,target.x+dx*39*k,t),yy=mix(y+(dy*12-9)*k,target.y+dy*25*k,fall)
   morsel(c,id,xx,yy,size*loaded,a*.23+dir*t*(id===4?.68:1.6),j+id)
  }
  if(p>.8)splash(target.x,target.y,(p-.8)*5,k,'#fff1bc')
 }
 function splash(x:number,y:number,p:number,k:number,color:string){
  if(p<0||p>=1)return
  c.save();c.globalAlpha=(1-p)*.95
  for(let j=0;j<7;j++){
   const a=j*2.4
   oval(c,color,x+Math.cos(a)*p*57*k,y+(Math.sin(a)*15*p-31*pulse(p))*k,(2+j%3)*k,4*k,a)
  }
  c.restore()
 }
 function remove(id:number,slot:number,size:number,p:number){
  const [u,v]=spot(slot,size),a=at(bowl,u/640,v/470),k=Math.min(scale,bowl.width/200)
  const dir=bowl.x>root.clientWidth*.5?1:-1
  const x=a.x+dir*139*k*p*p,y=a.y-k*(86*pulse(p)+p*64)
  local(x,y,k,dir*.17)
  c.globalAlpha=1-ease((p-.56)/.44)
  c.scale(-dir,1);handle(c);scoop(c)
  for(let j=0;j<5;j++)morsel(c,id,Math.cos(j*2.4)*21,Math.sin(j*2.4)*12-8,Math.min(35,widthOf(id)),j*.21,id+j)
  c.restore()
 }
 return {clear,begin,scoopFood,remove}
}
