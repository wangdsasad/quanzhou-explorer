/**
 * 泉州博物馆（西湖馆区）— local metres, +Z looks out through the main gate.
 * Survey base: © OpenStreetMap contributors, way 294978293. The axis passes
 * through WGS84 (118.5814452, 24.9391517), front azimuth ~188.65°.
 * https://www.openstreetmap.org/way/294978293
 * Exterior proportions, stone gate and court studied from the 50 m panorama:
 * https://www.720yun.com/vr/4fej5g4OtO9
 * https://www.fjlzy.com/__local/3/C1/2E/8968AA590968C5A5CC5B7182095_F33D3C4C_20B26B.pdf
 * Heights, back elevations and landscaping are approximate. No panorama
 * textures, signs or photos are embedded in the model.
 */
import * as T from 'three'
import {Pen,PI,cos,sin,abs,min,max,hypot,random,type V} from './geometry'
import {finish,mould,panel,tablet,type Detail} from './quanzhouMuseumCraft'
import {bough} from './foliage'

const stone=0xdccfba,marble=0xebe4d5,ash=0xb6b2a6,soffit=0x5a3028
const red=0xac482d,glass=0x30545a,darkGlass=0x253f43,bronze=0x8d6537
const sides=[-1,1] as const
const plate=1.38
const floor=.077
const palmX=[16.5,28,39.5,51]
const wingCenters=[-50.05,51.85]
const lodgeX=32,lodgeZ=160.18
const apronEnd=175.82
const paint=new T.PlaneGeometry()

// Clipped hips with a slight concave slope and the rising corners of a
// southern Fujian roof. A second ring may form the sill of an upper storey.
function roof(p:Pen,l:Detail,x:number,z:number,w:number,d:number,eave:number,rise:number,
 topW:number,topD:number,lift:number,colour:number,attachedBack=false){
 // The long eaves need enough samples to retain the curved silhouette even
 // in the last LOD. Use the same edge samples for tile, fascia and soffit.
 const n=[18,12,8][l],m=[6,4,3][l]
 const corners=[[1,1],[-1,1],[-1,-1],[1,-1]]
 for(let k=0;k<4;k++){
  const [ax,az]=corners[k],[bx,bz]=corners[(k+1)%4]
  const len=k%2?d:w
  const pos=(u:number,v:number,off=0):V=>{
   const a=2*u-1,b=1-v,turn=(a*a)**3
   // The porch joins the main range at its rear. Its two buried corners
   // must run flat into the valley instead of piercing the main slope.
   const s=(.45*v+.55*v*v),tip=turn*b*b*lift*(attachedBack?(1+az+(bz-az)*u)*.5:1)
   return [x+(ax+(bx-ax)*u)*((w*b+topW*v)*.5+tip*.27),
    eave+rise*s+tip+off,z+(az+(bz-az)*u)*((d*b+topD*v)*.5+tip*.27)]
  }
  panel(p,n,m,pos,colour,len/2.12,hypot(rise,((k%2?w-topW:d-topD)/2))/1.6)
  // A deep closed fascia, contrasting plaster bead and glazed hip cap.
  panel(p,n,1,(u,v)=>pos(u,0,-.44*v),l===2?stone:soffit)
  // Close the overhang against the wall plate. Otherwise the raised corners
  // reveal a paper-thin red tile surface and daylight above the colonnade.
  panel(p,n,1,(u,v)=>{
   const [px,py,pz]=pos(u,0,-.44)
   return [px+(x-px)*.36*v,py+(eave-.62-py)*v,pz+(z-pz)*.36*v]
  },soffit)
  if(l<2){
   mould(p,n,u=>pos(u,0,.015),.113,marble)
   mould(p,m,v=>pos(0,v,.095),.152,0xe7d3ae)
   if(!l){
    mould(p,n,u=>pos(u,0,-.34),.066,0x88a6a0)
    mould(p,m,v=>pos(0,v,.23),.072,red)
    if(attachedBack&&az<0)continue
    const a=pos(0,0,.21)
    const b:V=[a[0]+ax*.62,a[1]+.52*lift,a[2]+az*.62]
    p.line(a,b,.16,stone,6,.3)
   }
  }
 }
 p.box(x,eave+rise-.19,z,topW+.25,.48,topD+.24,topD<1?stone:0xc87751)
 if(topD<1){
  p.box(x,eave+rise+.15,z,topW+.42,.2,.54,0xa64325)
  for(const s of sides){
   const t=x+s*topW*.5
   p.line([t,eave+rise+.1,z],[t+s*1.6,eave+rise+1.18,z],.21,stone,5,.36)
   if(!l)p.line([t+s*.43,eave+rise+.3,z],[t+s*1.21,eave+rise+.97,z+s*.36],.095,red,5,.22)
  }
 }
}

