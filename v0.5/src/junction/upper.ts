import * as T from 'three'
import {Pen,PI,cos,sin,min,lit} from '../geometry'
import {cascading} from '../streetscape/gardens'
import type {Elevation} from '../arcadePlan'
import {panel} from './materials'
import {footageForBuilding} from '../../expansion/footage'
import {footageColor} from '../footageFacade'

type Kit=typeof import('../west100/index')
const lime=0xeadabc,cream=0xd9c8ab,sand=0xbba487,iron=0x293b39,walnut=0x523226
const jade=0x274943
const spindle=new T.LatheGeometry([[.083,0],[.053,.091],[.091,.21],[.041,.402],[.045,.456],[.082,.53]].map(([r,y])=>new T.Vector2(r,y)),6)
const lunette=new T.CircleGeometry(1,20,0,PI)
// A solid half-ring gives the window head a real soffit at an oblique angle.
const outline=new T.Shape()
outline.absarc(0,0,1,0,PI,false)
outline.absarc(0,0,.862,PI,0,true)
outline.closePath()
const arch=new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:10})

export const flowers=cascading
function balustrade(p:Pen,x:number,h:number,w:number,rich:boolean){
 p.box(x,h+.122,.036,w,.177,.316,cream)
 p.box(x,h+.804,.043,w,.15,.356,lime)
 p.box(x,h+.711,.04,w,.046,.291,sand)
 if(rich){
  const n=Math.floor((w-.28)/.292)
  for(let j=0;j<n;j++)p.primitive(spindle,x+(w-.25)*((j+.5)/n-.5),h+.193,.043,1,1,1,cream)
 }else p.sign(x,h+.455,.043,w-.24,.555,126)
 for(const s of [-1,1]){
  const u=x+s*(w/2-.081)
  p.box(u,h+.439,.042,.17,.84,.39,cream)
  p.box(u,h+.91,.042,.214,.091,.449,lime)
 }
}

export function windowBay(p:Pen,x:number,y:number,w:number,h:number,tile:number,arched:boolean,rich:boolean){
 const crown=arched?w*.478:0,hh=h-crown,cy=y+hh/2,top=y+hh
 const frame=tile===4?jade:walnut
 p.box(x,cy,.073,w+.185,hh+.11,.119,sand)
 p.box(x,cy,.135,w+.044,hh+.02,.073,0x352c23)
 panel(p,tile,x,cy,.176,w,hh,0xffffff,0,0,true)
 for(const s of [-1,1]){
  p.box(x+s*(w*.5+.058),cy,.14,.096,hh+.04,.173,cream)
  if(rich)p.box(x+s*(w*.5+.012),cy,.178,.038,hh,.069,frame)
 }
 if(arched){
  const r=w*.5+.104
  p.primitive(lunette,x,top,.133,r,crown+.107,1,0x353d37)
  p.primitive(arch,x,top,.103,r,crown+.107,.129,lime)
  p.box(x,top,.19,w+.278,.082,.162,cream)
  p.box(x,top+crown+.062,.217,.135,.183,.128,lime)
  for(let i=1;i<6;i++){
   const a=i*PI/6
   p.line([x,top,.169],[x+.5*w*cos(a),top+crown*sin(a),.169],.018,0xb2996e,5)
  }
  p.cyl(x,top+.011,.189,.098,.098,.074,sand,12,PI/2)
 }else{
  p.box(x,top+.058,.15,w+.296,.137,.293,lime)
  if(rich)p.box(x,top+.16,.098,w+.398,.072,.341,cream)
 }
 p.box(x,y-.067,.166,w+.34,.133,.393,lime)
 if(!rich)return
 p.box(x,cy,.191,.031,hh,.035,frame)
 for(const s of [-1,1])p.box(x+s*w*.372,y-.167,.128,.11,.107,.197,sand)
}

