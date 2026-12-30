/**
 * 西湖公园 · 枫林岛刺桐阁
 * WGS84 118.58213165 E, 24.9309553 N. © OpenStreetMap contributors,
 * https://www.openstreetmap.org/way/297539094 and paths 297539086, 1590199526.
 * Reference for height (34.35 m), overall width (37.20 m), 8 m stone
 * terrace and the transition from square to octagonal roof framing:
 * https://www.sohu.com/a/406826963_99919448 (人文泉州, 2020-07-10)
 * https://www.qzwb.com/gb/content/2021-10/25/content_7112404.htm
 * Roof profiles, stair runs, carving and balcony details are approximations.
 */
import * as T from 'three'
import {Pen,PI,sin,cos,abs,min,max,hypot,type V} from './geometry'
import {panel,mould,tablet,finish,type Detail} from './quanzhouMuseumCraft'

const rock=0xb5ac9d,light=0xe2d7c3,granite=0xcfc7b9,shadow=0x817568
const wood=0x8e3425,red=0xb24529,umber=0x59251f,green=0x36655b
const brass=0xe3ac56,blue=0x20444c,ivory=0xf0dfb6
const stoneTop=8,half=17.83,foot=47,nTreads=89,railX=5.78
const signs=[-1,1] as const
const landing=[18,36,53,71]
const treadLength=(foot-half-landing.length*.85)/nTreads
const edge=(i:number)=>half+i*treadLength+landing.filter(k=>k<=i).length*.85
const rise=(k:number)=>stoneTop*(1-k/nTreads)
const pierZ=12.18
const groundBays=5

function stepHeight(z:number){
 let a=0,b=nTreads
 while(a+1<b){
  const m=(a+b)>>1
  if(edge(m)<=z)a=m
  else b=m
 }
 return rise(a)
}

function stairs(p:Pen,l:Detail){
 const step=l===0?1:l===1?4:12
 for(const s of signs){
  for(let i=0;i<nTreads;i+=step){
   const a=edge(i),b=edge(min(nTreads,i+step)),y=rise(i)
   p.box(0,y*.5,s*(a+b)*.5,railX*2+.49,y,b-a+.002,landing.includes(i+1)?light:granite)
   if(!l)p.box(0,y-.045,s*(b+.003),railX*2-.39,.045,.051,rock)
  }
  for(const q of signs){
   const x=q*railX
   const cuts=l===2?[0,nTreads]:[0,...landing,nTreads]
   for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],za=edge(a),zb=edge(b),h=rise(a),k=rise(b)
    const along=(t:number,off:number):V=>[x,k*t+h*(1-t)+off,s*(za*(1-t)+zb*t)]
    mould(p,1,t=>along(t,.16),.273,rock,1.31)
    mould(p,1,t=>along(t,.98),.14,light)
    if(l===0){
     mould(p,1,t=>along(t,.43),.11,granite)
     mould(p,1,t=>along(t,.85),.08,shadow)
    }
    const divisions=l===2?2:l===0?4:2
    for(let j=+(i>1);j<=divisions;j++){
     const [,y,z]=along(j/divisions,0)
     p.box(x,y+.68,z,.33,1.28,.33,granite)
     if(!l){
      p.box(x,y+1.2,z,.42,.14,.42,light)
      p.cyl(x,y+1.34,z,.1,.24,.19,rock,4,0,PI/4)
     }
    }
   }
   p.box(x,.64,s*foot,.73,1.23,.77,rock)
   p.box(x,1.23,s*foot,.86,.16,.86,light)
   if(l<2)p.ball(x,1.62,s*foot,.32,.39,.32,granite,1)
  }
 }
}

function rail(p:Pen,l:Detail,width:number,y:number,z:number,n:number,stone=false){
 const post=stone?granite:red,cap=stone?light:0xe99b55,fill=stone?rock:wood
 p.box(0,y+.96,z,width+.2,.158,.222,cap)
 p.box(0,y+.25,z,width+.2,.159,.19,post)
 if(l===2)return
 for(let j=0;j<=n;j++){
  const x=width*(j/n-.5)
  p.box(x,y+.55,z,.177,1.13,.177,post)
  if(!l){
   p.cyl(x,y+1.17,z,.068,.152,.17,cap,4,0,PI/4)
   if(j<n){
    const d=width/n
    p.box(x+d*.5,y+.58,z,d-.18,.079,.104,fill)
    for(const sign of signs){
     p.box(x+d*.5+sign*d*.19,y+.58,z,.099,.66,.115,fill)
     p.box(x+d*.5+sign*d*.074,y+.59,z,.093,.45,.099,cap,0,0,sign*PI/4)
    }
   }
  }
 }
}