// Each facade is decorated in a local frame. Bay spacing is held constant in
// the middle model. Far views keep continuous strips behind the colonnade.
function gallery(p:Pen,l:Detail,x:number,z:number,w:number,d:number,y:number,h:number,bays:number,accent=false){
 p.box(x,y+h*.5,z,w,h,d,stone)
 p.box(x,y+.14,z,w+.62,.4,d+.62,ash)
 p.box(x,y+h-.34,z,w+.63,.84,d+.63,soffit)
 p.box(x,y+h-.73,z,w+.67,.14,d+.67,marble)
 for(let j=0;j<4;j++){
  const len=j%2?d:w, half=(j%2?w:d)*.5,a=j*PI/2
  const N=j%2?max(2,Math.round(bays*d/w)):bays
  const gap=(len-1.45)/N, win=(h-1.03)*.76
  p.at(x+sin(a)*half,z+cos(a)*half,-a,y)
  p.box(0,.68+win*.5,.07,len-1,win,.18,glass)
  p.box(0,.59,.17,len-.66,.25,.47,accent?red:ash)
  p.box(0,.71+win,.19,len-.59,.2,.5,accent?0xd8ac65:marble)
  if(l===2)continue
  for(let i=0;i<=N;i++){
   const u=(i-N*.5)*gap
   p.box(u,h*.5,.29,.51,h-.36,.72,marble)
   if(l===0){
    p.box(u,h-.71,.49,.88,.26,.58,0xdeceac)
    p.box(u,.48,.44,.74,.76,.68,ash)
    if(i<N)for(let m=1;m<4;m++)
     p.box(u+gap*m*.25,.68+win*.5,.207,.1,win,.12,0x937359)
   }
  }
  if(!l)p.box(0,.69+win*.65,.212,len-.8,.1,.121,0xbf9773)
 }
 p.at()
}

