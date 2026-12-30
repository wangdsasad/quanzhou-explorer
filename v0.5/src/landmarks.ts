import {entrance} from './kaiyuan'
import * as T from 'three'
import {Pen,Region,Bounds,random,lit,soft,glow,PI,cos,sin,hypot,atan2,abs} from './geometry'
import {tree,lantern,ridge,lamp} from './city'
const shell=0xeeeae0,trim=0xc9c4b8,iron=0x263539,shale=0x4b5350,stone=0xb4a797,red=0xb13922,wood=0x613323,gold=0xe8b45c
export {clockTower} from './belfry'

function pagoda(p:Pen,x:number,z:number,tall:boolean,bounds?:Bounds){
 const s=(tall?48.27:45.06)/48.2,granite=tall?0xa79b8d:0x978a78
 p.at(x,z)
 p.shade(0,0,37,37)
 for(let i=0;i<5;i++)p.cyl(0,(.2+i*.4)*s,0,(11.6-i*.47)*s,(11.9-i*.47)*s,.4*s,i%2===0?stone:granite,8,0,PI/8)
 for(let l=0;l<5;l++){
  const y=(2+7.58*l)*s,rad=(8.65-l*.59)*s
  p.at(x,z)
  p.cyl(0,y+3.1*s,0,rad*.962,rad,6.25*s,granite,8,0,PI/8)
  for(const [h,w,d,c] of [[.19,1.06,.38,stone],[.52,1.04,.31,granite],[5.32,1.034,.19,stone],[5.73,1.09,.29,granite],[6.05,1.16,.3,stone],[6.34,1.27,.28,shale],[6.58,1.28,.18,stone],[7.46,.98,.25,stone]]){
   p.cyl(0,y+h*s,0,rad*w,rad*w,d*s,c,8,0,PI/8)
  }
  p.cyl(0,y+7*s,0,rad*.92,rad*1.28,.81*s,0x69685d,8,0,PI/8)
  for(let k=0;k<8;k++){
   p.at(x,z,k*PI/4)
   const f=rad*.912,door=(k+l)%2===0
   if(!bounds){
    if(door)p.box(0,y+2.4*s,f+.19,1.38*s,3.56*s,.16,0x403c36)
    p.box(0,y+7.54*s,rad*1.13,rad*.96,.16,.19,stone)
    continue
   }
   p.box(0,y+2.63*s,f,2.11*s,4.07*s,.32,stone)
   p.box(0,y+(door?2.4:2.88)*s,f+.19,1.38*s,(door?3.56:2.6)*s,.16,door?0x403c36:0x645d53)
   if(!door){
    p.box(0,y+1.62*s,f+.333,1.721*s,.243*s,.372,stone)
    p.ball(0,y+3.54*s,f+.371,.28,.31,.23,stone,1)
    p.cyl(0,y+2.589*s,f+.376,.238,.447,1.421*s,granite,10)
   }
   p.cyl(0,y+4.12*s,f+.17,.72*s,.72*s,.2,0x403c36,16,PI/2)
   for(const j of [-1,1]){
    p.cyl(j*rad*.368,y+3*s,f,.25,.33,5.31*s,stone,8)
    p.box(j*rad*.27,y+2.38*s,f,.73,2.8*s,.19,0x837b71)
    p.ball(j*rad*.27,y+3.15*s,f+.15,.23,.31,.22,stone,1)
    p.cyl(j*rad*.27,y+2.11*s,f+.14,.24,.4,1.56*s,stone)
    p.box(j*rad*.38,y+5.38*s,f,.92,.33,1,stone)
    p.box(j*rad*.39,y+5.73*s,f,1.24,.19,1.56,stone)
   }
   for(let j=-3;j<=3;j++){
    p.box(j*rad*.15,y+7.14*s,rad*1.13,.123,1.02*s,.13,stone)
   }
   p.box(0,y+7.54*s,rad*1.13,rad*.96,.14,.19,stone)
   p.line([rad*.374,y+7.47*s,rad*.88],[rad*.5,y+6.81*s,rad*1.2],.137,shale)
   p.line([rad*.5,y+6.81*s,rad*1.2],[rad*.538,y+7.21*s,rad*1.28],.145,shale,6,.24)
   p.cyl(rad*.5,y+6.32*s,rad*1.2,.091,.19,.32,wood,6)
  }
 }
 p.at(x,z)
 p.cyl(0,41*s,0,1.22*s,6.52*s,2.52*s,shale,8,0,PI/8)
 p.cyl(0,45*s,0,.06,.64,6.4*s,wood)
 for(let i=0;i<7;i++)p.cyl(0,(42.59+i*.645)*s,0,(1.63-i*.17)*s,(1.68-i*.17)*s,.24,0x866844,12)
 p.ball(0,47.46*s,0,.39,.45,.39,gold,1)
 for(let k=0;k<8;k++){
  const a=(k+.5)*PI/4
  p.line([cos(a)*7.3*s,39.72*s,sin(a)*7.3*s],[0,46.9*s,0],.047,iron)
  bounds?.add(x+cos(k*PI/4)*8.8*s,z+sin(k*PI/4)*8.8*s,3.8*s,8.8*s,k*PI/4,40)
 }
 bounds?.add(x,z,15*s,15*s,0,47)
}
function hall(p:Pen,x:number,z:number,w:number,d:number,h:number,id:number,bounds?:Bounds){
 p.at(x,z)
 const b=d/2
 p.shade(0,0,w*1.82,d*1.83)
 for(const s of [-1,1]){
  const span=w/2
  const cx=s*(w/2-span/2)
  p.box(cx,h/2,0,span,h,d-4,red)
  bounds?.add(x+cx,z,span,d-4,0,h+2)
  for(let j=0;j<4;j++)p.box(cx,.18+j*.31,0,span+.116-j*.02,.33,d-j*.44,stone)
  for(const side of [-1,1]){
   if(!bounds){
    p.box(cx,h*.48,side*(b-1.96),span-.14,h*.67,.22,wood)
    continue
   }
   for(let j=0;j<4;j++){
    const xx=cx+(j-1.5)*span/4
    p.box(xx,h*.48,side*(b-1.96),span/4-.14,h*.67,.22,wood)
    for(let m=-2;m<3;m++)p.box(xx+m*span/25,h*.56,side*(b-1.79),.071,h*.42,.11,gold)
   }
   for(let j=0;j<=3;j++){
    const xx=s*(w/2-span*j/3)
    p.cyl(xx,h*.49,side*b,.331,.39,h,red,12)
    p.cyl(xx,.57,side*b,.58,.72,1.14,stone)
    bounds.add(x+xx,z+side*b,1.15,1.15,0,h)
    for(let l=0;l<3;l++)p.box(xx,h-1+l*.31,side*b,1.16+.52*l,.29,1.12+l*.52,l===1?gold:0x38594f)
   }
  }
 }
 p.box(0,h-.38,0,w+1,1.43,d+1,wood)
 for(let i=0;i<2;i++){
  const half=(w+5-i*4)/2,depth=b+2-i*2.6,y=h+i*2.17
  const pitch=atan2(2.93,depth)
  for(const s of [-1,1]){
   p.box(0,y+1.42,s*depth/2,2*half,.39,hypot(2.93,depth),0xb4512d,s*pitch)
   p.box(0,y,s*depth,2*half+.25,.28,.36,0xe28c43)
   if(bounds)for(let k=-half;k<=half;k+=.61)p.line([k,y+.19,s*depth],[k,y+3.12,0],.086,0xdd773a)
   for(const j of [-1,1]){
    for(let k=0;k<6;k++){
     const t=k/6,tt=(k+1)/6
     p.line([j*(half-3+4*t),y+.1+1.72*t*t,s*depth],[j*(half-3+4*tt),y+.1+1.72*tt*tt,s*depth],.22,0xf1a450,7,.95)
    }
   }
  }
  // Set the clerestory inside both eaves. The former solid block stood
  // above the upper tile plane and broke through it along both facades.
  if(i===0)p.box(0,h+1.1,0,w-1,2.17,d-3.8,red)
  else ridge(p,y+3.24,half*2,0xe39145)
 }
 if(!bounds)return
 p.box(0,h-.81,b+.97,7.31,2.11,.32,gold);p.sign(0,h-.81,b+1.16,7.12,1.97,id)
 for(const j of [-1,1])lantern(p,j*4.98,h-2.33,b+1.09,2)
}
// Gardens are decorative islands. Keep the cross-axis and entrance walk clear.
function garden(p:Pen,walls:Bounds,x:number,z:number,w:number,d:number,seed:number){
 const rng=random(seed)
 p.at(x,z)
 p.box(0,.155,0,w,.31,d,stone)
 p.box(0,.315,0,w-.42,.1,d-.42,0x739244)
 walls.add(x,z,w,d,0,.54)
 for(let j=0;j<9;j++){
  const tx=(rng()-.5)*(w-4),tz=(rng()-.5)*(d-4)
  p.ball(tx,.78,tz,1.26+rng(),.75+rng()*.6,1.58,j%2?0x568047:0x91af4f,1)
  if(j%3===0)for(let i=0;i<8;i++){
   const a=i*PI/4
   p.ball(tx+cos(a)*1.2,1.43+rng()*.42,tz+sin(a)*1.11,.235,.228,.29,[0xf07562,0xffc8a7,0xda4648][seed%3])
  }
 }
 tree(p,0,0,1.49+rng()*.42,rng)
 walls.add(x,z,.83,.83,0,6)
 for(const u of [-1,1]){
  for(const v of [-1,1]){
   p.cyl(u*(w/2-.1),.54,v*(d/2-.1),.166,.175,1.12,stone,8)
   p.ball(u*(w/2-.1),1.17,v*(d/2-.1),.213,.2,.213,0xd3c3a6,1)
  }
  p.box(u*(w/2-.1),.77,0,.15,.16,d,stone)
  p.box(0,.77,u*(d/2-.1),w,.16,.15,stone)
  p.box(u*1.08,.263,d/2+.65,.46,.52,.64,0x84776c)
 }
 p.box(0,.6,d/2+.65,3.37,.21,.78,0xc2b29b)
 walls.add(x,z+d/2+.65,3.4,.83,0,.75)
}
function censer(p:Pen,walls:Bounds,x:number,z:number){
 const bronze=0x43605a,patina=0x668976
 p.at(x,z);p.shade(0,0,8,8)
 p.cyl(0,.17,0,2.5,2.58,.34,stone,8)
 for(const s of [-1,1]){
  for(const u of [-1,1])p.line([s*.91,.28,u*.69],[s*.57,1.34,u*.46],.138,bronze,7,1.58)
  p.line([s*1.04,1.6,0],[s*1.78,2.3,0],.139,patina)
  p.line([s*1.78,2.3,0],[s*1.33,2.48,0],.157,bronze,7,.23)
  p.line([s*.89,2.07,0],[s*.89,3.3,0],.081,bronze)
 }
 p.cyl(0,1.37,0,1.31,.86,.91,bronze,16)
 p.cyl(0,1.92,0,1.35,1.35,.21,patina,16)
 p.cyl(0,2.02,0,1.18,1.18,.07,0xcdbaa0,14)
 for(let i=0;i<19;i++)p.cyl(.74*sin(i*81),2.27,.45*cos(i*33),.015,.015,.58,red,5)
 p.cyl(0,3.45,0,.63,1.87,.53,bronze,6)
 p.cyl(0,3.9,0,.14,.66,.41,patina,6)
 p.ball(0,4.24,0,.21,.26,.21,gold,1)
 walls.add(x,z,3.45,2.7,0,4.1)
}
export function monastery(scene:T.Scene,data:Region,bounds:Bounds,slots?:Map<string,T.Mesh[]>){
 const p=new Pen(),r=random(92)
 // The streamed OSM shells are replaced even at distance. Retain silhouettes
 // when walking out of the old town, and register each collider only once.
 function buildings(collisions?:Bounds){
  const layer=new T.Group()
  function draw(id:string,build:(pen:Pen)=>void){
   const meshes=slots?.get(id)
   if(!meshes){build(p);return}
   const pen=new Pen()
   build(pen)
   for(const mesh of [...pen.finish().children] as T.Mesh[]){
    // Contact shading and pools of lantern light belong to the courtyard.
    if(mesh.material!==soft&&mesh.material!==glow)meshes.push(mesh)
    layer.add(mesh)
   }
  }
  draw('zhenguo',pen=>pagoda(pen,-470.925,-125.29,true,collisions))
  draw('renshou',pen=>pagoda(pen,-679.315,-157.665,false,collisions))
  draw('daxiong',pen=>hall(pen,-564,-207.4,43,34,10.56,33,collisions))
  draw('ganlu',pen=>hall(pen,-564,-251.5,23.5,27,8.7,34,collisions))
  draw('shanmen',pen=>entrance(pen,collisions))
  for(const mesh of [...p.finish().children])layer.add(mesh)
  return layer
 }
 for(let i=1;i<data.temple.length;i++){
  const [x,z]=data.temple[i-1],[u,v]=data.temple[i]
  if(x>=-576.31&&x<-548.4&&z>-120)continue
  const a=atan2(v-z,u-x),w=hypot(v-z,u-x)
  p.at((x+u)/2,(v+z)/2,a)
  p.box(0,1.68,0,w+.28,3.36,.58,0xba492f)
  p.box(0,.37,0,w+.24,.74,.66,stone)
  p.box(0,3.28,0,w+.24,.21,.85,0xebd1a0)
  for(const j of [-1,1])p.box(0,3.57,j*.31,w+.39,.18,.79,shale,j*.38)
  for(let j=-w/2;j<w/2;j+=7)p.box(j,1.77,0,.62,3.54,.79,red)
  bounds.add((x+u)/2,(v+z)/2,w,.68,a,3.81)
 }
 p.at()
 for(const [x,z,w,d] of [[-562,-140,17,100],[-569,-148,195,10],[-562,-97,44,10],[-565,-174,72,32],[-478,-137,12,23],[-678,-150,16,16]]){
  p.box(x,.006,z,w,.011,d,0xcdbda9)
  for(let j=-d/2;j<d/2;j+=1.65)p.box(x,.014,z+j,w,.004,.024,0x9d8d80)
  for(let j=-w/2;j<w/2;j+=2.57)p.box(x+j,.014,z,.027,.004,d,0x9d8d80)
 }
 for(const side of [-1,1]){
  for(let j=0;j<7;j++){
   const x=-562+side*10,z=-122-j*9.7
   p.lightPool(x,z,8,8);p.cyl(x,.64,z,.34,.52,1.28,stone,6)
   p.box(x,1.62,z,.78,.81,.78,0xffde8e,0,0,0,lit)
   p.cyl(x,2.22,z,.11,.85,.46,shale,4,0,PI/4)
   p.ball(x,2.6,z,.155,.32,.155,stone)
   bounds.add(x,z,.95,.95,0,2.5)
  }
  for(let j=0;j<4;j++){
   const x=-562+side*(21+22*j),z=-148
   lamp(p,x,z+9)
   for(const v of [-1,1]){
    const tx=x+r()*4,tz=z+v*(11+r()*3)
    if(abs(tz+143)<10||hypot(tx+471,tz+125)<17||hypot(tx+679,tz+157)<17)continue
    tree(p,tx,tz,1.3+r()*.8,r)
    bounds.add(tx,tz,.7,.7,0,5)
   }
  }
 }
 // Keep the original grove and its random sequence outside the two
 // museum roofs. The inner garden has its own planted courtyard.
 const museumLots=[
  [-481.27,-246.37,.168305301,15.16,28.08],
  [-446.91,-249.24,.183080611,12.10,16.17]
 ]
 for(let i=0;i<73;i++){
  const x=-662+r()*210,z=-184-r()*109
  if(abs(x+564)<32)continue
  const scale=1+r()*1.4
  if(museumLots.some(([cx,cz,a,u,v])=>{
   const dx=x-cx,dz=z-cz
   return abs(dx*cos(a)+dz*sin(a))<u+1.7*scale&&abs(dz*cos(a)-dx*sin(a))<v+1.7*scale
  })){r();continue}
  tree(p,x,z,scale,r,false)
  bounds.add(x,z,.7,.7,0,5)
 }
 for(const [i,[x,z,w,d]] of [[-537,-125,15,12],[-517,-112,16,13],[-490,-102,14,13],[-459,-103,10,10],[-504,-165,18,12],[-539,-166,12,12],[-594,-125,16,11],[-619,-124,16,11],[-651,-131,15,10],[-651,-176,17,14],[-624,-169,14,16],[-600,-174,12,14],[-446,-153,11,15],[-460,-176,11,13]].entries())garden(p,bounds,x,z,w,d,155+i*38)
 censer(p,bounds,-564,-174)
 const grounds=p.finish()
 const group=buildings(bounds)
 const distant=buildings()
 const lod=new T.LOD()
 lod.name='开元寺'
 lod.position.set(-558,0,-164)
 for(const model of [group,distant])model.position.copy(lod.position).negate()
 group.name='开元寺 · 近'
 distant.name='开元寺 · 远'
 lod.addLevel(group,0)
 lod.addLevel(distant,535,.08)
 grounds.name='开元寺 · 院落'
 scene.add(lod,grounds)
 return (x:number,z:number)=>{
  const d=hypot(x+558,z+164)
  lod.visible=d<1460
  grounds.visible=d<535
 }
}


