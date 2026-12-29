import {displayName} from '../avatar'
import './nearby.css'
import * as T from 'three'
import {cast,parseAvatar,type Avatar} from '../avatar'
import {protagonist} from '../performer'
import {icon} from '../actions/icons'
import {openChannel} from './channel'
import {legal,type Pick} from './rules'

type Position={x:number,y:number,z:number,bearing:number}
type Local=Position & {avatar:Avatar,heading:number,free:boolean,lift:number,braking:boolean}
export type LiveRound={
 seat:0|1,site:Position,people:[Avatar,Avatar],names:[string,string]
 lock:(move?:Pick)=>void,leave:(done:boolean)=>void
}
type Options={
 scene:T.Scene,cam:T.PerspectiveCamera,map:string,local:()=>Local
 start:(round:LiveRound)=>void,receive:(move?:Pick)=>void,end:()=>void
 notify:(text:string)=>void
}
type Person={id:string,x:number,y:number,z:number,avatar:Avatar,heading:number,seen:number}
type Offer=Person & {token:string,skin:string,figure?:ReturnType<typeof visitor>}
type Meeting={peer:Person,token:string,phase:'joining'|'playing'}
const range=4,stale=8000
const distance=(a:Position,b:Person)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const nickname=(a:Avatar,id:string)=>displayName(a)+' · '+id.slice(0,3).toUpperCase()
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(16).padStart(2,'0')).join('')
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{20}$/.test(v)
const coord=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1e6

function projection(button:HTMLButtonElement,cam:T.PerspectiveCamera){
 const point=new T.Vector3(),self=new T.Vector3()
 return (pos:{x:number,y:number,z:number,avatar:Avatar},lift:number,me?:Local)=>{
  const a=pos.avatar
  const crown=1.89+.79*(a.legs/100-1)+.89*(a.torso/100-1)+(a.hat===1?.05:0)
  point.set(pos.x,pos.y+crown+lift,pos.z).project(cam)
  button.hidden=point.z>1||point.z< -1||Math.abs(point.x)>.98||Math.abs(point.y)>.94
  if(button.hidden)return
  const x=T.MathUtils.clamp(Math.round(innerWidth*(1+point.x)*.5),99,innerWidth-99)
  const y=Math.max(67,Math.round(innerHeight*(1-point.y)*.5))
  if(me){
   // The local title and a caller's button can coincide at the same spawn.
   // Give the actionable label priority only while the two boxes overlap.
   self.set(me.x,me.y+1.8+me.lift,me.z).project(cam)
   const dx=x-innerWidth*(1+self.x)*.5,dy=y-innerHeight*(1-self.y)*.5
   button.classList.toggle('overTitle',Math.abs(dx)<189&&dy> -78&&dy<58)
  }
  button.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-100%)'
 }
}

// Only the player advertising a round appears on someone else's street.
// Offset coincident spawns for readability, never for the distance check.
function visitor(o:Options,p:Offer,join:()=>void){
 const actor=protagonist(p.avatar.template,p.avatar),root=actor.root
 const button=document.createElement('button')
 button.className='fistOffer nearJoin';button.hidden=true
 button.onclick=join
 document.getElementById('hud')!.prepend(button)
 const project=projection(button,o.cam),target=new T.Vector3()
 o.scene.add(root)
 let phase=0,first=true,last=''
 function draw(dt:number,d:number,overlap:number,me:Local){
  target.set(p.x,p.y,p.z)
  if(d<1.12){
   const side=overlap%2?-1:1
   // Keep a coincident caller in shot on portrait screens and at close zoom.
   const camera=o.cam.matrixWorld,view=o.cam.matrixWorldInverse.elements
   const depth=-(view[2]*p.x+view[6]*(p.y+1.6)+view[10]*p.z+view[14])
   const halfWidth=Math.max(0,depth)/o.cam.projectionMatrix.elements[0]
   const spacing=T.MathUtils.clamp(halfWidth*.55,.68,1.84)
   const gap=side*(spacing+Math.floor(overlap/2)*.86)*(1-T.MathUtils.smoothstep(d,.12,1.12))
   target.x-=gap*camera.elements[0];target.z-=gap*camera.elements[2]
  }
  const step=root.position.distanceTo(target)
  if(first||step>5)root.position.copy(target)
  const k=1-Math.exp(-13*dt)
  root.position.lerp(target,k)
  const diff=p.heading-root.rotation.y
  root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(first?1:k)
  phase+=Math.min(step*k,.52)*5.2
  actor.pose(phase,first?0:Math.min(step*2.7,.92),0)
  first=false
  const {x,y,z}=root.position
  project({x,y,z,avatar:p.avatar},0,me)
  return !button.hidden
 }
 function label(inRange:boolean,selected:boolean,multiple:boolean,braking:boolean){
  const ready=inRange&&!braking
  const key=[ready,inRange,selected,multiple].join('/')
  if(last===key)return
  last=key
  button.dataset.ready=String(ready&&selected)
  button.disabled=!ready
  const keycap=selected?'<kbd>空格</kbd> 加入':multiple?'<kbd>9</kbd> 换人':'加入'
  const hint=ready?keycap:inRange?'停车加入':'靠近加入'
  button.innerHTML=icon('duel')+'<span>闽南划拳　'+hint+'</span><small>'+
   displayName(p.avatar)+' · '+(inRange?'输家喝啤酒':'走到 4 米内')+'</small>'
 }
 function dispose(){root.removeFromParent();actor.dispose();button.remove()}
 return {draw,label,dispose,button}
}

