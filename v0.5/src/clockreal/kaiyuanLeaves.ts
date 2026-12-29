import * as T from 'three'
import {random} from '../geometry'
import type {Detail} from './treeShape'

const {cos,sin,sqrt}=Math

// A single small cutout atlas for the entire street. The top half contains
// two alternating sprays and the lower half supplies individual folded tips.
export function camphorAtlas(){
 const size=384,canvas=document.createElement('canvas')
 canvas.width=canvas.height=size*2
 const c=canvas.getContext('2d')!
 const rand=random(764)
 function blade(x:number,y:number,angle:number,length:number,width:number,light:number){
  c.save()
  c.translate(x,y);c.rotate(angle);c.scale(width,length)
  c.beginPath()
  c.moveTo(0,0)
  const curl=(rand()-.5)*.23
  c.bezierCurveTo(-.38,-.08,-.86,-.59,curl,-1)
  c.bezierCurveTo(.58,-.79,.79,-.27,0,0);c.closePath()
  const color=(r:number,g:number,b:number)=>'rgb('+[r,g,b].map(u=>Math.round(u*light)).join(',')+')'
  const fill=c.createLinearGradient(-.51,-.41,.49,-.51)
  fill.addColorStop(0,color(166,193,102))
  fill.addColorStop(.23,color(135,163,77))
  fill.addColorStop(.47,color(84,115,46))
  fill.addColorStop(.51,color(107,139,61))
  fill.addColorStop(.81,color(70,97,48))
  fill.addColorStop(1,color(154,182,97))
  c.fillStyle=fill;c.fill()
  c.strokeStyle='rgba(223,232,139,.47)';c.lineWidth=.021;c.stroke()
  c.save();c.clip()
  c.strokeStyle='rgba(247,245,181,.43)';c.lineWidth=.019
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.025,-.51,curl,-.99);c.stroke()
  c.strokeStyle='rgba(238,233,174,.24)';c.lineWidth=.009
  for(let j=0;j<7;j++)for(const side of [-1,1]){
   const y=-.07-j*.103
   c.beginPath();c.moveTo(curl*y*y,y);c.quadraticCurveTo(.39*side,y-.113,.52*side,y-.315);c.stroke()
  }
  c.restore();c.restore()
 }
 for(let tile=0;tile<2;tile++){
  c.save();c.translate(size*tile,0)
  const bend=tile?1:-1
  // Alternate leaves around a curved stem with branching laterals. Vary
  // foreshortening and transmitted light within, as well as between, sprays.
  const stem=(t:number)=>192+bend*(91*t*t-62*t)
  c.beginPath();c.moveTo(192,379);c.quadraticCurveTo(192-bend*31,239,stem(1),99)
  c.lineWidth=3.1;c.strokeStyle='#685234';c.stroke()
  for(let j=0;j<11;j++){
   const side=j%2?-1:1,t=.105+j*.082
   const x=stem(t),y=379-280*t,a=side*(1.49-.48*t+.36*(rand()-.5))
   const span=45+rand()*29,dx=sin(a)*span,dy=-cos(a)*span
   c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy)
   c.lineWidth=2.3;c.strokeStyle='#7a693c';c.stroke()
   const length=78+rand()*26-13*t
   blade(x+dx,y+dy,a-.29*side,length,length*(.51+rand()*.26),.72+rand()*.6)
   blade(x+.5*dx,y+.5*dy,a+side*(.58+.21*rand()),length*.86,length*.53,.55+rand()*.53)
   if((j+tile)%3!==0)blade(x+.28*dx,y+.28*dy,a-side*.88,length*.92,length*.56,.76+rand()*.49)
  }
  blade(stem(1),100,bend*.25,93,68,1.29)
  c.restore()
 }
 blade(191,2*size-11,-.018,360,205,1)
 blade(size+191,2*size-11,.044,360,208,1.14)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// All levels use the same bud centres. Fine geometry and twigs have their
