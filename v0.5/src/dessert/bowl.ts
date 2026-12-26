import {ICE,clamp,granular,morsel,randomFor,tau,widthOf} from './food'
import {capacity,type Dish} from './game'

const syrups=['#dba147','#ac6b37','#f2f1e9','#fffbec']
export type BowlState={ages:Map<number,number>,pumps:number,ice:number,iceAge:number,wave:number,stamp:number,flow:boolean}
export function spot(index:number,size:number){
 const angle=index*tau/capacity(size)-Math.PI*.75
 return [320+147*Math.cos(angle),171+78*Math.sin(angle)]
}
// The bowl is a separate canvas. Its contents always come from the current dish,
// including a partial order, a different drink or a half-filled bowl.
export function bowlPainter(canvas:HTMLCanvasElement){
 const ctx=canvas.getContext('2d')!
 canvas.width=384;canvas.height=282;ctx.scale(.6,.6)
 const pi=Math.PI
 function shade(x:number,y:number,u:number,v:number,stops:string[]){
  const g=ctx.createLinearGradient(x,y,u,v)
  stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c))
  return g
 }
 function oval(x:number,y:number,w:number,h:number,color:string|CanvasGradient){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*pi);ctx.fillStyle=color;ctx.fill()
 }
 function shell(delta:number,color:string|CanvasGradient){
  const l=30+delta*.42,r=640-l,y=175+delta
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(l,y)
  ctx.bezierCurveTo(l+20,355+delta*.17,168,430,320,430)
  ctx.bezierCurveTo(472,430,r-20,355+delta*.17,r,y)
  ctx.ellipse(320,y,320-l,152-delta*.11,0,0,pi)
  ctx.fill()
 }
 function drawFood(d:Dish,visual?:BowlState){
  const slots=capacity(d.size),t=visual?.wave??0
  for(let i=0;i<d.items.length;i++){
   const id=d.items[i],age=visual?.ages.get(id)??1
   if(age<0)continue
   const rng=randomFor(id),w=widthOf(id)*[3.12,2.86,2.67][d.size],count=Math.ceil(74500/(w*w)*4/slots)
   const bounce=Math.sin(clamp(age/.11)*Math.PI)*(id===14||id===8?23:10)
   const compress=id===11||id===5?bounce*.018:bounce*.007
   const [x,y]=spot(i,d.size)
   ctx.save()
   ctx.translate(x+Math.sin(t*10+i)*3*d.water,y+18-d.water*24+Math.cos(t*11+id)*4*d.water-bounce*.5)
   ctx.scale(1+compress,1-compress)
   const pile:{x:number,y:number,w:number,a:number,k:number}[]=[]
   for(let j=0;j<count;j++){
    const a=j*2.4+id,r=Math.sqrt(j/count)*[136,123,112][d.size]
    const size=w*(.9+rng()*.23)
    pile.push({x:r*Math.cos(a),y:r*Math.sin(a)*.51+(rng()-.5)*10,w:size,a:(rng()-.5)*(granular(id)||id===14?1.74:.8),k:j+id})
   }
   pile.sort((a,b)=>a.y-b.y)
   for(const p of pile){
    oval(p.x+1,p.y+p.w*.18,p.w*.5,p.w*.32,'#5022163c')
    morsel(ctx,id,p.x,p.y,p.w,p.a,p.k)
   }
   ctx.restore()
  }
 }
 let key=''
 function paint(d:Dish,served=false,visual?:BowlState){
  const pumps=visual?.pumps??d.pumps,ice=visual?.ice??d.ice
  const fresh=[d.size,served,d.items.join(','),d.base,pumps,Math.round(d.water*48),ice,visual?.stamp,visual?.flow].join('/')
  if(fresh===key)return
  key=fresh;ctx.clearRect(0,0,640,470)
  ctx.save();ctx.shadowColor='#432005aa';ctx.shadowBlur=31;oval(324,414,144,20,'#49281060');ctx.restore()
  oval(320,414,111,20,'#a48b74')
  const porcelain=shade(31,0,605,0,['#958575','#f2e8d7','#fffcee','#f3e9d7','#d4c0aa','#998772'])
  shell(0,porcelain)
  shell(14,'#306e68');shell(21,porcelain);shell(26,'#306e68');shell(30,porcelain)
  ctx.save();ctx.translate(320,378);ctx.scale(.84,.68)
  ctx.strokeStyle='#ac412d';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath()
  ctx.moveTo(-52,-20);ctx.bezierCurveTo(-32,0,32,0,52,-20)
  ctx.moveTo(-50,-10);ctx.bezierCurveTo(-26,12,26,12,50,-10)
  for(let x of [-30,-10,10,30]){ctx.moveTo(x,4);ctx.lineTo(x,20)}
  ctx.moveTo(-41,20);ctx.lineTo(41,20);ctx.stroke();ctx.restore()
  oval(320,175,290,153,shade(0,20,0,328,['#fffbef','#f4e8d8','#fffdf4']))
  oval(320,175,277,142,shade(0,38,0,310,['#957960','#c4b3a0','#e4d6bd','#fef7e7']))
  ctx.save()
  ctx.beginPath();ctx.ellipse(320,181,273,134,0,0,pi*2);ctx.clip()
  const fill=d.water,tint=syrups[Math.max(0,d.base)]
  if(fill||pumps){
   ctx.globalAlpha=.24+fill*.7;oval(320,223-36*fill,258+12*fill,107+22*fill,tint);ctx.globalAlpha=1
  }
  drawFood(d,visual)
  if(fill||pumps){
   ctx.globalAlpha=fill*(d.base===0?.18:.39)+pumps*.025;oval(320,190,270,133,tint);ctx.globalAlpha=1
   ctx.strokeStyle='#fffdec94';ctx.lineWidth=4
   ctx.beginPath();ctx.ellipse(320,183,268,127,0,.24,2.61);ctx.stroke()
  }
  for(let i=0;i<pumps;i++){
   ctx.globalAlpha=(1-fill)*.86
   const x=318+(i-1)*64
   ctx.lineCap='round';ctx.lineWidth=14;ctx.strokeStyle='#e7971b'
   ctx.beginPath();ctx.moveTo(x+36,96)
   ctx.bezierCurveTo(x-132,148,x+105,198,x-40,251);ctx.stroke()
   ctx.lineWidth=4;ctx.strokeStyle='#ffdb64';ctx.stroke()
   ctx.globalAlpha=1
  }
  for(let i=0;i<Math.max(0,ice)*3;i++){
   const a=i*2.4+.7,age=visual?.iceAge??1,phase=visual?.wave??0
   const x=320+(111+9*i)*Math.cos(a)+4*Math.sin(phase*8+i)
   const y=177+(65+3*i)*Math.sin(a)-14*Math.sin(Math.PI*clamp(age/.11))+5*Math.cos(phase*9+i)
   oval(x,y+11,39,20,'#4a5c704a');morsel(ctx,ICE,x,y,68,.4*Math.sin(a),i)
  }
  if(visual?.flow){
   for(let i=0;i<2;i++){
    const u=(visual.wave*2+i*.5)%1
    ctx.globalAlpha=(1-u)*.78;ctx.strokeStyle='#fff9e7';ctx.lineWidth=5
    ctx.beginPath();ctx.ellipse(320,184,20+121*u,9+54*u,0,0,tau);ctx.stroke()
   }
   ctx.globalAlpha=1
  }
  const shadow=ctx.createRadialGradient(320,186,60,320,195,283)
  shadow.addColorStop(.68,'#6b320000');shadow.addColorStop(1,'#64360850')
  oval(320,182,280,145,shadow);ctx.restore()
  if(served){
   ctx.save();ctx.translate(490,77);ctx.rotate(.73);ctx.shadowColor='#452d2044';ctx.shadowBlur=7
   ctx.fillStyle=shade(-19,0,19,0,['#cdbda6','#fffefa','#f7f5ec','#d3c1aa'])
   ctx.beginPath();ctx.roundRect(-17,-99,34,158,17);ctx.fill();ctx.restore()
  }
 }
 return {paint}
}