export function createNearby(o:Options){
 const hostTag=document.getElementById('nearHost') as HTMLButtonElement
 const ownHead=projection(hostTag,o.cam)
 hostTag.innerHTML=icon('duel')+'<span>闽南划拳 · 等人加入</span><small>对方按空格加入　Esc 收起</small>'
 let channel:ReturnType<typeof openChannel>|undefined,meeting:Meeting|undefined
 let id='',offer='',lastSent=0,lastPose='',selected='',retry=0,ticker=0
 const hosts=new Map<string,Offer>()
 let choices:Offer[]=[],chosen:Offer|undefined
 function send(kind:string,data:object={}){
  channel?.send({map:o.map,from:id,kind,...data})
 }
 function tell(m:Meeting,kind:string,data:object={}){
  send(kind,{to:m.peer.id,token:m.token,...data})
 }
 function forget(p:Offer){
  p.figure?.dispose();p.figure=undefined
  if(chosen===p)chosen=undefined
  hosts.delete(p.id)
 }
 function hideVisitors(){
  for(const p of hosts.values()){p.figure?.dispose();p.figure=undefined}
  choices=[];chosen=undefined;selected=''
 }
 function end(text:string,reply?:string){
  const m=meeting
  if(!m)return
  meeting=undefined
  if(reply)tell(m,reply)
  if(m.phase==='playing')o.end()
  if(text)o.notify(text)
 }
 function cancel(){
  if(offer){send('withdraw',{token:offer});offer='';hostTag.hidden=true}
  if(meeting?.phase==='joining')end('','cancel')
 }
 hostTag.onclick=cancel
 function pose(me:Local){
  const {x,y,z,heading,avatar}=me
  const {model,nickname,...publicLook}=avatar
  return {x,y,z,heading,avatar:publicLook}
 }
 // Passive listeners send no position or appearance. Only a host broadcasts
 // a pose, and only the joining player replies with their own.
 function maintain(){
  const now=performance.now()
  for(const p of hosts.values())if(now-p.seen>stale)forget(p)
  if(meeting){
   const m=meeting
   if(now-m.peer.seen>stale){end('对方已离开','cancel');return}
   if(m.phase==='joining'){
    const me=o.local()
    if(!me.free||distance(me,m.peer)>range)end('已取消加入','cancel')
   }else if(now-lastSent>=1200){lastSent=now;tell(m,'pulse')}
  }
  if(!offer)return
  const me=o.local()
  if(!me.free){cancel();return}
  const key=[me.x,me.y,me.z,me.heading].join('/')
  if(now-lastSent<(key===lastPose?900:125))return
  lastSent=now;lastPose=key
  send('offer',{...pose(me),token:offer})
 }
 function host(){
  if(meeting||!o.local().free)return
  if(!channel)connect()
  if(!channel){o.notify('暂时无法招呼附近玩家，按 I 可本地划拳');return}
  hideVisitors()
  offer=offer||uid()
  lastSent=-Infinity
  maintain()
  const me=o.local()
  ownHead(me,me.lift)
 }
 function join(p:Offer){
  const me=o.local(),now=performance.now()
  if(!channel||offer||meeting||!me.free||me.braking||p.figure?.button.hidden!==false||
   hosts.get(p.id)!==p||distance(me,p)>range||now-p.seen>stale)return
  const {id,x,y,z,avatar,heading}=p
  meeting={peer:{id,x,y,z,avatar,heading,seen:now},token:p.token,phase:'joining'}
  hideVisitors()
  tell(meeting,'join',pose(me))
 }
 function start(m:Meeting,seat:0|1,site:Position){
  const me=o.local(),other=m.peer
  m.phase='playing';m.peer.seen=lastSent=performance.now()
  const mine=nickname(me.avatar,id),theirs=nickname(other.avatar,other.id)
  hostTag.hidden=true;hideVisitors()
  o.start({
   seat,site,people:seat?[other.avatar,me.avatar]:[me.avatar,other.avatar],
   names:seat?[theirs,mine]:[mine,theirs],
   lock(move){if(meeting===m)tell(m,move?'move':'locked',move)},
   leave(done){if(meeting===m)end('',done?'done':'cancel')}
  })
 }
 function receive(value:unknown){
  if(!channel||!value||typeof value!=='object')return
  const v=value as Record<string,unknown>,{from,kind,x,y,z,heading,token}=v
  if(v.map!==o.map||!validId(from)||from===id||!validId(token))return
  const now=performance.now(),p=hosts.get(from)
  if(kind==='offer'||kind==='join'){
   if(!coord(x)||!coord(y)||!coord(z)||!coord(heading))return
   const avatar=parseAvatar(v.avatar)
   const peer={id:from,x,y,z,heading,avatar,seen:now}
   if(kind==='offer'){
    if(!p&&hosts.size>=32)return
    const skin=JSON.stringify(avatar)
    if(p&&p.token===token&&p.skin===skin)Object.assign(p,peer)
    else{
     if(p)forget(p)
     hosts.set(from,{...peer,token,skin})
    }
   }else if(v.to===id){
    const me=o.local()
    // Consume this specific offer before replying. Simultaneous joiners
    // cannot claim the other seat or accidentally join a later round.
    if(offer!==token||meeting||!me.free||distance(me,peer)>range){
     send('busy',{to:from,token});return
    }
    offer=''
    meeting={peer,token,phase:'playing'}
    const site={x:me.x,y:me.y,z:me.z,bearing:me.bearing}
    tell(meeting,'start',site);start(meeting,0,site)
   }
   return
  }
  const m=meeting
  if(kind==='withdraw'||kind==='start'){
   if(p?.token===token)forget(p)
   if(m?.phase==='joining'&&m.peer.id===from&&m.token===token&&v.to!==id)
    end(kind==='start'?'已有玩家加入':'对方已收起招呼')
  }
  if(!m||v.to!==id||m.peer.id!==from||token!==m.token)return
  if(kind==='cancel'||kind==='busy'||kind==='done'){
   end(kind==='done'?'本局已结束':kind==='busy'?'这局已有人加入或已结束':'对方已退出划拳')
  }else if(kind==='start'&&m.phase==='joining'){
   const me=o.local()
   if(!me.free||!coord(x)||!coord(y)||!coord(z)||!coord(v.bearing)||Math.hypot(x-me.x,y-me.y,z-me.z)>range){
    end('已离开划拳范围','cancel');return
   }
   start(m,1,{x,y,z,bearing:v.bearing})
  }else if(m.phase==='playing'){
   m.peer.seen=now
   if(kind==='locked')o.receive()
   if(kind==='move'){
    const move={hand:v.hand as number,call:v.call as number}
    if(legal(move))o.receive(move)
   }
  }
 }
 function stop(){
  clearInterval(ticker);clearTimeout(retry)
  cancel();end('','cancel')
  channel?.close();channel=undefined
  hideVisitors();hosts.clear()
 }
 function connect(){
  if(channel)return
  clearTimeout(retry)
  channel=openChannel(receive,()=>{
   const active=!!(offer||meeting)
   stop()
   if(active)o.notify('划拳连接中断，请稍后重新招呼')
   if(location.pathname.startsWith('/duel-room/'))retry=window.setTimeout(connect,4000)
  })
  id=uid()
  // A waiting tab may have a suspended render loop.
  ticker=window.setInterval(maintain,650)
 }
 window.addEventListener('pagehide',stop)
 window.addEventListener('pageshow',connect)
 connect()
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||(!offer&&!meeting&&!chosen)||!o.local().free)return
  const key=e.code,leave=key==='Escape'&&(offer||meeting?.phase==='joining')
  const cycle=(key==='Digit9'||key==='Numpad9')&&choices.length>1
  const enter=key==='Space'&&chosen?.figure?.button.dataset.ready==='true'&&!o.local().braking
  if(!leave&&!cycle&&!enter)return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(leave)cancel()
  else if(cycle){selected=choices[(choices.indexOf(chosen!)+1)%choices.length].id;choose(false)}
  else if(chosen)join(chosen)
 },true)
 function choose(braking:boolean){
  chosen=choices.find(p=>p.id===selected)??choices[0]
  if(!chosen||chosen.id!==selected)selected=''
  for(const p of hosts.values())p.figure?.label(choices.includes(p),p===chosen,choices.length>1,braking)
 }
 function tick(dt:number){
  if(!channel)return
  maintain()
  if(!offer&&!hosts.size){choices.length=0;return}
  const me=o.local()
  if(offer){
   ownHead(me,me.lift)
   return
  }
  if(meeting||!me.free){hideVisitors();return}
  choices.length=0
  let overlap=0
  for(const p of hosts.values()){
   const d=distance(me,p)
   if(d>18){p.figure?.dispose();p.figure=undefined;continue}
   p.figure??=visitor(o,p,()=>join(p))
   if(p.figure.draw(dt,d,d<1.12?overlap++:0,me)&&d<=range)choices.push(p)
  }
  choices.sort((a,b)=>distance(me,a)-distance(me,b))
  choose(me.braking)
 }
 return {tick,host,cancel,get hosting(){return !!offer},get state(){
  const me=o.local()
  return {enabled:!!channel,phase:meeting?.phase??(offer?'hosting':'idle'),count:hosts.size,
   nearest:hosts.size?Math.min(...Array.from(hosts.values(),p=>distance(me,p))):null}
 }}
}
