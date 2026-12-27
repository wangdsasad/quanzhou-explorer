import * as T from 'three'
import type {CarryPose} from '../actors'
import {Pen,lit,sin,cos,PI,clamp} from '../geometry'
import type {Surface} from './soup'
import {festivalFX} from './festivalFX'
import {createPiece,releasePiece,pieces} from './festivalCatalog'
import {duration,firstClassic,isHand,isLandscape,type FestivalToy,type FX} from './festivalTypes'
import {createShowToy,showDuration,type ShowPlan,type ShowTicket} from './show'

type Instance={id:number,toy:FestivalToy,age:number,hits:number,show?:ShowPlan,life:number}
const fuse=.82
const footprint=(n:number)=>n===18?3.12:n===31?2:n===24?1.63:n===23?1.25:n===19||n===25?1.05:n===20?.9:n===15?1.28:n===13||n===17?.86:n===32?.72:n===33?.44:.6
const depth=(n:number)=>n===18||n===24?.4:n===19?.46:n===31?.54:n===23||n===25?1:Math.min(footprint(n),.82)
const defaultFuse=new T.Vector3(0,.18,-.38)

function marker(){
 const mark=new T.Group()
 const fill=new T.MeshBasicMaterial({color:0x68ffd4,transparent:true,opacity:.12,depthWrite:false})
 const rim=new T.MeshBasicMaterial({color:0x68ffd4,side:T.DoubleSide,transparent:true,opacity:.93,depthWrite:false})
 const disc=new T.Mesh(new T.CircleGeometry(1,56),fill)
 const arc=new T.Mesh(new T.RingGeometry(.965,1,56),rim)
 for(const o of [disc,arc]){o.rotation.x=-PI/2;o.position.y=.04;mark.add(o)}
 const nose=new T.Mesh(new T.ConeGeometry(.138,.21,3),rim)
 nose.position.set(0,.05,-1.11);nose.rotation.x=-PI/2;mark.add(nose)
 return {mark,tint(ok:boolean){
  rim.color.setHex(ok?0x70ffd9:0xff483e);fill.color.copy(rim.color)
 }}
}

function ghosted(toy:FestivalToy){
 const restore=new Map<T.Mesh,T.Material|T.Material[]>(),tints=new Map<T.Material,T.Material>()
 function fade(m:T.Material){
  let copy=tints.get(m)
  if(!copy){
   copy=m.clone();copy.transparent=true;copy.opacity*=.61;copy.depthWrite=false;tints.set(m,copy)
  }
  return copy
 }
 toy.model.traverse(o=>{
  if(o instanceof T.Mesh){
   restore.set(o,o.material)
   o.material=Array.isArray(o.material)?o.material.map(fade):fade(o.material)
  }
 })
 return ()=>{
  for(const [mesh,mat] of restore)mesh.material=mat
  for(const m of tints.values())m.dispose()
 }
}