function shutter(p:Pen,hinge:number,y:number,w:number,h:number,side:number,angle:number){
 const x=hinge+side*w*.5*cos(angle),z=.207+w*.5*sin(angle),a=-side*angle
 p.box(x,y,z,w,h,.071,jade,0,a)
 for(const s of [-1,1]){
  panel(p,7,x+s*sin(a)*.038,y,z+s*cos(a)*.038,w-.013,h-.034,0xe8f4ee,a+(s<0?PI:0))
 }
 for(const dy of [-.4,.4])p.cyl(hinge,y+h*dy,.24,.026,.026,.144,iron,6)
}
function balcony(p:Pen,x:number,w:number,seed:number,rich:boolean,kit?:Kit){
 const base=5.027,z=.785
 p.box(x,base,.413,w,.144,.822,cream)
 p.box(x,base-.1,.421,w+.083,.062,.846,sand)
 for(const t of [0,.143,.713,.824])p.box(x,base+t+.067,z,w,.037,t>.8?.081:.034,iron)
 for(const s of [-1,1]){
  const u=x+s*(w/2-.029)
  p.box(u,base+.481,.438,.04,.039,.706,iron)
  for(const h of [.198,.884])p.box(u,base+h,.441,.046,.041,.713,iron)
  p.line([x+s*w*.36,4.67,.194],[x+s*w*.36,4.957,.677],.039,iron)
  for(let i=0;i<4;i++)p.box(u,base+.48,z-i*.183,.032,.825,.032,iron)
 }
 const n=Math.floor(w/.146)
 for(let k=0;k<=n;k++){
  const u=x+(k/n-.5)*(w-.047)
  p.box(u,base+.482,z,.022,.82,.025,iron)
  if(rich&&k%2===1)p.box(u,base+.508,z,.099,.099,.029,0x916a41,0,0,PI/4)
 }
 if(!rich)return
 const u=x+(seed%2?1:-1)*w*.307
 p.box(u,base+.664,.652,.773,.223,.231,0x935034)
 flowers(p,u,base+.926,z,.59,seed)
 if(kit)kit.pot(p,2*x-u,base+.07,.493,.733,'fern',seed+1)
}

function pediment(p:Pen,x:number,y:number,w:number,rise:number){
 const profile=new T.Shape()
 profile.moveTo(-.5,0);profile.lineTo(-.5,.24)
 profile.bezierCurveTo(-.25,.22,-.28,.72,-.14,.774)
 profile.bezierCurveTo(-.075,.81,-.05,.96,0,1)
 profile.bezierCurveTo(.05,.96,.075,.81,.14,.774)
 profile.bezierCurveTo(.28,.72,.25,.22,.5,.24)
 profile.lineTo(.5,0);profile.closePath()
 const g=new T.ExtrudeGeometry(profile,{depth:.322,curveSegments:9,bevelEnabled:false})
 p.primitive(g,x,y,-.128,w,rise,1,cream)
 g.dispose()
 const pts=profile.getPoints(9)
 for(let i=2;i<pts.length-2;i++){
  const a=pts[i-1],b=pts[i]
  p.line([x+a.x*w,y+a.y*rise,.178],[x+b.x*w,y+b.y*rise,.178],.086,lime,8)
  p.line([x+a.x*w,y+a.y*rise-.146,.195],[x+b.x*w,y+b.y*rise-.146,.195],.032,sand)
 }
 const size=rise*.563
 p.box(x,y+rise*.392,.215,size+.086,size+.086,.072,lime)
 panel(p,3,x,y+rise*.392,.255,size,size)
 for(const s of [-1,1]){
  p.cyl(x+s*w*.227,y+rise*.265,.209,.177,.177,.079,sand,16,PI/2)
  p.cyl(x+s*w*.227,y+rise*.265,.253,.114,.114,.025,lime,16,PI/2)
 }
}

