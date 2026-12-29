import * as T from 'three'
import {Pen,lit} from '../geometry'
import {terrainY} from '../terrain/height'
import {face,offset,tower,windowCount,Home,Apartments,type Tower} from './towerPlan'
import {balconyLife} from './towerLife'

// Only these unsurveyed boxes address the test segment. Match by coordinates
// and both dimensions so a later survey or an overlapping landmark wins.
// Family 1: paired loggias, 2: continuous galleries, 3: red masonry walk-ups,
// 4: slender bays. Unit numbers are visual wayfinding for the game.
const fronts=[
 [-1115.9,-2410.5,19.5,14.4,1,1],[-1126.2,-2378.1,19.8,14.4,2,2],
 [-1138.7,-2346.4,20.4,14.8,3,3],[-1149.7,-2314.2,12.5,11.4,4,4],
 [-1167,-2283.3,24.4,18.3,1,5],[-1172.6,-2249.4,15.6,9.8,3,6],
 [-1100.7,-2443,12.2,10.8,3,7],[-1104.6,-2473.8,19.3,17.3,3,8]
]
const schemes=[
 [0xe5d6bd,0x9a5039,0xfff0d4,0x8e8477],
 [0x95a4a0,0x384e55,0xf4f0e4,0x7e8888],
 [0xb36449,0x794535,0xf1dec0,0x9f7b65],
 [0xe0cdac,0x675646,0xfbf1da,0x948e7f]
]
export function fitFrontage(b:Tower){
 if(b.x< -1180||b.x> -1095||b.z< -2480||b.z> -2240||b.existing||b.outline)return false
 const row=fronts.find(([x,z,w,d])=>Math.hypot(x-b.x,z-b.z,w-b.w,d-b.d)<.025)
 if(!row)return false
 const [,,,,family,unit]=row
 const plan=tower(b.x,b.z,b.w,b.d,b.a,b.h,'',b.rows,false,family===3?Home:Apartments)
 const [color,trim,frame,roof]=schemes[family-1]
 const inset=[1.22,1.05,0,.68][family-1]
 const entry=face(plan,2),datum=terrainY(entry.x,entry.z)
 let foot=datum
 for(const side of [0,2])for(let k=-2;k<=2;k++){
  const q=offset(face(plan,side),k*plan.w/4,0)
  foot=Math.min(foot,terrainY(q.x,q.z))
 }
 Object.assign(b,plan,{color,trim,frame,roof,inset,top:b.h,frontage:{family,unit,datum,foot:foot-.38}})
 return true
}

let signage:{mat:T.MeshLambertMaterial,tiles:T.PlaneGeometry[]}|undefined
export function plaque(p:Pen,id:number,x:number,y:number,z:number,w:number,h:number){
 if(!signage){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=1024
  const ctx=canvas.getContext('2d')!,tiles:T.PlaneGeometry[]=[]
  const captions=['01 幢','02 幢','03 幢','04 幢','05 幢','06 幢','07 幢','08 幢',
   '新华路','非机动车停放','便民快递柜','社区公告栏','慢行　礼让','小区入口','垃圾分类','邻里花园']
  for(const [i,label] of captions.entries()){
   const u=i%2,v=Math.floor(i/2)
   ctx.save();ctx.translate(512*u,128*v)
   ctx.fillStyle=i===8?'#235b83':i===10?'#b2512a':i<8?'#254b49':'#31514c'
   ctx.fillRect(0,0,512,128)
   ctx.lineWidth=3;ctx.strokeStyle='#d9ca9a';ctx.strokeRect(7,7,498,114)
   ctx.fillStyle='#fcf4d5';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='bold '+(i<8?87:69)+'px "Microsoft YaHei",sans-serif'
   ctx.fillText(label,256,66,460);ctx.restore()
   const g=new T.PlaneGeometry(),uv=g.attributes.uv
   for(let j=0;j<4;j++)uv.setXY(j,(u+.006+.988*uv.getX(j))/2,1-(v+.01+.98*(1-uv.getY(j)))/8)
   tiles.push(g)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x686356})
  signage={mat,tiles}
 }
 p.primitive(signage.tiles[id],x,y,z,w,h,1,0xffffff,0,0,0,signage.mat)
}