function halls(p:Pen,l:Detail){
 // Back range, corner exhibition halls and narrower east/west links match
 // the stepped contour of OSM way 294978293. The courtyard remains open.
 for(const s of sides){
  const x=s===-1?wingCenters[0]:wingCenters[1]
  gallery(p,l,x,-28.15,31.6,25.5,.22,8.35,6)
  roof(p,l,x,-28.15,35,29.1,8.68,3.74,17,.42,.84,0xe1794d)
  gallery(p,l,s*37.37,-5.25,9.12,21.4,.17,5.1,2)
  roof(p,l,s*37.37,-5.25,11.6,22.2,5.39,1.85,2.7,13.6,.47,0xd36b43)
  p.box(s*29.7,2.96,-27.35,12.5,5.77,19.5,stone)
  p.box(s*29.7,5.85,-27.35,13.1,.62,20,red)
 }
 gallery(p,l,2.05,-37.23,53.9,39.53,.22,9.9,9)
 roof(p,l,2.05,-37.23,57.6,43.3,10.25,4.05,28.6,.55,.93,0xdc7147)
 p.box(0,.033,-6.04,65.6,.055,21.8,0xc4bca6)

}
function frontRange(p:Pen,l:Detail){
 // Front range and three diminishing red-tile crowns.
 p.box(.18,plate*.5,24.8,113.66,plate,41,ash)
 gallery(p,l,.18,22.63,112.67,36.35,plate,9.34,19)
 roof(p,l,.13,24.3,118,46.82,10.94,3.62,62.8,20.8,1.14,0xe57345)
 gallery(p,l,0,23.5,63.79,23.2,13.04,3.01,13,true)
 roof(p,l,0,23.53,71.33,30.5,16.22,3.15,32.7,12.42,1.24,0xed7743)
 gallery(p,l,0,23.46,33.37,13,18.34,2.65,7,true)
 roof(p,l,0,23.48,40.24,18.42,21.12,3.6,25.7,.43,1.22,0xe77443)
 p.box(.18,10.05,44.59,113,.81,1.03,0x8d4634)
 p.box(.18,9.63,44.7,113.08,.17,1.09,stone)
 for(const s of sides){
  for(let j=0;j<9;j++){
   const x=s*(10+5.7*j)
   p.box(x,5.6,44.53,.74,8.93,.86,marble)
   if(l<2){
    p.box(x,1.75,44.55,1.07,.83,1.18,0xc5c1b2)
    p.box(x,9.46,44.54,1.24,.41,1.33,stone)
    if(l===0){
     p.box(x,9.07,44.54,.97,.36,1.05,ash)
     p.box(x,5.59,44.995,.39,6.36,.062,0xd8ceb5)
    }
   }
  }
  if(l<2){
   p.box(s*33.6,5.39,41.03,45.8,.45,.62,red)
   p.box(s*33.6,5.03,41.09,45.8,.23,.66,stone)
  }
 }
 // Tall, open entry porch and recessed bronze-framed doors.
 p.box(0,plate*.5,52.97,19.2,plate,16.69,0xcac2b5)
 p.box(0,plate-.07,53.22,19.57,.152,16.22,marble)
 p.box(0,10.08,51.71,19.32,.96,19.16,soffit)
 p.box(0,9.67,51.71,19.57,.18,19.34,stone)
 p.box(0,10.57,52.39,20.1,.29,18.32,red)
 roof(p,l,0,53.23,23.07,19.76,10.98,2.93,12.71,.34,.85,0xeb7443,true)
 for(const s of sides){
  for(const z of [46.3,52.6,59.73]){
   p.cyl(s*8.31,5.6,z,.47,.51,8.55,marble,l===2?5:10)
   if(l<2){
    p.cyl(s*8.31,1.83,z,.74,.79,.92,ash,8)
    p.box(s*8.31,9.32,z,1.43,.67,1.53,stone)
    p.box(s*8.31,8.88,z,1.1,.26,1.32,red)
   }
  }
  p.box(8.3*s,9.3,52.51,.91,.72,15.46,red)
  p.box(s*8.8,plate+.24,53.61,.5,.48,14.15,ash)
  p.box(s*8.77,plate+.57,53.61,.62,.18,14.46,marble)
 }
 p.box(0,5.36,41.8,15.2,8.09,.67,darkGlass)
 p.box(0,9.15,59.74,17.2,1.18,1.15,0x88352a)
 p.box(0,8.56,59.77,17.35,.16,1.28,0xdeb76f)
 if(l<2){
  for(let i=-5;i<=5;i++){
   p.box(i*1.43,5.41,42.21,.14,8.13,.16,bronze)
   if(i<5&&!l){
    p.box((i+.5)*1.43,4.4,42.21,1.4,.11,.18,bronze)
    p.box((i+.5)*1.43,1.64,42.23,1.4,.47,.15,0x5f4c39)
    p.box((i+.5)*1.43+(i%2?.48:-.48),2.65,42.37,.055,.62,.14,0xd3ad71)
   }
  }
  p.box(0,9.16,60.89,7.38,1.71,1.14,0x873e28)
  tablet(p,'泉州博物馆',0,9.16,61.53,7.02,1.52)
  if(!l){
   for(let i=-4;i<=4;i++)p.box(i*1.73,9.54,51.45,.13,.14,17.47,0x926747)
   for(let i=0;i<=7;i++)p.box(0,9.53,43.65+i*2.25,15.72,.15,.12,0x926747)
   for(const y of [6.19,8.09])p.box(0,y,42.225,14.35,.087,.155,bronze)
   for(const x of [-5.22,-1.73,1.73,5.22])for(const z of [45.31,50.81,56.31]){
    p.cyl(x,9.49,z,.28,.29,.16,bronze,8)
    p.cyl(x,9.39,z,.214,.214,.055,0xffe4b0,8)
   }
  }
  if(!l)for(let i=-6;i<=6;i++){
   const x=i*1.19
   p.box(x,9.99,60.68,.41,.42,.48,0x3a716e)
   p.box(x,10.25,60.82,.81,.16,.61,0xd3ab5c)
  }
 }
 for(let i=0;i<9;i++){
  const y=plate-(plate-floor)*i/9
  p.box(0,(y+floor)*.5,61.52+i*.38,19.45,y-floor,.382,i%2?0xc9c3b7:0xd4d0c6)
 }
 for(const s of sides){
  const a:V=[s*9.54,plate+.2,61.21],b:V=[s*9.54,.24,64.82]
  p.line(a,b,.26,stone,6)
 }
}

