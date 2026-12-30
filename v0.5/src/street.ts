import {BoxGeometry} from 'three'
import {footageForBuilding} from '../expansion/footage'
import {recordFootage,footageColor} from './footageFacade'
import {Pen,Bounds,PI,cos,sin,min,hypot,atan2,lit} from './geometry'
import {hasPosts as posts,innerWall,type ArcadePlan,type Elevation} from './arcadePlan'
import {junctionBay,rearRoof} from './junction/upper'
import {atJunction,columnFinish,setback,shopBay} from './junction/shops'
import {panel} from './junction/materials'
import {shopWindow} from './storefront'
import type {Shop} from './shopPlan'
export type {Survey} from './arcadePlan'
const cream=0xe1d2b8, plaster=0xd5c8b2, stone=0xb4a692
const brick=0x9f5138, granite=0x9b8f7d, iron=0x353c39, tile=0xb45133
const hotel=(style:string)=>['hotel','westWing','eastWing'].includes(style)
const period=(f:Elevation)=>f.style==='eastWing'?3:f.style==='westWing'?2:1
const postWidth=(f:Elevation)=>hotel(f.style)?.79:f.style==='eastArc'?.59:.49
const ceiling=(f:Elevation)=>hotel(f.style)?4.06:3.79
function columns(row:ArcadePlan,fn:(x:number,angle:number)=>void){
 const {front:f,house,left,sharedEnd}=row,n=f.signs.length,w=house[2]
 for(let i=0;i<=n;i++){
  if(i===n&&sharedEnd)continue
  if(i%n!==0&&i%period(f)!==0)continue
  fn(-w/2+i*w/n,house[4]+(i===0?Math.atan(left):0))
 }
}
// Cut the two slab ends to the same mitre as the recessed fronts. Otherwise
// overlapping coplanar aprons can flicker when looking down the colonnade.
function slab(p:Pen,row:ArcadePlan,y:number,h:number,lip:number,color:number){
 const {house,front,left,right}=row,w=house[2],inset=front.inset
 if(!left&&!right){p.box(0,y,-inset/2,w,h,inset+2*lip,color);return}
 const g=new BoxGeometry(w,h,inset+2*lip),v=g.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),depth=inset/2-v.getZ(i)
  v.setX(i,x+(x<0?left:-right)*depth)
 }
 g.computeVertexNormals()
 p.primitive(g,0,y,-inset/2,1,1,1,color)
 g.dispose()
}
// The overhang is only a camera obstacle above the corridor ceiling. Body and tyres
// still query the project's unmodified ground-level solver.
export function streetBounds(walls:Bounds,kit?:typeof import('./west100/index')){
 const upper=new Bounds(),tower=new Bounds()
 const blocked=walls.obstructed.bind(walls)
 tower.add(0,0,3.38,3.38,.186,9.2)
 tower.add(0,0,1.86,1.86,.186,13.8)
 walls.obstructed=(x,z,y,r)=>blocked(x,z,y,r)||(y>=3.73&&upper.obstructed(x,z,y,r))||(y>=4.18&&tower.obstructed(x,z,y,r))
 const local=new Pen(),post=new Pen()
 return (row:ArcadePlan)=>{
  const {house,front:f}=row,[x,z,w,d,a]=house,wall=innerWall(row)
  local.at(x,z,a)
  const sample=kit?.envelope(row,walls,upper)
  walls.add(...local.point(wall.x,-f.inset/2+.045),wall.width,d-f.inset+.09,a,sample?ceiling(f):f.h+.16)
  if(!posts(f))return
  if(!sample)upper.add(x,z,w,d,a,f.h+.55)
  columns(row,(u,angle)=>{
   post.at(...local.point(u,d/2),angle)
   walls.add(...post.point(0,-.115),postWidth(f)+.055,.62,angle,ceiling(f))
  })
 }
}
function pier(p:Pen,x:number,f:Elevation,stonePier=false){
 const w=postWidth(f),h=ceiling(f)
 const red=!stonePier&&['arcade','balconies','hood','terrace'].includes(f.style),plain=hotel(f.style)
 if(f.style==='eastArc'){
  p.cyl(x,h/2,-.115,w*.45,w*.49,h,cream,12)
  for(const [y,r,t] of [[.15,.67,.3],[.36,.55,.14],[h-.27,.57,.13],[h-.12,.73,.15]])
   p.cyl(x,y,-.115,r*w,r*w,t,plaster,14)
  return
 }
 p.box(x,h/2,-.115,w,h,.55,red?brick:plaster)
 p.box(x,.23,-.115,w+.067,.46,.61,red?granite:stone)
 if(plain)return
 if(red){if(!atJunction(f.code))p.sign(x,(h+.46)/2,.169,w,h-.46,82)}
 else for(const s of [-1,0,1])p.box(x+w*.234*s,2.04,.167,.036,2.78,.034,stone)
 for(const [y,extra,t] of [[.52,.085,.085],[h-.36,.063,.105],[h-.15,.21,.17],[h-.032,.27,.074]])
  p.box(x,y,-.115,w+extra,t,.55+extra,red&&y>1?0xb1674b:plaster)
}
function air(p:Pen,x:number,y:number){
 p.box(x,y,.225,.83,.55,.405,0xd4cfc3)
 p.cyl(x-.117,y,.456,.216,.216,.032,iron,16,PI/2)
 for(let i=-4;i<=4;i++)p.box(x-.117,y+.043*i,.479,.407,.014,.02,0xc7c5be)
 for(const s of [-1,1])p.box(x+s*.3,y-.301,.216,.052,.046,.478,iron)
 p.box(x+.253,y+.128,.44,.14,.076,.028,0x738a96)
}
function eaves(p:Pen,w:number,d:number,h:number,detail:number){
 const rise=min(1.79,d*.157),depth=d/2+.32,angle=atan2(rise,depth)
 for(const s of [-1,1]){
  p.box(0,h+rise/2,-d/2+s*depth/2,w+.054,.143,hypot(depth,rise)+.08,tile,s*angle)
  p.box(0,h-.083,-d/2+s*depth,w+.1,.188,.19,0x8f4932)
 }
 p.box(0,h+rise+.1,-d/2,w+.065,.223,.24,0xc96141)
 if(detail<2)return
 for(let j=-w/2+.105;j<w/2;j+=.212){
  p.line([j,h+.087,.315],[j,h+rise+.105,-d/2],.057,0xc96847,5)
  p.cyl(j,h-.016,.363,.084,.084,.108,0xe0805c,8,PI/2)
 }
 for(const s of [-1,1]){
  const x=s*(w/2-.064)
  for(let j=0;j<16;j++){
   const height=rise*(1-Math.abs(j-7.5)/8)
   p.box(x,h+height*.5,-(j+.5)*d/16,.122,height+.138,d/16+.016,brick)
  }
  p.line([x,h+.17,.31],[x,h+rise+.165,-d/2],.085,cream)
  p.line([x,h+rise+.165,-d/2],[x,h+.17,-d-.29],.085,cream)
 }
}
function rail(p:Pen,x:number,y:number,z:number,w:number){
 p.box(x,y,z,w,.112,.22,plaster)
 p.sign(x,y+.374,z,w,.71,126)
 p.box(x,y+.764,z,w+.055,.136,.25,cream)
}
function halfBalcony(p:Pen,x:number,hood:boolean){
 p.cyl(x,5.046,.054,.624,.57,.172,stone,16)
 for(let k=0;k<11;k++){
  const a=k*PI/11,b=(k+1)*PI/11,X=x+.59*cos(a),Z=.054+.59*sin(a)
  p.box(X,5.366,Z,.026,.53,.027,iron)
  for(const y of [5.2,5.59])p.line([X,y,Z],[x+.59*cos(b),y,.054+.59*sin(b)],.022,iron)
 }
 if(hood){
  p.ball(x,6.838,.062,.725,.45,.583,0x536271,2)
  for(let j=-2;j<=2;j++)p.line([x+.164*j,7.196,.119],[x+.238*j,6.738,.559],.014,0x7b8795,5)
  p.box(x,6.72,.325,1.4,.184,.53,0x586574)
 }
}
function arcadeTop(p:Pen,f:Elevation,x:number,j:number,w:number,rich:boolean){
 const {style:t,h}=f
 const balcony=t==='arcade'&&(j===1||j===4)||t==='recess'||t==='walk'&&j%3===1
 const edge=min(w*.14,.49), width=w-2*edge
 p.sign(x,(h+4.01)/2,.012,w-.035,h-4.02,80+((j+f.code.charCodeAt(2))%4))
 if(t==='terrace'){
  // Open terrace with a set-back balcony behind the brick parapet.
  p.box(x,4.284,.065,w,1.022,.247,brick)
  p.box(x,4.284,.163,w-.31,.77,.115,plaster)
  if(rich)for(const s of [-1,1])p.ball(x+s*w*.184,4.28,.229,.233,.181,.041,stone,1)
  rail(p,x,4.82,.054,w-.15)
  p.box(x,6.474,.035,width+.54,1.71,.11,0x372d26)
  p.box(x,7.47,.54,w-.05,.096,1.15,0x5d4c3b,.123)
  p.box(x,7.39,1.07,w-.05,.123,.055,0x473a30)
  if(rich)for(let k=-2;k<=2;k++)p.box(x+k*w/5,6.49,.72,.044,1.764,.046,iron)
  return
 }
 const ironDeck=t==='balconies'||t==='hood', round=t==='bakery'||t==='balconies'&&j===1
 p.box(x,4.31,.046,w-.06,.943,.17,brick)
 p.box(x,4.31,.151,width+.314,.824,.112,balcony?brick:plaster)
 if(ironDeck)p.sign(x,4.32,.215,width+.22,.728,127)
 else if(!balcony){
  p.box(x,4.31,.214,width+.13,.679,.054,0xcab799)
  if(rich)p.sign(x,4.31,.245,width+.09,.618,41)
 }
 p.box(x,3.856,.077,w,.105,.328,brick)
 p.box(x,4.815,.148,w,.105,.328,balcony?brick:stone)
 for(const s of [-1,1]){
  p.box(x+s*(w/2-.139),(h+4.01)/2,.089,.28,h-4.01,.19,brick)
  p.sign(x+s*(w/2-.139),(h+4.01)/2,.19,.277,h-4.01,81)
 }
 if(balcony){
  p.box(x,6.19,.047,width+.14,2.592,.106,0x462e27)
  for(const s of [-1,1])p.sign(x+s*width*.21,6.04,.123,width*.359,2.05,124)
  p.box(x,5.013,.398,width+.23,.21,.832,brick)
  rail(p,x,5.105,.651,width+.125)
 }else{
  const n=round&&t!=='bakery'?1:2
  for(let i=0;i<n;i++){
   const u=x+(i-(n-1)*.5)*width*.461
   p.sign(u,6.196,.091,min(n===1?1.738:1.34,width/n-.088),2.296,round?124:125)
   p.box(u,5.059,.118,min(n===1?1.93:1.473,width/n),.126,.308,cream)
   if(ironDeck&&!round&&rich)halfBalcony(p,u,t==='hood'||j===2)
  }
  if(rich&&j%3===2&&!ironDeck)air(p,x-.637,4.944)
 }
 if(rich){
  p.box(x,h-.427,.091,width,.251,.178,stone)
  p.sign(x,h-.427,.188,width,.249,127)
  if(!j||j===3){
   p.cyl(x-w*.5+.185,(h+3.9)/2,.274,.048,.048,h-3.9,0x978e82,7)
   for(const y of [4.06,5.742,7.23])p.cyl(x-w*.5+.185,y,.274,.064,.064,.066,iron)
  }
 }
}