// own random streams, so changing detail never rearranges the canopy.
export function camphorCrown(seed:number,lod:Detail){
 const shape=random(721+seed*137),bud=random(193+seed)
 const pos:number[]=[],uv:number[]=[],rgb:number[]=[],norm:number[]=[],tri:number[]=[],cover:number[]=[]
 const p=new T.Vector3(),n=new T.Vector3()
 function vertex(x:number,y:number,z:number,u:number,v:number,tint:T.Color,f:number,cast:number){
  pos.push(x,y,z);norm.push(n.x,n.y,n.z);uv.push(u,v)
  rgb.push(tint.r*f,tint.g*f,tint.b*f);cover.push(cast)
 }
 const lobes=62
 for(let j=0;j<lobes;j++){
  const r=random(8971+seed*211+j*733)
  const a=j*2.39996+shape()*.48,t=(j+.55)/lobes*1.97-.99,belly=sqrt(1-t*t)
  const radial=belly*(2.02+.16*sin(3*a+seed)+shape()*.414)+(t<-.52?.22:0)
  const x=cos(a)*radial,z=sin(a)*radial
  const y=5.19+t*(1.28+shape()*.355)+.22*sin(3*a+seed)*belly
  const shade=new T.Color([0xfdf3ca,0xfff2b4,0xd9ebd4,0xe5edd7,0xffedb5][Math.floor(shape()*5)])
  // Keep a few gaps between neighbouring whorls. Sparse branches follow
  // the same bearing in all detail levels, including in the shadow pass.
  const open=sin(2.6*a+4.9*t+seed)*.61+cos(a*4.13-2.7*t)*.39
  const count=open<-.33?[7,5,3][lod]:[12,7,4][lod],scale=[1,1.15,1.38][lod]
  const sprigs:T.Vector3[]=[]
  for(let k=0;k<count;k++){
   const angle=a+2.39996*k+r()*.93,dx=cos(angle),dz=sin(angle)
   const span=(.565+.276*r())*scale
   const pitch=(r()-.46)*2.12+t*.46,tilt=(r()-.5)*1.24
   const xx=x+(r()-.5)*.63,yy=y+(r()-.5)*.59,zz=z+(r()-.5)*.63
   if(!lod&&k<6)sprigs.push(new T.Vector3(xx+.3*span*dx*cos(pitch),yy+.3*span*sin(pitch)-.042,zz+.3*span*dz*cos(pitch)))
   const tile=r()<.5?1:0,light=(.94+.31*t)*(.45+r()*1.07)
   const i=pos.length/3,flip=r()>.5
   const shadow=k<(lod===0&&open>-.33?2:1)?1:0
   for(const u of [-.5,.5])for(const v of [0,1]){
    const out=(v-.29)*span*cos(pitch),side=u*span*.94
    n.set(xx*.19+dx*.38-u*.42*dz,.67+t*.24-pitch*.17,zz*.19+dz*.38+u*.42*dx).normalize()
    vertex(xx+dx*out-dz*side,yy+span*(v-.29)*sin(pitch)+tilt*side-.072*v,zz+dz*out+dx*side,
     (tile+.5+(flip?-u:u)*.98)*.5,.505+.49*v,shade,light*(.64+.61*v),shadow)
   }
   tri.push(i,i+2,i+3,i,i+3,i+1)
  }
  if(lod!==0)continue
  // Attach the tips to a spray's stem, including on the silhouette. The
  // ridge catches the sky differently on either side of the midrib.
  for(let k=0;k<6;k++){
   const b=a+2.39996*k+bud()*.73
   p.copy(sprigs[k])
   for(let l=0;l<5;l++){
    const yaw=b+l*2.39996+bud()*.39,dx=cos(yaw),dz=sin(yaw)
    const len=.105+.092*bud(),rise=(bud()-.38)*1.64+.22*t
    const tilt=(bud()-.5)*1.59,width=len*(.51+.18*bud()),tile=bud()>.57?.5:0
    const bright=(1.52+1.14*t)*(.68+1.17*bud()),i=pos.length/3
    for(const u of [0,.5,1])for(const v of [0,1]){
     const side=(u-.5)*width,dist=(v-.06)*len*cos(rise)
     n.set(.35*dx+.19*x+dz*(tilt+.67*(u-.5)),.8+.26*t-.34*rise,.35*dz+.19*z-dx*(tilt+.67*(u-.5))).normalize()
     vertex(p.x+dist*dx-side*dz,p.y+v*len*sin(rise)+tilt*side+(u===.5?.017:0),p.z+dist*dz+side*dx,
      tile+.013+u*.474,.011+.478*v,shade,bright*(.73+.55*v),l===0&&k%3===0?1:0)
    }
    tri.push(i,i+2,i+3,i,i+3,i+1,i+2,i+4,i+5,i+2,i+5,i+3)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,arr,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['normal',norm,3],['kyCover',cover,1]] as const)
  g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
 g.setIndex(tri);g.computeBoundingSphere()
 return g
}