function gate(p:Pen,l:Detail){
 const z=161
 for(const s of sides)for(const outside of [false,true]){
  const x=s*(outside?12.31:5.44),h=outside?7.47:9.72
  p.box(x,h*.5,z,.91,h,1.06,stone)
  p.box(x,.61,z,1.45,1.14,2.3,ash)
  p.box(x,1.21,z,1.24,.24,1.65,marble)
  p.box(x,h,z,1.34,.35,1.4,marble)
  if(l<2){
   p.cyl(x,h+.38,z,.39,.69,.45,ash,4,0,PI/4)
   p.ball(x,h+.78,z,.31,.41,.31,stone,1)
   for(const sign of sides){
    p.box(x,h*.48,z+sign*.533,.53,h*.53,.035,0xc5bda9)
    p.box(x,h*.48,z+sign*.557,.35,h*.51,.02,marble)
    if(!l){
     p.line([x,.72,z+sign*1.22],[x,2.28,z+sign*.51],.25,ash,8,.64)
     p.cyl(x,.29,z+sign*1.2,.26,.28,.44,stone)
    }
   }
  }
 }
 for(const j of [-1,0,1]){
  const x=j*8.875,w=j?6.87:10.87,h=j?6.26:8.21
  p.box(x,h-.78,z,w,.44,.83,ash)
  p.box(x,h+.22,z,w,.59,.92,stone)
  p.box(x,h+.61,z,w+1.76,.34,1.24,marble)
  p.box(x,h+.91,z,w+2.09,.24,1.45,ash)
  if(l<2){
   const n=j?6:10
   for(let k=0;k<n;k++){
    const u=x+w*((k+.5)/n-.5)
    p.box(u,h-.35,z,.21,.65,.56,marble)
    p.box(u,h+.18,z,.53,.19,1.09,0xc2b9a9)
    if(!l){
     p.box(u,h+.4,z,.68,.12,1.27,marble)
     p.box(u,h-.29,z,.58,.45,.11,ash,0,0,PI/4)
    }
   }
   for(const s of sides){
    const t=x+s*(w*.5-.44)
    p.line([t,h-2.12,z],[t-s*1.3,h-.89,z],.22,stone,6,.82)
    p.box(t-s*.55,h-1.2,z,1.27,.22,.68,marble)
   }
  }
 }
 if(l<2)tablet(p,'泉州博物馆',0,7.96,z+.66,8.83,1.83)
 else p.box(0,7.96,z+.66,8.83,1.83,.28,darkGlass)
}

// A pair of small watch houses flanks the light granite arch in the 50 m
// panorama. Their verandas and window spacing are estimated from that view.
function lodge(p:Pen,l:Detail,x:number){
 const z=lodgeZ
 p.box(x,.195,z,8.65,.34,6.67,ash)
 p.box(x,2.05,z,7.86,3.49,5.67,marble)
 p.box(x,.72,z,8.03,.72,5.81,0xc38562)
 p.box(x,1.13,z,8.18,.15,5.98,stone)
 p.box(x,3.45,z,8.47,.39,6.24,0x9d3e29)
 p.box(x,3.71,z,8.94,.18,6.64,soffit)
 p.box(x,3.84,z,9.41,.11,6.97,0xd8ba84)
 for(let i=0;i<4;i++){
  const a=i*PI/2,len=i%2?5.68:7.87,n=i%2?4:6,d=i%2?3.95:2.85
  p.at(x+sin(a)*d,z+cos(a)*d,-a)
  p.box(0,2.17,0,len-.62,1.87,.15,glass)
  if(l!==2){
   p.box(0,1.17,.093,len-.3,.16,.35,marble)
   p.box(0,3.16,.07,len-.21,.21,.31,0xa34729)
   for(let j=0;j<=n;j++){
    const u=(len-.56)*(j/n-.5),wide=j%2===0
    p.box(u,2.15,.126,wide?.141:.069,2.08,wide?.22:.12,wide?0x8b3829:bronze)
   }
   p.box(0,2.57,.18,len-.58,.079,.15,0xb8794a)
   if(l===0){
    for(let j=0;j<n*2;j++)p.box((len-.6)*((j+.5)/(n*2)-.5),3.63,.39,.172,.27,.52,0xb16337)
    p.box(0,2.98,.15,len-.58,.072,.18,0x714333)
   }
  }
  // The access door is on the side facing the gate.
  if(i===(x<0?1:3)){
   const u=x<0?1.08:-1.08
   p.box(u,1.76,.22,1.57,2.83,.19,0x82412c)
   p.box(u,2.09,.334,1.19,1.62,.073,darkGlass)
   if(!l){
    p.box(u,2.02,.38,.062,1.56,.079,bronze)
    p.box(u-.47,1.35,.418,.048,.42,.08,0xe5b569)
   }
  }
 }
 p.at()
 for(const a of sides)for(const b of sides){
  p.box(x+3.99*a,1.99,z+2.95*b,.28,3.33,.28,red)
  if(l<2)p.box(x+3.99*a,.66,z+2.95*b,.43,.65,.43,ash)
 }
 roof(p,l,x,z,10.23,7.91,4.08,1.72,5.82,.35,.61,0xe67140)
}

