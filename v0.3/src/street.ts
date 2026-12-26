import {Pen,Bounds,House,Region,PI,cos,sin,min,hypot,atan2,lit} from './geometry'

export type Elevation={code:string,style:string,h:number,inset:number,signs:number[]}
export type Survey=Region & {fronts?:Elevation[],seedIds?:number[]}
const cream=0xe1d2b8, plaster=0xd5c8b2, stone=0xb4a692, soot=0x5e5046
const brick=0x9f5138, granite=0x9b8f7d, iron=0x353c39, tile=0xb45133
const hotel=(style:string)=>['hotel','westWing','eastWing'].includes(style)
const posts=(f:Elevation)=>f.inset>=1.5
const period=(f:Elevation)=>f.style==='eastWing'?3:f.style==='westWing'?2:1
const postWidth=(f:Elevation)=>hotel(f.style)?.79:f.style==='eastArc'?.59:.49
const ceiling=(f:Elevation)=>hotel(f.style)?4.06:3.79
function columns(w:number,f:Elevation,fn:(x:number,i:number)=>void){
 const n=f.signs.length
 for(let i=0;i<=n;i++){
  if(i%n!==0&&i%period(f)!==0)continue
  fn(-w/2+i*w/n,i)
 }
}
// The overhang is only a camera obstacle above the corridor ceiling. Body and tyres
// still query the project's unmodified ground-level solver.
export function streetBounds(walls:Bounds){
 const upper=new Bounds(),tower=new Bounds()
 const blocked=walls.obstructed.bind(walls)
 tower.add(0,0,3.38,3.38,.186,9.2)
 tower.add(0,0,1.86,1.86,.186,13.8)
 walls.obstructed=(x,z,y,r)=>blocked(x,z,y,r)||(y>=3.73&&upper.obstructed(x,z,y,r))||(y>=4.18&&tower.obstructed(x,z,y,r))
 const local=new Pen()
 return (h:House,f:Elevation)=>{
  const [x,z,w,d,a]=h
  local.at(x,z,a)
  walls.add(...local.point(0,-f.inset/2+.045),w,d-f.inset+.09,a,f.h+.16)
  if(!posts(f))return
  upper.add(x,z,w,d,a,f.h+.55)
  columns(w,f,xx=>walls.add(...local.point(xx,d/2-.115),postWidth(f)+.055,.62,a,ceiling(f)))
 }
}
function pier(p:Pen,x:number,f:Elevation){
 const w=postWidth(f),h=ceiling(f)
 const red=['arcade','balconies','hood','terrace'].includes(f.style),plain=hotel(f.style)
 if(f.style==='eastArc'){
  p.cyl(x,h/2,-.115,w*.45,w*.49,h,cream,12)
  for(const [y,r,t] of [[.15,.67,.3],[.36,.55,.14],[h-.27,.57,.13],[h-.12,.73,.15]])
   p.cyl(x,y,-.115,r*w,r*w,t,plaster,14)
  return
 }
 p.box(x,h/2,-.115,w,h,.55,red?brick:plaster)
 p.box(x,.23,-.115,w+.067,.46,.61,red?granite:stone)
 if(plain)return
 if(red)p.sign(x,(h+.46)/2,.169,w,h-.46,82)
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
function scroll(p:Pen,x:number,y:number,w:number,high:boolean){
 const r=high?1.03:.36
 for(const s of [-1,1]){
  let lx=x,ly=y+r
  for(let i=1;i<=8;i++){
   const t=i/8,xx=x+s*t*w*.5,yy=y+r*(1-t**.72+.04*sin(t*4*PI))
   p.box((xx+lx)/2,(y+min(yy,ly))/2-.036,.02,w/16+.023,min(ly,yy)-y+.17,.294,plaster)
   p.line([lx,ly,.146],[xx,yy,.146],.087,cream,7)
   p.line([lx,ly-.14,.175],[xx,yy-.14,.175],.036,stone,6)
   lx=xx;ly=yy
  }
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
 const {style:t,h}=f, flat=['wide','fan','sugar','corner','tea','eastArc'].includes(t)
 const balcony=t==='arcade'&&(j===1||j===4)||t==='recess'||t==='walk'&&j%3===1
 const edge=min(w*.14,.49), width=w-2*edge
 p.sign(x,(h+4.01)/2,.012,w-.035,h-4.02,80+((j+f.code.charCodeAt(2))%4))
 if(flat){
  const ornate=t==='corner'||t==='fan'||t==='wide'||t==='tea'
  p.box(x,4.349,.066,w+.012,1.08,.26,ornate?plaster:stone)
  p.box(x,4.324,.211,w-.316,.725,.085,ornate?stone:plaster)
  if(ornate)p.sign(x,4.324,.259,min(3.36,width),.56,127)
  for(const side of [-1,1]){
   const u=x+side*(w/2-.138)
   p.box(u,(h+4.82)/2,.11,.296,h-4.82,.251,cream)
   p.box(u,h-.41,.183,.447,.183,.31,plaster)
   if(rich)p.box(u,6.185,.244,.063,2.16,.025,stone)
  }
  if(t==='wide'||t==='fan'){
   p.box(x,5.99,.05,width*.81,1.84,.205,soot)
   for(let k=-1;k<=1;k++)p.sign(x+k*width*.262,6.035,.171,width*.256,1.76,76)
   scroll(p,x,6.965,width*.93,false)
  }else{
   const n=t==='sugar'?4:t==='tea'?2:t==='eastArc'?3:2
   for(let i=0;i<n;i++)p.sign(x+width*(i-(n-1)/2)/n,6.146,.072,min(1.16,width/n-.109),2.225,124)
  }
  p.box(x,4.925,.199,w,.142,.355,cream)
  p.box(x,h-.165,.09,w,.24,.389,plaster)
  p.box(x,h-.217,.293,w,.031,.039,0xffd693,0,0,0,lit)
  if(ornate)p.box(x,4.81,.369,w,.031,.039,0xffdfa6,0,0,0,lit)
  if(t==='fan'){
   p.box(x,h+.18,.03,w,.62,.3,plaster)
   scroll(p,x,h+.43,w+.048,true)
   p.sign(x,h+.51,.225,1.42,.412,127)
  }else rail(p,x,h+.023,.051,w-.045)
  if(rich&&t!=='sugar'){
   p.box(x-w/2+.076,h+.43,.05,.29,.98,.295,plaster)
   p.cyl(x-w/2+.076,h+1,.05,.04,.196,.262,0x837461,6)
  }
  return
 }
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
 const n=f.signs.length,span=w/n,levels=east||tower?4:3
 const band=tower?-.24:.04
 p.box(0,4.16,.076,w,.41,.55,plaster)
 for(let l=0;l<levels;l++){
  const y=6.23+l*3.626
  if(!tower)p.box(0,y+.981,.017,w,.151,.228,0x978c7d)
  for(let j=0;j<n;j++){
   if(tower&&j!==2)continue
   const x=-w/2+(j+.5)*span+band,ww=tower?span*.91:east?span*.57:span*.69
   p.box(x,y,.041,ww+.168,2.084,.132,0x574d43)
   const panes=tower?3:2
   for(let k=0;k<panes;k++){
    const cx=x+ww*((k+.5)/panes-.5)
    p.box(cx,y,.109,ww/panes-.073,1.946,.026,[0x414849,0x55615e,0x4c5554][(l+j+k)%3])
    if(rich){
     p.box(cx,y+.568,.137,ww/panes,.046,.038,iron)
     p.box(cx-ww/panes*.3,y,.137,.071,1.919,.038,0x7a7b6b)
    }
   }
   p.box(x,y-1.033,.1,ww+.284,.117,.276,stone)
  }
 }
 if(tower){
  p.box(-w*.1,11.67,.09,w*.37,15.21,.28,0xd8cbbc)
  p.sign(-w*.094,11.64,.239,1.37,12.93,102)
  p.box(-w*.394,11.63,.146,w*.168,15.12,.294,0x4b4d46)
  for(let j=0;j<4;j++)p.box(-w*.394,6.09+j*3.67,.37,w*.173,.164,.395,stone)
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
 p.box(0,1.631,.045,w-.517,1.62,.149,0x485153)
 for(let j=0;j<16;j++)p.box((j-7.5)*(w-.718)/15,1.622,.146,.049,1.648,.081,0x9faaa5)
 for(let j=0;j<5;j++)p.box(0,1.04+j*.268,.14,w-.493,.033,.068,0xbdbdb4)
 for(const s of [-1,1]){
  p.box(s*w*.5,1.672,-d*.5,.15,1.62,d-.385,0x5e6b68)
  p.sign(s*(w*.5+.025),2.815,-d*.5,d-.045,.465,114,PI/2*s)
 }
 p.box(0,2.801,.039,w+.03,.582,.214,0xe9e6dd);p.sign(0,2.807,.153,w-.028,.495,114)
 p.box(0,3.117,-d/2,w+.43,.127,d+.43,0x858583)
 p.cyl(0,3.476,-d/2,.037,.052,.713,iron,8)
 p.box(0,.245,-d/2,w+.16,.489,d+.155,0x9f9c91)
 p.shade(0,-d*.5,w*1.7,d*2.2)
}
export function frontage(p:Pen,house:House,f:Elevation,detail:number){
 const [x,z,w,d,a,id]=house
 const {style,h,inset,signs}=f,n=signs.length,span=w/n,rich=detail===2,H=ceiling(f)
 const large=hotel(style), flat=large||['corner','fan','wide','sugar','tea','terrace','court','eastArc'].includes(style)
 const color=large?0xccc2b0:style==='eastArc'?0xd5c3ac:style==='sugar'?0x9b9384:brick
 const pose=p.at(x,z,a).point(0,d*.5)
 p.at(...pose,a)
 if(style==='kiosk'){kiosk(p,w,d);return}
 // Small offsets prevent coplanar triangle noise where the rear masses of bevels meet.
 const top=h+(id%10)*.004
 p.box(0,H/2,-(d+inset)/2,w,H,d-inset,0x685441)
 p.box(0,(top+H)/2,-d/2,w,top-H,d,color)
 p.box(0,top,-d/2,w+.045,.158,d+.085,flat?0x837a6d:0xb46145)
 if(!flat)eaves(p,w,d,h,detail)
 if(posts(f))columns(w,f,xx=>pier(p,xx,f))
 if(!detail)return
 p.box(0,H+.03,-inset/2,w+.095,.137,inset+.23,large?plaster:0xb4a08d)
 p.box(0,.073,-inset/2,w,.138,inset+.23,0x998c7f)
 p.box(0,.091,-inset/2,w,.116,inset+.122,0xb5a38c)
 if(large)department(p,f,w,rich)
 for(let j=0;j<n;j++){
  const u=-w/2+(j+.5)*span,sign=signs[j]
  if(!large)arcadeTop(p,f,u,j,span,rich)
  const z0=-inset
  p.box(u,1.637,z0+.025,span-.116,3.03,.091,iron)
  const panel=large?44:sign===109?68:sign===104?64:sign===0?65:64+(id+3*j)%8
  p.sign(u,1.568,z0+.084,span-.23,2.882,panel)
  if(large){
   for(let s=-1;s<=1;s++)p.box(u+s*span*.47,1.634,z0+.139,.086,3.113,.069,iron)
   p.box(u,3.52,z0+.073,span-.014,.89,.158,0x48443f)
   if(style==='eastWing'&&j===3)p.sign(u,3.52,z0+.17,span-.12,.835,118)
  }else{
   p.box(u,3.321,z0+.102,span-.121,.838,.175,0x4b3229)
   p.sign(u,3.331,z0+.201,span-.179,.803,sign)
  }
  if(rich){
   if(f.code==='N12'&&j===0){
    p.box(u,3.304,.209,span-.27,.914,.186,0x6c3b2d)
    p.sign(u,3.304,.308,span-.318,.823,0)
   }
   if(f.code==='N08'||f.code==='S05'&&j===2){
    for(const s of [-1,1]){
     const v=u+s*(span*.5-.428)
     p.cyl(v,3.45,.32,.014,.014,.65,iron)
     p.ball(v,3.008,.32,.141,.194,.141,0xd8331f,1,lit)
     p.cyl(v,2.768,.32,.024,.05,.132,0xd5963d)
    }
   }
   p.box(u-span*.5+.037,1.581,z0+.111,.165,2.916,.235,0x8c745e)
   if(posts(f)){
    p.box(u,3.692,-inset*.51,.981,.044,.159,0xffdfa5,0,0,0,lit)
    p.box(u-span*.5,3.61,-inset*.5,.236,.323,inset,0x9a826c)
   }
   p.shade(u,.25,span*1.59,2.4)
   if(j%2===0)p.lightPool(u,-.546,span*1.89,6.37)
  }
 }
 if(style==='tea'){
  p.box(0,5.27,.413,w-.824,.779,.171,0x7f2521)
  p.sign(0,5.263,.508,w-.998,.734,115)
 }
 if(style==='sugar')p.sign(0,4.337,.279,w-.71,.817,116)
 if(style==='bakery'){
  p.sign(0,3.636,.344,w-.04,1.21,109)
  p.box(0,3.606,.169,w,1.31,.31,cream)
 }
 if(style==='eastArc'&&f.code==='E05'){
  p.box(0,h+.492,.182,6.73,1.231,.566,cream)
  scroll(p,0,h+1.1,6.62,true);p.sign(0,h+.743,.471,3.825,.701,127)
 }
 if(!rich)return
 // Side walls on alley returns, visible from both approaches.
 if(['N09','S06','S07','N11','N12','S11'].includes(f.code)){
  const s=['N09','S07','N12'].includes(f.code)?-1:1
  const edge=s*(w/2+.021),angle=s*PI/2
  for(let j=0;j<3;j++)p.sign(edge,5.87,-d*(.22+j*.262),1.59,1.91,77,angle)
  if(f.code==='N09'){
   p.sign(edge,1.547,-d*.459,d*.813,2.812,68,angle)
   p.sign(edge,3.66,-d*.459,d*.84,1.139,109,angle)
  }
 }
}
