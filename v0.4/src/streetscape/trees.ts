import * as T from 'three'
import {Pen,PI,cos,sin,random,type V} from '../geometry'
import {atlas,wall,spray} from './materials'
import {plant} from './gardens'

type Stem=[number,number,number,number]
type Kind='banyan'|'almond'|'plumeria'
export type Tree={x:number,z:number,kind:Kind,s:number,seed:number}

// Sweep a ridged tapered section along each fork. The transported ring
// frame keeps the bark grain continuous over the bends of the trunk.
function limb(p:Pen,points:Stem[],n:number,color:number,curve:boolean){
 const g=new T.BufferGeometry(),verts:number[]=[],uv:number[]=[],idx:number[]=[]
 const centers=points.map(([x,y,z])=>new T.Vector3(x,y,z))
 const div=curve?(n>=10?4:2):1
 const path=curve?new T.CatmullRomCurve3(centers).getPoints((centers.length-1)*div):centers
 const repeat=Math.min(5,path.length-1,Math.max(1,Math.round(path[0].distanceTo(path[path.length-1])/(points[0][3]*4.6))))
 let a=new T.Vector3(1,0,0)
 for(let i=0;i<path.length;i++){
  const t=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize()
  if(Math.abs(a.dot(t))>.995)a=new T.Vector3(0,0,1)
  const b=new T.Vector3().crossVectors(t,a).normalize()
  a=new T.Vector3().crossVectors(b,t).normalize()
  const k=Math.min(points.length-2,Math.floor(i/div)),f=i/div-k
  const radius=points[k][3]*(1-f)+points[k+1][3]*f
  const y=i/(path.length-1)*repeat
  for(let j=0;j<=n;j++){
   const angle=j*PI*2/n,r=radius*(1+.091*cos(5*angle+i*.27))
   const pos=path[i].clone().addScaledVector(a,r*cos(angle)).addScaledVector(b,r*sin(angle))
   const u=j/n+.038*sin(PI*j/n)*sin(2*y+.41*j)
   verts.push(pos.x,pos.y,pos.z);uv.push(u,1-Math.abs(1-y%2))
   if(i&&j){
    const h=i*(n+1)+j
    idx.push(h-n-2,h-n-1,h,h-n-2,h,h-1)
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 p.primitive(atlas(g,10),0,0,0,1,1,1,color,0,0,0,wall)
 g.dispose()
}

function planter(p:Pen,radius:number,lod:number,seed:number){
 const n=radius>1?18:12,rand=random(seed)
 p.shade(0,0,radius*4.8,radius*4)
 p.cyl(0,.117,0,radius-.083,radius-.06,.206,0x56462f,n)
 for(let i=0;i<n;i++){
  const a=i*PI*2/n,r=radius-.093
  p.box(sin(a)*r,.155,cos(a)*r,r*2*Math.tan(PI/n)-.007,.27+rand()*.026,.202,[0xab9c84,0xbfae98,0xc4b7a2,0xa69b8b][i%4],0,a)
  if(lod<2)continue
  for(let j=0;j<3;j++){
   const d=r*(.47+.42*rand()),s=.26+rand()*.24
   spray(p,j===2&&i%3===0?3:0,sin(a)*d,.22+s*.33,cos(a)*d,s,s*.83,a+j*1.7,-rand()*1.3,rand()-.5)
  }
  if(!(i%4))plant(p,sin(a)*r*.74,.22,cos(a)*r*.74,.29,'fern',seed+i)
 }
}

export function avenue(p:Pen,{x,z,kind,s,seed}:Tree,lod:number){
 p.at(x,z,.15)
 const r=random(seed),big=kind==='banyan',bloom=kind==='plumeria'
 const crown:V[]=[],wood=big?0xbab3a3:bloom?0xd7cabe:0xada38e
 const bend=(...points:Stem[])=>limb(p,points.map(([a,b,c,d])=>[a*s,b*s,c*s,d*s]),lod===2?points[0][3]>.24?12:7:5,wood,lod===2&&points[0][3]>.14)
 const twig=(a:V,b:V,radius:number)=>p.line([a[0]*s,a[1]*s,a[2]*s],[b[0]*s,b[1]*s,b[2]*s],radius*s,bloom?0x806b52:0x524436,5,.34)
 if(lod)planter(p,big?1.32:.84,lod,seed)
 if(big){
  bend([0,.11,0,.68],[-.12,.62,-.04,.49],[-.03,1.37,.02,.403],[.12,2.22,.21,.37],[.34,2.94,.47,.365],[.49,3.64,.88,.32],[.41,4.38,1.13,.277],[.25,5.12,1.14,.19],[.5,6.1,1.41,.086],[.93,6.71,1.36,.031])
  bend([.31,3.02,.58,.27],[.69,3.65,1.21,.254],[.99,3.88,1.94,.21],[1.13,4.39,2.36,.16],[1.83,4.53,2.93,.107],[2.22,4.99,3.38,.058],[2.65,5.32,3.79,.018])
  bend([.84,3.81,1.66,.177],[.53,4.28,2.06,.164],[.31,4.59,2.92,.136],[.29,4.53,3.81,.11],[.67,4.97,4.5,.083],[.24,5.14,5.11,.059],[.13,5.52,5.88,.043],[-.17,5.47,6.5,.022])
  bend([.33,4.58,3.71,.083],[.33,4.53,4.02,.072],[-.28,4.53,4.62,.046],[-.62,4.79,5.17,.027],[-.56,4.76,5.73,.015])
  bend([.43,4.39,1.14,.168],[.61,4.62,1.89,.142],[.56,5.06,2.54,.121],[.23,5.58,3.59,.085],[.3,6.08,4.94,.036])
  bend([.48,4.16,1.05,.24],[.15,4.48,1.68,.202],[-.44,4.91,2.13,.163],[-1.21,4.82,2.59,.126],[-1.69,5.11,3.16,.074],[-1.6,5.76,3.73,.023])
  bend([.12,2.48,.28,.214],[.51,2.98,-.08,.194],[.72,3.76,-.61,.142],[1.25,4.12,-1.45,.083],[1.59,4.65,-2.02,.032])
  bend([.4,3.46,.81,.23],[-.18,3.79,.55,.208],[-.95,4.54,.21,.136],[-1.76,4.77,.39,.089],[-2.61,5.52,.52,.033])
  if(lod===2){
   for(let j=0;j<11;j++){
    const a=j*2.4,dx=cos(a),dz=sin(a),h=1.33+r()*1.82
    bend([.13+cos(a+.75)*.24,h,.26+sin(a+.75)*.22,.081],[dx*.29,1.24,dz*.29,.132],[dx*.45,.68,dz*.44,.144],[dx*.72,.37,dz*.71,.12],[dx*1.03,.19,dz*1.02,.063])
   }
   for(let j=0;j<23;j++){
    const u=r(),x=.67+.35*u,y=3.67+.25*u,z=1.18+.75*u
    twig([x+r()*.1,y,z],[x+.01,y-.3-r()*1.25,z+.03],.009+r()*.011)
   }
  }
  // These clusters follow the longer reaching branches over the street.
  crown.push([2.63,5.28,3.8],[-1.64,5.78,3.72],[1.6,4.68,-2.03],[-2.67,5.53,.53],[-.12,5.57,6.51],[-.54,4.79,5.74],[.4,5.97,4.94],[.65,5.35,5.01],[.81,5.79,6.03])
 }else{
  bend([0,.09,0,.236],[-.12,1.21,.06,.159],[.08,2.37,.05,.14],[.2,3.16,.23,.112],[.09,4.37,.17,.083],[.36,5.24,.04,.048],[.19,6.22,0,.018])
 }
 const count=big?14:bloom?11:13
 for(let j=0;j<count;j++){
  const a=2.4*j+.42*r(),t=j/count,span=(big?4.55:bloom?2.31:2.71)*(1-.42*t)*(.74+.33*r())
  const base:V=big?[.32,4.41+t*1.32,1.14]:[.17,2.45+t*2.81,.13]
  const tip:V=[base[0]+cos(a)*span,base[1]+(big?1.06:1.17)+r()*.73,base[2]+sin(a)*span]
  const mid:V=[base[0]+cos(a+.36)*span*.5,base[1]+.47+r()*.77,base[2]+sin(a+.36)*span*.53]
  if(lod)bend([...base,big?.144:.068],[...mid,big?.073:.041],[...tip,.022])
  crown.push(tip)
  if(!lod)continue
  for(const side of [-1,1]){
   const b:V=[tip[0]+.84*cos(a+side*1.73),tip[1]+.11+r()*.46,tip[2]+.87*sin(a+side*1.73)]
   twig(mid,b,.038)
   crown.push(b)
  }
 }
 // Opacity comes from overlapping sprays, not a solid ball behind the canopy.
 // Their planes have varying roll, yaw and pitch so they also read from above.
 crown.forEach(([u,h,v],i)=>{
  const n=lod===2?(big?7:bloom?5:6):lod===1?3:2
  for(let j=0;j<n;j++){
   const a=j*2.4+i*.88+r()*.71,d=j===0?0:r()*(big?.84:.57)
   const size=(big?1.96:bloom?.99:1.69)*(.72+.48*r())*(lod===0?1.64:lod===1?1.14:1)
   spray(p,big?0:bloom?3:1,s*(u+d*cos(a)),s*(h+r()*.68-.21),s*(v+d*sin(a)),s*size,s*size*(bloom?.86:.76),a,-.31-r()*1.26,r()*1.91-.95,j%3===1?0xd0d594:0xffffff)
  }
 })
}