export function junctionBay(p:Pen,f:Elevation,x:number,j:number,w:number,rich:boolean,kit?:Kit){
 const {code,style,h}=f,key=Number(code.slice(1))*11+j+(code.startsWith('N')?53:0)
 const east=style==='eastArc',tea=style==='tea',sugar=style==='sugar',terrace=style==='terrace'
 const fan=style==='fan',wide=style==='wide',large=fan||wide||tea
 const shot=footageForBuilding('front:'+code)
 const verified=shot&&['S02','S03','N03'].includes(code)?shot:undefined
 const deck=wide||tea||terrace||east&&j%3===1
 const plain=sugar||east&&code!=='E06'||terrace&&j===1
 const trim=verified?footageColor(verified,'trim',cream):sugar?0xc6b8a2:tea?0xd8b998:cream
 // Run the courses across an entire bay, including the strip above the arch.
 const top=h-.276,base=4.88
 if(plain){
  p.box(x,(base+top)/2,.015,w-.029,top-base,.048,sugar?0xb7ae9c:0xdbbf99)
 }else{
  const n=Math.round(w/2.18)
  for(let i=0;i<n;i++)for(let k=0;k<2;k++){
   panel(p,0,x+w*((i+.5)/n-.5),base+(top-base)*(k+.5)/2,.019,w/n,(top-base)/2,
    verified?footageColor(verified,'wall',0xb07961):[0xc69f89,0xd4ada0,0xcdaa94,0xe5b59c][key%4])
  }
 }
 p.box(x,4.342,.069,w,1.04,.257,trim)
 p.box(x,4.342,.193,w-.456,.758,.077,sand)
 p.box(x,4.342,.237,w-.554,.668,.043,0xd8bc95)
 if(!sugar&&!tea){
  const size=.582
  panel(p,terrace||key%4===0?8:3,x,4.344,.263,size,size)
  for(const s of [-1,1]){
   const dx=(w-.685)/4+.164
   p.box(x+s*dx,4.34,.264,w/2-.858,.068,.033,0xaf8663)
   if(rich){
    p.box(x+s*dx,4.34,.286,w/2-1.083,.029,.032,lime)
    p.box(x+s*(w*.5-.515),4.34,.289,.146,.146,.085,sand,0,0,PI/4)
   }
  }
 }
 for(const [y,t,d,c] of [[3.874,.158,.443,cream],[3.979,.063,.372,sand],[4.796,.095,.34,sand],[4.891,.13,.453,lime],
  [h-.308,.131,.326,sand],[h-.172,.146,.455,trim],[h-.041,.116,.563,lime]]){
  p.box(x,y,.073,w,t,d,c)
 }
 p.box(x,h-.241,.282,w-.203,.024,.035,0xffcf88,0,0,0,lit)
 for(const s of [-1,1]){
  const u=x+s*(w/2-.102)
  p.box(u,(h+3.927)/2,.098,.202,h-4.031,.27,trim)
  p.box(u,h-.465,.155,.29,.176,.318,lime)
  p.box(u,5.036,.156,.292,.136,.332,cream)
  if(rich){
   p.box(u,(h+4.52)/2,.237,.061,h-5.924,.041,sand)
   p.box(u,4.341,.241,.14,.52,.07,lime)
  }
 }
 if(fan)pediment(p,x,h+.022,w+.004,1.472)
 else if(east&&code==='E05'&&j===3)pediment(p,x,h+.022,w,1.81)
 else if(terrace||sugar){
  p.box(x,h+.304,.013,w,.552,.261,trim)
  p.box(x,h+.624,.011,w,.111,.361,lime)
  p.box(x,h+.318,.155,w-.431,.312,.042,sand)
  p.box(x,h+.318,.193,w-.523,.225,.049,cream)
 }else balustrade(p,x,h,w,rich)

 if(verified&&fan){
  // CCTV-1, 03:49. A single pale four-light opening, shallow arch and
  // projecting sill below the original curvilinear gable.
  const panes=Number(verified.params.panes.value),width=w*.493,mid=6.46,ht=1.946
  p.box(x,mid,.092,width+.232,ht+.184,.162,trim)
  p.box(x,mid,.182,width+.043,ht+.045,.071,0x514a42)
  for(let i=0;i<panes;i++){
   const u=x+width*((i+.5)/panes-.5)
   p.box(u,mid,.229,width/panes-.041,ht-.058,.046,[0x8f9491,0xa1a299,0x8c908a,0x6a7575][i%4])
  }
  for(let i=0;i<=panes;i++)p.box(x+width*(i/panes-.5),mid,.26,i&&i<panes?.052:.084,ht+.049,.095,0xe8e5dc)
  p.box(x,mid-ht/2-.057,.187,width+.358,.143,.375,cream)
  p.box(x,mid+ht/2+.018,.195,width+.329,.095,.287,0xe4dfd6)
  p.primitive(lunette,x,mid+ht/2+.039,.078,width*.574,.482,1,0x987e6c)
  p.primitive(arch,x,mid+ht/2+.038,.149,width*.614,.526,.127,trim)
  for(let k=-2;k<=2;k++)p.cyl(x+k*.267,mid+ht/2+.231,.102,.106,.114,.092,trim,8,PI/2)
  return
 }
 // N03 has three windows over one visible tea fascia. The adjacent bay
 // remains its independent shop and keeps its original upper treatment.
 const count=verified&&verified.params.windowColumns&&(code!=='N03'||j===0)?Number(verified.params.windowColumns.value):large||sugar||east&&j%3===2?3:2,span=(w-.681)/count
 const ww=min(span-.311,terrace?1.42:large?1.093:1.205)
 const arched=!!verified&&wide||!!shot&&code==='E06'&&j<2||!sugar&&!terrace&&!wide&&!tea&&(!east||j%3!==1)
 const y=deck?5.177:5.227,hh=min(2.557,h-y-.769)
 for(let k=0;k<count;k++){
  const u=x+(k-(count-1)/2)*span
  let tile=sugar?4:terrace?(j%2?6:4):east?[4,6,4,5][(j+Number(code[2]))%4]:key%2?4:6
  if(fan||tea||wide||tile===5)tile=k===1?5:6
  windowBay(p,u,y,ww,hh-(k%2===0&&fan?.194:0),tile,arched,rich)
  if(!rich)continue
  if(count===2&&span>1.55&&(!east||j%3===1)){
   const side=k===0?-1:1
   shutter(p,u+side*(ww/2+.104),y+(hh-(arched?ww*.478:0))*.5,.504,hh-(arched?ww*.478:0),side,1.04+.12*((key+k)%4))
  }
  if((sugar||terrace||tea||east&&!arched)&&(key+k)%4===1){
   const drop=.521+.177*((key+k)%3)
   panel(p,9,u,y+hh-drop*.5,.263,ww,drop)
   p.box(u,y+hh-drop,.276,ww+.072,.068,.065,0x966638)
  }
 }
 if(deck)balcony(p,x,w-.512,key*79,rich,kit)
 else if(rich&&(code==='S01'||code==='N02'||code==='N04'||east&&j%3===2)){
  const u=x+(key%2?-1:1)*span*.5
  p.box(u,5.168,.394,ww*.826,.201,.24,0x84442b)
  p.box(u,5.256,.393,ww*.852,.061,.276,0xb6673e)
  flowers(p,u,5.436,.474,.39,key*17)
 }
 if(rich){
  const n=Math.floor((w-.463)/.226)
  for(let k=0;k<n;k++)p.box(x+(w-.443)*((k+.5)/n-.5),h-.342,.193,.114,.133,.155,trim)
  if(!deck&&!fan&&!sugar&&h>8.55){
   p.box(x,h-.69,.061,w-.811,.271,.091,cream)
   p.box(x,h-.69,.125,w-1.02,.137,.061,sand)
  }
 }
}