function roadMark(p:Pen,x0:number,z0:number,x1:number,z1:number,width:number,col:number,y=.115){
 const dx=x1-x0,dz=z1-z0
 p.primitive(paint,(x0+x1)*.5,y,(z0+z1)*.5,hypot(dx,dz),width,1,col,-PI/2,-Math.atan2(dz,dx))
}

// Place a paved edge and painted bays up to, but not across, the two OSM
// approach stubs at z=176. Keep the crossing and all three gate spans open.
function frontage(p:Pen,l:Detail){
 const rng=random(7101),yellow=0xf3bf3f,white=0xf3ead5
 p.box(0,.023,157.84,145.5,.074,10.51,0xc6bda9)
 p.box(0,.042,164.14,145.5,.078,2.84,0xd4c8b4)
 p.box(0,.041,(165.4+apronEnd)*.5,145.5,.092,apronEnd-165.4,0x848687)
 p.box(0,.047,159.75,29.2,.086,11.39,0xd8cebb)
 p.box(0,.067,157,30,.056,6.1,0xa4a297)
 for(const s of sides){
  lodge(p,l,s*lodgeX)
  // The two inner access drives curve around the outer corners of the
  // pools, behind the lodges. Their endpoints stay within the paved apron.
  const outline:T.Vector2[]=[],segments=[16,8,4][l]
  for(const dir of sides)for(let i=0;i<=segments;i++){
   const t=dir>0?i/segments:1-i/segments
   const x=36.99-18*t*t-3.99*t*t*t,z=136+42*t-21*t*t
   const dx=-36*t-11.97*t*t,dz=42-42*t,k=dir*(3.85-.8*t)/hypot(dx,dz)
   outline.push(new T.Vector2(s*(x+k*dz),k*dx-z))
  }
  p.primitive(new T.ShapeGeometry(new T.Shape(outline)),0,.095,0,1,1,1,0xa4a297,-PI/2)
  p.box(s*43.68,.132,165.21,58.16,.18,.3,stone)
  for(const [a,b,n] of [[14.7,27.63,5],[36.37,72.21,13]]){
   const size=b-a,mid=s*(a+b)*.5,z=160.69
   p.box(mid,.26,z,size,.39,.48,ash)
   p.box(mid,.49,z,size,.14,.55,marble)
   p.box(mid,1.39,z,size,.095,.112,0x4d5a4d)
   if(l<2)p.box(mid,.69,z,size,.079,.106,0x555e4e)
   for(let j=0;j<=n;j++){
    const x=s*(a+size*j/n),end=j===0||j===n,h=end?2.04:1.65
    if(!end&&l===2)continue
    p.box(x,h*.5,z,end?.54:.36,h,end?.58:.42,stone)
    if(l===0||end){
     p.box(x,h,z,end?.78:.51,.15,end?.81:.55,marble)
     p.cyl(x,h+.17,z,.124,end?.44:.31,.205,ash,4,0,PI/4)
    }
    if(!l&&j<n)for(let k=1;k<=6;k++)
     p.box(x+s*size*k/(n*7),1.03,z,.046,.83,.052,0x455649)
   }
   // Clipped hedges with a line of flowering shrubs at the kerb.
   const length=size-1.36,bedZ=162.47
   p.box(mid,.29,bedZ,length,.42,1.93,ash)
   p.box(mid,.51,bedZ,length+.11,.127,2.05,marble)
   p.box(mid,.74,bedZ,length-.21,.46,1.73,0x597c41)
   if(!l){
    const count=Math.floor(length/.89)
    for(let i=0;i<count;i++){
     const x=mid+length*((i+.5)/count-.5)
     p.ball(x,.996,bedZ-.22,.64,.39+rng()*.25,.62,i%2?0x63864b:0x789449)
     p.ball(x,1.05+rng()*.11,bedZ+.49,.54,.25,.37,i%4?0xcd5743:0xe6a144)
    }
   }
  }
  if(l<2){
   // Two halves of one parking row, with a broad, unobstructed pedestrian
   // and drop-off area in front of the gate.
   const first=37.92,bays=13,width=2.61,z=165.86,end=170.97
   roadMark(p,s*first,z,s*(first+bays*width),z,.145,white)
   for(let j=0;j<=bays;j++){
    const x=first+j*width
    roadMark(p,s*x,z,s*x,end,.122,white)
    roadMark(p,s*(x-.24),end,s*(x+.24),end,.116,white)
    if(!l&&j<bays){
     const a=s*(x+width*.5)
     for(const q of sides){
      p.box(a+.61*q,.144,166.65,.57,.13,.17,0x413d37)
      p.box(a+.61*q,.213,166.65,.28,.025,.181,yellow)
     }
    }
   }
   for(let j=0;j<6;j++)roadMark(p,s*(15.5+j*3.46),165.61,s*(17.55+j*3.46),165.61,.13,yellow)
   for(let j=0;j<7;j++)roadMark(p,s*(15.3+j*8.3),173.93,s*(19.26+j*8.3),173.93,.124,white)
  }
 }
 if(l!==2){
  const left=-12.48,right=12.48,back=166.54,front=174.91,depth=front-back
  for(const z of [back,front])roadMark(p,left,z,right,z,.191,yellow,.125)
  for(const x of [left,right])roadMark(p,x,back,x,front,.191,yellow,.125)
  // Intersect each 45-degree stripe with the yellow box before drawing it.
  for(let i=-2;i<=8;i++){
   const x=left+i*3.12,lo=max(0,left-x),hi=min(depth,right-x)
   if(hi<=lo)continue
   for(const s of sides)roadMark(p,s*(x+lo),back+lo,s*(x+hi),back+hi,.14,yellow,.121)
  }
 }
}

