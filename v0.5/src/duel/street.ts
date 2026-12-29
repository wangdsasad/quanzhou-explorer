import * as T from 'three'
import type {protagonist} from '../performer'
import {performanceStage,type Placement} from './stage'
import type {Avatar} from '../avatar'
import type {Outcome,Phase,Seats} from './rules'

type Ground={
 floor:(x:number,z:number)=>number|null
 free:(x:number,z:number,r:number)=>boolean
 wall:(x:number,z:number,y:number)=>boolean
}
type Player=ReturnType<typeof protagonist>
const {sin,cos,atan2,PI,abs,min,max,hypot}=Math
const {clamp,smoothstep,lerp}=T.MathUtils
const $=(id:string)=>document.getElementById(id)!

// Keep the player's feet at the same map coordinates. Try the other person's
// footprint, the arm span between them and the sight line to the street.
function clearArm(site:Placement,a:number,pitch:number,d:number,ground:Ground,lift=1){
 const x=sin(a)*cos(pitch),z=cos(a)*cos(pitch),y=sin(pitch)
 for(let r=.18;r<d+.12;r+=.12){
  if(ground.wall(site.x+x*r,site.z+z*r,site.y+lift+site.rise*.5+y*r))return max(.15,r-.19)
 }
 return d
}
function findPair(x:number,y:number,z:number,bearing:number,g:Ground){
 let best=-Infinity,choice:Placement={x,y,z,yaw:bearing,rise:0}
 for(let i=0;i<32;i++){
  const turn=(i%2?1:-1)*Math.ceil(i/2)*PI/16,a=bearing+turn
  const dx=.67*cos(a),dz=-.67*sin(a),u=x+2*dx,v=z+2*dz
  const h=g.floor(u,v),rise=(h??y)-y
  const candidate={x:x+dx,y,z:z+dz,yaw:a,rise:clamp(rise,-.22,.22)}
  const clear=clearArm(candidate,a,.19,4.1,g)
  const score=(g.free(u,v,.38)?32:0)+(g.free(x+dx,z+dz,.27)?18:0)+
   (abs(rise)<.13?10:0)+min(clear,3.8)*3-abs(turn)*1.8-min(abs(rise)*24,12)
  if(score>best){best=score;choice=candidate}
  if(score>71.2)break
 }
 return choice
}