function terrace(p:Pen,l:Detail){
 // Two successively recessed storeys of dressed granite, with a continuous
 // cornice. Arched recesses keep the lower podium legible from the lakeshore.
 p.box(0,1.91,0,36.84,3.82,36.84,rock)
 p.box(0,5.86,0,35.37,3.98,35.37,granite)
 for(const [y,d,h,c] of [[.23,37.2,.46,shadow],[.59,37.06,.27,granite],
  [3.76,37.03,.31,shadow],[4,37.2,.25,light],[7.48,35.66,.22,shadow],
  [7.68,35.79,.2,rock],[7.89,35.91,.22,light]])p.box(0,y,0,d,h,d,c)
 for(let j=0;j<4;j++){
  const a=PI*.5*j
  p.at(0,0,-a)
  for(const s of signs){
   if(l<2){
    for(const x of [7.93,11.92,15.91]){
     p.box(s*x,2.05,18.447,1.86,1.87,.096,shadow)
     p.box(s*x,2.04,18.502,1.39,1.79,.068,blue)
     p.cyl(s*x,2.92,18.448,.931,.931,.108,shadow,14,PI*.5)
     p.cyl(s*x,2.92,18.514,.704,.704,.06,blue,14,PI*.5)
     p.box(s*x,1.09,18.552,2.11,.16,.26,granite)
     if(!l){
      for(const v of [-.37,.37])p.box(s*x+v,2.21,18.56,.06,2.01,.063,rock)
      p.box(s*x,2.79,18.59,1.47,.072,.064,granite)
     }
     p.box(s*x,5.81,17.71,2.13,2.09,.15,rock)
     p.box(s*x,5.81,17.799,1.82,1.81,.1,0xcac3b5)
     if(!l){
      p.box(s*x,5.82,17.875,1.04,1.04,.17,light,0,0,PI/4)
      p.cyl(s*x,5.82,18.017,.31,.31,.19,rock,8,PI/2)
     }
    }
    for(let i=0;i<4;i++){
     p.box(s*(6.02+3.93*i),2,18.47,.41,3.3,.21,granite)
     p.box(s*(6.02+3.86*i),5.87,17.68,.35,3.62,.34,light)
    }
   }
  }
  if(j%2===1){
   p.box(0,2.08,18.46,5.92,3.13,.21,shadow)
   p.box(0,2,18.59,5.59,2.94,.24,umber)
   if(l<2)for(let i=-3;i<=3;i++)p.box(i*.84,2.03,18.77,.12,3,.14,red)
   rail(p,l,35.18,stoneTop,17.59,18,true)
  }else for(const s of signs){
   p.at(s*11.72*cos(a),-s*11.72*sin(a),-a)
   rail(p,l,11.64,stoneTop,17.59,6,true)
  }
 }
 p.at()
 stairs(p,l)
}

interface Tier{
 sides:number; y:number; eave:number; rise:number; r:number; inner:number
 wall:number; post:number; turn:number; bays:number
}

const levels:Tier[]=[
 {sides:4,y:8,eave:14.51,rise:2.96,r:15.29,inner:8.06,wall:9.21,post:pierZ,turn:1.61,bays:6},
 {sides:4,y:17.13,eave:21.71,rise:2.87,r:12.21,inner:5.21,wall:6.57,post:8.73,turn:1.39,bays:4},
 {sides:8,y:24.19,eave:27.95,rise:4.44,r:8.21,inner:.28,wall:4.02,post:5.63,turn:1.19,bays:2}
]

