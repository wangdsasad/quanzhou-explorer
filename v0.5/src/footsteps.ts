import * as T from 'three'
import type {Area} from './area'
import type {Region,Pair} from './geometry'
import {westBoundary,westStreetId} from './westPaving'

type Surface='stone'|'street'|'grass'|'deck'
const {abs,min,max,hypot,exp}=Math
const filters={stone:[.24,.09,.06],street:[.14,.12,.09],grass:[.049,.27,.14],deck:[.11,.19,.097]}
function inside(x:number,z:number,ring:Pair[]){
 let inRing=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [u,v]=ring[i],[a,b]=ring[j]
  if((z>v)!==(z>b)&&x<(a-u)*(z-v)/(b-v)+u)inRing=!inRing
 }
 return inRing
}

// Cache nearby road segments, not a scene-wide mesh raycast on each footfall.
// Outside the old town these surface types are approximations from map features.
function surfaces(area:Area,data:Region){
 const roads=area.roads.slice()
 const fromBoundary=westBoundary(data.roads.find(r=>r.id===westStreetId)!)
 for(const road of data.roads)roads.push([road.w,road.id===westStreetId?-1:1,0,road.p])
 let cx=Infinity,cz=Infinity
 const nearby:{a:Pair,b:Pair,w:number,k:number}[]=[]
 return (x:number,y:number,z:number):Surface=>{
  if(y>.13)return 'stone'
  if(hypot(x-cx,z-cz)>20){
   nearby.length=0;cx=x;cz=z
   for(const [width,k,,points] of roads){
    const r=21+width*.5
    for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i]
     if(min(a[0],b[0])<=x+r&&max(a[0],b[0])>=x-r&&min(a[1],b[1])<=z+r&&max(a[1],b[1])>=z-r)
      nearby.push({a,b,w:width*.5,k})
    }
   }
  }
  let street=false
  for(const {a,b,w,k} of nearby){
   const u=b[0]-a[0],v=b[1]-a[1],d=max(.0001,u*u+v*v)
   const t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/d))
   if(hypot(x-a[0]-u*t,z-a[1]-v*t)>w)continue
   if(k===-1)return fromBoundary(x,z)>0?'street':'stone'
   street=true
  }
  if(street)return 'street'
  if(area.parks.some(rings=>rings.length&&inside(x,z,rings[0])&&!rings.slice(1).some(r=>inside(x,z,r))))return 'grass'
  return 'stone'
 }
}

export function makeFootsteps(scene:T.Scene,data:Region,area:Area){
 let audio:AudioContext|undefined,enabled=true,step=0
 try{enabled=localStorage.getItem('qz-steps')!=='off'}catch{}
 const materialAt=surfaces(area,data)
 const clips=new Map<string,AudioBuffer>()
 // Creating the browser's output device can block the first camera drag.
 // Prepare only for the sample that starts in flight, with no playback.
 // The normal gesture handler still owns resume and any required retry.
 function prepare(){
  if(audio||!enabled||!window.AudioContext||document.hidden)return
  try{
   audio=new AudioContext({latencyHint:'interactive'})
   void audio.suspend().catch(()=>{})
  }catch{ /* Some browsers require a gesture even for construction. */ }
 }
 function unlock(){
  if(!enabled||!window.AudioContext)return
  try{
   audio??=new AudioContext({latencyHint:'interactive'})
   if(audio.state==='suspended')void audio.resume().catch(()=>{})
  }catch{enabled=false}
 }
 function toggle(){
  enabled=!enabled
  if(enabled)unlock()
  try{localStorage.setItem('qz-steps',enabled?'on':'off')}catch{}
  return enabled
 }
 // Short filtered noise transients, generated locally at the device sample rate.
 function clip(ctx:AudioContext,kind:Surface,wet:boolean,variant:number){
  const key=kind+wet+variant
  const existing=clips.get(key)
  if(existing)return existing
  const [snap,rustle,tail]=filters[kind]
  const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.32),ctx.sampleRate),out=buffer.getChannelData(0)
  let low=0,mid=0,prev=0
  for(let i=0;i<out.length;i++){
   const t=i/ctx.sampleRate,noise=Math.random()*2-1
   low+=(noise-low)*.019;mid+=(noise-mid)*.28
   const heel=exp(-t/.028),sole=exp(-abs(t-(.048+.007*variant))/tail)
   const splash=wet?.16*(noise-mid)*exp(-abs(t-.071)/.036):0
   const impact=low*2.9*heel+(mid-prev)*snap*heel+rustle*mid*sole
   out[i]=Math.tanh(impact+splash)*min(1,t*800)*min(1,(out.length-i)/400)
   prev=mid
  }
  clips.set(key,buffer)
  return buffer
 }
 const geometry=new T.RingGeometry(.87,1,20)
 geometry.rotateX(-Math.PI/2)
 const ripples=Array.from({length:4},()=>{
  const ring=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xb3dcde,transparent:true,depthWrite:false}))
  scene.add(ring);ring.visible=false
  return {ring,age:1}
 })
 let last:Surface='stone'
 function contact(x:number,y:number,z:number,strength:number,side:number,wet:boolean,deck=false){
  step++
  if(wet){
   const r=ripples[step%ripples.length]
   r.ring.position.set(x,y+.046,z);r.age=0
  }
  if(!enabled||audio?.state!=='running')return
  last=deck?'deck':materialAt(x,y,z)
  const source=audio.createBufferSource(),gain=audio.createGain()
  source.buffer=clip(audio,last,wet,step%3)
  source.playbackRate.value=.938+.097*Math.random()+side*.026
  gain.gain.value=.235*strength
  source.connect(gain).connect(audio.destination);source.start()
 }
 function tick(dt:number,show:boolean){
  for(const r of ripples){
   r.age+=dt
   r.ring.visible=show&&r.age<.26
   if(!r.ring.visible)continue
   r.ring.scale.setScalar(.046+.59*r.age)
   r.ring.material.opacity=.55*(1-r.age/.26)
  }
 }
 return {prepare,unlock,toggle,contact,tick,get enabled(){return enabled},get surface(){return last},get active(){return audio?.state==='running'&&enabled},
  get context(){return enabled&&audio?.state==='running'?audio:undefined}}
}
