import {Pen,clamp} from '../geometry'
import {balconyLife} from './towerLife'
import {face,windowCount,Home,Apartments,Hotel,Office,Commercial,Civic,Works,type Tower} from './towerPlan'

// All ornaments of the same material in a 64 m tile go into a single
// Pen batch. Window grids and the upper edge of every slab share a datum.
export function roofline(p:Pen,b:Tower,close:boolean){
 const {h,style,seed,inset,existing}=b
 if(h<15.96||b.d<6.5)return
 const cut=b.top<h?inset*1.93:inset
 const w=b.w-2*cut,d=b.d-2*cut
 if(Math.min(w,d)<4.45)return
 const top=h+(existing?.27:0)
 p.at(b.x,b.z,b.a)
 const roofWall=style===Office?.88:style===Hotel?.69:.48
 for(const side of [-1,1]){
  p.box(0,top+roofWall/2,side*(d*.5-.098),w,roofWall,.19,b.frame)
  p.box(side*(w*.5-.098),top+roofWall/2,0,.19,roofWall,d-.34,b.frame)
 }
 const cw=Math.min(w*.41,style===Office?8.2:5.71),cd=Math.min(d*.43,5.27)
 const x=(seed%2?1:-1)*w*.146,z=(seed%3-1)*d*.093
 const ch=Math.min(h*.074,style===Office?3.84:2.11+(seed%5)*.166)
 p.box(x,top+ch*.5,z,cw,ch,cd,b.color)
 p.box(x,top+ch,z,cw+.24,.22,cd+.24,b.frame)
 for(const side of [-1,1])p.box(x,top+ch*.537,z+side*(cd*.5+.016),cw*.74,ch*.53,.058,0x435053)
 if(!close)return
 for(let i=-2;i<=2;i++)p.box(x,top+ch*(.54+i*.091),z+cd*.5+.068,cw*.758,.064,.126,0x8e9591)
 if(w>9.4&&d>6.7){
  const count=Math.min(4,Math.floor(d/2.24)),cx=(x>0?-1:1)*w*.325
  if(style===Home||style===Apartments){
   p.cyl(cx,top+1.076,0,.89,.89,1.93,0x9ca8a9,12)
   for(const y of [.2,.71,1.44,2.04])p.cyl(cx,top+y,0,.929,.929,.072,0xb7bcb9,12)
   p.cyl(cx,top+2.148,0,.22,.89,.195,0xbac3c2,12)
   p.line([cx+.89,top+.38,0],[cx+.89,top+.09,1.8],.055,0x7a847a,6)
  }else{
   for(let k=0;k<count;k++){
    const u=(k-(count-1)/2)*1.866
    p.box(cx,top+.565,u,1.74,1.096,1.51,0xabb2b0)
    p.cyl(cx,top+1.144,u,.556,.556,.065,0x465155,10)
    p.cyl(cx,top+1.187,u,.105,.105,.034,0x949d9e,8)
    p.box(cx,top+.46,u+.767,1.52,.585,.062,0x566062)
   }
  }
  p.box(cx*.72,top+.148,0,.146,.168,d*.78,0x6b7679)
 }
 if(seed%4===0&&h>26)p.cyl(x+.5,top+ch+1.63,z,.018,.069,3.3,0x777c78,6)
}

function balcony(p:Pen,x:number,y:number,w:number,d:number,b:Tower,detail:boolean){
 const frame=b.frame,rail=0x484e4d
 p.box(x,y,d*.5,w,.146,d,frame)
 p.box(x,y+.335,d-.061,w,.554,.109,b.trim)
 p.box(x,y+1.01,d-.045,w,.061,.084,rail)
 for(const s of [-1,1]){
  p.box(x+s*(w*.5-.053),y+.523,d*.5,.094,1.075,d,b.color)
  if(detail)p.box(x+s*w*.236,y+.793,d-.049,.035,.432,.042,rail)
 }
 if(detail)p.box(x,y+.618,d-.045,w,.04,.062,rail)
}