function palm(p:Pen,l:Detail,x:number,z:number,h:number,rand:()=>number){
 p.cyl(x,h*.5,z,.19,.36,h,0x927557,l===0?8:5)
 if(l===0){
  for(let i=1;i<13;i++)p.cyl(x,i*h/14,z,.36-i*.011,.365-i*.011,.063,0x655039,7)
  p.cyl(x,h-.69,z,.31,.22,1.5,0x617049,8)
 }
 const n=[16,10,6][l]
 for(let j=0;j<n;j++){
  const a=j*2.399+rand()*.25,c=cos(a),s=sin(a),r=(3.84-rand())*(1-.25*(j%3))
  const rise=2.46*(j%3)*.5-.42-rand()*.51, shade=[0x487045,0x64844a,0x7f984c][j%3]
  const pos=(u:number,v:number):V=>{
   const b=(u-.5)*1.05*sin(PI*v)**.72
   return [x+c*r*v-s*b,h+rise*v+3.83*v*(1-v)-abs(b)*.49,z+s*r*v+c*b]
  }
  panel(p,l===0?2:1,l===0?6:3,pos,shade)
  if(!l)for(let i=2;i<=6;i++)for(const sign of sides){
   const a=(i-.5)/7
   panel(p,1,1,(u,v)=>{
    const [x0,y0,z0]=pos(.5+sign*(.19+.31*v),a+.11*v+.05*u)
    return [x0-s*.27*v*sign,y0-.34*v,z0+c*.27*v*sign]
   },shade)
  }
 }
}

