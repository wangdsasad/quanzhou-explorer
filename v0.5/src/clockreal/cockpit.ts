import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {clamp,cos,sin,PI,type V} from '../geometry'

export function cockpit(scene:T.Scene,cam:T.PerspectiveCamera){
 const bike=new T.Group()
 bike.name='骑行 · 仪表、车把与手套'
 const polymer=new T.MeshStandardMaterial({color:0x212627,roughness:.61})
 const metal=new T.MeshStandardMaterial({color:0x545a5f,roughness:.29,metalness:.74})
 const latex=new T.MeshStandardMaterial({color:0x161919,roughness:.87})
 const seam=new T.MeshStandardMaterial({color:0x535852,roughness:.79})
 const trim=new T.MeshStandardMaterial({color:0xa0a397,roughness:.37,metalness:.67})
 const bulb=new T.MeshBasicMaterial({color:0xffd390})
 function put(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
  const obj=new T.Mesh(g,m)
  obj.position.set(x,y,z);obj.receiveShadow=true;bike.add(obj)
  return obj
 }
 function tube(points:V[],radius:number,mat=metal){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return put(new T.TubeGeometry(path,Math.max(10,points.length*6),radius,10,false),mat)
 }
 function shape(x:number,y:number,z:number,rx:number,ry:number,rz:number,m:T.Material){
  const a=put(new T.SphereGeometry(1,20,12),m,x,y,z);a.scale.set(rx,ry,rz);return a
 }
 tube([[-.38,0,.065],[-.23,0,.032],[-.14,-.017,.018],[0,-.035,0],[.14,-.017,.018],[.23,0,.032],[.38,0,.065]],.0145)
 tube([[0,-.035,.007],[0,-.092,.067],[0,-.22,.145]],.027,polymer)
 for(const s of [-1,1]){
  const at=(x:number,y:number,z:number):V=>[x*s,y,z]
  tube([at(.217,0,.029),at(.29,0,.045),at(.385,0,.066)],.022,latex)
  tube([at(.225,0,.027),at(.217,.018,-.011),at(.282,.025,-.042),at(.38,.029,-.035)],.0074,metal)
  tube([at(.198,0,.016),at(.138,-.013,-.048),at(.048,-.107,-.082),at(-.084,-.091,-.1),at(-.146,-.025,-.079),at(-.166,.006,.005)],.004,latex)
  tube([at(.184,0,.018),at(.121,-.019,-.038),at(.034,-.13,-.04),at(.025,-.23,.004)],.003,polymer)
  for(const u of [.177,.211,.371]){
   put(new T.CylinderGeometry(.025,.025,.007,18),metal,s*u,0,(u-.08)*.205).rotation.z=PI/2
  }
  put(new RoundedBoxGeometry(.048,.046,.058,3,.008),polymer,s*.21,.004,.021)
  put(new RoundedBoxGeometry(.02,.011,.015,2,.003),s===1?bulb:trim,s*.21,.028,.032)
  shape(s*.311,.023,.042,.067,.043,.069,latex).rotation.y=-s*.26
  shape(s*.327,.032,.078,.052,.03,.069,polymer).rotation.y=s*.59
  const wrist=tube([at(.312,.008,.073),at(.351,-.004,.114),at(.446,-.091,.225),at(.52,-.15,.34)],.048,polymer)
  wrist.receiveShadow=true
  for(let i=0;i<4;i++){
   const x=.261+i*.027
   tube([at(x,.039,.05),at(x,.047,.016+i*.005),at(x,.03,-.014+i*.005),at(x,.007,-.017+i*.005),at(x,-.013,.001)],.014,latex)
   shape(x*s,.057,.021+i*.005,.012,.01,.019,polymer)
  }
  tube([at(.29,.021,.083),at(.257,.025,.068),at(.24,.01,.042)],.019,latex)
  tube([at(.258,.038,.065),at(.29,.061,.066),at(.326,.06,.08),at(.35,.042,.093)],.0015,seam)
  tube([at(.351,.024,.128),at(.321,.028,.122),at(.308,.006,.133)],.004,seam)
  tube([at(.055,-.035,0),at(.059,.001,0),at(.059,.013,-.017)],.013,polymer)
  put(new T.CylinderGeometry(.0056,.0056,.003,6),trim,.059*s,.026,-.012)
 }
 const c=document.createElement('canvas');c.width=448;c.height=316
 const ctx=c.getContext('2d')!,map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const display=new T.MeshBasicMaterial({map})
 put(new RoundedBoxGeometry(.175,.134,.038,5,.018),polymer,0,.032,-.02).rotation.x=-.71
 put(new RoundedBoxGeometry(.153,.115,.011,4,.007),metal,0,.044,-.005).rotation.x=-.71
 put(new T.PlaneGeometry(.143,.101),display,0,.048,.0001).rotation.x=-.71
 let last=-1
 function gauge(kph:number){
  if(last===kph)return
  last=kph;ctx.fillStyle='#0b151d';ctx.fillRect(0,0,448,316)
  ctx.fillStyle='#88b8b1';ctx.font='500 26px Arial';ctx.fillText('RIDE',24,40)
  for(let j=0;j<5;j++)ctx.fillRect(340+j*17,21,12,18)
  ctx.fillStyle='#f3f6f3';ctx.font='bold 166px Arial';ctx.textAlign='right'
  ctx.fillText(String(kph).padStart(2,'0'),294,213)
  ctx.textAlign='left';ctx.font='27px Arial';ctx.fillText('km/h',312,204)
  for(let j=0;j<27;j++){ctx.fillStyle=j<kph*.61?'#aec9bf':'#293b42';ctx.fillRect(24+15*j,247,10,20)}
  map.needsUpdate=true
 }
 scene.add(bike);bike.visible=false
 let first=true,initial=NaN,manual=0
 return {
  bike,toggle:()=>first=!first,first:()=>first,
  tilt(delta:number){
   if(!bike.visible)return false
   manual=clamp(manual+delta,-.65,.68)
   return true
  },
  view(active:boolean,p:{x:number,z:number},floor:number,yaw:number,heading:number,lean:number,speed:number,time:number,pitch:number){
   bike.visible=active&&first
   if(!bike.visible){initial=NaN;manual=0;return false}
   if(!Number.isFinite(initial))initial=pitch
   const s=sin(heading),c=cos(heading),speedFactor=Math.min(1,Math.abs(speed)/9)
   const vibration=(sin(time*12.9)+.4*cos(time*22.7))*.004*speedFactor
   const elevation=manual+clamp((pitch-initial)*.18-.029,-.081,.012)
   cam.position.set(p.x-s*.105,floor+1.591+vibration,p.z-c*.105)
   cam.rotation.set(elevation,yaw+PI,-lean*.21,'YXZ')
   cam.fov=64;cam.updateProjectionMatrix();cam.updateMatrixWorld()
   bike.position.set(p.x+s*.616,floor+1.192+vibration*.64,p.z+c*.616)
   bike.rotation.set(0,heading+PI,-lean*.76,'YXZ');gauge(Math.round(Math.abs(speed)*3.6))
   return true
  }
 }
}
