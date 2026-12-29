import * as T from 'three'
import {Pen,solid,clamp,PI,sin,cos,random,type V} from './geometry'
import type {Avatar} from './avatar'
import type {Locomotion} from './locomotion'
import type {CarryPose} from './performer'
import type {Sample} from './actions/motion'

// Anatomy is expressed in small model units. The actor, feet and animation
// targets use the same metres as the other characters.
const U=.014,mid=66,neck=105,vec=()=>new T.Vector3(),up=new T.Vector3(0,1,0)
const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const sphere=new T.SphereGeometry(1,28,18)
const dye=(a:number,b:number,t:number)=>new T.Color(a).lerp(new T.Color(b),t).getHex()
function oval(p:Pen,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
 p.primitive(sphere,x,y,z,w,h,d,c,rx,ry,rz)
}
function surface(rows:number,cols:number){
 const g=new T.BufferGeometry(),index:number[]=[]
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const a=i*cols+j,b=i*cols+(j+1)%cols
  index.push(a,b,a+cols,b,b+cols,a+cols)
 }
 g.setIndex(index)
 for(const key of ['position','color'])g.setAttribute(key,new T.BufferAttribute(new Float32Array((rows+1)*cols*3),3))
 const m=new T.Mesh(g,solid)
 m.castShadow=m.receiveShadow=true
 return m
}

// A continuous pear profile, with a soft cream bib painted into the vertex
// colours. The two surfaces share a neck ring so the head can turn on its own.
function plumage(a:Avatar,top:boolean){
 const controls=top?[[15.1,105],[14.9,108],[14,113],[12.2,117.3],[9.4,120.8],
  [5.1,123],[.01,123.65]]:[[.01,23.6],[12,24.3],[21,26.8],[28.4,32.2],[32.7,40.4],
  [34.25,49.9],[34.15,57.2],[32.7,65],[30.1,72],[27,78.6],[23.6,85.1],[20.1,90.6],
  [17.2,95.5],[15.55,100],[15.1,105]]
 const path=new T.CatmullRomCurve3(controls.map(([r,h])=>new T.Vector3(r,h,0)))
 const n=top?36:86,sides=top?72:112,mesh=surface(n,sides)
 const {position,color}=mesh.geometry.attributes
 const gold=new T.Color(a.shirt),cream=new T.Color(a.skin),ochre=new T.Color(a.accent)
 const bright=gold.clone().lerp(new T.Color(0xfff68b),.3),paint=new T.Color(),rand=random(852)
 const rouge=new T.Color(0xff8071),blush=Math.max(a.blush,a.expression===5?73:0)*.01
 for(let i=0;i<=n;i++){
  const {x:r,y}=path.getPoint(i/n)
  const factor=1+(a.waist/100-1)*.77*(1-smooth(y,59,101))
  const width=r*factor,depth=width*(1+.043*(1-smooth(y,75,103)))
  const offset=3.4*(1-smooth(y,57,97))-1.7*smooth(y,74,102)
  const lean=3.36*Math.exp(-(((y-96)/9.5)**2))
  for(let j=0;j<sides;j++){
   const t=j*2*PI/sides,f=cos(t),id=i*sides+j
   const soft=(rand()-.5)*.065
   position.setXYZ(id,lean+(width+soft)*sin(t),y-(top?neck:mid),(depth+soft)*f+offset+(top?1.7:0))
   const bib=((y-64)/21.9)**2+2*(1-f)/.87
   paint.copy(ochre).lerp(gold,smooth(y,27,91)).lerp(bright,smooth(y,99,123))
   paint.lerp(cream,(1-smooth(bib,.74,1.25))*smooth(y,40,58))
   if(top&&blush){
    const spot=((y-109.1)/1.82)**2+((Math.acos(f)-.854)/.243)**2
    paint.lerp(rouge,blush*(1-smooth(spot,.02,1.12)))
   }
   const occlusion=1-.16*Math.exp(-(((y-100)/5.8)**2))*Math.max(f,0)**3
   paint.multiplyScalar((1.22-.22*smooth(y,24,66))*occlusion*(.982+rand()*.036))
   color.setXYZ(id,paint.r,paint.g,paint.b)
  }
 }
 mesh.geometry.computeVertexNormals()
 mesh.scale.setScalar(U)
 return mesh
}