export function festival(scene:T.Scene,cam:T.PerspectiveCamera,canvas:HTMLCanvasElement,world:Surface,sound:FX['sound'],notify:(s:string)=>void){
 let selected=firstClassic,held:FestivalToy|undefined,carry:CarryPose|undefined,age=-1,action=0,crouch=0
 let ghost:FestivalToy|undefined,restore:(()=>void)|undefined,turn=0,range=0,ready=false
 let selectedNow=false,ground=0,reason='',recall=false,shot:HTMLCanvasElement|undefined,shotName=''
 let pending:ShowTicket|undefined,watching=false
 let running:{item:Instance,onFinish:()=>void,frame?:HTMLCanvasElement,capture?:boolean}|undefined
 let fx:ReturnType<typeof festivalFX>|undefined
 const models:Instance[]=[],offset=new T.Vector3(),local=new T.Vector3(),inverse=new T.Matrix4(),ray=new T.Ray()
 const pointer=new T.Vector2(),picker=new T.Raycaster()
 const {mark,tint}=marker()
 const pen=new Pen()
 pen.cyl(0,0,0,.018,.021,.21,0xb23618)
 pen.cyl(0,.14,0,.012,.012,.09,0xffd491,9,0,0,lit)
 const taper=pen.finish()
 // A single light serves the nearest display. Keep the light count constant
 // after first equipping to avoid recompiling city materials on every ignition.
 const light=new T.PointLight(0xffad5a,0,5,1.7)
 function clearGhost(){
  mark.removeFromParent();restore?.();restore=undefined
  if(ghost)releasePiece(ghost)
  ghost=undefined;ready=false
 }
 function stow(){
  clearGhost()
  pending=undefined;watching=false
  if(held)releasePiece(held)
  held=undefined;carry=undefined;selectedNow=false;age=-1;crouch=action=0
  taper.removeFromParent()
 }
 function reset(){
  stow()
  running=undefined
  for(const item of models)releasePiece(item.toy)
  models.length=0;fx?.clear();light.intensity=0;recall=false;shot=undefined;shotName=''
 }
 function prepare(){
  ghost=pending?createShowToy(pending.plan,m=>fx!.use(m,m.parent!.position.y-.02)):createPiece(selected)
  restore=ghosted(ghost)
  ghost.model.visible=false;mark.visible=false
  scene.add(ghost.model,mark);ready=false;reason='正在检查位置'
 }
 function select(n:number,ticket?:ShowTicket){
  selected=n;selectedNow=true;turn=range=0;pending=ticket
  if(!fx){
   fx=festivalFX(scene,canvas,cam,sound,false,(x,y,z)=>world.walls.obstructed(x,z,y,.04)||world.structure(x,z,y))
   scene.add(light)
  }
  if(isHand(n)){
   held=createPiece(n)
   carry={model:held.model,lift:.34,grip:held.grip,support:held.support,turn:0}
  }else prepare()
 }
 function position(root:T.Group,yaw:number,pitch:number){
  if(!ghost)return
  const show=pending?.plan
  const m=ghost.model,w=show?.width??footprint(selected),d=show?.depth??depth(selected),wide=isLandscape(selected)
  const small=selected===32||selected===33
  const aim=clamp((show?.range??(selected===26?8.6:wide?5.8:selected===31?3.65:small?2.2:2.85))+range+pitch*1.4,1.62,selected===26?12:9.4)
  // Keep small displays outside the player's silhouette in the default view.
  const side=wide?-.82:selected===24?-1.85:small?-1.46:-1.28
  const x=root.position.x+sin(yaw)*aim+side*cos(yaw),z=root.position.z+cos(yaw)*aim-side*sin(yaw)
  const floor=world.floor(x,z),a=yaw+turn
  const h=floor??root.position.y
  m.position.set(x,h+.024,z);m.rotation.y=a
  mark.position.copy(m.position);mark.rotation.y=a;mark.scale.set(w+.15,1,d+.16)
  const blocked=(u:number,v:number,y:number,r:number)=>world.walls.obstructed(u,v,y,r)||world.structure(u,v,y)
  reason=''
  if(floor===null||Math.abs(h-root.position.y)>1.15)reason='前方没有平地'
  for(let j=1;!reason&&j<=12;j++){
   const k=j/12
   if(blocked(root.position.x+(x-root.position.x)*k,root.position.z+(z-root.position.z)*k,root.position.y+.7+(h-root.position.y)*k,.09))reason='前方有遮挡'
  }
  const steps=Math.ceil(w/.4),rows=show?Math.ceil(d/.46):1
  for(let i=-steps;!reason&&i<=steps;i++)for(let k=-rows;k<=rows;k++){
   const u=x+i*w/steps*cos(a)+k*d/rows*sin(a),v=z-i*w/steps*sin(a)+k*d/rows*cos(a)
   const b=world.floor(u,v)
   if(b===null||Math.abs(b-h)>.24){reason='需要平坦地面';break}
   if(blocked(u,v,h+.25,.13)||blocked(u,v,h+1.1,.12)||
    (show||wide||selected===25||selected===31||selected===34)&&(blocked(u,v,h+2.4,.13)||blocked(u,v,h+3.3,.13))||
    show&&blocked(u,v,h+4.5,.13)){
    reason='周围有遮挡';break
   }
   if(world.bike.visible&&Math.hypot(world.bike.position.x-u,world.bike.position.z-v)<.63){reason='离电动车太近';break}
   if(models.some(it=>{
    const p=it.toy.model
    offset.set(u-p.position.x,0,v-p.position.z).applyAxisAngle(T.Object3D.DEFAULT_UP,-p.rotation.y)
    return Math.abs(offset.x)<(it.show?.width??footprint(it.id))+.12&&Math.abs(offset.z)<(it.show?.depth??depth(it.id))+.12
   })){reason='已有烟花';break}
  }
  ready=!reason;tint(ready);mark.visible=m.visible=true
 }
 function use(){
  if(watching)return
  if(held){
   if(age<0){age=0;sound('light')}
   action=1
   return
  }
  if(!ghost){prepare();return}
  if(!ready){notify(reason+'，拖动转向或换个位置');return}
  const show=pending?.plan
  const count=models.reduce((n,m)=>n+(m.show?.members.length??1),0)
  if(count+(show?.members.length??1)>4){notify('同时最多燃放四件烟花，请稍候再放');return}
  // Invalid placements, cancellations and repeated presses never spend a ticket.
  if(pending&&!pending.onStart()){notify('未能启用烟花券，请检查背包');return}
  restore?.();restore=undefined;mark.removeFromParent()
  ghost.model.visible=true
  const item={id:selected,toy:ghost,age:-fuse,hits:0,show,life:show?showDuration(show):duration(selected)}
  models.push(item);ghost=undefined;ready=false
  if(pending){
   running={item,onFinish:pending.onFinish}
   pending=undefined;watching=true
  }
  crouch=fuse;sound('light')
 }
 function pose(dt:number,t:number,root:T.Group,yaw:number,pitch:number,turnAngle:number):CarryPose|undefined{
  ground=root.position.y
  crouch=Math.max(0,crouch-dt);action=Math.max(0,action-dt/.74)
  if(!held||!carry){
   position(root,yaw,pitch)
   if(!crouch){taper.removeFromParent();return}
   const bend=sin(PI*crouch/fuse)**2
   taper.position.set(-.24,0,.24+.19*bend);taper.rotation.set(1.42+bend,turnAngle,0,'YXZ')
   taper.position.applyAxisAngle(T.Object3D.DEFAULT_UP,turnAngle)
   return {model:taper,lift:.17-.32*bend,turn:turnAngle,crouch:bend}
  }
  const m=carry.model,guitar=selected===4,sword=selected===8,palm=selected===6
  const stroke=sin(action*PI),swing=sin(action*PI*2)*stroke
  carry.turn=turnAngle
  if(selected>=27){
   // Keep both fists level on the pair. The paper sparkler hangs straight
   // down, while the wire can draw a small loop by moving the wrist.
   const pair=selected===27,wire=selected===29,hanging=selected===30
   const loop=wire?.102:0
   carry.lift=(pair?.29:hanging?.37:.4)+.008*sin(2*t)+.065*stroke+loop*stroke*cos(2*PI*action)
   const x=pair?0:hanging?-.49:-.425+loop*swing
   m.position.set(x,0,pair?.298:.31).applyAxisAngle(T.Object3D.DEFAULT_UP,turnAngle)
   const still=pair||hanging
   const roll=still?0:.41+.062*sin(1.63*t)+(wire?.37:.23)*swing
   m.rotation.set(still?0:.28+.05*cos(t*2),turnAngle,roll,'YXZ')
   return carry
  }
  if(selected===21){
   const playing=age>.46&&age<9.7
   const pulse=playing?.009*sin(59*age):0
   carry.lift=.255+.048*stroke+.009*sin(t*3)
   m.position.set(-.044,0,.286-pulse).applyAxisAngle(T.Object3D.DEFAULT_UP,turnAngle)
   m.rotation.set(.805-.174*stroke+.021*cos(t*2)-pulse,turnAngle,.4+.05*sin(t*2.2),'YXZ')
   return carry
  }
  carry.lift=(guitar?.17:.34)+.014*sin(t*2.6)+(guitar?.04:.09)*stroke+(selected===2?.045*sin(t*12):0)
  m.position.set(guitar?-.26:-.34+.072*swing,0,guitar?.38:.35+(palm?.145:.05)*stroke)
  m.position.applyAxisAngle(T.Object3D.DEFAULT_UP,turnAngle)
  const roll=sword||palm?(sword?.66:.46)+.065*sin(t*2.4)+.18*swing:guitar?.036*sin(t*6)+.135*swing:.05+.085*sin(t*3)+.18*swing
  const lift=sword?.89-.25*stroke:palm?.68-.21*stroke:.105+.21*stroke
  m.rotation.set(guitar?0:lift+.025*cos(t*4),turnAngle,roll,'YXZ')
  return carry
 }
 function tick(dt:number,root:T.Group,photo:boolean,clean:boolean){
  if(!fx)return
  if(ghost)mark.visible=ghost.model.visible=!photo&&!clean
  const busy=models.length>0||age>=0||fx.active||light.intensity>0
  if(!busy)return
  fx.begin(dt)
  light.intensity=0
  if(held&&age>=0){
   age+=dt
   if(age>=duration(selected)){
    age=-1;action=0
   }else{
    const source=fx.use(held.model,ground)
    held.animate(age,dt,source,action)
   }
  }
  for(let i=models.length-1;i>=0;i--){
   const item=models[i],{id,toy}=item,m=toy.model
   const t=item.age+=dt,life=item.life
   if(t>=life&&running?.item===item){
    const {onFinish,frame}=running
    if(frame){shot=frame;shotName=item.show!.name}
    running=undefined;watching=false
    onFinish()
   }
   if(t>=life+.62){
    releasePiece(toy);models.splice(i,1);continue
   }
   if(t>=life){m.scale.setScalar(Math.max(.001,1-(t-life)/.62));continue}
   const source=fx.use(m,m.position.y-.02)
   if(t<0){
    const {x,y,z}=toy.fuse??defaultFuse
    source.dot(x,y,z,0xffb128,.27,.93,1)
    for(let j=0;j<Math.ceil(dt*32);j++)
     source.spark(x,y,z,Math.random()-.5,Math.random()+.25,-.8*Math.random(),0xffb544,.075,.26)
    continue
   }
   if(t<dt)sound('crackle')
   if(toy.touch&&toy.touch(m.worldToLocal(local.copy(root.position))))item.hits++
   toy.animate(t,Math.min(t,dt),source,0)
   const snap=item.show?.snap??(id===9?8.3:Infinity)
   if(t>=snap&&t-dt<snap){
    if(running?.item===item)running.capture=true
    else recall=true
   }
  }
  fx.end()
  if(fx.flux>0){
   light.position.copy(fx.hotSpot)
   light.position.y+=.18
   light.color.setHex(0xff973d).lerp(fx.lightColor,selected===21&&age>=0?.83:.45)
   light.intensity=Math.min(5.2,.013*fx.flux)*(.79+.31*Math.random())
  }
 }
 function interact(x:number,y:number){
  const rect=canvas.getBoundingClientRect()
  picker.setFromCamera(pointer.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),cam)
  for(const item of models){
   const {toy,age:t}=item
   if(t<0||t>=item.life||!toy.interact)continue
   inverse.copy(toy.model.matrixWorld).invert()
   if(toy.interact(ray.copy(picker.ray).applyMatrix4(inverse))){item.hits++;return true}
  }
  return false
 }
 function photograph(frame=document.createElement('canvas')){
  frame.width=canvas.width;frame.height=canvas.height
  const ctx=frame.getContext('2d')!
  ctx.drawImage(canvas,0,0);ctx.fillStyle='#0009';ctx.fillRect(0,frame.height-25,265,25)
  ctx.fillStyle='#fff';ctx.font='14px Arial';ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',8,frame.height-7)
  return frame
 }
 function capture(){
  // Save the peak frame now, but only publish the souvenir on completion.
  if(running?.capture){
   running.capture=false
   running.frame=photograph()
   if(watching)notify('已捕捉烟花盛开的瞬间，散场后可在道具栏保存')
  }
  if(!recall)return
  recall=false
  shot=photograph(shot);shotName=''
  if(selectedNow)notify('拍立得快照已留存，可在道具栏保存')
 }
 function save(){
  if(!shot)return
  const a=document.createElement('a')
  a.href=shot.toDataURL('image/png');a.download='网上泉州-'+(shotName||'星光拍立得')+'-'+Date.now()+'.png';a.click()
 }
 function latest(){
  for(let i=models.length-1;i>=0;i--)if(!models[i].show&&models[i].id===selected)return models[i]
 }
 const showName=()=>pending?.plan.name||(watching&&running?.item.show?.name)||''
 function hud(){
  if(pending)return {note:ready?'绿色可放 · X 取消不耗券':reason+' · 请换位置',label:'点燃开演',progress:0}
  if(watching&&running){
   const {age,life}=running.item
   return {note:'剩余 '+Math.ceil(life-age)+' 秒 · P 合影',label:'演出中',progress:(life-age)/(life+fuse)}
  }
  const item=latest(),hits=item?.hits??0
  const remain=age>=0?duration(selected)-age:item?Math.max(0,duration(selected)-item.age):0
  const note=held?age>=0?'再按 J '+pieces[selected-1][2]+' · '+Math.ceil(remain)+' 秒':'按 J 点燃 · 按 P 合影':
   ghost?ready?'拖动选位置 · 绿色可放':reason+' · 请换位置':
   item&&item.age<0?'引线已点燃':item&&selected===17?'点击小怪兽 · 击中 '+hits+' 个':item&&selected===14?'点击或走近泡泡 · 已戳破 '+hits+' 次':item?'燃放中 · '+Math.ceil(remain)+' 秒　P 合影':'可再次摆放'
  return {note,label:held?age>=0?pieces[selected-1][2]:'点燃':ghost?'摆放点燃':'再摆一件',progress:ghost?0:clamp(remain/duration(selected),0,1)}
 }
 return {select,stow,reset,pose,tick,use,hud,interact,capture,save,
  adjust:(step:number)=>{if(!ghost)return;if(step)range=clamp(range+step,-3,4);else turn+=PI/6;ready=false;reason='正在检查位置'},
  get preparingShow(){return pending?.plan.id??''},get activeShow(){return running?.item.show?.id??''},
  get showName(){return showName()},
  get selected(){return selected},get placing(){return !!ghost},get snapshot(){return !!shot},
  get shotName(){return shotName},
  get state(){return {selected,name:showName()||pieces[selected-1][0],equipped:selectedNow,handTime:age,hits:latest()?.hits??0,
   ready,placing:!!ghost,reason,point:ghost?.model.position.toArray(),rotation:turn,snapshot:!!shot,
   placed:models.map(m=>({id:m.id,show:m.show?.id,time:m.age,point:m.toy.model.position.toArray()})),...fx?.stats}}
 }
}
