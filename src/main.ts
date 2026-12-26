import * as T from 'three'
import {Region,Bounds,Pen,clamp,min,max,abs,hypot,atan2,PI,sin,cos,lit} from './geometry'
import {prepareArt} from './art'
import {city} from './city'
import {monastery,clockTower} from './landmarks'
import {scooter,traveler,streetLife} from './actors'
import {sky} from './sky'
import {drawMaps,places,stops} from './map'
const $=<A extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as A
const world=$<HTMLCanvasElement>('world'),panel=$<HTMLDialogElement>('panel')
const angle=(a:number)=>atan2(sin(a),cos(a))
const mixAngle=(a:number,b:number,t:number)=>a+angle(b-a)*t
const keys=new Set<string>()
const held=(...names:string[])=>Number(names.some(n=>keys.has(n)))
const set=(id:string,text:string)=>{if($(id).textContent!==text)$(id).textContent=text}
let noticeTimer=0
function notify(msg:string){
 set('notice',msg);$('notice').style.opacity='1'
 clearTimeout(noticeTimer);noticeTimer=window.setTimeout(()=>$('notice').style.opacity='0',2300)
}
function shortcuts(items:string[][]){return items.map(([k,v])=>'<span><kbd>'+k+'</kbd>'+v+'</span>').join('')}
const info=[['W A S D','移动'],['Shift','奔跑'],['空格','跳跃'],['E','骑车 / 下车'],['拖动','环顾'],['滚轮','拉近 / 拉远'],['W / S','加速 / 刹车倒车'],['A / D','转向'],['F','沿西街巡航'],['空格','手刹'],['M','地图 / 快速前往'],['N','切换时段'],['P','拍照 / 退出拍照'],['R','复位到钟楼'],['H','打开操作指南'],['Esc','关闭面板']]
$('keys').innerHTML=shortcuts(info)
function hints(ride:boolean){
 $('tips').innerHTML=shortcuts(ride?[['W S','加减速'],['A D','转向'],['空格','手刹'],['E','下车'],['F','巡航'],['R','复位']]:[info[0],info[1],info[2],['E','骑车'],['拖动','环顾'],['R','复位']])
}
async function start(){
 const embedded=document.getElementById('district')?.textContent
 const data:Region=embedded?JSON.parse(embedded):await (await fetch('/west.json')).json()
 if(embedded)$<HTMLAnchorElement>('dataLink').href=URL.createObjectURL(new Blob([embedded],{type:'application/json'}))
 const renderer=new T.WebGLRenderer({canvas:world,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.075,550)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
  renderer.setPixelRatio(min(devicePixelRatio,1.5,Math.sqrt(3000000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight,false)
 }
 resize();addEventListener('resize',resize)
 prepareArt()
 const walls=new Bounds(),stream=city(scene,data,walls),clock=clockTower(scene,walls),temple=monastery(scene,data,walls)
 const daylight=sky(scene,cam),map=drawMaps(data),life=streetLife(scene,data)
 const player=traveler(),bike=scooter(),recipient=traveler(0xb95539,false,0xecc17a)
 recipient.root.position.set(-560.1,0,-97);recipient.root.rotation.y=-.48
 scene.add(player.root,bike,recipient.root)
 const uplight=new T.PointLight(0xffbf64,0,17,1.7)
 uplight.position.set(6.1,6.5,3.2);scene.add(uplight)
 const p=new Pen()
 for(let j=0;j<24;j++){
  const a=j*PI/12
  p.box(cos(a)*1.57,.042,sin(a)*1.57,.33,.02,.078,0xffca54,0,-a+PI/2,0,lit)
 }
 const circle=p.finish()
 scene.add(circle)
 const [left,north,right,south]=data.limits
 const pos={x:0,z:0},free=new T.Vector3(),dir=new T.Vector3()
 let yaw=0,pitch=.065,distance=6.05,heading=0,stage=0,hour=15.64,time=0,step=0,phase=0,jump=0,vy=0,ride=false,speed=0,drag=false,photo=false,cruise=0,lastDrag=-100
 let oldYaw=0,oldPitch=0,borderTime=-5
 const west=data.roads.find(v=>v.id==='166164157')!.p
 const track:[[number,number],...[number,number][]]=[[24,8.4],[15,6.9],[6,6],[1,5.65],[-4.6,5.06],[-8,3.1],...west]
 function routeZ(x:number){
  const j=max(1,track.findIndex(([u])=>u<=x))
  if(x<track.at(-1)![0])return track.at(-1)![1]
  const [a,b]=track[j-1],[c,d]=track[j]
  return b+(x-a)*(d-b)/(c-a)
 }
 function spawn(i=0){
  const [,x,z,a]=places[i]
  pos.x=x;pos.z=z;yaw=heading=a;pitch=i===0?.065:i===3?.07:i>=4?.178:i===2?.042:-.105;distance=i===2?4.8:6.55
  speed=jump=vy=cruise=step=0;ride=false;bike.visible=true;lastDrag=-100;hints(false)
  bike.position.set(x-cos(a)*1.73,0,z+sin(a)*1.73)
  bike.rotation.y=a+.19
  if(walls.obstructed(bike.position.x,bike.position.z,0,.59))bike.position.set(x,0,z)
  keys.clear()
 }
 spawn()
 const locationName=()=>{
  const {x,z}=pos
  if(hypot(x+562,z+94)<17)return '开元寺 · 山门'
  if(hypot(x,z)<29)return '泉州钟楼'
  if(z<routeZ(x)-10&&hypot(x+471,z+125)<64)return '镇国塔 · 东塔'
  if(z<routeZ(x)-10&&hypot(x+679,z+157)<66)return '仁寿塔 · 西塔'
  if(hypot(x+229,z+102)<20)return '小西埕'
  if(x<-426&&x>-704&&z<routeZ(x)-6&&z>-310)return '开元寺'
  if(x<0&&abs(z-routeZ(x))<9)return '西街'
  let nearest=13,name='鲤城古巷'
  for(const r of data.roads)if(r.n)for(let j=1;j<r.p.length;j++){
   const [u,v]=r.p[j-1],[a,b]=r.p[j]
   const dot=clamp(((x-u)*(a-u)+(z-v)*(b-v))/((a-u)**2+(b-v)**2),0,1)
   const d=hypot(x-u-dot*(a-u),z-v-dot*(b-v))
   if(d<nearest){nearest=d;name=r.n}
  }
  return name
 }
 function toggleRide(){
  if(jump>0)return
  if(!ride){
   if(walls.obstructed(pos.x,pos.z,0,.54)){notify('这里太窄，往路中间走两步再骑车');return}
   heading=yaw;speed=0;ride=true;pitch=-.135
   if(abs(pos.z-routeZ(pos.x))<4&&pos.x<23&&pos.x>-720)notify('按 F 沿西街自动骑行，再按一次取消')
  }else{
   ride=false;speed=cruise=0
   for(const t of [1,-1]){
    const x=pos.x-cos(heading)*t*1.13,z=pos.z+sin(heading)*t*1.13
    if(!walls.obstructed(x,z,0,.4)){pos.x=x;pos.z=z;break}
   }
  }
  hints(ride)
 }
 function auto(){
  if(cruise){cruise=0;notify('已退出巡航');return}
  if(pos.x>24||pos.x<-719||abs(pos.z-routeZ(pos.x))>6.3){notify('回到西街主路上即可巡航');return}
  if(!ride)toggleRide()
  if(!ride)return
  cruise=sin(heading)>0||stage===2&&abs(pos.x+562)<14&&abs(sin(heading))<.3?1:-1
  if(pos.x<-708)cruise=1
  if(pos.x>10)cruise=-1
  notify(cruise===1?'沿西街返回钟楼':'沿西街向西骑行')
 }
 function open(kind:string){
  if(panel.open){panel.close();return}
  keys.clear();drag=false
  $('instructions').hidden=kind!=='help';$('atlas').hidden=kind==='help'
  if(kind!=='help')map(pos.x,pos.z,yaw,stage,true)
  panel.showModal()
 }
 places.forEach(([title],i)=>{
  const b=document.createElement('button');b.textContent=title
  b.onclick=()=>{panel.close();spawn(i);notify('已到达 · '+title)}
  $('go').append(b)
 })
 $('close').onclick=()=>panel.close()
 panel.onclick=e=>{if(e.target===panel&&e.offsetX<0)panel.close()}
 for(const id of ['help','locate','map','mission'])$(id).onclick=()=>open(id)
 function changeTime(){
  hour=hour>=19||hour<6?8:hour<14?15.5:hour<17.75?18:20
  notify(hour===8?'晨光':hour===18?'日落':hour===20?'灯火初上':'午后')
 }
 $('time').onclick=changeTime
 function togglePhoto(){
  photo=!photo;keys.clear();drag=false
  if(photo){
   oldYaw=yaw;oldPitch=pitch;free.copy(cam.position)
  }else{
   yaw=oldYaw;pitch=oldPitch;cam.fov=60;cam.updateProjectionMatrix()
  }
  $('hud').hidden=photo;$('photo').hidden=!photo
  player.root.visible=!photo
  if(ride)bike.visible=!photo
  $('notice').style.opacity='0'
 }
 $('camera').onclick=togglePhoto;$('quit').onclick=togglePhoto
 function shoot(){
  renderer.render(scene,cam)
  const out=document.createElement('canvas');out.width=world.width;out.height=world.height
  const ctx=out.getContext('2d')!
  ctx.drawImage(world,0,0);ctx.font='14px Arial';ctx.fillStyle='#0008';ctx.fillRect(0,out.height-26,274,26)
  ctx.fillStyle='white';ctx.fillText('© OpenStreetMap contributors · ODbL 1.0',8,out.height-8)
  const a=document.createElement('a');a.href=out.toDataURL('image/png');a.download='西街见-'+locationName()+'-'+Date.now()+'.png';a.click()
  notify('照片已保存')
 }
 $('shoot').onclick=shoot
 world.addEventListener('pointerdown',e=>{world.setPointerCapture(e.pointerId);drag=true})
 world.addEventListener('lostpointercapture',()=>drag=false)
 world.addEventListener('pointermove',e=>{
  if(drag){yaw-=e.movementX*.0041;pitch=clamp(pitch-e.movementY*.0034,photo?-1.55:-1.13,photo?1.55:.98);lastDrag=time}
 })
 world.oncontextmenu=e=>e.preventDefault()
 world.onwheel=e=>{
  if(photo){cam.fov=clamp(cam.fov+e.deltaY*.036,24,94);cam.updateProjectionMatrix()}
  else distance=clamp(distance+e.deltaY*.005,2.35,10)
 }
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.code
  if(panel.open){if(k==='KeyM'||k==='KeyH')panel.close();return}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(k))e.preventDefault()
  keys.add(k)
  if(e.repeat)return
  if(k==='KeyP'||(k==='Escape'&&photo)){togglePhoto();return}
  if(k==='KeyN'){changeTime();return}
  if(photo){if(k==='Enter')shoot();return}
  if(k==='KeyR'){spawn();notify('已回到钟楼')}
  if(k==='KeyH'||k==='Escape')open('help')
  if(k==='KeyM')open('map')
  if(k==='KeyE')toggleRide()
  if(k==='KeyF')auto()
  if(k==='Space'&&!ride&&jump===0)vy=6.3
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',()=>{keys.clear();drag=false;cruise=0;speed=0})
 function update(dt:number){
  const f=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),s=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  const run=held('ShiftLeft','ShiftRight')
  if(photo){
   const k=dt*(run?21:6)
   free.x+=k*(f*sin(yaw)-s*cos(yaw));free.z+=k*(f*cos(yaw)+s*sin(yaw));free.y+=k*(held('KeyE')-held('KeyQ'))
   free.y=clamp(free.y,.32,82);free.x=clamp(free.x,pos.x-75,pos.x+75);free.z=clamp(free.z,pos.z-75,pos.z+75)
   return
  }
  const oldX=pos.x,oldZ=pos.z
  if(ride){
   if(f||s||held('Space'))cruise=0
   if(cruise){
    if(cruise===1&&pos.x>=16||cruise===-1&&pos.x<=-714){
     cruise=speed=0;heading+=PI;yaw=heading;notify('已到达，按 F 反向巡航')
    }else{
     const target=pos.x+cruise*3.7
     heading=atan2(cruise*3.7,routeZ(target)-pos.z)
     speed=min(11.5,speed+dt*6)
    }
   }else{
    speed=clamp(speed+f*dt*(speed*f<0?11:6),-4,12.5)
    if(!f||held('Space'))speed=Math.sign(speed)*max(0,abs(speed)-(held('Space')?22:3.95)*dt)
    heading-=s*dt*(abs(speed)>7?1.44:2.12)*(speed<-.01?-1:1)
   }
   if(f===1&&!s&&!cruise&&(pos.x<10||sin(heading)<0)&&pos.x<21&&pos.x>-714&&abs(pos.z-routeZ(pos.x))<3.42){
    // Light steering assistance along the curved main street. Steering always overrides it.
    const ahead=pos.x+Math.sign(sin(heading))*5.8
    const bearing=atan2(ahead-pos.x,routeZ(ahead)-pos.z)
    if(abs(angle(bearing-heading))<.6)heading=mixAngle(heading,bearing,min(1,dt*4.5))
   }
   if(!drag&&time-lastDrag>.78)yaw=mixAngle(yaw,heading,min(1,dt*6))
   pos.x+=sin(heading)*speed*dt;pos.z+=cos(heading)*speed*dt
  }else{
   // When leaving the spawn, follow the bend around the planted roundabout.
   // Manual camera input, strafing or reversing restores fully free movement.
   if(lastDrag<0&&f===1&&!s&&!drag&&pos.x<22&&pos.x>-715&&sin(yaw)<-.8&&abs(pos.z-routeZ(pos.x))<3.3){
    const along=atan2(-4.1,routeZ(pos.x-4.1)-pos.z)
    yaw=mixAngle(yaw,along,min(1,dt*3))
   }
   const v=(run?6.2:3.47)*dt/max(1,hypot(f,s))
   pos.x+=(sin(yaw)*f-cos(yaw)*s)*v;pos.z+=(cos(yaw)*f+sin(yaw)*s)*v
   if(f||s)heading=mixAngle(heading,atan2(pos.x-oldX,pos.z-oldZ),min(1,dt*14))
   vy-=16*dt;jump=max(0,jump+vy*dt);if(!jump)vy=0
   const moving=hypot(f,s)>0
   step+=((moving?(run?.98:.69):0)-step)*min(1,dt*16)
   phase+=dt*(run?12:8.94)
  }
  walls.solve(pos,ride?.539:.31,jump)
  if(pos.x<left||pos.x>right||pos.z<north||pos.z>south){
   if(time-borderTime>3){notify('已到当前街区边界');borderTime=time}
   pos.x=clamp(pos.x,left,right);pos.z=clamp(pos.z,north,south)
  }
  if(ride&&hypot(pos.x-oldX,pos.z-oldZ)<abs(speed*dt)*.17){speed=0;cruise=0}
  if(stops[stage]&&hypot(pos.x-stops[stage][0],pos.z-stops[stage][1])<(stage?10.4:4.8)){
   stage++
   notify(stage===1?'收到家书，沿西街继续向西':'家书已送达 · 获得「西街信使」纪念章')
   if(stage===2){
    if(cruise){heading=PI+.18;yaw=heading;pitch=.058}
    cruise=speed=0
   }
  }
 }
 function camera(){
  dir.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
  if(photo)cam.position.copy(free)
  else{
   const h=(ride?2.4:min(2.34,1.02+distance*.225))+jump*.56
   const reach=distance+(ride?.72:0)
   const yEnd=h-(sin(pitch)-.065)*reach*.88
   const back=reach*cos(pitch)
   let t=1
   for(let i=1;i<=40;i++){
    const f=i/40
    if(walls.obstructed(pos.x-sin(yaw)*back*f,pos.z-cos(yaw)*back*f,1.56+jump+(yEnd-1.56-jump)*f,.16)){t=max(.03,f-.04);break}
   }
   cam.position.set(pos.x-sin(yaw)*back*t,max(.32,1.56+jump+(yEnd-1.56-jump)*t),pos.z-cos(yaw)*back*t)
   if(t<.995||reach<4.5){
    const look=new T.Vector3(pos.x-cam.position.x,1.26+jump-cam.position.y,pos.z-cam.position.z).normalize()
    dir.lerp(look,clamp(max((1-t)*2.4,(4.5-reach)*.36),0,1)).normalize()
   }
   player.root.visible=t*reach>1.86
   bike.visible=!ride||player.root.visible
  }
  cam.lookAt(cam.position.clone().add(dir));cam.updateMatrixWorld()
 }
 let hudTime=-1
 function ui(){
  const {x,z}=pos,target=stops[stage]
  circle.visible=!!target&&!photo
  if(photo)return
  const guide=$('guide')
  guide.hidden=!target||abs(z-routeZ(x))>35
  if(target){
   const [u,v]=target,dist=hypot(x-u,z-v)
   circle.position.set(u,0,v)
   const projected=new T.Vector3(u,2.7+.14*sin(time*3),v).project(cam)
   const forward=(u-x)*sin(yaw)+(v-z)*cos(yaw)
   const side=-(u-x)*cos(yaw)+(v-z)*sin(yaw)
   const cx=forward>0?clamp((projected.x+1)*.5,.055,.945):side>0?.945:.055
   const cy=forward>0?clamp((1-projected.y)*.5-min(.116,dist/740),.32,.68):.47
   guide.style.left=cx*100+'%';guide.style.top=cy*100+'%'
   guide.querySelector('span')!.textContent=Math.round(dist)+' m'
   set('distance',Math.round(dist)+' m');set('task',stage?'送到开元寺山门':'到西街茶铺取信')
  }else{set('job','西街信使');set('distance','✓');set('task','家书已送达 · 自由漫游')}
  if(time-hudTime<.095)return
  hudTime=time
  map(x,z,yaw,stage)
  $('time').querySelector('strong')!.textContent=[Math.floor(hour),Math.floor(hour*60)%60].map(n=>String(n).padStart(2,'0')).join(':')
  $('time').querySelector('use')!.setAttribute('href',hour>=6&&hour<18.5?'#i-sun':'#i-moon')
  set('drive',ride?(cruise?'巡航中　':'')+Math.round(abs(speed)*3.6)+' km/h':'')
  set('location-name',locationName())
  const nearBike=!ride&&hypot(x-bike.position.x,z-bike.position.z)<3
  const onWest=x<24&&x>-719&&abs(z-routeZ(x))<6.3
  $('prompt').innerHTML=nearBike?'<kbd>E</kbd>骑车'+(onWest?'　<kbd>F</kbd>西街巡航':''):''
 }
 $('location').querySelector('span')!.id='location-name'
 let last=performance.now()
 function frame(now:number){
  requestAnimationFrame(frame)
  if(panel.open){last=now;return}
  const dt=min(.125,(now-last)/1000);last=now
  time+=dt
  if(!photo)hour=(hour+dt/163)%24
  for(let remain=dt;remain>0;remain-=1/90)update(min(remain,1/90))
  player.root.position.set(pos.x,.005,pos.z);player.root.rotation.y=heading
  player.pose(phase,step,jump,ride)
  if(ride){bike.position.set(pos.x,0,pos.z);bike.rotation.y=heading}
  stream(photo?free.x:pos.x,photo?free.z:pos.z)
  temple(pos.x,pos.z);life(pos.x,pos.z,time);clock(hour)
  camera();daylight(hour,time);uplight.intensity=clamp((abs(hour-12)-5.6)*1.5,0,1)*145;ui()
  renderer.render(scene,cam)
 }
 if(import.meta.env.DEV)Object.assign(window,{quanzhou:{get state(){return {...pos,ride,speed,stage,jump,yaw,heading,hour,photo,cruise,draw:renderer.info.render.calls,tris:renderer.info.render.triangles}},spawn}})
 frame(last)
 $('loading').remove()
}
start().catch(e=>{console.error(e);$('loading').querySelector('p')!.textContent='场景载入失败，请确认浏览器已启用 WebGL 2 并刷新。'})