function plaza(p:Pen,l:Detail){
 const rng=random(3379)
 // Light granite, inlaid borders, a return drive and two reflecting basins.
 p.box(0,.021,98.9,143,.051,110.4,0xa5ae83)
 p.box(0,.04,108.4,70.3,.059,88,0xb8b6ac)
 p.box(0,.044,111,58.6,.066,90.4,0xd5cdbd)
 p.box(0,.038,57.73,121,.067,25.2,0xc3bfb5)
 for(const s of sides){
  p.box(s*36.99,.06,103.6,7.7,.06,65.08,0xa4a297)
  p.box(s*8.97,.085,111.03,.39,.014,89.84,0xae8771)
  if(l<2)for(const t of [10.1,25.94,27.5])
   p.box(s*t,.085,111.52,.11,.012,88.5,0x9f9684)
  for(const z of [85,126]){
   p.box(s*21.6,.28,z,12.8,.48,18.6,ash)
   p.box(s*21.6,.69,z,12.29,.54,18.09,0x607847)
   if(l<2){
    p.box(s*21.6,1.03,z,10.77,.35,16.61,0x7b913e)
    for(let j=0;j<4;j++)p.ball(s*21.6,1.38,z+3.6*(j-1.5),3.23,1.05,2.17,0x4f773d,0)
    if(!l)for(let j=0;j<30;j++){
     const t=(rng()-.5)*16
     p.ball(s*(21.6+(rng()<.5?-1:1)*(3.7+rng())),1.33,z+t,.59,.28,.51,
      [0xb84638,0xe9a345,0xdb6749][j%3],0)
    }
   }
  }
  p.box(s*15,.169,144.3,19.35,.22,10.11,0xaea798)
  p.box(s*15,.29,144.3,18.78,.065,9.45,0x477e7e)
  for(const k of sides){
   p.box(s*15,.39,144.3+k*4.95,19.72,.33,.46,marble)
   p.box(s*15+k*9.64,.39,144.3,.46,.33,9.89,marble)
  }
  if(!l)for(let j=0;j<33;j++)
   p.box(s*(15+(rng()-.5)*15),.328,144.3+(rng()-.5)*9,.65+rng()*2.5,.009,.024+rng()*.07,
    j%2?0x76a7a1:0x8cb5ae)
  for(const x of palmX){
   p.box(s*x,.31,55.23,6.45,.5,7.2,ash)
   p.box(s*x,.64,55.23,6.04,.39,6.83,0x617c42)
   palm(p,l,s*x,55.23,9.3+rng()*1.18,rng)
   if(l===0)for(let i=0;i<12;i++)
    p.ball(s*x+2.46*cos(i*PI/6),.97,55.23+2.66*sin(i*PI/6),.87,.52,.88,0x758c43,0)
  }
  for(const z of [81,97,113,129,145]){
   const x=s*46.6
   if(l===2){
    p.box(x,2.39,z,.42,4.61,.42,0x72523b)
    p.ball(x,5.36,z,4.67,4.1,4.84,0x627d47)
    continue
   }
   p.cyl(x,2.39,z,.19,.31,4.61,0x72523b,6)
   bough(p,x,5.31,z,4.45,3.92,0x698840,z)
   if(!l)for(let k=0;k<5;k++)
    bough(p,x+cos(k*PI*.4)*2.76,5.17+rng()*2,z+sin(k*PI*.4)*2.61,2.52,2.39,
     k%2?0x789845:0x9aaf4e,k*.56)
  }
 }
 if(!l){
  for(let j=0;j<46;j++){
   const z=66.5+1.93*j
   if(abs(z-105)>10)p.box(0,.081,z,57.6,.006,.035,0xaea695)
  }
  for(let j=-9;j<=9;j++)p.box(j*2.88,.081,111.1,.035,.006,87.8,0xb2a891)
 }
 // Circular stone pavement and a small bronze openwork sphere, left clear
 // on both sides so the promenade leads all the way to the entrance.
 const segments=[64,32,16][l]
 for(const [r,y,c] of [[11.6,.103,0xaca391],[10.83,.126,0xded6c7],[8.21,.149,0xa8876f],
  [7.69,.167,0xe0d7c4],[3.42,.31,ash],[2.88,.58,marble],[2.34,.92,ash],[1.8,1.55,0x756251]])
  p.cyl(0,y*.5,105,r,r,y,c,segments)
 p.cyl(0,1.79,105,1.37,1.84,.66,bronze,12)
 if(l<2){
  for(const a of [0,PI*.25,PI*.5,PI*.75]){
   const curve=(v:number):V=>{
    const t=v*2*PI
    return [cos(a)*2.52*cos(t),4.51+2.52*sin(t),105+sin(a)*2.52*cos(t)]
   }
   const n=l===0?32:16
   for(let i=0;i<n;i++)p.line(curve(i/n),curve((i+1)/n),.076,bronze,l===0?5:3)
  }
  for(const y of [3.4,4.51,5.62]){
   const r=y===4.51?2.53:2.26
   mould(p,l===0?32:16,t=>[r*cos(t*PI*2),y,105+r*sin(t*PI*2)],.074,0xaa864b)
  }
 }else p.ball(0,4.39,105,2.31,2.31,2.31,0x947246,1)
 frontage(p,l)
}