const iron=0x364141,bronze=0x906f46
function entrance(p:Pen,b:Tower,close:boolean){
 const {datum,unit,family}=b.frontage!,f=face(b,2)
 const g=family===3,modern=family===2,w=g?4.05:modern?6.18:5.47,h=Math.min(b.base-.29,3.47)
 p.at(f.x,f.z,f.a,datum)
 // A stone plinth, recessed threshold and timber door. The entrance
 // sits on the original wall, with no columns set in the public path.
 p.box(0,.16,.026,f.w,.34,.083,0x645d51)
 p.box(0,h*.46,.07,w-.36,h*.92,.17,0x41392e)
 for(const s of [-1,1]){
  const x=s*(w/2-.23)
  p.box(x,h*.5-.16,.23,.51,h+.4,.52,g?b.frame:modern?0x425657:0x807568)
  p.box(x,.27,.256,.576,.68,.592,0x625850)
  p.box(s*.685,h*.41,.177,1.32,h*.82,.134,modern?0x374747:0x78533a)
  p.box(s*.68,h*.52,.251,1.094,h*(modern?.534:.46),.031,modern?0x526566:0x334548)
  p.box(s*.68,h*.53,.275,.043,h*.512,.053,bronze)
  p.box(s*.124,1.21,.288,.042,.58,.09,0xe3bf83)
  p.box(x,2.27,.526,.18,.64,.104,iron)
  p.box(x,2.28,.582,.124,.476,.018,0xffe1a8,0,0,0,lit)
  if(close&&!g)for(let k=0;k<5;k++)p.box(s*(1.49+k*.13),h*.44,.214,.055,h*.88,.108,modern?0x899589:0x9d7850)
 }
 if(g){
  p.box(0,h,.421,w+.86,.151,1.03,b.trim,.19)
  if(close)for(let i=-11;i<=11;i++)p.cyl(i*.206,h+.073,.435,.064,.064,1.04,i%3?0xa45135:0xb06242,6,Math.PI/2+.19)
 }else if(modern){
  p.box(.57,h,.967,w+2.21,.31,2.1,b.frame)
  p.box(.57,h-.134,2.022,w+2.23,.114,.108,b.trim)
  p.box(.57,h-.16,1.77,w+1.79,.045,.063,0xffe7bb,0,0,0,lit)
  for(let k=0;k<6;k++)p.box(3.21+k*.207,h*.45,.266,.114,h*1.15,.363,0x5d6766)
 }else{
  p.box(0,h+.028,.88,w+.76,.28,1.97,iron)
  p.box(0,h+.17,.88,w+.83,.072,2.07,b.frame)
  p.box(0,h-.08,1.87,w+.73,.084,.055,bronze)
  p.box(0,h-.124,1.31,w-.29,.053,.07,0xffdda2,0,0,0,lit)
 }
 plaque(p,unit-1,0,h-.373,.272,1.23,.324)
 if(close){
  p.box(-1.79,1.39,.29,.215,.34,.083,iron)
  p.box(-1.79,1.44,.344,.15,.12,.025,0x9dcbc7)
  if(!g&&!modern)for(let i=-3;i<=3;i++)p.box(i*.69,h-.13,.95,.073,.09,1.523,0x9d7959)
 }
}

