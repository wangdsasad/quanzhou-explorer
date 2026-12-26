import {Pen,PI,cos,sin,min,hypot,atan2,lit} from '../geometry'
import type {ArcadePlan,Elevation} from '../arcadePlan'
import type {Shop} from '../shopPlan'
import {shopWindow} from '../storefront'
import {panel} from './materials'

const bronze=0xba8c50,iron=0x303c39,dark=0x403126,wood=0x70412c,cream=0xe2cfad
type Kit=typeof import('../west100/index')
export const atJunction=(code:string)=>/^(N0[1-6]|S0[0-5]|E0[1-6])$/.test(code)
export const setback=.334

export function columnFinish(p:Pen,f:Elevation,w:number,h:number,red:boolean,plain:boolean){
 p.shade(0,-.115,w*3.06,1.764,.155)
 if(f.style==='eastArc'){
  for(const y of [.48,3.354,3.411])p.cyl(0,y,-.115,w*.52,w*.52,.049,0xb19671,14)
  return
 }
 const y=(h+.187)/2,t=h-.921
 // Finish the returns too. They take up more of the view than the outer face
 // on a walk along the arcade.
 for(const s of [-1,1]){
  for(let i=0;i<2;i++){
   panel(p,red?0:1,s*(w*.5+.003),y+(i-.5)*t*.5,-.115,.55,t*.5,red?0xcfa58d:0xfff8e9,s*PI/2)
  }
  if(!red){
   p.box(s*(w*.5+.011),y,-.115,.022,t-.211,.403,plain?0xb8ac96:0xcbb99d)
   for(const a of [-1,1])p.box(s*(w*.5+.022),y,-.115+a*.169,.018,t-.266,.026,cream)
  }
  panel(p,1,s*(w*.5+.037),.313,-.115,.597,.285,0xd0c7ba,s*PI/2)
 }
 if(red||plain)for(const s of [-1,1])for(let i=0;i<2;i++){
  panel(p,red?0:1,0,y+(i-.5)*t*.5,-.115+s*.282,w,t*.5,red?0xcfa58d:0xe8e2d5,s<0?PI:0)
 }
 p.box(0,.592,-.115,w+.055,.061,.604,plain?bronze:0xc0ad91)
 p.box(0,h-.417,-.115,w+.067,.044,.611,plain?bronze:0x9e815f)
 if(!plain){
  p.box(0,h-.217,.233,w-.098,.204,.042,cream)
  panel(p,3,0,h-.211,.262,.202,.198)
 }else{
  p.box(0,2.327,.204,.21,.661,.093,iron)
  p.box(0,2.338,.269,.141,.522,.055,0xffe7ae,0,0,0,lit)
  for(const s of [-1,1])p.box(s*.055,2.338,.301,.013,.55,.025,bronze)
 }
}
function canopy(p:Pen,x:number,w:number,base:number,color:number){
 const n=Math.ceil(w/.303),d=.868,drop=.355,a=atan2(drop,d)
 for(let k=0;k<n;k++){
  const u=x+w*((k+.5)/n-.5),c=k%2?color:0xedd5aa
  p.box(u,base-drop/2,.248+d/2,w/n+.001,.043,hypot(drop,d),c,a)
  p.box(u,base-drop-.092,.248+d,w/n+.001,.211,.047,c)
  p.cyl(u,base-drop-.182,.248+d,w/(2*n),w/(2*n),.048,c,12,PI/2)
 }
 p.box(x,base+.037,.303,w+.095,.082,.154,iron)
 for(const s of [-1,1]){
  const u=x+s*w*.46
  p.line([u,base-.547,.135],[u,base-drop-.037,1.071],.021,iron)
  p.line([u,base-.046,.167],[u,base-drop-.037,1.071],.019,iron)
 }
}
function lantern(p:Pen,x:number,z:number,h:number){
 const y=h-.773,r=.154
 p.cyl(x,(y+h)*.5,z,.012,.012,h-y,iron,6)
 p.ball(x,y,z,r,r*1.252,r,0xda3e21,2,lit)
 for(const s of [-1,1])p.cyl(x,y+s*r*1.16,z,r*.532,r*.532,.052,bronze,10)
 for(const a of [-.61,0,.61])p.cyl(x,y+a*r,z,(1-a*a*.333)*r*1.023,(1-a*a*.333)*r*1.023,.012,0xa0301e,12)
 p.cyl(x,y-.283,z,.019,.039,.139,0xd8943e,7)
}
function threshold(p:Pen,x:number,z:number,w:number,hotel:boolean){
 const n=Math.floor((w-.215)/.278),t=(w-.215)/n
 p.box(x,.173,z-.111,w-.068,.049,.657,0x968878)
 p.box(x,.151,z+.379,w-.165,.002,t+.105,hotel?iron:0x8c6249)
 for(let i=0;i<n;i++){
  panel(p,hotel?1:2,x+(i-(n-1)*.5)*t,.154,z+.379,t-.009,t-.009,hotel?0xb9c3b9:0xffecd1,0,-PI/2)
 }
 p.shade(x,z+.019,w*1.58,1.985,.156)
}
// A folding wood door is hinged to the jamb, with its handle on the free edge.
function leaf(p:Pen,x:number,z:number,s:number,c:number){
 const angle=s*1.207,w=.439,u=x-s*cos(angle)*w/2,v=z+sin(1.207)*w/2
 p.box(u,1.532,v,w,2.654,.064,c,0,angle)
 for(const side of [-1,1]){
  const a=angle+(side<0?PI:0)
  panel(p,10,u+.035*sin(a),1.532,v+.035*cos(a),w-.066,2.538,0xe5d4bc,a)
  for(const y of [.36,1.027,2.653])p.box(u+.05*sin(a),y,v+.05*cos(a),w-.041,.067,.033,c,0,a)
  p.cyl(u-s*w*.338*cos(angle)+.076*sin(a),1.306,v+.338*w*sin(1.207)+.076*cos(a),.018,.018,.332,bronze,6)
 }
}