function makeHead(a:Avatar){
 const head=new T.Group(),face=new T.Group(),p=new Pen(),ink=0x1e180e
 head.name='head';head.add(face);face.add(plumage(a,true))
 head.position.set(0,(neck-mid)*U,-1.7*U)
 const upper=dye(a.shirt,a.accent,.33),lower=dye(a.accent,0xc47426,.2)
 const gape=[.19,.33,1.38,.12,.12,.26,.78,1.55][a.expression]
 const w=5.42*a.mouthWidth/100
 // The bill flattens at the point and is split into two curved halves.
 oval(p,lower,0,1.75-gape*.61,15.4,w*.91,.99,3.95,.065+gape*.16)
 oval(p,0x713f17,0,2.42,15.64,w*.94,.29+gape*.45,4.22,.045)
 if(gape>1)oval(p,0xff8873,0,1.97,17.76,w*.54,.36,2.06)
 oval(p,upper,0,3.53+gape*.1,15.1,w,1.46,4.96,.104)
 oval(p,dye(upper,0xfff6b8,.38),0,3.15+gape*.1,17.35,w*.87,.79,2.98,.09)
 for(const s of [-1,1]){
  oval(p,0xbc7f29,1.53*s,4.6+gape*.1,17,.32,.124,.49,.34)
 }
 const bill=p.finish();bill.scale.setScalar(U);face.add(bill)
 function eyes(shut:boolean){
  for(const s of [-1,1]){
   const q=s*(.634*a.eyeSpacing/100),x=14.14*sin(q),z=14.14*cos(q),y=9.36
   const size=a.eyeSize/100,ey=a.eyeHeight/100,rot=s*(a.expression===4?.49:a.eyeTilt*PI/180)
   const squint=[1,1,1,.52,.76,1,1,1.12][a.expression]
   const h=ey*squint
   if(shut||a.expression===1||a.expression===5||a.expression===6&&s===-1){
    for(let k=0;k<6;k++){
     const pt=(u:number):V=>[x+u*2.61*size*cos(q),y+(a.expression===5?-.79:.79)*(1-u*u),z+.46-u*2.61*size*sin(q)]
     p.line(pt(k/3-1),pt((k+1)/3-1),.31,ink,8)
    }
   }else{
    const dot=(c:number,r:number,v:number,d:number,front:number,dx=0,dy=0)=>{
     oval(p,c,x+front*sin(q)+dx*cos(q),y+dy,z+front*cos(q)-dx*sin(q),r*size,v*h,d,0,q,rot)
    }
    dot(dye(a.shirt,a.irisColor,.39),4.45,4.34,1.14,-.28)
    dot(a.irisColor,3.92,3.86,1.14,.21)
    dot(dye(a.irisColor,0x47391d,.65),2.52,2.62,.98,.91,-.18,-.26)
    dot(0x110f0b,2.19,2.33,1.05,1.18,-.18,-.29)
    dot(0xfffdf2,.54,.57,.29,2.07,-.87,.61*h)
    dot(0xffecbf,.194,.21,.155,2.16,.23,-.94*h)
   }
  }
  const group=p.finish()
  group.scale.setScalar(U);group.name=shut?'eyes-shut':'eyes-open'
  group.visible=!shut;face.add(group)
  return group
 }
 const open=eyes(false),closed=a.blink?eyes(true):undefined
 oval(p,a.helmet,0,12.89,-.45,15.54,9.29,15.83)
 oval(p,0x273c37,0,12.92,-.19,15.9,1.29,16.42)
 oval(p,a.helmet,0,13.27,12.1,12.59,1.02,9.22)
 const helmet=p.finish();helmet.scale.setScalar(U);head.add(helmet)
 return {head,helmet,blink(t:number){
  if(closed){closed.visible=(t%3.71)>3.57;open.visible=!closed.visible}
 }}
}

