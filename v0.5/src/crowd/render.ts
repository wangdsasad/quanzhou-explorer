import * as T from 'three'
import type {Person} from './types'

const {sin,cos,PI,min,max,abs}=Math
const capacity=32, sides=[-1,1] as const
const skin=0,hair=1,shirt=2,pants=3,shoe=4,bag=5,accent=6,linen=7,ink=8,lip=9
const outfits=[
 [0xce6246,0x447f79,0xdea546,0x97bab0,0xde9875,0x627da2],
 [0x5a89a4,0xe88060,0x97b088,0x824953,0x548897,0xe1b459],
 [0x97b8ce,0xe9e3ce,0x687e91,0xc2d2dc,0x416175,0xede0c9],
 [0x716075,0x818b6c,0xb6755c,0x416456,0x7e99a3,0x824f40],
 [0xf5e4cb,0xe8b245,0xd47458,0x426e78,0xce8564,0x598b98],
 [0x336593,0x206c70,0x9d4641,0x364f7c,0x326981,0x386093]
]
// All colours enter the shared Lambert material in linear space.
function palette(style:number,i:number){
 const uniform=style===5
 return [
  [0xdea57c,0xf0bb95,0xbf855f,0xe8b592][i%4],
  style===3?[0x96928a,0xb8b8ad,0x706b63][i%3]:[0x272127,0x38271f,0x1d1f24][i%3],
  outfits[style][i%6],uniform?0x283c5b:[0x3d505d,0x514437,0x736151,0x293844,0x464455][i%5],
  uniform||style===1||i%3===1?0xefe7d5:0x3a3231,
  uniform?[0x964436,0x374461,0x37787c][i%3]:[0x85462d,0x315260,0x894840][i%3],
  [0xe5ac48,0xca5e43,0x519791,0xe2b46b][i%4],0xf6eddc,0x211d22,0x934b3a
 ].map(hex=>new T.Color(hex))
}