function counter(p:Pen,x:number,z:number,shop:Shop){
 const {tile}=shop
 const books=tile==='book'||tile==='souvenir',food=['noodle','kitchen','wrap','diner','zongzi'].includes(tile)
 const tins=['herb','tea','dried','mart'].includes(tile)
 if(!books&&!food&&!tins)return
 const c=food?0x978779:wood
 p.box(x,.528,z,.809,.67,.387,c)
 panel(p,10,x,.539,z+.196,.767,.584,0xe1c5aa)
 for(const y of [.266,.806])p.box(x,y,z+.204,.787,.048,.034,c)
 p.box(x,.872,z,.874,.069,.427,food?0xb9b6aa:0x8c5b39)
 if(books){
  for(let k=0;k<3;k++)for(let i=0;i<4+k;i++){
   const yaw=sin(i*644+k)*.13,u=x+(k-1)*.26,y=.93+i*.043
   p.box(u,y,z,.226,.039,.279,cream,0,yaw)
   p.box(u,y,z+.138,.228,.043,.025,[0x93402e,0x29413b,0x245065,0xbf8f51][(i+k)%4],0,yaw)
  }
 }else if(food){
  for(let k=0;k<2;k++){
   const u=x+(k-.5)*.403
   for(let i=0;i<2+k;i++){
    p.cyl(u,.96+i*.107,z,.178,.174,.106,0xd9a669,12)
    p.cyl(u,.923+i*.107,z,.181,.181,.016,0x996033,12)
   }
   p.cyl(u,1.147+.107*k,z,.151,.19,.057,0xc68c48,16)
   p.box(u,1.19+k*.107,z,.094,.051,.043,0x915d32)
  }
 }else for(let i=0;i<4;i++){
  const u=x+(i-1.5)*.192,h=[.223,.29,.29,.206][i]
  p.cyl(u,.91+h/2,z,.082,.085,h,i%2?0x324f45:0x8d3625,10)
  p.cyl(u,.926+h,z,.088,.088,.039,bronze,10)
  p.box(u,.91+h/2,z+.082,.075,.116,.012,cream)
 }
}

function hotelBay(p:Pen,row:ArcadePlan,j:number,rich:boolean){
 const {front:f,bays}=row,{x,width:w}=bays[j],z=-f.inset
 const entry=f.style==='hotel'&&j===1,food=f.style==='eastWing'&&j===3
 const id=entry?13:food?15:[11,12,11,14,11,13][(j+Number(f.code[2]))%6]
 const m=entry?2:3
 // The display glazing sits just inside the mullions. Keep a deeper reveal
 // for the entrance while retaining the views along the two wings.
 const glass=entry?z-setback+.076:z+.025
 p.box(x,1.609,glass-.044,w-.065,2.925,.069,iron)
 panel(p,id,x,1.62,glass,w-.172,2.878,0xffffff,0,0,true)
 for(let i=0;i<=m;i++){
  const u=x+(i/m-.5)*(w-.089)
  p.box(u,1.642,z-.091,.093,2.95,.424,iron)
  p.box(u,1.642,z+.129,.033,2.896,.027,bronze)
 }
 p.box(x,3.535,z-.033,w-.026,.971,.596,0x243935)
 if(food)p.sign(x,3.535,z+.27,w-.226,.791,118)
 else if(entry){
  p.box(x,3.531,z+.281,w-.202,.748,.052,0xd1b480)
  p.sign(x,3.503,z+.31,w-.298,.724,117)
 }
 if(!rich)return
 for(const y of [.249,2.691,3.101,3.939])p.box(x,y,z+.116,w-.052,.053,.086,bronze)
 for(const s of [-1,1]){
  p.cyl(x+s*.126,1.413,z+.115,.024,.024,.663,bronze,8)
  if(!entry)continue
  p.box(x+s*w*.417,1.641,z-.011,.217,2.916,.224,0x8e7051)
  for(let k=0;k<3;k++)p.box(x+s*(w*.417+(k-1)*.074),1.661,z+.108,.029,2.875,.039,bronze)
 }
}