// The sloping wings sit behind the parapets. One wing spans the whole
// south chamfer, whose four frontages share a single flat roof terrace.
export function rearRoof(p:Pen,code:string,h:number,w:number,d:number,rich:boolean,kit?:Kit){
 const corner=code==='S02',long=code==='N05'||code==='S00'||code==='E05'
 if(!corner&&!long&&code!=='N03')return
 const x=code==='S00'?-1.47:0,z=-d*.622
 const a=corner?3.412:min(w*.373,6.752),b=corner?1.928:2.343,run=min(b,a*.59)
 const y=h+.419,rise=b*.405
 p.box(x,h+.212,z,a*2-.182,.397,b*2-.135,0xd0bba0)
 const vertices:number[]=[],colors=[0xb75634,0xc06642,0xad4e32,0xbf6039]
 // Wind each face counter-clockwise from above.
 for(const s of [-1,1]){
  vertices.push(-s*a,0,s*b, s*a,0,s*b, s*(a-run),rise,0,
    -s*a,0,s*b, s*(a-run),rise,0, -s*(a-run),rise,0,
    s*a,0,s*b, s*a,0,-s*b, s*(a-run),rise,0)
  for(const k of [-1,1])p.line([x+s*a,y,z+k*b],[x+s*(a-run),y+rise,z],.078,0x98422b,7)
  if(!rich)continue
  const count=Math.round(2*a/.172)
  for(let i=1;i<count;i++){
   const u=a*(2*i/count-1),t=min(1,(a-Math.abs(u))/run)
   p.line([x+u,y+.024,z+s*b],[x+u,y+.024+t*rise,z+s*b*(1-t)],.048,colors[i%4],4)
  }
  for(let i=1;i<11;i++){
   const t=i/11
   p.line([x-a+run*t,y+rise*t+.015,z+s*b*(1-t)],[x+a-run*t,y+rise*t+.015,z+s*b*(1-t)],.016,0x9a452c,4)
   p.line([x+s*(a-run*t),y+rise*t+.017,z-b*(1-t)],[x+s*(a-run*t),y+rise*t+.017,z+b*(1-t)],.022,0x96452d,4)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.computeVertexNormals()
 p.primitive(g,x,y,z,1,1,1,0xc46541)
 g.dispose()
 p.box(x,y+rise+.035,z,2*(a-run)+.209,.137,.209,0x9b4025)
 p.box(x,y+rise+.132,z,2*(a-run)+.291,.075,.151,0xe1845c)
 if(!rich)return
 for(const s of [-1,1])p.box(x+s*(a-.16),y-.112,z,.107,.154,b*2-.09,0x975236)
 if(kit){
  const u=long?x+a-.575:x-a+.801
  kit.pot(p,u,h+.083,-1.447,.971,'fern',462)
  kit.pot(p,u+.587,h+.083,-1.839,.714,'sansevieria',75)
 }
}
