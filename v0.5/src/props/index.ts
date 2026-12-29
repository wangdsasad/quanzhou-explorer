import './props.css'
import * as T from 'three'
import type {CarryPose} from '../actors'
import {sin,cos,clamp} from '../geometry'
import {dispenser,fireTube,paletteFor,skinID,sparkler,type SkinID} from './models'
import {makeSoup,type Surface} from './soup'
import {makeSparks} from './sparks'
import {propSounds} from './audio'
import {festival} from './festival'
import {festivalMenu} from './festivalMenu'
import {pieces} from './festivalCatalog'
import {isHand,isLandscape} from './festivalTypes'
import {showPlan,type ShowTicket} from './show'

const names=['','四果汤发射器','手持仙女棒','升空烟花']
const flowers=['金丝垂柳','刺桐花开','海丝星环']
const $=(id:string)=>document.getElementById(id)!
function set(node:Element,s:string){if(node.textContent!==s)node.textContent=s}
const up=T.Object3D.DEFAULT_UP
const shell=()=>({origin:new T.Vector3(),path:new T.Vector3(),p:new T.Vector3(),yaw:0,kind:0,age:-1})
type Rocket=ReturnType<typeof shell>
const flightTime=1.32
export function createProps(scene:T.Scene,cam:T.PerspectiveCamera,canvas:HTMLCanvasElement,world:Surface,
 audio:{unlock:()=>void,context?:AudioContext},notify:(s:string)=>void,pause:()=>void){
 const panel=$('props'),details=$('propDetails'),use=$('propUse'),mode=$('propMode'),hint=$('propHint')
 const slots=Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-prop]'))
 const power=use.querySelector('i')!,act=use.querySelector('span')!,variant=mode.querySelector('span')!
 const sound=propSounds(()=>audio.context)
 const fest=festival(scene,cam,canvas,world,sound,notify)
 const book=festivalMenu(n=>equip(4,n),pause)
 const place=$('propPlace'),snapshot=$('propSnapshot'),photoFire=$('photoFire')
 let festivalView=0
 const tip=new T.Vector3(),offset=new T.Vector3(),skyPoint=new T.Vector3()
 let skin:SkinID='plain'
 const guns=new Map<SkinID,ReturnType<typeof dispenser>>()
 let gun:ReturnType<typeof dispenser>|undefined,wand:ReturnType<typeof sparkler>|undefined,tube:ReturnType<typeof fireTube>|undefined
 let soup:ReturnType<typeof makeSoup>|undefined,sparks:ReturnType<typeof makeSparks>|undefined
 let carry:CarryPose|undefined,available=false,id=0,rapid=false,flower=0
 let held=false,pending=false,charge=0,wait=0,kick=0,fuse=0,burning=0,wave=0
 let sparksDue=0,crackle=0,elev=0,sky=0,shoulder=0,aimYaw=0
 let launched=0,bursts=0,lastFlower='',now=0,rocketWait=0
 const rockets=Array.from({length:3},shell)
 function cancel(){held=pending=false;charge=0}
 function title(){
  if(id===4)return fest.showName||pieces[fest.selected-1][0]
  return id===1&&skin!=='plain'?paletteFor(skin).name+'·发射器':names[id]
 }
 function equip(next:number,choice:number=fest.selected,ticket?:ShowTicket){
  if(next&&!available)return
  if(id===4)fest.stow()
  cancel();carry?.model.removeFromParent();carry=undefined
  id=next;wait=kick=fuse=burning=wave=sparksDue=0
  soup?.hideSight()
  if(id){
   audio.unlock()
   if(id===4)fest.select(choice,ticket)
   else if(id===1){
    gun=guns.get(skin)
    if(!gun){gun=dispenser(skin);guns.set(skin,gun)}
    soup??=makeSoup(scene,world,sound)
    soup.setSkin(skin)
    carry={model:gun.model,lift:0,support:gun.support,turn:0}
   }else{
    sparks??=makeSparks(scene,canvas,cam)
    if(id===2)wand??=sparkler()
    if(id===3)tube??=fireTube()
    carry={model:id===2?wand!.model:tube!.model,lift:0,turn:0}
   }
   if(carry)carry.model.name=title()
  }
  for(const b of slots)b.setAttribute('aria-pressed',String(Number(b.dataset.prop)===id))
  set($('propName'),title());details.hidden=!id;mode.hidden=id===2
  place.hidden=true;set(photoFire,'放烟花　J')
  if(id)display()
 }
 function setSkin(value:string){
  const next=skinID(value)
  if(next===skin)return
  skin=next
  if(id===1)equip(1)
 }
 function prepareShow(value:string,onStart:()=>boolean,onFinish:()=>void){
  const plan=showPlan(value)
  if(!available||fest.activeShow||!plan)return false
  equip(4,plan.members[0][0],{plan,onStart,onFinish})
  return true
 }
 function reset(){
  equip(0)
  for(const r of rockets)r.age=-1
  soup?.clear();sparks?.clear();fest.reset();shoulder=sky=rocketWait=festivalView=0
 }
 function change(){
  if(id===2||!id)return
  if(id===4){if(!fest.showName)equip(4,fest.selected%pieces.length+1);return}
  cancel()
  if(id===1)rapid=!rapid
  if(id===3)flower=(flower+1)%flowers.length
  display()
 }
 function down(){
  if(!available||!id||held)return
  audio.unlock()
  if(id===4)fest.use()
  else if(id===1){
   held=true
   if(rapid)pending=true
  }else if(id===2){
   if(!burning)sound('light')
   burning=16;wave=.8;crackle=0
  }else if(!fuse&&!rocketWait){
   fuse=.36;sound('light')
  }
 }
 function release(){
  if(held&&!rapid)pending=true
  held=false
 }
 function display(){
  const shooting=id===1,firing=id===3
  const hit=shooting&&!!soup?.lastHit&&now-soup.hitTime<.86
  hint.classList.toggle('hit',hit)
  if(id===4){
   const h=fest.hud()
   set($('propName'),title());mode.hidden=!!fest.showName
   set(hint,h.note);set(act,h.label);set(variant,'下一款');set(photoFire,h.label+'　J')
   power.style.transform='scaleX('+h.progress+')';place.hidden=!fest.placing
   return
  }
  set(hint,shooting?(held&&!rapid?'预计落点 · '+soup!.target+' '+soup!.distance.toFixed(1)+' 米':hit?'命中'+soup!.lastHit+' · '+(rapid?'按住连续发射':'按住蓄力，松开发射'):
   rapid?'拖动瞄准，按住连续发射':'拖动瞄准，按住蓄力后松开'):
   firing?(fuse?'引线已点燃':rocketWait?'烟花升空中…':'拖动选方向，按 P 可合影'):
   burning?'移动留下金色火花 · '+Math.ceil(burning)+' 秒':'点燃后挥动，按 N 切换到夜晚')
  set(act,shooting?(charge>0?Math.round(charge*100)+'%':rapid?'连发':'发射'):firing?'放烟花':burning?'挥舞':'点燃')
  set(variant,shooting?(rapid?'切单发':'切连发'):flowers[flower])
  power.style.transform='scaleX('+(shooting?charge:firing?rocketWait/1.4:burning/16)+')'
 }
 function key(k:string,photo:boolean){
  if(photo){
   if(k==='KeyJ'&&(id===3||id===4))down()
   return
  }
  if(k==='Digit4')openBook()
  else if(id===4&&k==='KeyI')fest.adjust(0)
  else if(id===4&&(k==='BracketLeft'||k==='BracketRight'))fest.adjust(k==='BracketLeft'?-.5:.5)
  else if(['Digit1','Digit2','Digit3'].includes(k)){
   if(!available)notify('按 E 下车，站稳后即可使用道具')
   else equip(Number(k.at(-1)))
  }else if(k==='KeyX')equip(0)
  else if(k==='KeyL')change()
  else if(k==='KeyJ')down()
 }
 function openBook(){
  if(available)book.open(fest.selected)
  else notify('按 E 下车，站稳后即可使用道具')
 }
 slots.forEach(b=>b.onclick=()=>b.dataset.prop==='4'?openBook():equip(Number(b.dataset.prop)))
 $('propNear').onclick=()=>fest.adjust(-.5)
 $('propFar').onclick=()=>fest.adjust(.5)
 $('propTurn').onclick=()=>fest.adjust(0)
 snapshot.onclick=fest.save
 $('propStow').onclick=()=>equip(0)
 $('photoFire').onclick=down
 mode.onclick=change
 use.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  e.preventDefault();use.setPointerCapture(e.pointerId);down()
 }
 use.onpointerup=e=>{if(e.isPrimary)release()}
 use.onpointercancel=cancel
 use.onlostpointercapture=()=>{if(held)cancel()}
 use.onclick=e=>{if(e.detail===0){down();release()}}
 // Walk, flight, mounted and camera modes have separate input ownership.
 function enable(allowed:boolean){
  if(allowed===available)return
  available=allowed;panel.hidden=!allowed
  if(!allowed&&id)equip(0)
 }
 function pose(dt:number,t:number,heading:number,yaw:number,pitch:number,root:T.Group){
  now=t
  wait=Math.max(0,wait-dt);rocketWait=Math.max(0,rocketWait-dt)
  kick*=Math.exp(-dt*13)
  if(id===4){
   const turn=clamp(Math.atan2(sin(yaw-heading),cos(yaw-heading)),-.55,.55)
   root.rotation.y=yaw-turn
   return fest.pose(dt,t,root,yaw,pitch,turn)
  }
  if(!carry)return
  aimYaw=id===2?heading:yaw
  const delta=Math.atan2(sin(aimYaw-heading),cos(aimYaw-heading))
  const turn=clamp(delta,-.61,.61)
  root.rotation.y=aimYaw-turn
  carry.turn=turn
  const m=carry.model
  if(id===1){
   if(held&&!rapid)charge=clamp(charge+dt/1.08,0,1)
   if(held&&rapid&&!wait)pending=true
   elev=clamp(.144+pitch*.9+charge*.14,-.57,.93)
   m.position.set(-.307,0,.265-.092*kick)
   m.rotation.set(-elev-.136*kick,turn,-.018,'YXZ')
   carry.lift=.244+.04*kick+.024*charge
   gun!.contents.rotation.y+=dt*(.51+charge*13+kick*7)
   gun!.contents.position.y=.414+.014*charge*sin(t*30)
  }else if(id===2){
   burning=Math.max(0,burning-dt);wave=Math.max(0,wave-dt)
   const flourish=sin(wave*3.927)*sin(wave*9.7)
   m.position.set(-.431+.084*flourish,0,.336)
   m.rotation.set(.39+.14*sin(t*3.5),turn,.39+.21*sin(t*2.8)-.97*flourish,'YXZ')
   carry.lift=.414+.062*sin(t*2.8)+.135*Math.abs(flourish)
  }else{
   m.position.set(-.349,0,.347-.049*kick)
   m.rotation.set(.79-.18*kick,turn,.13,'YXZ')
   carry.lift=.383+.019*sin(2.4*t)+.055*kick
  }
  m.position.applyAxisAngle(up,turn)
  return carry
 }
 // Frame the sky without stealing mouse control. Slide the camera a little
 // toward the launcher so the avatar does not cover the projected landing.
 function camera(dt:number,back:number,pitch:number){
  const blend=1-Math.exp(-dt*9)
  sky+=((id===3?1:0)-sky)*blend
  shoulder+=((id===1?1:0)-shoulder)*blend
  festivalView+=((id===4?1:0)-festivalView)*blend
  if(sky<.001&&shoulder<.001&&festivalView<.001)return
  // On narrow screens move the camera behind the diagonal plume while
  // keeping the avatar and all in-flight stars on the original bearing.
  const align=fest.selected===21?clamp((1.24-cam.aspect)/.78,0,1):0
  // Look past the overhanging canopy from a low, off-centre angle. The
  // first obstruction shortens the entire sideways camera movement.
  if(back>1.4){
   const shift=Math.min(1.48,back*.23)*shoulder+Math.min(3.27,back*.47)*sky+Math.min(2,back*.36)*(1-1.56*align)*festivalView
   const height=Math.min(1.1,back*.17)*shoulder-Math.min(1.37,back*.19)*sky
   let fraction=0
   for(let j=1;j<=18;j++){
    const k=j/18
    offset.set(shift*k,height*k,0).applyQuaternion(cam.quaternion).add(cam.position)
    const h=world.floor(offset.x,offset.z)
    if(offset.y<(h??0)+.43||world.walls.obstructed(offset.x,offset.z,offset.y,.25)||world.structure(offset.x,offset.z,offset.y))break
    fraction=k
   }
   cam.translateX(shift*fraction);cam.translateY(height*fraction)
   cam.rotateY(Math.atan2(shift*fraction,back+4+6*sky-(isHand(fest.selected)?3:1)*festivalView)-.172*align*festivalView)
   cam.rotateX(-Math.atan2(1.1*shoulder*fraction,back+.6))
  }
  if(sky>=.001){
   cam.rotateX(sky*(.15-.64*clamp(pitch,-.22,.18)))
   cam.fov+=sky*9;cam.updateProjectionMatrix()
  }
  if(festivalView>=.001){
   const n=fest.selected,wide=isLandscape(n)
   // Favour the moving detail above the hands, with room for the full
   // canopy on large pieces. Avoid further magnification at near walls.
   const hand=isHand(n)
   const aim=fest.showName?.11:n===21?.235:n===26?.295:n===23||n===24||n===32||n===33?-.169:wide?.078:hand?-.076:-.07
   cam.rotateX(festivalView*(aim-.55*clamp(pitch,-.23,.18)))
   const narrow=clamp((1.3-cam.aspect)/.8,0,1)
   const close=n>=28&&n<=30?-22:n===27||n===32||n===33?-17:hand?-13:-9
   const extra=fest.showName?6:n===21?5:n===26?9:wide?2:close*clamp((back-2)/2,0,1)
   cam.fov+=festivalView*(extra*(1-narrow)+narrow*9)
   cam.updateProjectionMatrix()
  }
  cam.updateMatrixWorld()
 }
 function path(r:Rocket,u:number,dest:T.Vector3){
  dest.copy(r.origin).addScaledVector(r.path,u)
  dest.y+=5.2*u*(1-u)
 }
 function launch(){
  const r=rockets.find(s=>s.age<0)
  if(!r)return
  r.origin.copy(tip);r.yaw=aimYaw;r.kind=flower
  // Test the full flight at ignition, including arcade overhangs. Try a
  // shorter, steeper arc before asking the player to move into the open.
  for(const d of [31,22,14]){
   r.path.set(sin(aimYaw)*d,Math.min(16,d*.58),cos(aimYaw)*d)
   let blocked=false
   for(let j=0;j<=200;j++){
    path(r,j/200,skyPoint)
    const {x,y,z}=skyPoint
    if(world.walls.obstructed(x,z,y,.17)||world.structure(x,z,y)){blocked=true;break}
   }
   if(!blocked){
    r.age=0;r.p.copy(tip);launched++;kick=1;rocketWait=1.4
    sound('lift');sparks!.flash(tip,.8)
    return
   }
  }
  notify('上方有遮挡，朝开阔处放烟花')
 }
 function fireworks(dt:number){
  if(!sparks)return
  for(const r of rockets){
   if(r.age<0)continue
   const from=r.age
   r.age=Math.min(r.age+dt,flightTime)
   const n=Math.ceil((r.age-from)*150)
   for(let j=1;j<=n;j++){
    path(r,(from+(r.age-from)*j/n)/flightTime,r.p)
    sparks.trail(r.p)
   }
   sparks.flash(r.p,.82)
   if(r.age>=flightTime){
    sparks.burst(r.p,r.kind,r.yaw);sound('bloom')
    lastFlower=flowers[r.kind];bursts++;r.age=-1
   }
  }
 }
 function tick(dt:number,t:number,root:T.Group,photo:boolean,clean:boolean){
  now=t;sparks?.setTime(t)
  fest.tick(dt,root,photo,clean)
  if(id===4)display()
  if(snapshot.hidden===fest.snapshot)snapshot.hidden=!fest.snapshot
  if(fest.snapshot)set(snapshot,'保存'+(fest.shotName||'拍立得')+'快照')
  if(soup&&(id===1||soup.active))soup.tick(dt,t)
  if(carry){
   tip.copy(id===1?gun!.tip:id===2?wand!.tip:tube!.tip)
   carry.model.localToWorld(tip)
   if(id===1){
    if(photo||clean)soup!.hideSight()
    else soup!.sight(tip,root,aimYaw,elev,charge,cam)
    if(pending&&!wait&&!photo){
     soup!.launch(tip,root,aimYaw,elev,charge,t)
     kick=.71+.5*charge;wait=rapid?.142:.23;pending=false;charge=0
    }
   }else if(burning||fuse){
    if(root.visible){
     sparksDue+=dt*(burning?wave?178:116:72)
     while(sparksDue>=1){sparks!.flare(tip,burning?1.21:.49);sparksDue--}
     sparks!.flash(tip,burning?.48:.23)
    }
    if(burning){
     crackle-=dt
     if(crackle<=0){sound('crackle');crackle=.11+Math.random()*.17}
    }
    if(fuse){
     fuse=Math.max(0,fuse-dt)
     if(!fuse)launch()
    }
   }
   if(!photo&&!clean)display()
  }
  fireworks(dt)
  sparks?.flush()
 }
 return {key,release,cancel,enable,reset,pose,camera,tick,setSkin,prepareShow,detach:()=>{carry?.model.removeFromParent();soup?.hideSight()},get id(){return id},
  get showActive(){return !!fest.activeShow},
  menuFrame:book.frame,capture:fest.capture,interact:fest.interact,
  get state(){return {id,name:title(),skin,preparingShow:fest.preparingShow,activeShow:fest.activeShow,
   festival:fest.state,held,rapid,charge,burning,fuse,flower:flowers[flower],launched,bursts,lastFlower,
   rockets:rockets.filter(r=>r.age>=0).length,sparks:!!sparks?.active,tip:tip.toArray(),soup:soup?.state}}}
}