// Sweep padded limbs through the shoulder, elbow and wrist (or hip, knee and
// ankle). A transported frame prevents flips during a wave or a deep squat.
function tapered(radii:number[],colors:number[],girth:number){
 const count=radii.length,points=Array.from({length:count},vec)
 const curve=new T.CatmullRomCurve3(points),N=(count-1)*5,K=18
 const mesh=surface(N,K),geo=mesh.geometry,{position,color}=geo.attributes
 const x=vec(),y=vec(),dir=vec(),v=vec(),o=vec(),end=vec()
 const center=Array.from({length:N+1},vec),radius:number[]=[]
 const tint=new T.Color(),next=new T.Color()
 for(let j=0;j<=N;j++){
  const k=Math.min(count-2,Math.floor(j/5)),t=j/5-k
  const r=radii[k],s=radii[k+1]
  const m=(s-(radii[k-1]??r))*.5,n=((radii[k+2]??s)-r)*.5
  radius.push((mix(r,s,t*t*(3-2*t))+t*(1-t)*(m*(1-t)-n*t))*girth*U)
  tint.setHex(colors[k]).lerp(next.setHex(colors[k+1]),t)
  for(let i=0;i<K;i++)color.setXYZ(j*K+i,tint.r,tint.g,tint.b)
 }
 mesh.frustumCulled=false
 if(position instanceof T.BufferAttribute)position.setUsage(T.DynamicDrawUsage)
 function bend(){
  for(let i=0;i<=N;i++)curve.getPoint(i/N,center[i])
  x.set(0,0,1)
  for(let i=0;i<=N;i++){
   o.copy(center[i]);dir.subVectors(center[Math.min(N,i+1)],center[Math.max(0,i-1)]).normalize()
   if(Math.abs(x.dot(dir))>.998)x.copy(Math.abs(dir.y)>.95?end.set(1,0,0):up)
   y.crossVectors(dir,x).normalize();x.crossVectors(y,dir)
   for(let j=0;j<K;j++){
    const a=j*PI*2/K
    v.copy(o).addScaledVector(x,cos(a)*radius[i]).addScaledVector(y,sin(a)*radius[i])
    position.setXYZ(i*K+j,v.x,v.y,v.z)
   }
  }
  position.needsUpdate=true;geo.computeVertexNormals()
 }
 return {mesh,points,bend}
}
function paw(a:Avatar,s:number){
 const p=new Pen(),fur=dye(a.accent,a.boot,.82),nail=dye(a.boot,0x140f08,.8)
 const palm=new T.Group()
 function fingers(folded:boolean){
  oval(p,fur,0,1.9,0,4.63,4.18,3.07)
  for(let i=0;i<4;i++){
   const x=(i-1.5)*2.25,z=1.7-.2*Math.abs(x),h=folded?4.67:[5.56,6.77,6.48,5.2][i]
   const r=folded?2.84:3.98-.18*Math.abs(x)
   oval(p,a.boot,x,h,z,1.45,r,1.61,.14,0,-x*.038)
   oval(p,nail,x*1.08,h+r*.67,z+.24,1.19,r*.44,1.32,.13,0,-x*.04)
  }
  oval(p,a.boot,4.12,2.11,1.26,1.68,2.98,1.74,.32,0,-.53)
  const part=p.finish();part.scale.setScalar(U)
  return part
 }
 const hand=fingers(false),fist=fingers(true)
 palm.add(hand,fist);fist.visible=false
 const pad=dye(a.boot,a.accent,.21)
 oval(p,pad,0,3.07,.84,5.4,3.28,7.3)
 oval(p,a.boot,0,4.55,-.96,4.13,3.89,4.27)
 for(let i=-1;i<=1;i++){
  const x=i*3.35,z=i===0?10.5:8.96
  oval(p,a.boot,x,2.21,z,2.41,2.16,6.23,0,i*.215)
  oval(p,nail,x*1.33,1.86,z+4.15,2,1.73,3.96,.075,i*.215)
 }
 const foot=p.finish();foot.scale.setScalar(U)
 const honey=dye(a.shirt,a.accent,.51),copper=dye(a.accent,a.boot,.36)
 const wing=tapered([.2,8.2,9.05,8.7,7.3,5.26,2.97],
  [honey,a.shirt,a.shirt,honey,honey,copper,a.boot],a.armWidth/100)
 const leg=tapered([2,10.27,9.88,9.02,5.68,3.15,2.42],
  [a.accent,a.accent,honey,honey,copper,a.boot,a.boot],a.legWidth/100)
 return {s,wing,leg,palm,hand,fist,foot}
}

