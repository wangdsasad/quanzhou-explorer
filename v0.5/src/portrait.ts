import * as T from 'three'
import type {Avatar} from './avatar'
import type {Shell} from './outfit'
import {Pen,PI,sin,cos,clamp} from './geometry'

const ink=0x361e2a,gold=0xe9b457
const tint=(color:number,to:number,f:number)=>new T.Color(color).lerp(new T.Color(to),f).getHex()
type Edge=(t:number)=>number
type Row=[y:number,w:number,depth:number,offset:number]

// Work in the same head-local metres as the original mesh. Drape every eyelid,
// iris and lip over the actual profile so it stays attached in three-quarter view.
export function sculpt(p:Pen,shell:Shell,a:Avatar){
 const {face,skin,hair,expression:mood}=a,slim=face===1||face===3
 const cheek=[.091,.088,.098,.094,.103][face]*a.faceWidth/100
 const jaw=Math.min(cheek*.94,[.062,.046,.074,.061,.066][face]*a.jawWidth/100)
 const chin=.58-a.chin*.001
 const rows:Row[]=[
  [chin,Math.min(.026,jaw*.46),.034,.058],[chin+.012,jaw,.067,.044],
  [.623,Math.max(jaw,cheek*Math.min(.98,.74+.16*(a.jawWidth-65)/35)),.09,.029],
  [.657,cheek,.101,.023],[.703,cheek,.104,.014],[.76,cheek*.94,.099,.01],[.814,.046,.062,0]
 ]
 const radius=Math.min(slim?.048:.06,cheek*.61)
 p.cyl(0,.564,0,radius,radius+.006,.126,skin,20)
 shell(rows,skin,0,0,48)
 // Deepen the crown at the temples without stretching the ears or the face.
 p.ball(0,.759,-.021,cheek+.012,.104,.112,hair,a.resident?6:3)
 p.ball(0,.704,-.059,cheek+.006,.095,.077,hair,2)
 const ear=a.earrings||(face===1?3:face===3?2:1),beard=a.beard||(face===4?3:1)
 for(const s of [-1,1]){
  const x=cheek*s
  p.ball(x,.674,.003,.014,.033,.022,skin,2)
  p.ball(x*.97,.716,.02,.014,.048,.038,hair,2)
  p.ball(x*.99,.668,.019,.007,.014,.008,tint(skin,0xaa5242,.55),1)
  if(ear>=2)p.ball(x*1.055,.645,.013,.009,.01,.009,gold,1)
  if(ear===3)p.ball(x*1.06,.625,.014,.011,.017,.01,0x4da689,2)
  if(beard===3){
   const points=[[x*.98,.668,.032],[x*.82,.622,.078],[s*jaw*.78,chin+.012,.095],[0,chin+.006,.103]]
   p.primitive(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),14,.011,7),0,0,0,1,1,1,hair)
  }
 }
 function surface(x:number,y:number){
  let i=1
  while(i<rows.length-1&&y>rows[i][0])i++
  const lo=rows[i-1],hi=rows[i],u=clamp((y-lo[0])/(hi[0]-lo[0]),0,1)
  const at=(k:number)=>lo[k]+(hi[k]-lo[k])*u
  return at(3)+at(2)*Math.sqrt(Math.max(0,1-(x/at(1))**2))
 }
 // x spans [-1,1] in feature coordinates. Each strip has a curved upper and
 // lower edge, and winding follows the side of the face. No texture per avatar.
 function band(pen:Pen,c:number,cx:number,rx:number,lower:Edge,upper:Edge,lift:number,steps=24,flush=false){
  const vertices:number[]=[],indices:number[]=[],normals:number[]=[]
  const cols=3
  for(let i=0;i<=steps;i++){
   const t=i*2/steps-1,x=cx+t*rx,bottom=lower(t),top=Math.max(bottom,upper(t))
   for(let j=0;j<=cols;j++){
    const y=bottom+(top-bottom)*j/cols
    vertices.push(x,y,surface(x,y)+lift)
    if(flush)normals.push((surface(x-.001,y)-surface(x+.001,y))/.002,(surface(x,y-.004)-surface(x,y+.004))/.008,1)
    else normals.push(x*5,(y-.671)*3,1)
    if(i&&j){
     const k=i*(cols+1)+j
     if(rx>0)indices.push(k-cols-2,k-1,k,k,k-cols-1,k-cols-2)
     else indices.push(k-cols-2,k,k-1,k,k-cols-2,k-cols-1)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setIndex(indices)
  pen.primitive(g,0,0,0,1,1,1,c)
 }
 const arc=(t:number)=>Math.sqrt(Math.max(0,1-t*t))
 const blush=Math.max(a.blush,mood===5?76:0)*.01
 if(blush)for(const s of [-1,1]){
  const x=s*cheek*.55
  for(let j=0;j<5;j++){
   const r=1-.13*j
   band(p,tint(skin,0xf16c6f,blush*(j+1)*.155),x,.019*r,
    t=>.653-.008*r*arc(t),t=>.653+.008*r*arc(t),.00055+j*.00017,14,true)
  }
  for(let k=-1;k<=1;k++){
   const f=(t:number)=>.651+.0025*t
   band(p,tint(skin,0xc34c58,blush*.8),x+s*k*.005,s*.0013,t=>f(t)-.0007,t=>f(t)+.0007,.0018,4,true)
  }
 }
 const iris=a.irisColor,shape=a.eyeShape,eyeX=cheek*.388*a.eyeSpacing/100
 const rx=Math.min(.017*a.eyeSize/100,eyeX-.004,cheek*.79-eyeX)
 const round=shape===2
 const ry=(slim?.0094:.0081)*a.eyeHeight/100*(round?1.18:1)
 const height=ry*[1,.91,1.04,.57,.72,.82,.95,1.13][mood]
 const tilt=(a.eyeTilt+(shape===3?11:shape===4?-10:0))*PI/180
 const eyeY=.68,lash=tint(hair,ink,.89)
 const arch=(t:number)=>Math.pow(Math.max(0,1-t*t),round?.56:.8)
 function eyes(pen:Pen,closed:boolean){
  for(const s of [-1,1]){
   const x=s*eyeX,w=rx*s
   const axis=(t:number)=>eyeY+rx*t*Math.tan(tilt)
   if(closed||mood===1||mood===5||(mood===6&&s===-1)){
    const arcHeight=mood===5?-.006:mood===1||mood===6?.008:.0035
    const line=(t:number)=>axis(t)+arcHeight*(1-t*t)-.002
    band(pen,lash,x,w,t=>line(t)-.001,t=>line(t)+.0028*arc(t),.0029)
    continue
   }
   const high=(t:number)=>axis(t)+height*arch(t)*(mood===4?.7+.32*t:1)
   const low=(t:number)=>axis(t)-height*arch(t)*(mood===2?.63:.8)
   band(pen,0xfffcf4,x,w,low,high,.0013)
   const ir=Math.min(rx*.74,ry*(round?.87:.9)),iy=eyeY+.001
   function disk(color:number,r:number,h:number,dx:number,dy:number,z:number,steps=24){
    const t=(u:number)=>(u*r+dx)/rx
    band(pen,color,x+s*dx,s*r,u=>Math.max(low(t(u)),iy+dy-h*arc(u)),
     u=>Math.min(high(t(u)),iy+dy+h*arc(u)),z,steps)
   }
   disk(tint(iris,0x160f23,.85),ir,ry*1.11,0,0,.002)
   disk(tint(iris,0x210d1b,.56),ir*.86,ry*.94,0,0,.0024)
   disk(iris,ir*.84,ry*.67,0,-ry*.23,.0028)
   disk(tint(iris,0xffe977,.46),ir*.58,ry*.31,0,-ry*.48,.0031)
   disk(ink,ir*.42,ry*.65,0,ry*.06,.0035)
   disk(0xffffff,ir*.26,ir*.28,-s*ir*.34,ry*.28,.004,14)
   disk(0xfff7ca,ir*.12,ir*.12,s*ir*.41,-ry*.32,.0043,10)
   band(pen,lash,x,w,t=>high(t)-.001,t=>high(t)+.0039*arc(t)*(1+.48*t),.0049)
   band(pen,tint(ink,skin,.25),x,w,t=>low(t)-.0011*arc(t),low,.002)
   if(shape!==0){
    const corner=high(.86)
    band(pen,lash,x+w*.98,w*.24,t=>corner+.0006+.0043*t,
     t=>corner+.00365+.00125*t,.005,8)
    band(pen,lash,x+w*.87,w*.15,t=>corner+.003+.004*t,t=>corner+.005+.002*t,.005,6)
   }
  }
 }
 const browColor=tint(hair,ink,.52)
 for(const s of [-1,1]){
  const f=a.browShape,half=rx*(f===4?.78:1.08)
  const slope=(a.browTilt+[0,0,0,0,17,-13,0,-6][mood]+(f===3?12:0))*PI/180
  const y=eyeY+Math.max(.022,ry+.01)+(mood===7?.009:mood===4?-.004:0)
  const line=(t:number)=>y+half*t*Math.tan(slope)+(f===2?0:f===1?.007:.004)*(1-t*t)
  const thick=f===1?.0021:f===3?.004:.003
  band(p,browColor,s*eyeX,s*half,t=>line(t)-thick*arc(t),t=>line(t)+thick*arc(t),.003)
  if(a.glasses){
   const gx=Math.max(.039,eyeX),r=Math.min(gx-.006,Math.max(.031,rx+.006))
   p.primitive(new T.TorusGeometry(r,.0033,6,32),s*gx,eyeY,.137,1,face===4?.79:.96,1,face===4?gold:ink,0,s*.19)
   p.line([s*(gx+r),eyeY,.131],[s*(cheek+.008),.694,0],.0032,ink)
   p.line([0,.685,.143],[s*(gx-r+.003),.685,.143],.0032,ink)
  }
 }
 const nose=a.noseSize/100
 p.ball(0,.654,surface(0,.654),.0105*nose,.016*nose,.012*nose,skin,2)
 if(nose<.8)p.ball(-.001,.651,.124+.011*nose,.0018,.0012,.001,tint(skin,0xb36751,.5),1)
 const mouthY=.627,smile=[.005,.009,.005,0,-.005,.004,.008,0][mood]+a.mouthCurve*.000085
 const width=(mood===7?.009:mood===5?.014:.02)*a.mouthWidth/100
 const mid=(t:number)=>mouthY+smile*t*t
 if(mood===2||mood===7||mood===6){
  const open=mood===2?.014:mood===6?.008:.011
  const top=(t:number)=>mid(t)+(mood===7?.011:.006)*arc(t)
  const bottom=(t:number)=>mid(t)-open*arc(t)
  band(p,0x68283b,0,width,bottom,top,.0018)
  band(p,0xf97c83,0,width*.78,t=>bottom(t*.78)+.001,t=>bottom(t*.78)+open*.59*arc(t),.0025)
  if(mood!==7)band(p,0xfff9ed,0,width*.89,t=>top(t*.89)-.0048*arc(t)-.001,t=>top(t*.89)-.001,.003)
 }else{
  band(p,0x94383e,0,width,t=>mid(t)-.0021*arc(t),t=>mid(t)+.0019*arc(t),.0024)
 }
 if(beard>=2)for(const s of [-1,1]){
  const y=(t:number)=>.64-t*.004
  band(p,hair,s*.016,s*.017,t=>y(t)-.007*arc(t),t=>y(t)+.006*arc(t),.005)
 }
 if(!a.blink||mood===1||mood===5){eyes(p,false);return}
 const lids=new Pen()
 eyes(lids,false)
 const open=lids.finish()
 eyes(lids,true)
 const shut=lids.finish()
 open.name='eyes-open';shut.name='eyes-shut';shut.visible=false
 return {open,shut}
}