export function frontageDetails(p:Pen,b:Tower,close:boolean){
 const {family,datum,unit}=b.frontage!,{h,base,step,inset,trim,frame}=b
 const ribbon=family===2,brick=family===3
 entrance(p,b,close)
 for(let side=0;side<4;side++){
  const f=face(b,side,inset),n=windowCount(f.w,b.style),dx=f.w/n,w=f.w
  p.at(f.x,f.z,f.a,datum)
  if(brick){
   // Keep the legacy pitched roof visible. Stagger belt courses and
   // light lintels on the street elevations of the walk-ups.
   p.box(0,base,.118,w+.14,.173,.27,frame)
   p.box(0,h-.167,.108,w+.19,.215,.24,frame)
   for(const s of [-1,1])p.box(s*(w*.5-.16),h*.5,.058,.322,h,.146,frame)
   for(let i=0;i<n;i++)for(let j=0;j<b.rows-1;j++){
    const x=(i+.5)*dx-w*.5,y=base+j*step
    p.box(x,y+step*.835,.144,dx*.69,.123,.37,frame)
    p.box(x,y+step*.228,.081,dx*.6,.102,.184,frame)
    if(close&&side===2&&i%3===unit%3){
     p.box(x,y+.65,.25,dx*.57,.245,.384,0x956147)
     for(let k=-2;k<=2;k++)p.ball(x+k*.275,y+.87,.27,.24,.19,.21,k%2?0x6b8439:0x496b38)
    }
   }
   continue
  }
  const height=h-base
  p.box(0,base-.077,inset*.49,w+2*inset,.254,inset+.1,frame)
  p.box(0,h-.024,inset*.43,w+2*inset+.19,.314,inset+.41,frame)
  p.box(0,h+.308,.045,w+.13,.57,.182,b.color)
  if(side%2){
   const x=(side===1?-1:1)*w*.313
   p.box(x,base+height*.5,.132,dx*.85,height,.351,trim)
   p.box(x,base+height*.5,.334,dx*.61,height,.06,iron)
   for(let i=1;i<b.rows;i++){
    const y=base+(i-1)*step
    p.box(x,y+.21,.37,dx*.73,.274,.257,frame)
    if(close)for(let k=0;k<4;k++)p.box(x,y+.71+k*.43,.412,dx*.625,.065,.145,0x99948b)
    if(ribbon)p.box(0,y,.185,w,.16,.464,frame)
   }
   for(const sign of [-1,1])p.box(sign*(w*.5-.09),base+height*.5,.118,.23,height,.32,frame)
   continue
  }
  const projection=inset+.185
  const paired=family===1
  for(let j=0;j<n;j++){
   const x=(j+.5)*dx-w*.5
   const porch=paired?j===0||j===n-1:ribbon?j<n-1:j===1
   if(!porch){
    if(paired&&j===Math.floor(n/2)){
     p.box(x,base+height*.5,.072,dx*.99,height,.22,trim)
     p.box(x,base+height*.5,.213,dx*.49,height,.13,0x36454b)
     for(let k=-1;k<=1;k++)p.box(x+k*dx*.155,base+height*.5,.31,.092,height,.16,0xb8875e)
    }
    for(let i=1;i<b.rows;i++){
     const y=base+(i-1)*step
     p.box(x,y+step*.166,.24,dx*.813,.127,.531,paired?frame:trim)
     if(paired&&j===Math.floor(n/2))p.box(x,y+.09,.248,dx*.94,.358,.294,trim)
    }
    continue
   }
   if(!ribbon)for(const s of [-1,1])p.box(x+s*(dx*.5-.107),base+height*.5,projection*.47,.21,height,projection,paired?trim:frame)
   for(let i=1;i<b.rows;i++){
    const y=base+(i-1)*step
    if(!ribbon||j===0){
     const u=ribbon?-dx*.5:x,l=ribbon?w-dx:dx+.135
     p.box(u,y+.022,projection*.48,l,.18,projection+.114,frame)
     p.box(u,y+.297,projection-.05,l-.045,ribbon?.374:.256,.163,ribbon?frame:trim)
     p.box(u,y+1.105,projection-.048,l,.064,.083,iron)
     p.box(u,y+.54,projection-.051,l,.044,.057,iron)
    }
    const count=close?5:2
    for(let k=0;k<count;k++)p.box(x+dx*((k+.5)/count-.5),y+.79,projection-.05,.037,.627,.045,iron)
    if(ribbon)p.box(x+dx*.5,y+.52,projection*.5,.069,1.09,projection-.035,0x586669)
    if(close)balconyLife(p,b,side,j,i,x,y+.073,dx*.86,projection-.12)
   }
  }
  if(ribbon)for(let j=0;j<=n;j+=n-1)p.box(j*dx-w*.5,base+height*.5,.53,.212,height,1.17,frame)
  if(family===4)for(const s of [-1,1])p.box(s*w*.355,base+height*.5,.293,.312,height,.786,trim)
 }
 if(brick)return
 p.at(b.x,b.z,b.a,datum)
 const tx=ribbon?-3:1.67,tz=ribbon?1.5:-1.45
 p.box(tx,h+1.24,tz,5.51,2.53,4.33,b.color)
 p.box(tx,h+2.56,tz,5.92,.253,4.74,frame)
 for(const s of [-1,1])p.box(tx,h+1.42,tz+2.18*s,3.83,.792,.143,iron)
 if(family===1){
  for(const s of [-1,1])for(const t of [-1,1])p.box(s*(b.w/2-2.15),h+.98,t*(b.d/2-1.95),.42,2,.41,trim)
  for(const s of [-1,1])p.box(0,h+2.054,s*(b.d/2-1.95),b.w-3.44,.28,.61,frame)
  for(let i=-5;i<=5;i++)p.box(i*(b.w-4.11)/10,h+2.24,0,.192,.239,b.d-3.33,frame)
 }else if(ribbon){
  for(let k=-2;k<3;k++){
   p.box(4.31,h+.47,k*1.65,2.15,.95,1.49,0xb9bdb5)
   p.cyl(4.31,h+.99,k*1.65,.55,.55,.093,iron,10)
  }
 }
}