export function streetDuel(scene:T.Scene,cam:T.PerspectiveCamera,world:HTMLCanvasElement,ground:Ground){
 const stage=performanceStage(scene)
 const before=new T.Vector3(),rotation=new T.Quaternion(),scratch=new T.Vector3()
 const tags=[$('duelLeft'),$('duelRight')],words=Array.from($('duelWords').children) as HTMLElement[]
 const center=$('duelCount')
 let site:Placement,player:Player,active=false
 let fov=60,pan=0,tilt=.19,scale=1,elapsed=0
 let pointer=-1,lastX=0,lastY=0
 function release(){
  if(pointer!==-1&&world.hasPointerCapture(pointer))world.releasePointerCapture(pointer)
  pointer=-1
 }
 // Capture just camera gestures on the game canvas. The street, photo and
 // flight controllers get exactly their previous inputs back on exit.
 function drag(e:PointerEvent){
  if(!active)return
  e.stopImmediatePropagation()
  if(e.type==='pointerdown'&&pointer<0){
   lastX=e.clientX;lastY=e.clientY;pointer=e.pointerId
   world.setPointerCapture(pointer)
  }else if(pointer===e.pointerId){
   if(e.type==='pointermove'){
    pan-=.005*(e.clientX-lastX)
    tilt=clamp(tilt+.004*(e.clientY-lastY),-.09,1.1)
    lastX=e.clientX;lastY=e.clientY
   }else release()
  }
 }
 for(const k of ['pointerdown','pointermove','pointerup','pointercancel'] as const)world.addEventListener(k,drag,true)
 world.addEventListener('wheel',e=>{
  if(!active||e.ctrlKey)return
  e.stopImmediatePropagation();e.preventDefault()
  scale=clamp(scale*Math.exp(.00094*e.deltaY),.72,1.74)
 },{capture:true,passive:false})
 world.addEventListener('dblclick',e=>{
  if(!active)return
  e.stopImmediatePropagation();pan=0;tilt=.19;scale=1
 },true)
 function place(actor:Player,x:number,y:number,z:number,bearing:number){
  player=actor;active=true
  before.copy(cam.position);rotation.copy(cam.quaternion);fov=cam.fov
  site=findPair(x,y,z,bearing,ground)
  const diff=site.yaw-bearing
  // Ease out of the normal follow camera. Never fly through buildings from
  // a remote aerial viewpoint or interpolate through a wall behind us.
  elapsed=abs(diff)<.78&&hypot(x-before.x,z-before.z)<17&&abs(before.y-y)<7?0:1
  pan=0;scale=1;tilt=.19
  return site
 }
 function begin(left:Avatar,right:Avatar,seat:0|1=0){stage.begin(left,right,player,site,seat)}
 function draw(dt:number,phase:Phase,t:number,time:number,win:Outcome,moves?:Seats){
  const view=stage.draw(phase,t,time,win,moves)
  elapsed+=dt
  const enter=smoothstep(elapsed,0,.38),zoom=view.zoom
  const span=scale*max(3.23/(1+zoom),2.84/cam.aspect/(1+zoom*.41))
  const lift=.985+zoom*.67,desired=3.84*scale
  let angle=site.yaw+pan,arm=clearArm(site,angle,tilt,desired,ground,lift)
  // For a wall directly behind the lens, slide the orbit to the nearest
  // unobstructed angle. A shorter arm alone would clip one of the players.
  if(arm<1.65){
   for(let i=1;i<=32&&arm<1.65;i++){
    const a=site.yaw+pan+(i%2?1:-1)*Math.ceil(i/2)*PI/16
    const distance=clearArm(site,a,tilt,desired,ground,lift)
    if(distance>arm){angle=a;arm=distance}
   }
   pan=angle-site.yaw
  }
  const height=site.y+site.rise*.5+lift
  const dx=sin(angle),dz=cos(angle)
  cam.position.set(site.x+arm*dx*cos(tilt),height+arm*sin(tilt),site.z+arm*dz*cos(tilt))
  cam.lookAt(site.x+view.kick*dz,height,site.z-view.kick*dx)
  const lens=clamp(360/PI*Math.atan(span/(2*arm)),22,105)
  if(enter<1){
   cam.position.lerp(before,1-enter)
   cam.quaternion.slerp(rotation,1-enter)
  }
  cam.fov=lerp(fov,lens,enter);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const w=innerWidth,h=innerHeight
  let midX=0,midY=0,prevX=0,prevY=0
  for(let i=0;i<2;i++){
   scratch.copy(i?view.right:view.left).project(cam)
   const x=clamp((1+scratch.x)*w*.5,51,w-51)
   let y=clamp((1-scratch.y)*h*.5,88,h-116)
   if(i&&abs(x-prevX)<104&&abs(y-prevY)<34)y=prevY+36
   prevX=x;prevY=y;midX+=x*.5;midY+=y*.5
   const offset='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
   tags[i].style.transform=offset+' translate(-50%,-50%)'
   tags[i].style.opacity=String(enter)
   words[i].style.transform=offset+' translate(-50%,-142%) rotate('+(i?6:-6)+'deg)'
  }
  center.style.transform='translate3d('+Math.round(midX)+'px,'+Math.round(midY+h*.09)+'px,0) translate(-50%,-50%)'
 }
 function end(){
  active=false;release();stage.end()
  cam.position.copy(before);cam.quaternion.copy(rotation);cam.fov=fov
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 return {place,begin,draw,end,get site(){return site}}
}
