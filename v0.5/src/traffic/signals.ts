import * as T from 'three'
import type {Movement} from './junctions'
import type {Lane} from './lanes'
import type {TrafficGround} from './render'
import {signalState,pedestrianGreen} from './lights'

type Face={gate:Movement,foot:boolean,lenses:number[],previous:string,x:number,z:number}
const housings=0x1c292d,steel=0x4a595b
const tones=[0xff3822,0xffb71d,0x36ff99]
const dim=[0x491c19,0x463720,0x164232]
export function signalRenderer(scene:T.Scene,ground:TrafficGround){
 const faces:Face[]=[],matrix=new T.Matrix4(),colour=new T.Color()
 const frame=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),240)
 const bulbs=new T.InstancedMesh(new T.SphereGeometry(.155,12,8),new T.MeshBasicMaterial({toneMapped:false}),96)
 frame.name='路口 · 信号杆与停车线';bulbs.name='路口 · 车行与步行信号'
 for(const m of [frame,bulbs]){m.frustumCulled=false;m.visible=false;m.count=0;scene.add(m)}
 const height=(x:number,z:number)=>ground==='flat'?0:ground.height(x,z)
 const scale=new T.Vector3()
 function replace(lanes:Lane[]){
  frame.count=bulbs.count=faces.length=0
  const seen=new Set<string>()
  function part(x:number,y:number,z:number,yaw:number,w:number,h:number,d:number,c:number){
   matrix.makeRotationY(yaw).scale(scale.set(w,h,d)).setPosition(x,y,z)
   frame.setMatrixAt(frame.count,matrix)
   frame.setColorAt(frame.count++,colour.setHex(c))
  }
  function face(g:Movement,x:number,z:number,dx:number,dz:number,foot:boolean,arm=0){
   if(faces.length>=24||frame.count>230)return
   const angle=Math.atan2(dx,dz),y=height(x,z),h=foot?2.12:4.8
   const move=(u:number,v:number)=>[x-dz*u+dx*v,z+dx*u+dz*v]
   const [tx,tz]=move(-arm,0)
   const post=h+(foot?.36:.52)
   part(x,y+post/2,z,angle,.118,post,.118,steel)
   part(x,y+.23,z,angle,.25,.46,.25,steel)
   if(arm)part((tx+x)/2,y+h+.52,(tz+z)/2,angle,arm+.2,.129,.14,steel)
   part(tx,y+h,tz,angle,foot?.4:.53,foot?.87:1.37,.244,housings)
   const lenses:number[]=[]
   for(let j=0;j<3;j++){
    if(foot&&j===1)continue
    const yy=y+h+(1-j)*(foot?.19:.421),[u,v]=move(-arm,-.135)
    const [a,b]=move(-arm,-.216)
    part(a,yy+(foot?.161:.185),b,angle,foot?.326:.411,.036,.269,housings)
    matrix.makeRotationY(angle).scale(scale.set(foot?.81:1,foot?.81:1,.4)).setPosition(u,yy,v)
    bulbs.setMatrixAt(bulbs.count,matrix);lenses[j]=bulbs.count++
   }
   faces.push({gate:g,foot,lenses,previous:'',x:tx,z:tz})
  }
  for(const lane of lanes)for(const g of lane.gates??[]){
   if(g.phase===undefined||g.points.length<2)continue
   const foot=g.kind==='crossing'
   if(!foot&&lane.kind!=='car')continue
   const [x,z]=g.points[0],[u,v]=g.points[foot?g.points.length-1:1]
   const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
   const key=foot?g.zone+'p'+Math.round(x*10)+','+Math.round(z*10):g.zone+'v'+g.approach+':'+(dx+dz*.001>0?1:-1)
   if(seen.has(key)||faces.length>=24)continue
   seen.add(key)
   if(foot){
    face(g,x-dx*.76-dz*1.54,z-dz*.76+dx*1.54,-dx,-dz,true)
    face(g,u+dx*.76-dz*1.54,v+dz*.76+dx*1.54,dx,dz,true)
    continue
   }
   const side=g.side??0,half=g.halfWidth??4
   const a=half+1.7-side,b=(g.oneWay?0:half*.5)-side
   face(g,x-dz*a-dx*.64,z+dx*a-dz*.64,dx,dz,false,Math.min(half+1,4.8))
   if(frame.count<240){
    const sx=x-dz*b,sz=z+dx*b
    part(sx,height(sx,sz)+.041,sz,Math.atan2(dx,dz),half*(g.oneWay?2:1)-.36,.018,.24,0xf8f3e5)
   }
  }
  if(frame.count){
   frame.instanceMatrix.needsUpdate=bulbs.instanceMatrix.needsUpdate=true
   if(frame.instanceColor)frame.instanceColor.needsUpdate=true
  }
 }
 function draw(time:number,visible:boolean){
  frame.visible=bulbs.visible=visible&&faces.length>0
  if(!frame.visible)return
  let changed=false
  for(const f of faces){
   const state=f.foot?(pedestrianGreen(f.gate,time)?'green':'red'):signalState(f.gate.phase!,time)
   if(f.previous===state)continue
   f.previous=state;changed=true
   const active=state==='green'?2:state==='amber'?1:0
   f.lenses.forEach((i,j)=>bulbs.setColorAt(i,colour.setHex(j===active?tones[j]:dim[j])))
  }
  if(changed&&bulbs.instanceColor)bulbs.instanceColor.needsUpdate=true
 }
 return {replace,draw,snapshot:()=>faces.map(f=>({zone:f.gate.zone,axis:f.gate.phase,
  road:f.gate.approach,foot:f.foot,state:f.previous,x:f.x,z:f.z}))}
}
