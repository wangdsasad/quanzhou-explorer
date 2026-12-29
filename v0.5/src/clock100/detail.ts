import * as T from 'three'
import {Pen,random,lit,cos,sin,PI,type Region,type V} from '../geometry'
import {arcadePlans} from '../arcadePlan'
import {spray} from '../streetscape/materials'

// Street coordinates in metres, as in city.ts. Keep the bases inside its
// existing raised beds. East Street already has trunks, so only branch out.
const plantings=[
 [-34.85,-8.91,1.15],[-29.4,7.52,.98],[-21.74,-7.69,.86],[-19.22,6.92,.91],
 [40,-5.71,1.2],[49.75,-5.13,.98],[19.4,20.55,1.17]
]
export function local(u:number,v:number){
 return [u*cos(.15)-v*sin(.15),u*sin(.15)+v*cos(.15)] as const
}
function crown(p:Pen,u:number,v:number,s:number,seed:number){
 const r=random(seed),side=v>0?-1:1
 p.at(...local(u,v),.15)
 const trunk:V=[-.09,2.65,.05],fork:V=[.19,3.48,.29*side]
 if(u<0){
  p.line([0,.23,0],trunk,.209,0x514537,10,.77)
  p.line(trunk,fork,.163,0x685341,9,.86)
  p.shade(0,0,2.9,1.47)
 }
 const tone=[0xd6d091,0xf6efbc,0xced5af,0xf1f5cf,0xabc19f]
 // An asymmetric crown, reaching out over the kerb and away from the eaves.
 for(let k=0;k<12;k++){
  const a=k*2.4+r()*.49,t=k/12,reach=s*(3.82-t*2.2)*(.8+r()*.34)
  const reachZ=s*(v>0&&u<0?1.58:2.15)+sin(a)*reach
  const end:V=[reach*cos(a),3.55+s*(1.18+2.82*t+r()*.77),side*Math.min(reachZ,u<0&&v>0?3.49:6)]
  const fork2:V=[.24*cos(a),3.14+1.77*t,.16*side+.27*sin(a)]
  const joint:V=[end[0]*.51+.39*cos(a+1.3),3.55+(end[1]-3.55)*.56+.27*sin(a),end[2]*.53+.39*cos(a)]
  p.line(k<3?trunk:fork,fork2,.095,0x635040,7,.83)
  p.line(fork2,joint,.078,0x61503d,7,.72)
  p.line(joint,end,.056,0x5f4e3a,6,.36)
  for(let j=0;j<4;j++){
   const b=a+j*2.1,off=j===0?0:s*(.58+.61*r())
   const tip:V=[end[0]+off*cos(b),end[1]+r()*.77-.14,end[2]+off*sin(b)]
   if(j)p.line(joint,tip,.031,0x5e5140,5,.24)
   for(let i=0;i<4;i++){
    const yaw=b+i*2.39+r(),d=r()*.73,w=s*(1.35+r()*1.08)
    spray(p,seed%3===0?1:0,tip[0]+d*cos(yaw),tip[1]+r()*.7-.44,tip[2]+d*sin(yaw),w,w*.78,yaw,-.34-r()*1.37,r()*2-1,tone[Math.floor(r()*tone.length)])
   }
  }
 }
}
export function lantern(p:Pen,x:number,y:number,z:number){
 const brass=0xc28d45
 p.box(x,y+.51,z/2,.049,.049,z+.14,0x4c3c2e)
 p.line([x,y+.32,.03],[x,y+.51,z-.15],.023,0x644c37)
 p.cyl(x,y+.39,z,.014,.014,.24,brass,6)
 p.ball(x,y,z,.225,.264,.225,0xe54920,1,lit)
 for(const side of [-1,1]){
  p.cyl(x,y+.245*side,z,.105,.105,.059,brass,12)
  p.cyl(x,y+.214*side,z,.135,.135,.018,0xffbb57,12,0,0,lit)
 }
 for(let i=0;i<10;i++){
  const a=i*PI/5,dx=cos(a),dz=sin(a)
  for(const side of [-1,1])p.line([x+.23*dx,y,z+.23*dz],[x+.132*dx,y+.212*side,z+.132*dz],.008,0xb13518,4)
 }
 p.cyl(x,y-.382,z,.016,.038,.226,0xcc3917,7)
 p.cyl(x,y-.319,z,.028,.028,.037,brass,7)
}
export function detail(data:Region){
 const p=new Pen(),r=random(81754)
 if(import.meta.env.VITE_CLOCKREAL!=='on')plantings.forEach(([u,v,s],i)=>crown(p,u,v,s,4829+i))
 // Visual markings only. Follow the two OSM carriageways, leaving the
 // junction clear and ending just before the trial limit.
 p.at(21.35,8.3,Math.atan(.224))
 for(const side of [-1,1]){
  p.box(12.74,.012,side*.092,25.48,.012,.098,0xd8a555)
  const start=side>0?0:7.9
  p.box((25.48+start)/2,.01,side*5.6,25.48-start,.013,.1,0xcfc4aa)
  for(let j=0;j<4;j++){
   if(side<0&&j===0)continue
   p.box(2.2+j*6.6,.012,side*2.98,3.14,.012,.131,0xddd8c9)
  }
 }
 for(const side of [-1,1])for(let i=0;i<2;i++){
  p.at(31.2+i*9.81,10.53+i*2.2,Math.atan(.224))
  p.box(0,.009,side*5.31,.681,.012,.209,0x5e5b52)
  for(let j=-5;j<=5;j++)p.box(j*.055,.018,side*5.31,.027,.008,.154,0x292c2f)
 }
 // Small leaves gather against the actual straight West Street kerbs.
 const blade=new T.CircleGeometry(1,6)
 p.at(-22.79,-2.03,Math.atan2(6.61,42.33))
 for(let j=0;j<165;j++){
  const x=-r()*25,z=(j%2?1:-1)*(3.19-Math.pow(r(),4)*1.52)
  p.primitive(blade,x,.008+r()*.004,z,.032+r()*.054,.014+r()*.018,1,[0xac793d,0xc29154,0x796137,0xbfa660][j%4],-PI/2,r()*PI)
 }
 for(const row of arcadePlans(data).values()){
  const {house:[x,z,w,d,a],front:f,bays}=row
  const [fx,fz]=p.at(x,z,a).point(0,d/2)
  p.at(fx,fz,a)
  for(let j=0;j<bays.length;j++){
   const {x:cx,width}=bays[j]
   const [xx,zz]=p.point(cx,0)
   const u=xx*cos(.15)+zz*sin(.15),v=zz*cos(.15)-xx*sin(.15)
   if(Math.abs(u)>49||Math.abs(v)>19||f.inset<1.5)continue
   if(f.style==='eastWing'){
    for(let l=0;l<4;l++){
     const y=6.23+l*3.626
     p.box(cx,y-1.15,.236,width*.76,.09,.56,0xa09580)
     p.box(cx,y-1.19,.495,width*.76,.052,.045,0x565648)
     p.box(cx,y,.174,.042,1.92,.067,0x504d45)
    }
    p.box(cx,3.96,.72,width-.03,.115,1.65,0x354c4a)
    p.box(cx,3.89,1.51,width-.03,.038,.052,0xc4a368)
    p.box(cx,3.876,.72,width*.56,.024,.109,0xffdda4,0,0,0,lit)
    continue
   }
   if(f.style==='hotel')continue
   if(j%2===0){
    // High enough to keep both signs and the walking line unobstructed.
    lantern(p,cx-width*.39,3.025,.69)
    p.lightPool(cx-width*.34,.8,5.6,4.9)
   }
   if((j+f.code.charCodeAt(0))%2===0){
    const pos=cx+width*.28
    p.box(pos,4.43,.415,.93,.21,.33,0x854c32)
    p.box(pos,4.52,.415,1,.06,.39,0xbd774b)
    for(let k=0;k<10;k++)spray(p,k%4===0?3:1,pos+r()*.91-.45,4.56+r()*.22,.57,.42+r()*.28,.39+r()*.4,r()-.5,r()-.78,r()*3)
   }
  }
 }
 const group=p.finish()
 group.name='钟楼 · 骑楼花台与树冠'
 return group
}