export function shopBay(p:Pen,row:ArcadePlan,j:number,shop:Shop|undefined,H:number,rich:boolean,kit?:Kit){
 const {house,front:f,bays}=row,span=house[2]/bays.length,outer=(j+.5-bays.length/2)*span
 const {x,width:w}=bays[j],z=-f.inset,key=house[5]*7+j
 const hotel=!shop
 if(hotel)hotelBay(p,row,j,rich)
 else{
  const {sign,tile,finish}=shop,frame=[0x73432c,0x34483e,0x674031][finish]
  const bw=min(w-.268,finish===1?3.432:3.125),bh=finish===1?.738:.677
  p.box(x,1.58,z-setback+.017,w-.047,2.856,.091,dark)
  shopWindow(p,tile,x,1.536,z-setback+.076,w-.162,2.768)
  p.box(x,3.347,z-.074,w-.018,.951,.534,frame)
  p.box(x,3.333,z+.207,bw+.084,bh+.074,.12,dark)
  p.sign(x,3.333,z+.271,bw,bh,sign)
  for(const s of [-1,1]){
   const u=x+s*(w/2-.069)
   p.box(u,1.566,z-.07,.145,2.842,.564,frame)
   p.box(u,.351,z-.074,.167,.361,.587,0x998575)
   if(rich){
    p.box(x,3.333+s*(bh/2+.012),z+.275,bw+.074,.033,.052,bronze)
    p.box(u,1.664,z+.214,.061,2.303,.026,dark)
    panel(p,10,u-s*.076,1.709,z-.017,.443,2.235,0xf0c8a7,-s*PI/2)
    if(w>3.07&&finish!==1)leaf(p,u-s*.092,z-.088,s,frame)
   }
  }
  if(rich){
   p.box(x,2.911,z-.035,w-.066,.114,.583,dark)
   p.box(x,2.943,z+.281,w-.062,.051,.163,frame)
   const s=key%2?1:-1
   if(w>3.039)counter(p,x+s*(w/2-.813),z+.014,shop)
   if(kit&&(key%3===1||tile==='flower')&&w>3.15)kit.pot(p,x-s*(w/2-.491),.197,z+.015,.739,key%2?'fern':'sansevieria',key)
  }
 }
 if(!rich)return
 threshold(p,x,z,w,hotel)
 const end=x-w/2,dx=outer-span/2-end
 p.box(end+dx/2,H-.186,z/2,.162,.318,hypot(dx,z)-.216,hotel?0xb09971:0x946c4c,0,atan2(dx,-z))
 p.box(outer,H-.133,-.122,span,.218,.353,hotel?iron:wood)
 for(const v of [.46,.774])p.box(x*v+outer*(1-v),H-.083,z*v,span-.04,.126,.101,hotel?0xbcb3a0:0xb39579)
 const lampX=(x+outer)/2
 // Keep the globe out of the sightline between the street and the sign.
 const lampZ=z*.541
 p.cyl(lampX,H-.117,lampZ,.118,.176,.162,hotel?bronze:0x674833,10)
 p.cyl(lampX,H-.211,lampZ,.165,.138,.054,0xffe6ad,10,0,0,lit)
 if(!hotel){
  const drape=({S01:0x99372a,S04:0x285950,N04:0x8e402b} as Record<string,number>)[f.code]??
   (f.code==='N05'&&j===2||f.code==='E05'&&j===1||f.code==='E06'&&j===3?0x35665d:0)
  if(drape)canopy(p,outer,span-.517,3.966,drape)
  const festival=f.code==='S02'||f.code==='N02'||f.code==='N03'&&j===0||f.code==='E05'&&j===3
  if(festival)for(const s of [-1,1])lantern(p,outer+s*(span/2-.473),-.178,H-.085)
  if(shop.sign<32&&!festival&&!drape&&key%3===0){
   const u=outer-span/2+.27,id=shop.sign+(shop.sign<16?48:70)
   p.box(u,3.474,.431,.066,.077,.891,iron)
   p.box(u,2.906,.61,.078,1.087,.422,dark)
   for(const s of [-1,1])p.sign(u+s*.042,2.906,.61,.369,1.039,id,s*PI/2)
  }
 }
 p.lightPool(lampX,z*.5,span*1.174,-z*1.267,.158)
}