function department(p:Pen,f:Elevation,w:number,rich:boolean){
 const tower=f.style==='hotel',east=f.style==='eastWing',stone=0xc7bcaa
 const shot=footageForBuilding('front:'+f.code)
 const n=f.signs.length,span=w/n,levels=shot?.params.floors?Number(shot.params.floors.value)-1:east||tower?4:3
 const band=tower?-.24:.04
 p.box(0,4.16,.076,w,.41,.55,plaster)
 for(let l=0;l<levels;l++){
  const y=6.23+l*3.626
  if(!tower)p.box(0,y+.981,.017,w,.151,.228,0x978c7d)
  for(let j=0;j<n;j++){
   if(tower&&j!==2)continue
   const x=-w/2+(j+.5)*span+band,ww=tower?span*.91:east?span*.57:span*.69
   p.box(x,y,.041,ww+.168,2.084,.132,0x574d43)
    const panes=shot?.params.windowColumns?Number(shot.params.windowColumns.value):tower?3:2
   const glass=(l*7+j*3)%9
   if(rich)panel(p,glass<5?4:glass<8?11:5,x,y,.128,ww-.06,1.924,glass===8?0xc2b19b:0xbbcbca,0,0,true)
   for(let k=0;k<panes;k++){
    const cx=x+ww*((k+.5)/panes-.5)
     p.box(cx,y,shot&&tower?.159:.109,ww/panes-.073,1.946,.026,[0x414849,0x55615e,0x4c5554][(l+j+k)%3])
     if(shot&&tower)p.box(cx-ww/panes/2,y,.184,.091,2.021,.116,0xc9beab)
    if(rich){
     p.box(cx,y+.568,.137,ww/panes,.046,.038,iron)
     p.box(cx-ww/panes*.5,y,.14,.071,1.946,.094,0x756445)
    }
   }
   p.box(x,y-1.033,.1,ww+.284,.117,.276,stone)
   if(rich)for(const s of [-1,1])p.box(x+s*(ww/2+.077),y,.119,.123,2.128,.268,stone)
  }
 }
 if(tower){
  const width=w*.55
  p.box(0,3.967,.825,width,.181,1.925,0x283b37)
  for(const y of [3.881,4.034])p.box(0,y,1.791,width+.036,.039,.052,0xb18d59)
  for(const s of [-1,1]){
   p.line([s*width*.431,4.96,.164],[s*width*.431,4.024,1.669],.021,0x845b32)
   p.box(s*width*.301,3.851,.781,1.163,.052,.48,0xffebc1,0,0,0,lit)
  }
  p.box(-w*.1,11.67,.09,w*.37,15.21,.28,0xd8cbbc)
  for(let j=0;j<8;j++)p.sign(-w*.094,11.64+(3.5-j)*1.608,.245,1.478,1.478,102,0,j,4,2)
  p.box(-w*.394,11.63,.146,w*.168,15.12,.294,0x4b4d46)
  for(let j=0;j<4;j++){
   const base=4.366+j*3.657
   p.box(-w*.394,base,.37,w*.173,.164,.395,stone)
   if(rich){
    panel(p,17,-w*.394,base+1.829,.304,w*.157,3.497,0xacc1c7)
    for(const s of [-1,1])p.box(-w*.394+s*.334,base+1.829,.366,.061,3.521,.104,0x7f725d)
    for(const t of [1.203,2.406])p.box(-w*.394,base+t,.351,w*.159,.061,.086,0xae9b7c)
   }
  }
  for(const x of [-w*.488,-w*.289,w*.486])p.box(x,11.625,.351,.221,15.29,1.13,plaster)
  p.box(0,19.216,.38,w+.11,.19,1.213,plaster)
 }else if(east){
  for(let j=0;j<4;j++)p.box(-w/2+j*1.17,11.667,.414,.199,14.95,1.048,plaster)
  for(let k=0;k<5;k++)p.box(-w/2+1.755,4.35+k*3.645,.416,3.63,.175,1,plaster)
  p.sign(-w*.188,19.742,.153,9.681,1.363,117)
 }
 for(const s of [-1,1])p.box(s*(w/2-.127),f.h/2+2.06,.122,.263,f.h-4.12,.42,stone)
 p.box(0,f.h-.23,.139,w+.12,.28,.556,plaster)
}
function kiosk(p:Pen,w:number,d:number){
 p.box(0,1.533,-d/2,w,3.065,d,0xcbc9be)
 const blue=0x344858
 p.box(0,1.631,.045,w-.517,1.62,.149,blue)
 const width=(w-.523)/4
 for(let j=0;j<4;j++){
  const x=(j-1.5)*width
  panel(p,j%2?16:17,x,1.634,.128,width-.057,1.557,0x8297a3)
  p.box(x-width/2,1.631,.149,.046,1.651,.076,0xcccec6)
 }
 for(const y of [.798,2.052,2.461])p.box(0,y,.138,w-.401,.062,.107,blue)
 for(const s of [-1,1]){
  p.box(s*w*.5,1.672,-d*.5,.15,1.62,d-.385,blue)
  panel(p,16,s*(w*.5+.079),1.673,-d*.5,d-.443,1.536,0x8298a5,PI/2*s)
  p.box(s*(w*.5+.088),1.67,-d*.5,.062,1.67,.065,0xcccac1)
  p.box(s*(w*.5+.088),2.052,-d*.5,.086,.062,d-.401,blue)
  p.sign(s*(w*.5+.025),2.815,-d*.5,d-.045,.465,114,PI/2*s)
 }
 p.box(0,2.801,.039,w+.03,.582,.214,0xe9e6dd);p.sign(0,2.807,.153,w-.028,.495,114)
 p.box(0,3.117,-d/2,w+.43,.127,d+.43,blue)
 p.box(0,3.203,-d/2,w+.367,.041,d+.371,0xbfc7c6)
 p.cyl(0,3.476,-d/2,.037,.052,.713,iron,8)
 p.box(0,.245,-d/2,w+.16,.489,d+.155,0x9f9c91)
 p.shade(0,-d*.5,w*1.7,d*2.2)
}
export function frontage(p:Pen,row:ArcadePlan,shops:Shop[],detail:number,kit?:typeof import('./west100/index'),upper?:Pen){
 const ground=p
 const {house,front:f,bays}=row,wall=innerWall(row)
 const [x,z,w,d,a,id]=house
 const {style,h,inset,signs}=f,n=signs.length,span=w/n,rich=detail===2,H=ceiling(f)
 const large=hotel(style), flat=large||['corner','fan','wide','sugar','tea','terrace','court','eastArc'].includes(style)
 const color=large?0xccc2b0:style==='eastArc'?0xd5c3ac:style==='sugar'?0x9b9384:brick
 const near=atJunction(f.code),recess=near&&detail?setback:0
 const pose=p.at(x,z,a).point(0,d*.5)
 p.at(...pose,a)
 const shot=footageForBuilding('front:'+f.code)
 const record=(keys:string[])=>{
  if(!shot||!detail)return
  const dist=large?21:style==='kiosk'?5.19:f.code==='N03'?6.1:w>10?10:5.53
  const y=large?h*.524:style==='eastArc'?7.42:style==='kiosk'?2.01:f.code==='S02'?7.216:f.code==='S03'?6.52:f.code==='N03'?5.48:4.612
  const u=f.code==='N03'?-w*.25:f.code==='E06'?-w*.25:0
  const [tx,tz]=p.point(u,0),[ax,az]=p.point(u,dist)
  recordFootage(shot,keys,{edge:2,x:pose[0],z:pose[1],yaw:-a,width:w},{at:[ax,Math.max(1.96,y-.62),az],target:[tx,y,tz]},rich?0:1)
 }
 if(style==='kiosk'){
  kiosk(p,w,d)
  if(shot){
   p.box(0,3.125,-d*.5,w+.611,.175,d+.588,0x353d43)
   p.box(0,3.228,-d*.5,w+.645,.048,d+.627,0xbcc0b7)
   p.box(0,3.015,.178,w+.287,.051,.164,0xd9d4c7)
   record(['floors','roofType','eave'])
  }
  return
 }
 // Small offsets prevent coplanar triangle noise where the rear masses of bevels meet.
 const top=h+(id%10)*.004
 p.box(wall.x,H/2,-(d+inset+recess)/2,wall.width,H,d-inset-recess,0x685441)
 if(upper)p=upper.at(...pose,a)
 const sample=kit?.upperStoreys(p,row,detail,H)
 if(!sample){
  p.box(0,(top+H)/2,-d/2,w,top-H,d,color)
  p.box(0,top,-d/2,w+.045,.158,d+.085,flat?0x837a6d:0xb46145)
  if(!flat)eaves(p,w,d,h,detail)
 }
 p=ground
 if(posts(f))columns(row,(xx,angle)=>{
  p.at(...p.point(xx,0),angle)
  const stonePier=!!sample&&f.code!=='S05'&&f.code!=='N07'
  pier(p,0,f,stonePier)
  if(near&&rich)columnFinish(p,f,postWidth(f),H,!stonePier&&['arcade','terrace'].includes(style),large)
  if(shot?.params.ground&&f.code==='E06'){
   for(const y of [.445,H-.255])p.cyl(0,y,-.115,postWidth(f)*.58,postWidth(f)*.624,.127,0xddd1b9,20)
  }else if(shot?.params.ground){
   const red=f.code==='S06'||f.code==='N06',tone=footageColor(shot,'wall',red?0x8b4431:0xd9c7b2)
   const pw=postWidth(f)
   p.box(0,H/2+.2,.198,pw-.014,H-.424,.065,tone)
   if(red){
    for(let y=.57;y<H-.11;y+=.147)p.box(0,y,.235,pw-.018,.012,.013,0xb18474)
   }else{
    for(const s of [-1,0,1])p.box(s*pw*.226,H/2+.2,.237,.033,H-.75,.031,0x9e907f)
   }
   p.box(0,H-.14,.221,pw+.126,.183,.18,0xd7c8af)
  }
  p.at(...pose,a)
 })
 if(!detail)return
 if(upper)p=upper
 if(shot){
  if((f.code==='S05'||f.code==='S06')&&!sample){
   const red=footageColor(shot,'wall',brick)
   p.box(0,h-.116,.163,w-.03,.195,.322,red)
   for(let j=0;j<n;j++)for(const s of [-1,1]){
    const u=-w/2+(j+.5)*span+s*(span/2-.143)
    p.box(u,(h+4.078)/2,.204,.257,h-4.14,.053,red)
    if(rich)for(let y=4.268;y<h-.307;y+=.142)p.box(u,y,.238,.257,.011,.019,0xb98070)
   }
   if(shot.params.roofType?.value==='pitched')for(let j=0;j<w/.232;j++)
    p.cyl(-w/2+.109+j*.232,h+.084,.113,.074,.084,.617,0xa54530,8,PI/2+.19)
  }
  if(f.code==='E01'){
   p.box(0,h-.254,.166,w,.435,.439,0xdcd6c8)
   p.box(0,h-.511,.186,w,.072,.409,0x998d7e)
  }
  if(f.code==='E05'||f.code==='E06'){
   p.box(0,h-.141,.247,w,.109,.326,0xf3e7d0)
   if(f.code==='E06'){
    const u=-w*.299
    for(const s of [-1,1])p.line([u+s*2.276,h+.024,.334],[u,h+1.116,.334],.115,0xe2c7a9,8)
   }
  }
  if(f.code==='N06'){
   p.box(0,H+.103,.37,w,.155,.164,0xdbceb8)
   p.box(0,H+.243,.378,w,.113,.178,0xb8a284)
  }
  record(['S05','S06','N06'].includes(f.code)?['floors','ground','wall','eave','roofType']:
   ['E01','E02','E05','E06'].includes(f.code)?['floors','windowColumns','ground','eave']:['wall','trim','panes','windowColumns','ground'])
 }
 slab(ground,row,H+.03,.137,.115,large?plaster:0xb4a08d)
 slab(ground,row,.073,.138,.115,0x998c7f)
 slab(ground,row,.091,.116,.061,0xb5a38c)
 if(near&&!sample&&!large)rearRoof(p,f.code,top,w,d,rich,kit)
 if(large)department(p,f,w,rich)
 for(let j=0;j<n;j++){
  const outer=-w/2+(j+.5)*span,{x:u,width}=bays[j]
  if(upper)p=upper
  if(near){
   if(!large&&!sample){
    if(f.code==='S05')arcadeTop(p,f,outer,j,span,rich)
    else junctionBay(p,f,outer,j,span,rich,kit)
   }
   shopBay(ground,row,j,shops[j],H,rich,kit)
   continue
  }
  if(!large&&!sample)arcadeTop(p,f,outer,j,span,rich)
  p=ground
  const z0=-inset
  p.box(u,1.587,z0+.025,width-.113,2.881,.091,iron)
  {
   const {sign,tile,finish}=shops[j]
   const outerBoard=style==='bakery'||f.code==='N12'&&j===0
   shopWindow(p,tile,u,1.536,z0+.085,width-.216,2.768)
   const boardW=min(width-.22,finish===0?3.42:4.67),boardH=finish===0?.65:finish===1?.77:.715
   p.box(u,3.336,z0+.08,width-.074,.858,.139,finish===1?0x3f4640:0x51382a)
   if(!outerBoard){
    p.box(u,3.333,z0+.178,boardW+.072,boardH+.061,.097,finish===0?0x996942:0x392d26)
    p.sign(u,3.333,z0+.237,boardW,boardH,sign)
   }else if(f.code==='N12'){
    p.box(u,3.304,.209,width-.27,.914,.186,0x6c3b2d)
    p.sign(u,3.304,.308,width-.318,.823,sign)
   }
   if(rich){
    p.box(u,2.922,z0+.11,width-.091,.061,.246,finish===1?iron:0x77523b)
    p.box(u,.176,z0+.107,width-.2,.056,.185,granite)
    if(finish===0&&!outerBoard)for(const s of [-1,1])p.box(u+s*(boardW*.5-.088),3.32,z0+.25,.027,.028,.019,0xd2ad6b)
   }
  }
  if(rich){
   if(f.code==='N08'){
    for(const s of [-1,1]){
     const v=u+s*(span*.5-.428)
     p.cyl(v,3.45,.32,.014,.014,.65,iron)
     p.ball(v,3.008,.32,.141,.194,.141,0xd8331f,1,lit)
     p.cyl(v,2.768,.32,.024,.05,.132,0xd5963d)
    }
   }
   const edge=u-width*.5
   for(const side of [-1,1]){
    const jamb=u+side*(width*.5-.055)
    p.box(jamb,1.548,z0+.104,.106,2.804,.205,0x836951)
    p.box(jamb,.334,z0+.107,.113,.371,.216,granite)
   }
   if(posts(f)){
    const lampX=(u+outer)/2
    if(shops[j].finish===0){
     p.cyl(lampX,3.651,-inset*.5,.088,.158,.167,0x705439,12)
     p.cyl(lampX,3.56,-inset*.5,.148,.149,.029,0xffe8b0,12,0,0,lit)
    }else p.box(lampX,H-.062,-inset*.51,.981,.05,.159,0xffdfa5,0,0,0,lit)
    const dx=outer-span/2-edge
    p.box(edge+dx/2,H-.195,-inset/2,.187,.306,hypot(dx,inset)-.32,0x9a826c,0,atan2(dx,inset))
   }
   p.shade(u,.25,span*1.59,2.4)
   if(j%2===0)p.lightPool(u,-.546,span*1.89,6.37)
  }
 }
 if(upper)p=upper
 if(style==='tea'||style==='sugar'){
  const tea=style==='tea',width=tea?5.758:w-1.055
  p.box(0,4.33,.311,width+.146,.873,.147,tea?0x793529:0x635448)
  for(const s of [-1,1])p.box(0,4.33+s*.41,.391,width+.101,.033,.038,0xd3ac6b)
  p.sign(0,4.33,.391,width,.769,tea?115:116)
 }
 if(style==='bakery'){
  p.sign(0,3.636,.344,w-.04,1.21,109)
  p.box(0,3.606,.169,w,1.31,.31,cream)
 }
 if(!rich)return
 // Side walls on alley returns, visible from both approaches.
 if(['N09','S06','S07','N11','N12','S11'].includes(f.code)){
  const s=['N09','S07','N12'].includes(f.code)?-1:1
  const edge=s*(w/2+.021),angle=s*PI/2
  if(!sample)for(let j=0;j<3;j++)p.sign(edge,5.87,-d*(.22+j*.262),1.59,1.91,77,angle)
  if(f.code==='N09'){
   shopWindow(p,'pastry',edge,1.547,-d*.459,d*.813,2.812,angle)
   p.sign(edge,3.66,-d*.459,d*.84,1.139,109,angle)
  }
 }
}