export function elevations(p:Pen,b:Tower,close:boolean){
 const {style,inset,frame,trim,h,step,base}=b
 if(b.plain||b.existing||inset<.19)return
 const office=style===Office,home=style===Home||style===Apartments
 const shaft=b.top-b.shoulder
 for(let side=0;side<4;side++){
  const f=face(b,side,inset),w=f.w
  if(w<2.1)continue
  const n=windowCount(w,style),dx=w/n
  p.at(f.x,f.z,f.a)
  p.box(0,b.shoulder-.095,inset*.36,w+inset*2,.21,inset*1.28,trim)
  p.box(0,b.shoulder+.026,inset*.38,w+inset*2+.02,.092,inset*1.27,frame)
  const count=office?Math.max(2,Math.floor(n/3)):style===Civic?Math.min(8,n):2
  for(let j=0;j<=count;j++){
   const k=Math.round(j*n/count)
   if(!office&&!close&&j!==0&&j!==count)continue
   const u=clamp(k*dx-w/2,-w*.5+.129,w*.5-.129)
   const rib=office?.108:style===Civic?.374:.229
   p.box(u,b.shoulder+shaft*.5,office?.118:.081,rib,shaft,.22,office&&j%2?trim:frame)
  }
  if(b.top<h)p.box(0,b.top-.115,.079,w+.14,.23,.249,frame)
  if(office||style===Hotel||style===Commercial){
   const interval=style===Hotel?5:office?4:2
   for(let floor=interval;floor<b.rows-1;floor+=interval){
    const y=base+floor*step
    if(y>=b.top-.01||y<=b.shoulder+.01)continue
    p.box(0,y+.023,.102,w+.18,.122,.28,frame)
    if(close)p.box(0,y-.117,.078,w+.148,.135,.217,trim)
   }
  }
  if(side%2||n<2||!home)continue
  const usable=Math.min(1.13,inset*.96)
  const columns=n<5?[Math.floor(n/2)]:[1,n-2]
  for(const col of columns){
   const u=(col+.5)*dx-w*.5
   for(let row=0;row<b.rows-1;row++){
    const y=base+row*step
    if(y<b.shoulder-.01||y>=b.top-.06)continue
    if(close){
     balcony(p,u,y+.036,dx*.857,usable,b,row<4)
     balconyLife(p,b,side,col,row,u,y+.036,dx*.857,usable)
    }
    else{
     p.box(u,y+.063,usable*.47,dx*.857,.17,usable,frame)
     p.box(u,y+.416,usable-.068,dx*.834,.598,.118,trim)
    }
   }
  }
 }
}

// Place all rigid entry details against a verified free face. Keep a broad
// clear central opening. Existing street fronts already own their doors.
export function entrance(p:Pen,b:Tower,side:number,depth:number,close:boolean){
 if(b.existing)return
 const f=face(b,side)
 if(f.w<5.1||b.h<6.4)return
 const busy=b.style===Commercial||b.style===Office||b.style===Hotel||b.style===Civic
 const width=Math.min(f.w*.74,busy?7.75:5.08),height=Math.min(3.89,b.base*.855)
 const projection=Math.min(depth-.19,busy?2.49:1.28)
 if(projection<.6)return
 p.at(f.x,f.z,f.a)
 p.box(0,height,projection*.5,width,.183,projection,b.trim)
 p.box(0,height+.108,projection*.48,width+.071,.086,projection+.089,b.frame)
 const opening=Math.min(f.w*.47,b.style===Works?4.2:3.26)
 for(const s of [-1,1]){
  const u=(opening*.5+.16)*s
  p.box(u,height*.492,.108,.239,height,.241,b.trim)
  if(!close)continue
  p.box(u,height*.5,.243,.106,height*.96,.049,b.frame)
  p.box(s*.198,1.21,.094,.053,.71,.072,0xb7a477)
  if(busy&&width>6)p.box(s*(width*.5-.234),height-.432,.45,.083,.79,.084,0x5f6765,.64)
 }
 if(close){
  p.box(0,.057,.185,opening+.63,.105,.45,0x9e9a8f)
  p.box(0,height-.131,projection*.74,width*.68,.048,.123,0xf5dfae)
  if(busy)for(let j=-2;j<=2;j++)p.box(j*width*.17,height-.108,projection*.45,.059,.082,projection*.83,0x485051)
 }
}