export function birdActor(a:Avatar){
 const root=new T.Group(),body=new T.Group(),chest=new T.Group(),p=new Pen()
 root.name='yellow-bird';body.name='pelvis';chest.name='chest'
 const {head,helmet,blink}=makeHead(a)
 body.add(chest);chest.add(plumage(a,false),head);root.add(body)
 const limbs=[paw(a,-1),paw(a,1)]
 for(const {wing,leg,palm,foot} of limbs)root.add(wing.mesh,leg.mesh,palm,foot)
 p.shade(0,.015,1.62,.91,.016)
 const shadow=p.finish();root.add(shadow)
 // The quest markers travel with the back, clear of the round belly.
 p.box(0,-.14,-.472,.205,.12,.012,0xfff3d2)
 for(const s of [-1,1])p.line([.1*s,-.083,-.48],[0,-.142,-.481],.004,0xbd4b36)
 const letter=p.finish()
 p.cyl(0,-.14,-.487,.04,.04,.018,0xc63b30,18,PI/2)
 p.cyl(0,-.14,-.5,.026,.026,.018,0xfcd464,18,PI/2)
 const badge=p.finish()
 letter.visible=badge.visible=false;chest.add(letter,badge)
 const dir=vec(),target=vec(),offset=vec(),tmp=vec(),world=vec(),point=vec()
 function attach(side:0|1,at:T.Vector3,weight:number){
  const {wing,palm}=limbs[side],ps=wing.points
  offset.subVectors(at,ps[5]).multiplyScalar(weight)
  ps[3].addScaledVector(offset,.34);ps[4].addScaledVector(offset,.73)
  ps[5].add(offset);ps[6].add(offset)
  palm.position.copy(ps[5]);wing.bend()
 }
 function update(m?:Locomotion,carry?:CarryPose,action?:Sample,ride=false){
  const t=m?.time??0,seat=ride?1:m?.seat??0,air=m?.air??0
  const w=carry?0:action?.weight??0,pose=w?action?.pose:undefined
  const beat=m?.cycle??0,move=(m?.weight??0)*(1-seat),swing=cos(beat)*move
  const rest=(1-seat)*(1-w)*(1-move)*(1-air)*(carry?0:1)
  const lift=(m?.height??0)-.095*(m?.landing??0)-.09*(m?.load??0)
  const breath=sin(t*2.22)*rest
  const crouch=carry?.crouch??0
  const rideY=.297*seat,scale=1-.242*seat
  const sway=.045*swing+.012*breath
  const down=pose?Math.max(-.35,pose.hip[1])*.62*w:0
  const height=mid*U+lift+rideY+down-.21*crouch+.006*breath+move*(.052-.031*cos(2*beat))
  body.position.set(sway+(pose?.hip[0]??0)*w,height,-seat*.235+(pose?.hip[2]??0)*w)
  body.scale.set(1-seat*.24,scale,scale)
  body.rotation.set((pose?.chest[0]??0)*w*.77+seat*.09+crouch*.37,
   (pose?.chest[1]??0)*w+.088*swing+(carry?.turn??0),
   (pose?.chest[2]??0)*w+.066*swing+.009*breath-(m?.lean??0)*.7,'YXZ')
  chest.rotation.y=-.414*rest
  head.rotation.y=-.079*rest+(m?.glance??0)*.78+(pose?.head[1]??0)*w
  helmet.visible=seat>.6;blink(t)
  shadow.visible=seat<.6;shadow.scale.setScalar(1-.2*lift)
  if(pose)root.rotation.y+=Math.atan2(sin(pose.feet[2]),cos(pose.feet[2]))*w
  if(carry){
   if(carry.model.parent!==root)root.add(carry.model)
   carry.model.position.y=height+carry.lift
  }
  body.updateMatrix()
  for(const [idx,l] of limbs.entries()){
   const {s,foot,leg,wing,palm,hand,fist}=l,left=s===-1
   const f=m?.feet[idx],step=pose&&(left?pose.footR:pose.footL)
   const lateral=mix(s*.215+(f?.lateral??s*.096),(left?-32.8:27.65)*U,rest)
   const y=(f?f.up-.079:0)*(1-air)+lift+air*(.16+.086*s*cos(beat))
   const z=(f?.forward??0)*(1-air)+.04*rest+air*.13*s*cos(beat)
   foot.position.set(mix(lateral,s*.176,seat)+(step?.[0]??0)*w,
    mix(y,.354,seat)+(step?.[1]??0)*w,mix(z,.09,seat)+(step?.[2]??0)*w)
   foot.rotation.set(((f?.pitch??0)+(f?.rock??0))*.52*(1-seat)+(pose?.feet[idx]??0)*w,
    s*mix(.39,(left?1.32:.78),rest)*(1-seat)+(f?.twist??0),0,'YXZ')
   const knee=leg.points,wide=1+(a.waist/100-1)*.58
   knee[0].set(s*12*wide,-27,0).multiplyScalar(U).applyMatrix4(body.matrix)
   knee[6].copy(foot.position).addScaledVector(up,.06)
   knee[5].copy(knee[6]).addScaledVector(up,.052)
   knee[3].lerpVectors(knee[0],knee[6],.53)
   knee[3].x+=s*(mix(.143,.087,seat)+(left?-.003:.005)*rest)
   knee[3].y+=mix((left?.046:.002)*rest+.025,.11,seat)
   knee[3].z+=mix(.13,.24,seat)+.044*move
   knee[1].lerpVectors(knee[0],knee[3],.35)
   knee[2].lerpVectors(knee[0],knee[3],.78).addScaledVector(up,.016)
   knee[4].lerpVectors(knee[3],knee[5],.61);knee[4].x+=s*.012
   leg.bend()
   const arm=wing.points
   const hold=!!carry&&(left||!!carry.support)
   const bind=hold&&(left?carry!.grip:carry!.support)
   const joint=(i:number,x:number,h:number,z:number,rx:number,rh:number,rz:number)=>{
    arm[i].set(mix(x,rx,rest),mix(h,rh,rest)-mid,mix(z,rz,rest)).multiplyScalar(U).applyMatrix4(body.matrix)
   }
   const push=s*swing*(16+(m?.run??0)*7)
   joint(0,s*12,85,1,s*10,88,0)
   joint(1,s*20*wide,82,1,left?-18:15,83,left?-5:5)
   joint(2,s*29*wide,74,push*.4,left?-28:24,left?81.7:76,left?-5:9)
   const belly=1+(a.waist/100-1)*.74
   joint(3,s*36*wide,65,6+push*.65,left?-35:29*wide,left?81.9:68,left?-3:18*belly)
   joint(4,s*35*wide,59,17+push,left?-43:21*wide,left?85:64,left?0:31*belly)
   joint(5,s*29*wide,56,27*belly+push,left?-51.9:5.9,left?91.5:65,left?4:36*belly)
   joint(6,s*26*wide,56,30*belly+push,left?-54.7:2.75,left?94:66.44,left?4.3:36*belly+.34)
   if(seat||pose||hold){
    if(hold){
     target.copy(carry!.model.position)
     if(bind)target.add(tmp.copy(bind).applyQuaternion(carry!.model.quaternion))
    }else if(pose){
     target.fromArray(left?pose.right:pose.left).applyQuaternion(body.quaternion).add(body.position)
    }else target.set(s*.312+(m?.handleX??0),1.016+(m?.handleZ??0),.337)
    offset.subVectors(target,arm[5]).multiplyScalar(hold?1:pose?w:seat)
    arm[2].addScaledVector(offset,.1);arm[3].addScaledVector(offset,.39)
    arm[4].addScaledVector(offset,.74);arm[5].add(offset);arm[6].add(offset)
   }
   wing.bend()
   dir.subVectors(arm[6],arm[5]).normalize()
   palm.position.copy(arm[5])
   palm.quaternion.setFromUnitVectors(up,dir)
   palm.rotateY(left?.18:-.09)
   fist.visible=!!(seat>.61||hold||!left&&rest>.64||(pose?.fists[idx]??0)*w>.56)
   hand.visible=!fist.visible
  }
 }
 function pose(_phase:number,_step:number,_jump:number,ride=false){update(undefined,undefined,undefined,ride)}
 function perform(m:Locomotion,carry?:CarryPose,sample?:Sample){update(m,carry,sample)}
 function gesture(side:0|1){const {palm,hand,fist}=limbs[side];return {palm,hand,fist}}
 function aimGrip(side:0|1,target:T.Vector3,weight:number){attach(side,root.worldToLocal(world.copy(target)),weight)}
 function mouth(out:T.Vector3){return head.localToWorld(out.set(0,.032,.275))}
 function jointState(){
  return {hip:body.position.y,torso:body.rotation.x,headYaw:head.rotation.y,
   wrists:limbs.map(l=>l.palm.getWorldPosition(point).toArray()),
   shoes:limbs.map(l=>({world:l.foot.getWorldPosition(point).toArray(),reach:l.foot.position.distanceTo(l.leg.points[0])}))}
 }
 function dispose(){root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})}
 pose(0,0,0)
 return {root,pose,perform,gesture,aimGrip,mouth,jointState,shadow,letter,badge,dispose}
}