// Work in each side's own tangent frame. At every shared corner the local
// apothem and tangent distance meet at exactly the same point, including the
// upward kick. The crown changes from square to octagon without scaling a mesh.
function roof(p:Pen,l:Detail,t:Tier){
 const q=Math.tan(PI/t.sides)
 const nx=(t.sides===8?[8,4,2]:[14,8,4])[l],ny=[6,4,2][l]
 for(let i=0;i<t.sides;i++){
  const angle=2*PI*i/t.sides
  p.at(0,0,-angle)
  const surface=(u:number,v:number,dy=0):V=>{
   const a=u*2-1,w=1-v,tip=t.turn*a**6*w*w
   const d=t.r*w+t.inner*v+tip*.49
   return [a*d*q,t.eave+t.rise*(v*.33+v*v*.67)+tip+dy,d]
  }
  const len=t.r*2*q
  panel(p,nx,ny,surface,t.sides===8?0xf38141:0xe97742,len/1.84,hypot(t.r-t.inner,t.rise)/1.52)
  panel(p,nx,1,(u,v)=>surface(u,0,-.49*v),umber)
  // Dark, complete soffit over each gallery, visible from the stairs.
  panel(p,nx,1,(u,v)=>{
   const [x,y,z]=surface(u,0,-.485)
   const m=(1-v)+v*t.wall*.87/t.r
   return [x*m,(1-v)*y+v*(t.eave-.29),z*m]
  },0x75311e)
  if(l<2){
   mould(p,nx,u=>surface(u,0,.018),.099,ivory)
   mould(p,nx,u=>surface(u,0,-.34),.054,brass)
   mould(p,ny,v=>surface(1,v,.11),.134,ivory)
   if(l===0){
    mould(p,ny,v=>surface(1,v,.27),.058,0xd37437)
    mould(p,nx,u=>surface(u,0,-.17),.049,green)
    const n=t.sides===8?11:21
    for(let k=0;k<n;k++){
     const [x,y,z]=surface((k+.5)/n,0)
     p.box(x,y-.22,z+.045,.087,.27,.13,0xb35229)
     p.line([x*.835,t.eave-.64,z*.835],[x,y-.53,z],.061,red,4)
    }
   }
  }
  // Pointed swallowtail profile at each of the four or eight hips.
  const a=surface(1,0,.145)
  const tip:V=[a[0]+.85*q,a[1]+.81,a[2]+.85]
  p.line(a,tip,.169,ivory,l===0?7:4,.32)
  if(!l){
   p.line([a[0]-.49*q,a[1]-.21,a[2]-.49],[a[0]+.18*q,a[1]+.66,a[2]+.18],.112,brass,6,.22)
   p.line([a[0]-.21*q,a[1]-.11,a[2]-.21],[a[0]+.72*q,a[1]+.45,a[2]+.72],.094,green,6,.25)
   p.ball(a[0],a[1]+.032,a[2],.17,.19,.17,0xd29a4a)
  }
 }
 p.at()
}

