import * as T from 'three'
import {random} from '../geometry'

export type Habit='banyan'|'camphor'|'flame'|'palm'|'avenue'|'ridge'
export type Detail=0|1|2
const {cos,sin,PI,pow}=Math
const V=T.Vector3
type Point=T.Vector3
const rad=(a:number,len:number,y:number)=>new V(cos(a)*len,y,sin(a)*len)
const along=(a:Point,b:Point,t:number)=>new V().lerpVectors(a,b,t)
const tau=PI*2
const white=new T.Color(1,1,1)
class Surface{
 pos:number[]=[];norm:number[]=[];uv:number[]=[];rgb:number[]=[];tri:number[]=[]
 vertex(p:Point,n:Point,u:number,v:number,c:T.Color,l=1){
  const i=this.pos.length/3
  this.pos.push(p.x,p.y,p.z);this.norm.push(n.x,n.y,n.z)
  this.uv.push(u,v);this.rgb.push(c.r*l,c.g*l,c.b*l)
  return i
 }
 quad(a:number,b:number,c:number,d:number){this.tri.push(a,b,c,a,c,d)}
 finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setIndex(this.tri);g.computeBoundingSphere()
  return g
 }
}

// A seven-metre parent tree. All detail levels use the same growth seed.
// Separate streams for wood grain, leaves and roots keep the fork centres
// identical when the number of rings and sprays changes.
export function sapling(form:Habit,version:number,level:Detail){
 const wood=new Surface(),green=new Surface()
 const seed=version*5197+form.charCodeAt(0)*131+527
 const r=random(seed),fibres=random(seed+352),buds=random(seed+757),roots=random(seed+881)
 const near=level===0,mid=level===1
 const old=form==='banyan',flat=form==='flame',street=form==='avenue',tall=form==='ridge',palm=form==='palm'
 const bark=new T.Color(old?0xd8dac6:tall?0xc3bbaa:street?0xd9d2c2:palm?0xdccba2:0xd5cebc).multiplyScalar(1.36)
 const root=new T.Color(0x918769),moss=new T.Color(0x919e65)
 // Parallel-transport the radial frame so a bending limb never reverses
 // its texture or flattens out. The crop stays inside one scanned bark island.
 function limb(path:Point[],radii:number[],n:number,grain=1,cap=false){
  const axis=new V(1,0,0),side=new V(),dir=new V(),norm=new V(),pos=new V(),shade=new T.Color()
  const phase=fibres()*tau,u0=.048+.037*fibres(),v0=.304+.044*fibres()
  const size=.132+.032*fibres()
  let dist=0
  for(let k=0;k<path.length;k++){
   const end=Math.min(path.length-1,k+1),pre=Math.max(0,k-1)
   const center=path[k],radius=radii[k]
   dir.subVectors(path[end],path[pre]).normalize()
   if(Math.abs(dir.dot(axis))>.99)axis.set(0,0,1)
   side.crossVectors(dir,axis).normalize();axis.crossVectors(side,dir).normalize()
   if(k)dist+=center.distanceTo(path[k-1])
   const taper=(radii[pre]-radii[end])/Math.max(.001,path[pre].distanceTo(path[end]))
   const mapV=v0+.55*(1-Math.abs(1-(dist*.49)%2))
   for(let j=0;j<=n;j++){
    const a=tau*j/n,b=a+phase
    const flutes=.079*sin(5*b+dist*.72)+.061*sin(3*b+dist*1.8)+.036*cos(8*b-dist)
    const sizeAt=radius*(1+grain*flutes*(center.y<.65?1.9:1))
    norm.copy(axis).multiplyScalar(cos(a)).addScaledVector(side,sin(a))
    pos.copy(center).addScaledVector(norm,sizeAt)
    norm.addScaledVector(dir,taper).normalize()
    shade.copy(bark)
    if(center.y<.71)shade.lerp(sin(b*3+phase)>.16?moss:root,Math.min(.8,(.71-center.y)*.92))
    const index=wood.vertex(pos,norm,u0+size*j/n,mapV,shade,1+.091*sin(3*b+dist*.73)+flutes*.84)
    if(k&&j)wood.quad(index-n-2,index-n-1,index,index-1)
   }
  }
  if(cap){
   const a=wood.pos.length/3-n-1,center=path[path.length-1]
   const middle=wood.vertex(center,dir,.147,.726,new T.Color(0xffdc98),1.67)
   for(let j=0;j<n;j++)wood.tri.push(middle,a+j,a+j+1)
  }
 }

 // Each spray starts at a bud. A curved leaf surface twists along its
 // rachis. Soft normals face out of the crown, avoiding black undersides.
 function spray(at:Point,a:number,pitch:number,length:number,width:number,tile:number,shade:number){
  const yaw=rad(a,1,0),right=rad(a+PI/2,1,0)
  const tilt=(buds()-.5)*.98,curve=.13+buds()*.33
  const across=near?2:1,steps=near?2:1
  const tint=new T.Color(tile?(flat?0x8da497:0x8eab80):0xc6dab9)
  tint.multiplyScalar(shade)
  const pos=new V(),normal=new V()
  const start=green.pos.length/3
  const flip=buds()<.5
  for(let j=0;j<=steps;j++)for(let k=0;k<=across;k++){
   const f=j/steps,t=k/across-.5
   const up=pitch-curve*(f-.37)
   pos.copy(at).addScaledVector(yaw,length*(f-.105)*cos(up)-t*t*.093)
    .addScaledVector(right,t*width*(1-.19*f))
   pos.y+=length*((f-.105)*sin(up)-curve*f*f*.32)+width*t*(tilt+f*.37)-width*t*t*.48
   normal.copy(yaw).multiplyScalar(.26+.36*f).addScaledVector(right,t*.62-tilt*.38)
   normal.y=.52+cos(up)*.35;normal.normalize()
   const uvx=(tile+.009+.982*(flip?1-k/across:k/across))*.5
   green.vertex(pos,normal,uvx,.5045+f*.491,tint,.76+.34*f+.12*t)
   const n=start+j*(across+1)+k
   if(k&&j)green.quad(n-across-2,n-across-1,n,n-1)
  }
 }

 // Loose tip leaves break the edges at arm's length. Their folded blades
 // sample the interior of a real leaf and share the spray draw and shadow.
 function blade(at:Point,a:number,len:number,lift:number,width:number,c:T.Color){
  const front=rad(a,len,lift),side=rad(a+PI*.5,width,0),normal=rad(a,.31,.94)
  const fold=along(at,at.clone().add(front),.49);fold.y+=len*.16
  const end=at.clone().add(front)
  const start=green.vertex(at,normal,.206,.764,c,.52)
  green.vertex(fold.clone().add(side),normal,.215,.766,c,.83)
  fold.y+=width*.39
  green.vertex(fold,normal,.208,.77,c,1.16)
  fold.y-=width*.39
  green.vertex(fold.clone().sub(side),normal,.201,.772,c,.91)
  green.vertex(end,normal,.212,.779,c,1.18)
  green.tri.push(start,start+1,start+2,start,start+2,start+3,start+1,start+4,start+2,start+2,start+4,start+3)
 }
 const radius=(old?.312:palm?.144:tall?.158:street?.173:flat?.206:.212)*(.89+r()*.21)
 const turn=r()*tau,lean=(.15+r()*.29)*(tall?1.56:street?.48:1)
 const fork=(palm?5.9:street?3.13:tall?2.79:old?1.89:flat?1.99:2.21)+r()*.48
 const foot=new V(0,-.321,0),heel=rad(turn+.43,.037,.113),knee=rad(turn+.87,lean*.29,.71)
 const elbow=rad(turn-.2,lean*.67,fork*.68),split=rad(turn+.22,lean,fork)
 const tip=rad(turn+.59,lean*1.67,palm?6.08:flat?5.19:5.71)
 const leader=along(split,tip,.53).add(rad(turn+1.53,.15,0))
 const main=[foot,heel,knee,elbow,split,leader,tip],rads=[1.68,1.4,1.03,.93,.89,.61,.23]
 if(palm){main.splice(4,2);rads.splice(4,3,.84)}
 if(!near){main.splice(1,1);rads.splice(1,1)}
 limb(main,rads.map(f=>f*radius),near?14:mid?8:5,palm?.44:1)
 if(near){
  const count=street||palm?5:old?10:7
  for(let i=0;i<count;i++){
   const a=i*tau/count+roots()*.36
   const l=(street||palm?.29:old?1.15:.78)*(.62+roots()*.56)
   const base=along(heel,knee,.52+roots()*.45).add(rad(a,radius*.64,0))
   const size=radius*(.29+.19*roots())
   limb([base,rad(a,radius*1.06,.166),rad(a+.11,l*.59,.031),rad(a-.065,l*.83,-.036),rad(a-.25,l,-.239)],
    [size*.28,size*1.05,size*.86,size*.55,.021],6)
  }
  if(!palm){
   for(let i=0;i<(street?3:1);i++){
    const a=turn+1.16+i*2.38,s=along(knee,elbow,.42+i*.25)
    const n=s.clone().add(rad(a,radius*1.27,.101))
    limb([s,n,along(s,n,1.06)],[radius*.49,radius*.31,radius*.28],8,.3,true)
   }
  }else{
   for(let j=0;j<28;j++){
    const p=along(elbow,tip,j/29),q=along(elbow,tip,(j+.41)/29)
    limb([p,q],[radius*1.03,radius*.95],9,.22)
   }
  }
  if(!street&&!palm){
   // A low broken collar banks up against exposed roots on sloping ground.
   // The outer ring sinks below grade instead of projecting a flat decal.
   const dirt=new T.Color(0x83724d),n=17
   const center=wood.vertex(new V(0,.114,0),new V(0,1,0),.18,.62,dirt,.61)
   const span=radius*2.85
   for(let i=0;i<n;i++){
    const a=i*tau/n,f=roots()
    const normal=rad(a,.23,.97)
    const k=wood.vertex(rad(a,span*(.51+f*.17),.046*f),normal,.12+.065*sin(a),.6+.13*cos(a),dirt,.84+f*.25)
    wood.vertex(rad(a,span*(.83+f*.32),-.127),normal,.13+.065*sin(a),.6+.17*cos(a),moss,.61+f*.31)
    const next=i===n-1?center+1:k+2
    wood.tri.push(center,next,k);wood.quad(k,next,next+1,k+1)
   }
   // Dark broken soil, decaying leaves and a few pale edges around the flare.
   for(let j=0;j<32;j++){
    const a=roots()*tau,d=radius*(1.28+roots()*2.63),u=rad(a,d,.014+roots()*.012)
    const v=rad(a+roots()*2,.036+roots()*.11,0),b=rad(a+PI/2,.023+roots()*.026,0)
    const color=new T.Color([0xe5bb71,0xb58b55,0x989448,0x827f45,0xbdb070][j%5])
    const n=new V(0,1,0),t=wood.vertex(u,n,.122,.33,color)
    wood.vertex(u.clone().add(b),n,.124,.35,color,1.22)
    wood.vertex(u.clone().addScaledVector(v,-1.16),n,.128,.33,color,.87)
    wood.vertex(u.clone().sub(b),n,.121,.33,color)
    wood.vertex(u.clone().add(v),n,.127,.36,color,1.11)
    wood.tri.push(t+1,t+4,t+3,t+1,t+3,t+2)
   }
  }
 }

 if(palm){
  // A swept centre rib and pairs of separated, pendant leaflets.
  const count=near?16:mid?13:10
  for(let j=0;j<count;j++){
   const a=turn+j*2.4+r()*.21,span=(1.78+r()*.91)*(j%4?.95:.68)
   const lift=j%4===0?.87:j%3?.29:-.17
   const frond=(t:number)=>tip.clone().add(rad(a,span*t,span*(lift*t+.94*t*(1-t)-.32*t*t)))
   limb([tip,frond(.34),frond(.68),frond(1)],[.044,.027,.017,.003],near?5:3,.32)
   const count=near?24:mid?12:7
   const tint=new T.Color(j%3===1?0xaed78a:0x89b97a)
   for(let i=0;i<count;i++)for(const side of [-1,1]){
    const t=.08+.88*i/count,m=pow(sin(PI*t),.58)
    blade(frond(t),a+side*(1.34-.65*t),(.38+.21*buds())*m,-(.135+.34*t)*m,(near?.056:mid?.105:.172)*m,tint)
   }
  }
 }else{
  const limbs=old?10:flat?9:street?7:8
  for(let j=0;j<limbs;j++){
   const a=turn+2.39996*j+(r()-.5)*.76,top=j>=limbs-3
   const from=top?along(leader,tip,(j-limbs+3)*.43):j<2?along(elbow,split,.77+j*.22):along(split,leader,(j-1)/(limbs-3))
   const span=(top?.95+r()*.77:1.87+r()*.87)*(old?1.21:flat?1.27:tall?.79:street?.83:1)
   const y=top?5.86+r()*.34:(flat?5.15:street?4.94:old?4.03:tall?4.39:4.26)+r()*.64+j*.113
   const end=from.clone().add(rad(a,span,y-from.y))
   const bend=(r()-.5)*1.09
   const start=along(from,end,.29).add(rad(a+1.57,bend*.36,(flat||old?.41:.22)+r()*.22))
   const joint=along(from,end,.66).add(rad(a+1.57,bend*.47,-.137+r()*.29))
   const thick=radius*(top?.29:j<2?.64:.47)*(.81+r()*.24)
   if(near)limb([from,start,joint,end],[thick,thick*.83,thick*.51,thick*.19],8)
   else limb([from,joint,end],[thick,thick*.56,thick*.15],mid?5:3)
   if(near&&old&&!top&&j%2===0){
    for(let k=0;k<5;k++){
     const anchor=along(start,joint,.21+roots()*.72)
     const h=Math.min(anchor.y-2.31,.37+roots()*1.32)
     limb([anchor,anchor.clone().add(rad(a,.035,-h*.52)),anchor.clone().add(rad(a-.43,.09,-h))],[.014,.009,.002],4)
    }
   }
   // A fork forks again at uneven intervals. Each terminal carries its own
   // fan of leaves. Several leaders reach upward inside the crown.
   for(let k=0;k<4;k++){
    const angle=a+[-1.18,1.02,-.38,.43][k]+(r()-.5)*.61
    const origin=k===0?joint:k===1?along(joint,end,.43):end
    const len=(.33+r()*.47)*(top?.81:1)
    const h=top?.24+r()*.42:(k<2?.12+r()*.64:-.36+r()*.66)
    const bud=origin.clone().add(rad(angle,len,h))
    const twig=along(origin,bud,.53).add(rad(angle+.86,.143,.08))
    if(near)limb([origin,twig,bud],[thick*.29,thick*.14,.004],5,.62)
    else if(mid)limb([origin,bud],[thick*.33,.007],3)
    const bias=(top?1.3:.89+.054*j)*(.76+.42*buds())
    const span=flat?1.16:street?.91:1
    const n=near?(k<2?6:7):mid?(k<2?3:4):2
    for(let s=0;s<n;s++){
     const yaw=angle+s*2.397+(buds()-.5)*.68
     const pitch=(s===1?1.07:s%3===0?-.19:.45)+(buds()-.5)*.61+(top?.16:0)-(flat?.137:0)
     const len=span*(.88+buds()*.51)*(near?1:mid?1.29:1.67)
     const at=s===2?twig:s===3?origin:bud
     const tile=flat||buds()<(tall?.44:.23)?1:0
     spray(at,yaw,pitch,len,len*(.93+.33*buds()),tile,bias*(.82+buds()*.29))
    }
    if(near){
     const to=bud.clone().add(rad(angle,.56+buds()*.49,(buds()-.52)*.72))
     limb([bud,to],[.012,.003],3)
     for(let n=0;n<7;n++){
      const start=along(bud,to,.48+.087*n)
      const len=.115+buds()*.146
      blade(start,angle+(n%2?1:-1)*(.41+buds()),len,(buds()-.55)*.23,len*.31,white)
     }
    }
   }
  }
 }
 // Wider sprays on reduced models must not raise the silhouette when
 // crossing an LOD boundary. Keep the same height above the primary forks.
 let highest=0
 for(let i=1;i<green.pos.length;i+=3)highest=Math.max(highest,green.pos[i])
 const target=palm?7.22:7.35,scale=(target-3.8)/(highest-3.8)
 for(const part of [wood,green])for(let i=1;i<part.pos.length;i+=3){
  const y=part.pos[i]
  if(y>3.8)part.pos[i]=3.8+(y-3.8)*scale
  else if(street&&part===green&&y<3.48)part.pos[i]=3.48-(3.48-y)*.23
 }
 return {wood:wood.finish(),leaves:green.finish()}
}