// Local coordinates at the hip, neck, and the two sets of limb joints.
// Each template is built once; all visible figures share one indexed draw.
const torso=0,head=1,phone=12
type Section=[y:number,width:number,depth?:number,z?:number]
function model(style:number,lod:number){
 const pts:number[]=[],joint:number[]=[],tint:number[]=[],indices:number[]=[]
 const close=lod===0,detail=lod<=1,distant=lod===3
 const n=[8,6,4,4][lod],limb=[6,4,4,3][lod]
 const youth=style===1,office=style===2,old=style===3,tourist=style===4,student=style===5
 function vertex(part:number,c:number,x:number,y:number,z:number){
  pts.push(x,y,z);joint.push(part);tint.push(c)
  return joint.length-1
 }
 function shell(part:number,c:number,x:number,rows:Section[],cuts=n,ends=3){
  const start=joint.length
  for(const [y,rx,rz=rx,z=0] of rows){
   const base=joint.length
   for(let i=0;i<cuts;i++){
    const a=(2*i+1)*PI/cuts,k=cuts===4?Math.SQRT2:1
    vertex(part,c,x+rx*k*sin(a),y,z+rz*k*cos(a))
    if(base!==start){
     const a=base+i,b=base+(i+1)%cuts
     indices.push(a-cuts,b-cuts,b,b,a,a-cuts)
    }
   }
  }
  const top=joint.length-cuts
  for(let i=2;i<cuts;i++){
   if(ends&1)indices.push(start,start+i,start+i-1)
   if(ends&2)indices.push(top,top+i-1,top+i)
  }
 }
 function patch(part:number,c:number,x:number,y:number,z:number,w:number,h:number,dx=0,dz=0){
  const i=vertex(part,c,x-w,y,z)
  vertex(part,c,x+w,y,z);vertex(part,c,x+w+dx,y+h,z+dz);vertex(part,c,x-w+dx,y+h,z+dz)
  indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 const jacket=student?linen:shirt
 if(detail){
  shell(torso,pants,0,[[-.071,.139,.094],[.075,.164,.113]],n,1)
  shell(torso,jacket,0,[[.021,.189,.128],[.18,.169,.118],[.443,.213,.124],[.518,.126,.079]],n,2)
  shell(torso,skin,0,[[.5,.071],[.623,.062]],limb,0)
  if(office||student){
   patch(torso,student?shirt:bag,0,.204,.127,.017,.29,0,-.016)
   patch(torso,student?shirt:linen,0,.458,.118,.012,.046,.078,-.029)
   patch(torso,student?shirt:linen,0,.458,.118,.012,.046,-.078,-.029)
  }else if(youth||tourist){
   shell(torso,linen,0,[[.498,.104,.098],[.522,.091,.088]],n,0)
  }
 }else{
  shell(torso,jacket,0,[[-.032,.154,.115],[.455,.196,.115],[.543,.089,.085]],4,2)
 }
 // The head pivots just below the chin, at 1.405 m in the rest pose.
 if(detail){
  shell(head,skin,0,[[.008,.064,.077,.039],[.083,.101,.108,.021],[.193,.101,.101,.009]],n,1)
  shell(head,hair,0,[[.149,.109,.119],[.219,.108,.116,-.006],[.282,.067,.083,-.014]],n,2)
  shell(head,hair,0,[[.052,.087,.054,-.056],[.184,.107,.081,-.046]],n,1)
  if(youth||student){
   shell(head,hair,0,[[.071,.044,.039,-.173],[.206,.066,.068,-.12],[.25,.041,.041,-.108]],limb)
  }
  if(close){
   for(const s of sides){
    shell(head,skin,s*.096,[[.064,.012,.021,.012],[.101,.018,.022,.012],[.119,.009,.014,.012]],4)
    patch(head,ink,s*.036,.085,.123,.007,.015)
    patch(head,hair,s*.036,.11,.121,.014,.005,.003*s)
    patch(head,lip,s*.009,.041,.121,.006,.004,s*.008,.001)
   }
   shell(head,skin,0,[[.058,.014,.016,.126],[.092,.007,.009,.117]],4,1)
   patch(head,lip,0,.042,.121,.013,.005)
  }
 }else{
  shell(head,skin,0,[[-.041,.06,.07,.018],[.17,.096,.099,.014]],4,0)
  shell(head,hair,0,[[.142,.099,.112],[.267,.079,.091]],4,2)
 }
 if(tourist){
  shell(head,accent,0,[[.195,.135,.152,.012],[.297,.104,.115]],n,2)
  if(detail)shell(head,linen,0,[[.176,.167,.197,.022],[.195,.16,.191,.022]],n)
 }
 if(tourist||student){
  shell(torso,bag,0,[[.079,.136,.071,-.17],[.402,.141,.079,-.162],[.468,.09,.059,-.153]],n)
  if(detail){
   for(const s of sides)patch(torso,bag,s*.128,.195,.099,.016,.287,s*.003,-.019)
   patch(torso,accent,0,.119,-.24,.092,.102,0,-.004)
   patch(torso,linen,0,.306,-.244,.043,.022)
  }
 }else if(youth&&detail){
  patch(torso,bag,.155,.075,.119,.013,.399,-.287,-.023)
  shell(torso,bag,.158,[[.014,.052,.106,.066],[.163,.058,.111,.067]],4)
 }
 for(const s of sides){
  const upper=s<0?2:7,fore=upper+1,thigh=upper+2,shin=upper+3,foot=upper+4
  const short=youth||tourist||student
  const sleeve=student?shirt:jacket
  shell(upper,sleeve,0,[[-.293,.055],[-.027,.079],[.024,.052]],limb,2)
  shell(fore,short?skin:sleeve,0,[[-.231,.039],[-.111,.05],[.014,.054]],limb,0)
  if(!distant)shell(fore,skin,0,[[-.324,.029,.037],[-.257,.041,.047],[-.223,.035,.037]],limb,1)
  shell(thigh,pants,0,[[-.416,.068,.069],[.022,.086,.105]],limb,0)
  shell(shin,pants,0,[[distant?-.472:-.399,.052,.05],[.018,.068,.069]],limb,0)
  if(!distant){
   shell(foot,shoe,0,[[-.072,.061,.129,.057],[-.036,.062,.127,.056],[.029,.048,.079,.01]],4)
  }
 }
 // The phone is drawn only when raised. Keeping it last lets the idle variant
 // reuse the same template, without a separate mesh, material or draw.
 const baseCount=indices.length,baseVertices=joint.length
 if(detail){
  shell(phone,ink,0,[[-.024,.037,.007],[.114,.037,.007]],4)
  patch(phone,linen,0,-.009,-.008,.031,.112)
 }
 return {pts,joint,tint,indices,baseCount,baseVertices}
}
// Each ring belongs to one rigid segment. Position the feet first, then solve
// two equal-length leg segments to meet the lifted or planted ankle.
function animator(){
 const joints=Array.from({length:13},()=>new T.Matrix4())
 const world=new T.Matrix4(),scale=new T.Vector3(),rot=new T.Euler()
 function set(i:number,parent:T.Matrix4,x:number,y:number,z:number,pitch:number,yaw=0,roll=0){
  joints[i].makeRotationFromEuler(rot.set(pitch,yaw,roll,'YXZ')).setPosition(x,y,z).premultiply(parent)
 }
 function animate(p:Person,time:number){
  const {style,seed,phase,act}=p
  const old=style===3
  const age=style===5?.858:old?.94:1
  const height=age*(.94+seed*.091)
  const width=age*(.934+.116*abs(sin(seed*17)))
  world.makeRotationY(p.yaw).scale(scale.set(width,height,width)).setPosition(p.position)
  const walk=min(1,abs(p.speed)/1.04)
  const beat=sin(phase),step=cos(phase),idle=sin(time*1.73+seed*13)
  const stride=walk*(old?.22:min(.31,.193+abs(p.speed)*.059))
  const hip=.863-.67*(stride*step)**2
  const sway=.025*walk*beat+.006*idle*(1-walk)
  const reading=act==='phone',chat=act==='talk',shop=act==='shop'
  const surprise=min(1,max(0,p.reaction)*3)
  const lean=(old?.11:.025)+walk*.028+(reading?.079:0)-surprise*.16
  const breath=idle*.003*(1-walk)
  set(torso,world,sway,hip+breath,0,lean,-step*walk*.08,-sway*.73)
  const glance=chat?.31*idle:shop?.4*sin(.7*time+seed*16):act==='pair'?.20*idle:.09*idle
  set(head,joints[torso],0,.552,.009,(reading?.37:shop?-.16:-lean*.52)+
   (chat?.09*sin(time*5+seed*23):.029*idle),reading?.14:glance)
  for(const s of sides){
   const arm=s<0?2:7,fore=arm+1,thigh=arm+2,shin=arm+3,foot=arm+4
   const swing=max(0,-beat*s)
   const lift=walk*swing*swing*(old?.079:.128)
   const advance=s*step*stride+(1-walk)*s*(seed-.46)*.11
   const drop=hip-.072-lift
   const bend=Math.acos(min(1,Math.sqrt(drop*drop+advance*advance)/.8))
   const angle=-Math.atan2(advance,drop)-bend
   set(thigh,world,s*.094+sway,hip,0,angle)
   set(shin,joints[thigh],0,-.4,0,2*bend)
   set(foot,joints[shin],0,-.4,0,-angle-2*bend+.24*walk*swing*swing,-s*.063)
   const checking=reading&&s>0
   const gesture=chat&&s===(seed<.5?1:-1)?.62+.27*sin(time*4.45+seed*21):0
   const upper=checking?-.56:s*walk*step*.37+idle*.043-.42*gesture-.63*surprise
   const elbow=checking?-1.88:-.16-walk*.19-gesture-.56*surprise
   set(arm,joints[torso],s*.191,.453,0,upper,checking?-.22:0,s*(.106+.08*gesture+.39*surprise))
   set(fore,joints[arm],0,-.276,0,elbow,checking?-.19:0)
   if(checking)set(phone,joints[fore],0,-.291,-.018,-upper-elbow-.38)
  }
  return joints
 }
 return animate
}

export function crowdRenderer(scene:T.Scene){
 const models=Array.from({length:24},(_,i)=>model(Math.floor(i/4),i%4))
 const palettes=Array.from({length:72},(_,i)=>palette(Math.floor(i/12),i%12))
 const slots=capacity*max(...models.map(m=>m.joint.length))
 const xyz=new Float32Array(slots*3),rgb=new Uint8Array(slots*3)
 const ix=new Uint16Array(capacity*max(...models.map(m=>m.indices.length)))
 const g=new T.BufferGeometry()
 const position=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
 const color=new T.BufferAttribute(rgb,3,true).setUsage(T.DynamicDrawUsage)
 const indices=new T.BufferAttribute(ix,1).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',position);g.setAttribute('color',color);g.setIndex(indices)
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))
 mesh.name='街头行人';mesh.visible=mesh.frustumCulled=false
 // One shared contact patch, no shadow maps or extra lighting.
 const alpha=new Uint8Array(32*32*4)
 for(let i=0;i<1024;i++){
  const d=((i%32-15.5)**2+(Math.floor(i/32)-15.5)**2)/256
  alpha.fill(255,4*i,4*i+3);alpha[4*i+3]=255*max(0,1-d)**2
 }
 const texture=new T.DataTexture(alpha,32,32)
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(.81,.93).rotateX(-PI/2),
  new T.MeshBasicMaterial({color:0x191421,transparent:true,opacity:.37,map:texture,depthWrite:false}),capacity)
 shadows.name='行人脚底阴影';shadows.visible=shadows.frustumCulled=false
 shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(mesh,shadows)
 const m=new T.Matrix4(),clip=new T.Frustum(),ball=new T.Sphere()
 const animate=animator()
 const range={start:0,count:0},tints={start:0,count:0},faces={start:0,count:0}
 const known=new Int32Array(capacity).fill(-1)
 const starts=new Int32Array(capacity)
 let visible=0,triangles=0
 function hide(){
  visible=triangles=0;mesh.visible=shadows.visible=false
 }
 function draw(people:readonly Person[],camera:T.Camera,time:number,low:boolean){
  camera.updateMatrixWorld()
  clip.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  let vertices=0,count=0,ground=0,dirty=false
  visible=0
  const close=low?8:12,mid=low?21:30,far=low?39:55,cut=low?55:75
  for(const p of people){
   if(visible>=capacity)break
   if(p.dist2>cut*cut)continue
   const {x,y,z}=p.position
   ball.center.set(x,y+.9,z);ball.radius=1.15
   if(!clip.intersectsSphere(ball))continue
   const lod=p.dist2<close*close?0:p.dist2<mid*mid?1:p.dist2<far*far?2:3
   const type=p.style*4+lod,pick=p.style*12+min(11,Math.floor(p.seed*12))
   const {pts,joint,tint,indices:src,baseCount,baseVertices}=models[type]
   const raised=p.act==='phone'&&lod<2
   const length=raised?joint.length:baseVertices,total=raised?src.length:baseCount
   const matrices=animate(p,time)
   const key=(pick*4+lod)*2+(raised?1:0)
   // Re-use the index and colour buffers until a slot changes model/palette.
   if(known[visible]!==key||starts[visible]!==vertices||dirty){
    dirty=true;known[visible]=key;starts[visible]=vertices
    const colors=palettes[pick]
    for(let j=0;j<length;j++){
     const c=colors[tint[j]],k=(vertices+j)*3
     rgb[k]=Math.round(c.r*255);rgb[k+1]=Math.round(c.g*255);rgb[k+2]=Math.round(c.b*255)
    }
    for(let j=0;j<total;j++)ix[count+j]=vertices+src[j]
   }
   for(let j=0;j<length;j++){
    const a=matrices[joint[j]].elements,i=j*3,k=vertices*3+i
    const u=pts[i],v=pts[i+1],w=pts[i+2]
    xyz[k]=a[0]*u+a[4]*v+a[8]*w+a[12]
    xyz[k+1]=a[1]*u+a[5]*v+a[9]*w+a[13]
    xyz[k+2]=a[2]*u+a[6]*v+a[10]*w+a[14]
   }
   visible++;vertices+=length;count+=total
   if(lod<2){
    shadows.setMatrixAt(ground++,m.makeRotationY(p.yaw).setPosition(x,y+.024,z))
   }
  }
  mesh.visible=visible>0;shadows.visible=ground>0;shadows.count=ground
  triangles=count/3+ground*2
  if(!visible)return
  if(ground)shadows.instanceMatrix.needsUpdate=true
  g.setDrawRange(0,count)
  range.count=vertices*3;position.updateRanges[0]=range;position.needsUpdate=true
  if(dirty){
   tints.count=vertices*3;color.updateRanges[0]=tints;color.needsUpdate=true
   faces.count=count;indices.updateRanges[0]=faces;indices.needsUpdate=true
  }
 }
 return {draw,hide,get visible(){return visible},get triangles(){return triangles}}
}