export function quanzhouMuseum(level:Detail):T.Group{
 const p=new Pen()
 plaza(p,level)
 const root=finish(p,'泉州博物馆',level)
 for(const [id,draw] of [['qzm-main',frontRange],['qzm-rear',halls],['qzm-gate',gate]] as const){
  const part=new Pen()
  draw(part,level)
  const original=finish(part,id,level)
  original.userData.heritagePart=id
  root.add(original)
  root.userData.triangles+=original.userData.triangles
 }
 return root
}

export function quanzhouSurface(x:number,z:number):number|null{
 const u=abs(x)
 if(z<45.45){
  if(z>=42.65&&u<8.28)return plate
  if(z>3.97&&u<57.42)return null
  if(z>=-16.4&&z<=5.13&&u>32.29&&u<42.65)return null
  if(z>=-41.76&&z<=-14.61&&((x>=-66.24&&x<=-33.61)||(x>=35.36&&x<=68.03)))return null
  if(z>=-57.49&&z<=-16.84&&x>=-25.5&&x<=29.56)return null
  if(z>=-37.72&&z<=-17.03&&u<=36.68)return null
  return z>=-16.84&&u<32.29?.06:0
 }
 if(z<=64.75&&u<9.99){
  if(z<61.33){
   if(u>=8.19||[46.3,52.6,59.73].some(k=>abs(z-k)<.89&&u>7.41))return null
   return plate
  }
  if(u>9.09)return null
  return plate-(plate-floor)*min(8,Math.floor((z-61.33)/.38))/9
 }
 if(abs(z-55.23)<3.95&&palmX.some(k=>abs(u-k)<3.54))return null
 if((abs(z-85)<9.68||abs(z-126)<9.68)&&abs(u-21.6)<6.76)return null
 if(abs(z-144.3)<5.52&&abs(u-15)<10.22)return null
 if(abs(z-161)<1.65&&(abs(u-12.31)<1.09||abs(u-5.44)<1.09))return null
 if(abs(u-lodgeX)<4.68&&abs(z-lodgeZ)<3.71)return null
 if(u>=14.16&&u<72.78&&z>159.94&&z<163.88)return null
 if(u<72.75&&z>152.59&&z<=apronEnd){
  if(u<=15&&abs(z-157)<=3.05)return .095
  if(u>14.6&&abs(z-165.21)<.16)return .222
  if(abs(z-166.65)<.1&&u>37.92&&u<71.85&&abs(abs((u-37.92)%2.61-1.305)-.61)<.285)return .225
  if(z>165.4)return .087
  if(u<14.6&&z>=154.05)return .09
  if(z>=162.72)return .081
  if(u>29.3||z>156.2)return .06
 }
 if(abs(u-46.6)<.68&&[81,97,113,129,145].some(v=>abs(z-v)<.68))return null
 if(abs(u-36.99)<3.85&&z>=71.06&&z<136.14)return .09
 const r=hypot(x,z-105)
 if(r<3.81)return null
 if(r<11.6)return r<7.69?.167:r<8.21?.149:r<10.83?.126:.103
 if(u<29.3&&z<156.2||u<60.48&&z<=70.33)return floor
 if(u<71.5&&z<=154.08)return .047
 return 0
}
