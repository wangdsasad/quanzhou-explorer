import * as T from 'three'
import type {Pair} from '../geometry'
import type {PathResult,POI} from '../explorerTypes'
import type {ledger} from '../activities/ledger'
import {productById} from '../market/catalog'
import {orderBoard,distanceText} from './board'
import {dispatch,scenicStops,pathLink,metresBetween,type Restaurant,type Route,type Offer} from './dispatch'

type Hooks={
 stores:Restaurant[],points:POI[],book:ReturnType<typeof ledger>,scene:T.Scene,
 at:()=>Pair,canOpen:()=>string,inside:()=>string|undefined,counter:()=>string|undefined,
 carrying:()=>boolean,take:()=>boolean,putAway:()=>void,standing:()=>boolean,stowBike:()=>boolean,
 route:Route,clear:(p:Pair[])=>boolean,height:(p:Pair)=>number,
 setNav:(goal:POI,r:PathResult)=>void,clearNav:()=>void,stopInput:()=>void,
 notify:(s:string)=>void,inZone:()=>boolean,refresh:()=>void
}

const fail=():PathResult=>({ok:false,path:[],distance:0,reason:'请走回附近街面重新规划'})
function summary(o:Offer){
 return {shop:o.store.key,merchant:o.store.point.name,dish:o.store.dish,stop:o.stop.id,destination:o.stop.name,
  pickupM:o.pickupM,dropM:o.dropM,seconds:o.seconds,coins:o.coins}
}
export function createDelivery(h:Hooks){
 const sites=scenicStops(h.points)
 const board=orderBoard(command)
 const pin=new T.Group()
 const ring=new T.Mesh(new T.RingGeometry(1.13,1.28,54),new T.MeshBasicMaterial({
  color:0xffd27d,side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:false}))
 ring.rotation.x=-Math.PI/2
 const pulse=ring.clone()
 pulse.material=new T.MeshBasicMaterial({color:0x73ffe2,side:T.DoubleSide,transparent:true,depthWrite:false})
 pin.add(ring,pulse);pin.visible=false;pin.name='外卖 · 交餐点';h.scene.add(pin)
 let ticket:Offer|undefined,picked=false,busy=false,batch=0,previous='',request=0
 let offers:Offer[]=[],path:PathResult=fail(),running=false,driveTime=0,anchor:Pair=[0,0]
 let ready=false,lastReceipt:ReturnType<typeof summary>|undefined
 function stop(){running=false;driveTime=0}
 function clear(){
  const returnMeal=picked
  stop();ticket=undefined;picked=ready=false;pin.visible=false;offers=[]
  if(returnMeal)h.putAway()
  board.mark(false);h.clearNav();h.refresh()
 }
 function cancel(quiet=false){
  if(!ticket||busy)return
  clear()
  if(!quiet)h.notify('已取消外卖，未扣金币')
 }
 function show(){
  if(busy)return
  const problem=h.canOpen()
  if(problem){h.notify(problem);return}
  stop();h.stopInput()
  if(ticket){board.detail(ticket,picked);return}
  if(h.carrying()){h.notify('手里还有餐品，请先按 X 收起');return}
  offerPage()
 }
 function offerPage(){
  offers=[];board.wait()
  const token=++request
  // Display the board before the road graph's first lazy construction.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(token!==request||!board.open||ticket)return
   if(h.inZone()){
    const checked:Route=(a,b)=>{
     const r=metresBetween(a,b)<.12?pathLink([a,b]):h.route(a,b)
     return r.ok&&!r.ferries?.length&&h.clear(r.path)?r:fail()
    }
    offers=dispatch(h.stores,sites,h.at(),h.inside(),checked,batch,previous)
   }
   board.list(offers)
  }))
 }
 function command(key:string,index:number){
  if(busy)return
  if(key==='open')return show()
  if(!board.open)return
  if(key==='next'&&!ticket){batch++;offerPage();return}
  if(key==='cancel'&&ticket){board.close();cancel();return}
  if(key!=='accept'||ticket||!offers[index])return
  const o=offers[index]
  ticket=o;picked=ready=false;offers=[];batch=0
  board.close();board.mark(true)
  h.clearNav()
  plan(true)
  h.notify('已接单 · '+o.store.point.name+' 取'+o.store.dish+'　送达 +'+o.coins+' 金币')
 }
 function publish(r:PathResult){
  if(!ticket)return
  path=r
  const s=ticket.store
  const goal=picked?ticket.stop:{...s.point,name:s.point.name+' · 取餐台',door:s.counter}
  h.setNav(goal,r)
 }
 function plan(first=false){
  if(!ticket)return
  const a=h.at(),{store:s,stop:target,toStop,toStore}=ticket,door=s.point.door
  const inside=h.inside()===s.key
  if(!picked){
   if(inside||metresBetween(a,s.counter)<12&&h.clear([a,s.counter])){
    publish(h.clear([a,s.counter])?pathLink([a,s.counter]):h.route(a,s.counter))
    return
   }
   const r=first?toStore:h.route(a,door)
   publish(r.ok?pathLink([...r.path,s.counter]):r)
  }else if(inside){
   // Always lead out through the open doorway. The graph starts on the pavement.
   const r=h.clear([a,door])?pathLink([a,door]):h.route(a,door)
   publish(r.ok?pathLink([...r.path,...toStop.path.slice(1)]):r)
  }else publish(h.route(a,target.door))
 }
 function closeEnough(o:Offer){
  const a=h.at(),to=o.stop.door
  return metresBetween(a,to)<=4.2&&Math.abs(h.height(a)-h.height(to))<1.25&&h.clear([a,to])
 }
 // Trim the quoted path near the front only. A player leaving the route
 // receives a new path, while the original invoice stays fixed.
 function progress(force=false){
  if(!ticket||busy)return
  const near=picked?closeEnough(ticket):h.counter()===ticket.store.key
  if(!ready&&near){
   stop();h.refresh()
   h.notify(picked?'到达'+ticket.stop.name+' · '+(h.standing()?'按 F 交餐':'下车后按 F 交餐'):'到达取餐台 · 按 F 取'+ticket.store.dish)
  }
  ready=near
  const a=h.at(),points=path.path
  if(force||!path.ok||points.length<2){if(force)plan();return}
  if(metresBetween(a,points[0])<.48)return
  let best=3.8,next=0,along=0,projected:Pair|undefined
  for(let i=1;i<points.length&&along<40;i++){
   const p=points[i-1],q=points[i],dx=q[0]-p[0],dz=q[1]-p[1]
   const t=Math.max(0,Math.min(1,((a[0]-p[0])*dx+(a[1]-p[1])*dz)/(dx*dx+dz*dz||1)))
   const cut:Pair=[p[0]+t*dx,p[1]+t*dz],d=metresBetween(cut,a)
   if(d<best){best=d;next=i;projected=cut}
   along+=Math.hypot(dx,dz)
  }
  if(!projected||!h.clear([a,projected])){plan();return}
  const tail=points.slice(next)
  if(best>.12&&metresBetween(projected,tail[0])>.02)tail.unshift(projected)
  publish(pathLink([a,...tail]))
 }
 function waypoint(){
  if(!ticket)return
  const a=h.at(),p=path.path
  for(let i=1;i<p.length;i++){
   if(i===p.length-1||metresBetween(a,p[i])>.68||!h.clear([a,p[i+1]]))return p[i]
  }
 }
 function pace(){
  if(!ticket||busy)return
  if(running){stop();h.refresh();return}
  if(!h.standing()){h.notify('请下车后使用沿线跑');return}
  progress(true)
  if(ready){h.notify(picked?'已到交餐点，按 F 交餐':'已到柜台，按 F 取餐');return}
  if(!path.ok){h.notify('暂时找不到路线，请移到街上再试');return}
  // The parked bike can occupy the first waypoint after dismounting.
  if(h.stowBike())h.notify('已收好身旁的车，回到街上按 E 可再骑')
  anchor=h.at();driveTime=0;running=true;h.refresh()
 }
 function steer(dt:number){
  if(!running||!ticket||busy)return
  const a=h.at()
  if(picked?metresBetween(a,ticket.stop.door)<3.1&&closeEnough(ticket):h.counter()===ticket.store.key){
   stop();h.refresh();return
  }
  if((driveTime+=dt)>.85){
   if(metresBetween(a,anchor)<.22){stop();h.notify('前方受阻，请手动绕过后继续沿线跑');return}
   anchor=a;driveTime=0
  }
  const point=waypoint()
  if(!point){stop();return}
  return Math.atan2(point[0]-a[0],point[1]-a[1])
 }
 async function settle(o:Offer){
  if(busy||!picked||ticket!==o)return
  busy=true;stop();h.stopInput()
  try{
   await h.book.exclusive(()=>h.book.credit(o.coins,'外卖 · '+o.store.dish+' → '+o.stop.name))
  }catch{
   h.notify('暂未入账，请在交餐点再按 F 重试');busy=false;return
  }
  previous=o.stop.id;lastReceipt=summary(o)
  clear();busy=false
  const goal=productById(h.book.goal)
  const status=goal?(h.book.wallet>=goal.price?'可购买'+goal.name:goal.name+'还差 '+(goal.price-h.book.wallet)+' 金币'):'按 5 查看商场'
  board.finish({order:o,wallet:h.book.wallet,goal:status,local:h.book.local})
 }
 function interact(){
  if(!ticket||busy)return
  const {store:s,stop:t}=ticket
  if(!h.standing()){h.notify('请下车站稳后'+(picked?'交餐':'进店取餐'));return}
  if(!picked){
   if(h.counter()!==s.key){h.notify('请到'+s.point.name+'的取餐台取'+s.dish);return}
   if(!h.take()){h.notify('餐品准备中，稍候再按 F');return}
   stop();picked=true;ready=false;plan(true)
   pin.position.set(t.door[0],h.height(t.door)+.12,t.door[1]);pin.visible=true
   h.notify('已取'+s.dish+' · 送往'+t.name+'，出店后按 E 骑车')
  }else if(!closeEnough(ticket))h.notify('请把'+s.dish+'送到'+t.name+'的金色圆环')
  else if(!h.carrying())h.notify('餐品已丢失，请取消后重新接单')
  else void settle(ticket)
  h.refresh()
 }
 function status(){
  return {active:!!ticket,picked,ready,busy,running,open:board.open,registered:h.stores.length,stops:sites.length,
   order:ticket?summary(ticket):null,offers:offers.map(summary),lastReceipt:lastReceipt??null}
 }
 function hud(ride:boolean,time:number){
  if(!ticket)return
  const {store:s,stop:t,coins}=ticket
  pulse.scale.setScalar(1.15+.36*(time%1));pulse.material.opacity=.85*(1-time%1)
  const inside=!picked&&h.inside()===s.key
  const action=picked?'交餐':'取'+s.dish
  const title=ready?(ride?'按 E 下车'+(picked?'交餐':'取餐'):'按 F '+action):picked?t.name:inside?(s.upstairs?'上二楼取'+s.dish:'柜台取'+s.dish):s.point.name
  const button=ready&&!ride?`<button data-action="order"><kbd>F</kbd>${action}</button>`:
   !ride?`<button data-action="pace">${running?'停止带路':'沿线跑'}</button>`:''
  return {job:(picked?'送餐':'取餐')+' · '+(picked?s.dish+' · ':'')+coins+' 金币',title,button,
   distance:ready?'✓':path.ok?distanceText(path.distance):'请回街面'}
 }
 return {show,interact,cancel,hud,steer,stop,pace,status,progress,
  get active(){return !!ticket},get busy(){return busy},get open(){return board.open}}
}