function storey(p:Pen,l:Detail,t:Tier,i:number){
 const h=t.eave-t.y,oct=t.sides===8,q=Math.tan(PI/t.sides)
 if(i){
  // Recessed transition block hides the joint to the roof beneath it.
  const rw=i===1?8.32:5.34
  p.box(0,t.y-.31,0,rw*2,.65,rw*2,wood)
  if(oct){
   p.cyl(0,t.y+.24,0,6.31,6.18,.63,red,8,0,PI/8)
   p.cyl(0,t.y+.53,0,6.48,6.48,.27,brass,8,0,PI/8)
  }else{
   p.box(0,t.y+.22,0,18.61,.48,18.61,red)
   p.box(0,t.y+.5,0,18.92,.16,18.92,brass)
  }
 }
 const r=t.wall/Math.cos(PI/t.sides)
 p.cyl(0,t.y+h*.5,0,r,r,h+.06,wood,t.sides,0,PI/t.sides)
 for(let k=0;k<t.sides;k++){
  const a=k*2*PI/t.sides
  p.at(0,0,-a,t.y)
  const side=t.wall*q*2,span=t.post*q*2,cell=side/t.bays
  p.box(0,h*.5,t.wall+.059,side-.18,h*.61,.19,blue)
  p.box(0,h*.18,t.wall+.14,side,.21,.32,red)
  p.box(0,h*.81,t.wall+.11,side,.2,.24,brass)
  // The double doorway and its tablet share a clear central bay. The
  // six glazed door/window panels behind it have a separate spacing.
  const piers=i===0?groundBays:t.bays
  for(let j=0;j<piers;j++){
   const x=(j/piers-.5)*span
   if(l===2)p.box(x,h*.5,t.post,.51,h,.51,red)
   else{
    p.cyl(x,h*.5,t.post,.248,.295,h,red,l===0?10:6)
    p.cyl(x,.38,t.post,.424,.49,.79,granite,8)
    p.cyl(x,h-1,t.post,.38,.33,.23,brass,8)
    p.box(x,h-.74,t.post,.72,.38,.77,green)
    if(!l){
     p.box(x,h-.37,t.post,1.2,.25,1.29,brass)
     p.cyl(x,.85,t.post,.32,.42,.19,shadow,8)
     p.box(x,h-.95,t.post-.012,.66,.13,.72,red)
     for(const s of signs){
      p.box(x+s*.377,h-.69,t.post+.09,.19,.68,.27,brass,0,0,-s*.61)
      p.box(x+s*.43,h-.45,t.post+.31,1.04,.16,.29,green)
      p.box(x+s*.79,h-.29,t.post+.36,.41,.21,.45,red)
      p.box(x,h-.62,t.post+s*.46,.29,.16,1.07,green)
     }
    }
   }
  }
  if(l!==2)for(let j=0;j<t.bays;j++){
   const wx=(j+.5-t.bays*.5)*cell
   p.box(wx-cell*.5,h*.51,t.wall+.19,.185,h*.82,.26,red)
   p.box(wx,h*.57,t.wall+.215,cell-.11,.111,.14,0xaf6230)
   if(l===0){
    for(let n=-2;n<=2;n++)
     p.box(wx+n*cell*.163,h*.51,t.wall+.216,.065,h*.61,.134,0xba6835)
    p.box(wx,h*.68,t.wall+.225,cell-.11,.074,.14,0xe5a35a)
    p.box(wx,h*.32,t.wall+.208,cell-.11,.085,.14,0xbc6736)
    if(i===0&&abs(wx)<cell*1.03){
     p.box(wx,1.41,t.wall+.251,cell-.15,2.7,.161,wood)
     p.box(wx,1.12,t.wall+.35,cell-.59,1.36,.091,red)
     p.box(wx,2.21,t.wall+.35,cell-.57,.45,.081,0x673122)
     p.ball(wx-Math.sign(wx)*cell*.37,1.54,t.wall+.461,.09,.13,.1,brass,1)
    }
   }
  }
  p.box(0,h-.82,t.post,span+.21,.41,.32,green)
  p.box(0,h-1.046,t.post,span+.16,.087,.38,brass)
  p.box(0,h-.43,t.post,span+.61,.35,.66,wood)
  if(i>0)rail(p,l,span+.22,.55,t.post+.22,t.bays*2)
  if(!i&&k%2===0&&l<2)tablet(p,'刺桐阁',0,h-1.17,t.post+.55,4.47,1.69)
 }
 p.at()
 roof(p,l,t)
}

function spire(p:Pen,l:Detail){
 const n=l===2?6:12
 p.cyl(0,32.38,0,.45,.97,.46,0x7b4e32,n)
 p.cyl(0,32.72,0,.72,.41,.33,brass,n)
 p.cyl(0,32.98,0,.31,.66,.23,0xb3752d,n)
 p.ball(0,33.4,0,.431,.441,.431,0xe1ac4b,l===2?0:1)
 p.cyl(0,33.98,0,.023,.19,.74,0xf4c45b,n)
}

export function lakePavilion(level:Detail):T.Group{
 const p=new Pen()
 terrace(p,level)
 const base=finish(p,'西湖公园 · 刺桐阁',level)
 levels.forEach((t,i)=>storey(p,level,t,i))
 spire(p,level)
 const tower=finish(p,'刺桐阁阁身',level)
 tower.userData.heritagePart='citong'
 base.add(tower)
 base.userData.triangles+=tower.userData.triangles
 return base
}

export function pavilionSurface(x:number,z:number):number|null{
 const u=abs(x),v=abs(z)
 if(v>foot+.65||u>19.04)return 0
 if(v>half){
  if(u<railX-.52&&v<foot)return stepHeight(v)
  if(abs(u-railX)<.76||v<19.02)return null
  return 0
 }
 if(u<9.96&&v<9.96)return null
 if(u>17.19||v>17.17&&u>=railX-.52)return null
 const along=min(u,v),across=max(u,v)
 const gap=2*pierZ/groundBays
 if(abs(across-pierZ)<.83&&abs(along+pierZ-Math.round((along+pierZ)/gap)*gap)<.83)return null
 return stoneTop
}
