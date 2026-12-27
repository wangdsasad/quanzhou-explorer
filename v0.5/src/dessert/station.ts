import {advance,bases,bowlPrices,cookState,fryProgress,frySeconds,goldenStart,goldenEnd,heatRate,ice,ingredients,
 prices,resetDrink,sizes,snacks,spices,startSnack,sugar,type Dish,type Order} from './game'
import {bowlPainter,type BowlState} from './bowl'
import {clamp,oval,mix,line,type Brush} from './food'
import {board,local} from './drawing'
import {snackArt,paperBoat} from './snack'
import {oilPaint,shaker,tank,honey,tap,well,scoop,cube} from './kit'
import type {CueSound} from '../activities/feedback'
import {cast} from '../costumes'

type Item=0|1
type Point={x:number,y:number}
type Drag={id:number,k:Item,el:HTMLButtonElement,pt:Point,origin:Point,moved:boolean}
type Flight={k:Item,origin:Point,target:HTMLElement,start:number}
const ease=(t:number)=>{t=clamp(t);return t*t*(3-2*t)}
const pi=Math.PI
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const oneOf=(list:HTMLElement[],n:number)=>list.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))

// All station times are relative to the game's pausable clock, including the
// contact times for dropping food into the oil and moving a bowl under a tap.
export function cookStation(root:HTMLElement,sound:(s:CueSound)=>void,message:(s:string)=>void){
 const get=<T extends HTMLElement=HTMLElement>(sel:string)=>root.querySelector<T>(sel)!
 const byId=(id:string)=>get<HTMLButtonElement>('#qs-'+id)
 const group=(sel:string)=>Array.from(root.querySelectorAll<HTMLButtonElement>('.qs-'+sel+' button'))
 const txt=(id:string,s:string)=>{const el=get('#qs-'+id);if(el.textContent!==s)el.textContent=s}
 const stall=get('.qs-stall'),cold=get('.qs-cold'),wok=get<HTMLCanvasElement>('#qs-oil'),fx=get<HTMLCanvasElement>('#qs-fx')
 const tray=get('.qs-tray'),bowl=byId('bowl'),boat=byId('boat'),slots=group('tray')
 const rack=group('rack'),spiceJars=group('spices'),urns=group('dispensers'),ices=group('icekeys'),heats=group('heatbuttons').slice(0,3)
 const lamps=root.querySelectorAll<HTMLElement>('.qs-heatlights i')
 const honeyJar=byId('honey'),faucet=byId('water'),bin=byId('icebin')
 const bowlCanvas=bowl.querySelector('canvas')!,painter=bowlPainter(bowlCanvas)
 const visual:BowlState={ages:new Map(),pumps:0,ice:-1,iceAge:1,wave:0,stamp:0,flow:false}
 let d:Dish,t=0,lastOil=-1,noiseAt=0,shakeStart=-2000
 let liftAt=-1,drinkAt=-1,iceAt=-1,pumpAt=-1,spiceAt=-1,dropAt=-1
 let flowAt=0,oilAt=0,iceBefore=-1,lastPump=0
 let drag:Drag|null=null,suppressed:HTMLElement|null=null,suppressUntil=0,painted=false
 const flights:Flight[]=[]
 function reset(){
  cancelDrag()
  for(const a of flights)a.target.style.opacity=''
  flights.length=0;suppressed=null
  liftAt=drinkAt=iceAt=pumpAt=spiceAt=dropAt=lastOil=-1
  t=flowAt=noiseAt=oilAt=lastPump=0;iceBefore=-1;shakeStart=-2000
  cold.classList.remove('qs-refill');bowl.style.left='50%';honey(honeyJar);well(bin)
  if(painted)board(fx,1,1)
  painted=false
 }
 function enter(dish:Dish,order:Order,n:number,wallet:number){
  d=dish
  txt('no',String(n).padStart(2,'0')+' 号');txt('name',cast[order.guest].name)
  txt('request',sizes[order.size]+' · '+(order.base===0?sugar[order.pumps]:'')+bases[order.base]+' · '+ice[order.ice])
  get('#qs-items').replaceChildren(...order.items.map(i=>{
   const span=document.createElement('span');span.textContent=ingredients[i];return span
  }))
  txt('side',snacks[order.snack]+' 1 份');txt('flavor',spices[order.spice])
  txt('wallet',String(wallet));txt('price',String(bowlPrices[order.size]+prices[order.snack]))
  bowl.style.setProperty('--portion',String([.9,.95,1][d.size]))
  refresh()
 }
 function heatView(){
  const p=fryProgress(d),ready=d.snack>=0&&!d.frying&&liftAt<0
  const band=cookState(d.doneness),gold=band==='金黄'
  const seconds=(target:number)=>Math.max(0,Math.ceil((target-d.doneness)*frySeconds/heatRate[d.heat]))
  const word=d.snack<0?'待下锅':dropAt>=0?'下锅中':liftAt>=0?'沥油中':!d.frying?band:
   d.doneness<goldenStart?'还需 '+seconds(goldenStart)+' 秒':gold?'金黄 '+seconds(goldenEnd)+'秒':band
  const meter=get('.qs-progress')
  meter.style.setProperty('--pct',p+'%')
  const shown=d.doneness>goldenEnd?Math.ceil(p):Math.floor(p)
  meter.setAttribute('aria-valuenow',String(shown))
  txt('percent',shown+'%');txt('heatstate',word)
  get('#qs-heatstate').style.color=gold?'#aaf6bc':d.doneness>goldenEnd?'#ffad91':'#ffdf98'
  txt('lift',d.snack<0?'下锅':ready?(d.doneness<goldenStart?'回锅':'重炸'):liftAt>=0?'沥油':'起锅')
  byId('lift').classList.toggle('qs-gold',gold&&d.frying)
  byId('lift').disabled=liftAt>=0||d.plate[0]||dropAt>=0
 }
 function paintBowl(){
  visual.flow=d.pouring&&t>=flowAt;visual.wave=reduced.matches?0:t/1000
  visual.ice=iceAt>=0?iceBefore:d.ice
  visual.pumps=pumpAt>=0?lastPump:d.pumps
  visual.stamp++
  painter.paint(d,false,visual)
 }
 function drawFood(c:Brush,k:Item,pt:Point,w:number){
  if(k===0)paperBoat(c,pt.x,pt.y,w,d.snack>=0&&!d.frying&&liftAt<0,d.snack,d.spice,d.doneness)
  else c.drawImage(bowlCanvas,pt.x-w*.5,pt.y-w*.367,w,w*.734)
 }
 function refresh(){
  lastOil=-1
  cold.classList.toggle('qs-refill',d.base===0&&(pumpAt>=0||d.pouring))
  oneOf(rack,d.snack);oneOf(spiceJars,d.spice);oneOf(urns,d.base-1);oneOf(ices,d.ice);oneOf(heats,d.heat)
  lamps.forEach((el,i)=>el.classList.toggle('qs-on',i<=d.heat))
  heatView()
  urns.forEach((el,i)=>tank(el,i,[.82,.74,.68][i]-(i+1===d.base?.07*d.water:0),i+1===d.base&&d.pouring))
  txt('pumphint',d.pumps?'已压 '+d.pumps+' 泵 · '+sugar[d.pumps]:'1 少糖 · 2 半糖 · 3 全糖')
  txt('drinkinfo',d.plate[1]?'四果汤已装盘':d.pouring?'正在接取'+bases[d.base]:d.base===0&&d.water<1?'点水龙头补水':
   (d.base<0?'选择汤底':bases[d.base])+' · '+(d.ice<0?'选冰量':ice[d.ice]))
  bowl.hidden=d.plate[1];boat.hidden=d.plate[0]
  bowl.setAttribute('aria-label',ready(1)?'四果汤，拖动或点一下装盘':'四果汤，点饮料桶接取汤底')
  boat.disabled=!ready(0)
  txt('draintext',d.plate[0]?'已装盘':liftAt>=0?'沥油中':d.snack<0||d.frying?'沥油区':d.doneness<goldenStart?'未熟，点回锅':spices[d.spice]+snacks[d.snack])
  paintBowl()
  drawFood(board(boat,260,152),0,{x:130,y:84},232)
  slots.forEach((el,i)=>{
   const canvas=el.querySelector('canvas')!
   canvas.hidden=!d.plate[i];el.querySelector('span')!.hidden=d.plate[i]
   if(d.plate[i])drawFood(board(canvas,260,160),i as Item,{x:130,y:82},i?221:238)
   el.setAttribute('aria-label',(d.plate[i]?'取回':'放入')+(i?'四果汤':'炸物'))
  })
  const count=d.plate.filter(Boolean).length
  get('#qs-tip span').textContent=count?'已装盘 '+count+' / 2':'拖到餐盘'
  byId('serve').setAttribute('aria-disabled',String(count<2))
  byId('remix').disabled=d.plate[1]
  oilPaint(wok,t,d,dropAt,liftAt,shakeStart,reduced.matches)
 }
 function ready(k:Item){
  if(k===0)return d.snack>=0&&!d.frying&&d.doneness>=goldenStart&&liftAt<0
  return d.ice>=0&&d.water===1&&!d.pouring&&iceAt<0
 }
 function locked(k:Item){
  if(!d.plate[k])return false
  message('先点餐盘里的'+(k?'四果汤':'炸物')+'取回');return true
 }
 function fry(n:number){
  if(locked(0)||liftAt>=0)return
  startSnack(d,n);spiceAt=-1;shakeStart=-2000
  dropAt=reduced.matches?-1:t
  oilAt=t+(reduced.matches?0:490)
 }
 function lift(){
  if(liftAt>=0||dropAt>=0)return
  d.frying=false;liftAt=t;sound('ceramic')
  if(d.doneness<goldenStart)message('还没炸熟，点「回锅」继续，保留当前火候')
  if(reduced.matches)land()
 }
 function land(){liftAt=-1;spiceAt=reduced.matches?-1:t;sound('sprinkle')}
 function pour(n:number){
  if(locked(1))return
  if(!n&&!d.pumps){message('先按蜂蜜泵，再补水');return}
  if(n){d.pumps=lastPump=0;pumpAt=-1;honey(honeyJar)}
  d.base=n;d.water=0;d.pouring=true
  bowl.style.left=[50,21,50,79][n]+'%'
  drinkAt=t;flowAt=reduced.matches?t:Math.max(t+310,pumpAt>=0?pumpAt+685:0)
 }
 function iceChoice(n:number){
  if(locked(1))return
  if(iceAt<0)iceBefore=d.ice
  d.ice=n;iceAt=n>0&&!reduced.matches?t:-1;well(bin,iceAt>=0)
 }
 function act(action:string,n:number,el:HTMLElement){
  if(suppressed===el&&t<suppressUntil){suppressed=null;return}
  switch(action){
   case 'snack':fry(n);break
   case 'take':
    if(d.snack<0){message('先点上方的炸物下锅');return}
    if(d.frying)lift();else fry(d.snack)
    break
   case 'shake':
    if(!d.frying){message(ready(0)?'从沥油区将炸物拖到餐盘':hint(0));return}
    if(!reduced.matches)shakeStart=t
    sound('fry');break
   case 'spice':
    if(locked(0))return
    d.spice=n
    if(ready(0)){spiceAt=reduced.matches?-1:t;sound('sprinkle')}
    break
   case 'heat':d.heat=n;break
   case 'ice':iceChoice(n);break
   case 'scoop':iceChoice(Math.min(3,Math.max(0,d.ice)+1));break
   case 'urn':pour(n);break
   case 'honey':
    if(locked(1))return
    if(d.pumps===3){message('已经是全糖，可以点重调');return}
    lastPump=d.pumps;d.pumps++;d.base=0;d.water=0;d.pouring=false
    drinkAt=-1;pumpAt=reduced.matches?-1:t;bowl.style.left='50%';sound('pump');break
   case 'water':pour(0);break
   case 'resetDrink':
    if(locked(1))return
    resetDrink(d);drinkAt=pumpAt=-1;honey(honeyJar);bowl.style.left='50%';break
   case 'boat':case 'bowl':moveToTray(action==='boat'?0:1);return
   case 'slot':removeFromTray(n as Item);return
   default:return
  }
  refresh()
 }
 function hint(k:Item){
  if(!k)return d.snack<0?'先点一份炸物下锅':liftAt>=0?'正在沥油':d.frying?'先把炸物起锅':'点「回锅」继续炸到金黄'
  return d.water<1?d.pouring?'等汤底接满':d.base===0?'按泵后点补水':'点饮料桶或蜂蜜泵':d.ice<0?'选好冰量就能装盘':'正在加冰'
 }
 function pos(el:HTMLElement,rx=.5,ry=.5){
  const r=el.getBoundingClientRect(),outer=stall.getBoundingClientRect()
  return {x:r.left-outer.left+rx*r.width,y:r.top-outer.top+ry*r.height,w:r.width,h:r.height}
 }
 function point(e:PointerEvent){
  const r=stall.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}
 }
 function inside(pt:Point){
  const a=pos(tray),pad=clamp(stall.clientWidth*.027,17,36)
  return Math.abs(pt.x-a.x)<=a.w/2+pad&&Math.abs(pt.y-a.y)<=a.h/2+pad
 }
 function flight(k:Item,origin:Point,target:HTMLElement){
  if(reduced.matches)return
  const previous=flights.findIndex(a=>a.k===k)
  if(previous>=0)flights.splice(previous,1)[0].target.style.opacity=''
  target.style.opacity='0'
  flights.push({k,origin,target,start:t})
 }
 function moveToTray(k:Item,pt?:Point){
  if(d.plate[k])return
  if(!ready(k)){message(hint(k));return}
  const from=pt??pos(k?bowl:boat)
  if(!k)spiceAt=-1
  d.plate[k]=true;refresh()
  flight(k,from,slots[k].querySelector('canvas')!)
  sound('ceramic')
 }
 function removeFromTray(k:Item){
  if(!d.plate[k]){moveToTray(k);return}
  const from=pos(slots[k])
  d.plate[k]=false;refresh()
  flight(k,from,k?bowl:boat)
 }
 function cancelDrag(){
  if(!drag)return
  const {el,id}=drag;drag=null
  el.classList.remove('qs-held');tray.classList.remove('qs-over')
  if(el.hasPointerCapture(id))el.releasePointerCapture(id)
 }
 function stopDrag(e:PointerEvent,cancel=false){
  if(!drag||drag.id!==e.pointerId)return
  const {k,el,moved}=drag,pt=cancel?drag.pt:point(e)
  cancelDrag()
  if(!moved)return
  // A pointer-up can produce a synthetic click even for a failed drop.
  suppressed=el;suppressUntil=t+250
  if(!cancel&&inside(pt))moveToTray(k,pt)
  else flight(k,pt,el)
 }
 for(const k of [0,1] as const){
  const el=k?bowl:boat
  el.onpointerdown=e=>{
   suppressed=null
   if(!e.isPrimary||e.button!==0||!ready(k)||d.plate[k]||drag)return
   const pt=point(e)
   el.setPointerCapture(e.pointerId);drag={k,el,id:e.pointerId,pt,origin:pt,moved:false}
  }
  el.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return
   const pt=point(e);drag.pt=pt
   if(!drag.moved&&Math.hypot(pt.x-drag.origin.x,pt.y-drag.origin.y)<5)return
   drag.moved=true
   el.classList.add('qs-held');tray.classList.toggle('qs-over',inside(pt))
  }
  el.onpointerup=e=>stopDrag(e)
  el.onpointercancel=el.onlostpointercapture=e=>stopDrag(e,true)
 }
 function effects(){
  const ww=stall.clientWidth,hh=stall.clientHeight
  const c=board(fx,ww,hh,devicePixelRatio>1&&ww<1300?2:1)
  const k=clamp(Math.min(ww/960,hh/575),.52,1.5)
  const b=pos(bowl,.5,.4)
  if(dropAt>=0){
   const u=clamp((t-dropAt)/490)
   const start=pos(rack[d.snack]),end=pos(wok,.49,.41)
   const x=mix(start.x,end.x,ease(u)),y=mix(start.y,end.y,ease(u))-46*k*Math.sin(u*pi)
   if(u===1){dropAt=-1;sound('fry');heatView()}
   else{
    snackArt(c,d.snack,x,y,86*k)
    local(c,x,y,-.91,k,()=>{
     for(const side of [-1,1]){
      const gap=14+16*Math.abs(u-.55)
      line(c,'#665c53',10,-4,gap*side,27,gap*side,107,0);line(c,'#f4f2e1',5,-4,gap*side-2,27,gap*side-2,107,-2)
     }
     line(c,'#215947',16,76,1,113,1)
    })
   }
  }
  if(liftAt>=0){
   const u=clamp((t-liftAt)/730)
   if(u>.6){
    const a=pos(wok,.5,.33),z=pos(boat,.5,.32),p=clamp((u-.6)/.4)
    snackArt(c,d.snack,mix(a.x,z.x,p),mix(a.y,z.y,p*p),Math.min(z.w*.72,136*k))
   }
  }
  if(spiceAt>=0){
   const u=(t-spiceAt)/600,a=pos(spiceJars[d.spice]),z=pos(boat,.5,.4)
   if(u>1)spiceAt=-1
   else if(!d.plate[0]){
    const m=ease(u/.31)-ease((u-.7)/.3)
    const x=mix(a.x,z.x+12*k,m),y=mix(a.y,z.y-72*k,m)-8*k*Math.sin(u*31)
    local(c,x,y,2.6*m,k,()=>c.drawImage(spiceJars[d.spice].querySelector('canvas')!,-31,-29,62,58))
    for(let i=0;i<29;i++){
     const p=clamp((u-.28-i*.012)/.26)
     if(p>0&&p<1)oval(c,['#fff0c2','#f48621','#d9341c'][d.spice],z.x+Math.sin(i*4.61)*p*55*k,z.y-(54-60*p*p)*k,1.6*k,2*k)
    }
   }
  }
  function flow(start:Point,end:Point,hue:string,p:number){
   const x=mix(start.x,end.x,p),y=mix(start.y,end.y,p*p)
   for(let j=0;j<2;j++){
    const off=j?-2*k:0
    c.beginPath();c.moveTo(start.x+off,start.y);c.quadraticCurveTo(start.x+off,start.y+(y-start.y)*.72,x+off,y)
    c.strokeStyle=j?'#fff9df97':hue;c.lineWidth=(j?1.5:7.5)*k;c.lineCap='round';c.stroke()
   }
   if(p===1)for(let i=0;i<6;i++){
    const q=(i*.273+t/300)%1
    oval(c,'#fff4dbca',x+Math.sin(i*1.42)*q*26*k,y-Math.sin(q*pi)*15*k,2*k,2.5*k)
   }
  }
  if(d.pouring&&t>=flowAt){
   const i=d.base-1
   const a=i<0?pos(faucet,.17,.44):pos(urns[i],.5,.899)
   if(i>=0)tank(urns[i],i,[.82,.74,.68][i]-.07*d.water,true)
   // Aim for the part of the bowl directly below the spigot.
   const dest={x:clamp(a.x,b.x-b.h*.28,b.x+b.h*.28),y:b.y}
   flow(a,dest,['#a8e5fa','#c9854e','#ffe6b5','#f6f9ee'][d.base],clamp((t-flowAt)/120))
  }
  if(pumpAt>=0){
   const u=clamp((t-pumpAt)/725)
   honey(honeyJar,Math.sin(u*pi))
   if(u>.41&&u<.93){
    const a=pos(honeyJar,.85,(31+16*Math.sin(u*pi))/205)
    flow(a,{x:a.x,y:b.y},'#eda014',clamp((u-.41)*5))
   }
   if(u===1){pumpAt=-1;refresh()}
  }
  if(iceAt>=0){
   const u=clamp((t-iceAt)/670),a=pos(bin,.57,.5),p=ease(u/.66)-ease((u-.8)/.2)
   const x=mix(a.x,b.x+10*k,p),y=mix(a.y,b.y-51*k,p)-46*k*Math.sin(p*pi)
   if(u<.94)local(c,x,y,-.65-.48*p,k*.91,()=>scoop(c))
   for(let j=0;j<d.ice*3;j++){
    const q=clamp((u-.55-j*.015)/.18)
    if(q>0&&q<1)cube(c,b.x+Math.sin(j)*q*42*k,b.y-46*k+q*q*46*k,9*k,j*.61,true)
   }
   if(u===1){iceAt=-1;well(bin);sound('ice');refresh()}
  }
  for(let i=flights.length-1;i>=0;i--){
  const a=flights[i],p=clamp((t-a.start)/260),end=pos(a.target)
  const pt={x:mix(a.origin.x,end.x,ease(p)),y:mix(a.origin.y,end.y,ease(p))-Math.sin(p*pi)*23*k}
  if(p<1){
   a.target.style.opacity=String(ease((p-.8)/.2))
   drawFood(c,a.k,pt,mix(k*155,Math.min(k*195,end.w*.89),p))
  }else{a.target.style.opacity='';flights.splice(i,1)}
 }
 if(drag?.moved)drawFood(c,drag.k,drag.pt,k*160)
}
 function tick(dt:number){
  const delta=dt*1000;t+=delta
  const frying=d.frying,pouring=d.pouring,was=d.doneness
  if(frying||pouring){
   const oil=clamp(t-oilAt,0,delta)/1000,flow=clamp(t-flowAt,0,delta)/1000
   advance(d,oil,flow)
   if(was<goldenStart&&d.doneness>=goldenStart)sound('coin')
   if(t>noiseAt&&(pouring&&flow>0||frying&&oil>0)){
    sound(pouring&&flow>0?'pour':'fry');noiseAt=t+186
   }
   if(frying)heatView()
   if(pouring&&flow>0)paintBowl()
   if(frying&&!d.frying){dropAt=-1;lift();refresh()}
   if(pouring&&!d.pouring){drinkAt=-1;bowl.style.left='50%';sound('pop');refresh()}
  }
  if(liftAt>=0&&t-liftAt>=730){land();refresh()}
  if((d.frying||liftAt>=0||t-shakeStart<420)&&t-lastOil>=1000/30||lastOil<0){
   oilPaint(wok,t,d,dropAt,liftAt,shakeStart,reduced.matches);lastOil=t
  }
  const moving=flights.length>0||!!drag?.moved||dropAt>=0||iceAt>=0||spiceAt>=0||pumpAt>=0||drinkAt>=0||liftAt>=0
  if(moving||painted)effects()
  painted=moving
 }
 rack.forEach((el,i)=>snackArt(board(el,166,112),i,83,56,156))
 spiceJars.forEach(shaker);tap(faucet)
 return {enter,act,tick,reset,cancelDrag,
  get busy(){return flights.length>0||liftAt>=0||iceAt>=0||spiceAt>=0||pumpAt>=0||drinkAt>=0||!!drag},
  get plating(){return flights.length>0}}
}
