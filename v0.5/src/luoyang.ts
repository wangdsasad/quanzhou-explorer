import * as T from 'three'
import {Pen, random, type Pair, type V} from './geometry'
import {bough} from './foliage'

/*
 * 洛阳桥 · 万安桥   局部米制，+Z 往桥南街，+X 往泉州湾，基准在两端中点。
 * 轴线及中洲轮廓按 © OpenStreetMap contributors (ODbL) ways 325153361,
 * 325181482, 538349866, 1217924378；北岸昭惠庙参考 1217924382 和
 * node 8570819317。变换到城市坐标 (9050.41,-4319.32)，Y 轴旋转 -0.56266。
 * 泉州市政府《洛阳桥》记载：约 731 × 4.5 m，北 40 孔、南 7 孔，
 * 45 墩西向分水尖，南段其中三墩东西双尖。纵向石梁、亭塔据公开记载重绘。
 * https://www.quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699966.htm
 * 高程、坡度、逐孔跨度、草木和附属物细节均为漫游近似，未做测绘复原。
 */
type Detail = 0|1|2
const {abs,PI,cos,sin,atan2,hypot,max,min} = Math
const END=365.77, H=2.6, A=98.41, B=197.15, C=B+76.35
const axis:Pair[]=[[0,-END],[-8.53,-222.41],[-8.98,-214.31],[-12.98,-133.83],[-16.03,A],[-15.29,145.2],[-8.97,159.89],[-5.87,B],[0,END]]
const island:Pair[]=[[-73,102],[-58,97],[-54,113],[-42,118],[-36,117],[-29,116],[-24,116],[-22,117],[-22,A],[-16,A],[-12,A],[-11,144],[-9,148],[-6,149],[-2,155],[-3,169],[-3,182],[-1,B],[-6,B],[-11,B],[-12,181],[-23,180],[-30,173],[-36,162],[-52,160],[-58,145],[-62,143],[-65,139],[-64,135],[-59,135],[-56,134],[-57,129],[-66,122]]
const pavilions:Pair[]=[[-23.6,125.7],[-19.6,163]]
const banyans:V[]=[[-26.6,134.6,1.15],[-29.6,146.7,.9],[-44.8,133.8,.78],[-20.6,173.8,.72],[-59.7,112.7,.76],[-49.8,148.5,.66],[-54.1,127.8,.68],[-64,105,.56]]
const steles:Pair[]=[[-20.5,105],[-20.6,109],[-20.4,113.2],[-20.3,117.4],[-19.2,136],[-19.1,139.7],[-19,143.2],[-16.25,153],[-10.9,177],[-10.2,182.4]]
const boulders:V[]=[[-28.4,120.1,1.3],[-31.84,122.55,1.02],[-12.71,163.4,1.04],[-33.2,131.3,1.58]]
const templeYaw=.434, templeX=23.2,templeZ=-505.15
const pathX=(z:number)=>{
 for(let i=1;i<axis.length;i++){
  const [a,b]=axis[i-1],[c,d]=axis[i]
  if(z<=d) return a+(c-a)*(z-b)/(d-b)
 }
 return 0
}
const deck=(z:number)=>H*min(1,max(0,(END-abs(z))/22))
function inIsle(x:number,z:number){
 let inside=false
 for(let i=0,j=island.length-1;i<island.length;j=i++){
  const [u,v]=island[i],[m,n]=island[j]
  if((v>z)!==(n>z) && x < u+(m-u)*(z-v)/(n-v))inside=!inside
 }
 return inside
}
/** Local floor under a walker's feet. Null denotes deep water or a solid obstacle. */
export function luoyangSurface(x:number,z:number):number|null {
 if(abs(z)>END){
  const u=(x-templeX)*cos(templeYaw)-(z-templeZ)*sin(templeYaw)
  const v=(x-templeX)*sin(templeYaw)+(z-templeZ)*cos(templeYaw)
  if(abs(u)<8.8&&abs(v)<10.7){
   if(v<-.9||abs(u)>6.25||v>6.8&&abs(u)>1.35)return null
   return .18
  }
  return 0
 }
 if(z>=97 && z<=B && inIsle(x,z)){
  // The downstream edge of the island is lined with stone railing.
  if(z>A+.3&&z<B-.3 && !inIsle(x+.59,z))return null
  for(const [u,v,s] of banyans)if(hypot(x-u,z-v)<s*1.4+.35)return null
  for(const [u,v,s] of boulders)if(hypot(x-u,z-v)<s*1.2+.18)return null
  for(const [u,v] of steles)if(abs(x-u)<.91&&abs(z-v)<1.15)return null
  if(abs(x+37.6)<5.55&&abs(z-151.25)<7.05)return null
  if(abs(x+19.8)<1.3&&abs(z-100.6)<1.3 || abs(x+9.4)<1.4&&abs(z-194)<1.4)return null
  for(const [u,v] of pavilions){
   const dx=abs(x-u),dz=abs(z-v)
   if(dx<2.51&&abs(dz-2.08)<.47 || u===pavilions[1][0]&&dx<.74&&dz<1.33)return null
   if(max(dx,dz)<2.86)return H+.15
  }
  return H
 }
 const d=abs(x-pathX(z))
 return d<=(z>C?2.89:1.74)?deck(z):null
}

// Counter-clockwise top faces in XZ, extruded up the Y axis.
function slab(points:Pair[]){
 const outline=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
 return new T.ExtrudeGeometry(outline,{depth:1,bevelEnabled:false,curveSegments:1}).rotateX(-PI/2)
}
const cutwaters=[false,true].map(double=>slab([[-5.75,0],[-2.7,-1.3],[2.7,-1.3],...double?[[5.4,0] as Pair]:[],[2.7,1.3],[-2.7,1.3]]))
const islandSlab=slab(island)
const stone=[0xbdb4a6,0xb4ac9f,0xc2baac,0xb4aca1,0xbeb8ad,0xa9a599,0xbcb5aa]
const granite=0xa49f94, darkStone=0x88877e, lightStone=0xc9c4b8
const walls=0xbd6945, vermilion=0x9b3925, tile=0x5a625e, tileRim=0x818179
const plane=new T.PlaneGeometry()
// Share one transparent texture and one draw call among all seven inscriptions.
const texts:Record<string,Pair>={
 '洛陽橋鎮風塔':[0,0], '己亥歲造':[1,0], '西川甘雨':[2,0],
 '天下第一橋':[3,0], '中亭':[3,1], '昭惠廟':[3,2], '萬古安瀾':[3,3]
}
const lettering=new Map<string,T.PlaneGeometry>()
let atlas:T.MeshLambertMaterial|undefined
function inscription(p:Pen,word:string,x:number,y:number,z:number,w:number,h:number,yaw:number,col='#8b2b1a'){
 if(typeof document==='undefined')return
 if(!atlas){
  const c=document.createElement('canvas')
  c.width=8*112;c.height=6*112
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  atlas=new T.MeshLambertMaterial({map,alphaTest:.29})
 }
 let patch=lettering.get(word)
 if(!patch){
  const ctx=(atlas.map!.image as HTMLCanvasElement).getContext('2d')
  if(!ctx)return
  const vertical=h>w,[u,v]=texts[word],n=word.length
  ctx.font='bold 94px "STKaiti","KaiTi","SimSun",serif'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=col
  Array.from(word).forEach((letter,k)=>ctx.fillText(letter,56+112*(u+(vertical?0:k)),58+112*(v+(vertical?k:0))))
  atlas.map!.needsUpdate=true
  patch=new T.PlaneGeometry()
  const uv=patch.getAttribute('uv')
  for(let i=0;i<uv.count;i++)uv.setXY(i,(u+uv.getX(i)*(vertical?1:n))/8,1-(v+(1-uv.getY(i))*(vertical?n:1))/6)
  lettering.set(word,patch)
 }
 p.primitive(patch,x,y,z,w,h,1,0xffffff,0,yaw,0,atlas)
}
function stoneBridge(p:Pen,level:Detail){
 const r=random(1059),near=level===0,far=level===2
 const rock=()=>stone[Math.floor(r()*stone.length)]
 // Follow the small bend at each OSM vertex, keeping adjacent beam ends in contact.
 function stretch(a:number,b:number,width:number,earth=false){
  const xa=pathX(a),xb=pathX(b),ya=deck(a),yb=deck(b),len=hypot(xb-xa,b-a)
  const slope=atan2(ya-yb,len),depth=hypot(len,ya-yb),height=(ya+yb)*.5
  p.at((xa+xb)*.5,(a+b)*.5,-atan2(xb-xa,b-a),height)
  const inclined=(x:number,y:number,w:number,h:number,col:number,extra=.04)=>{
   p.box(x,y,0,w,h,depth+extra,col,slope)
  }
  if(earth)inclined(0,-3.4,width-.06,6.0,darkStone,.12)
  const beams=near&&!earth?7:1
  for(let i=0;i<beams;i++){
   inclined(width*((i+.5)/beams-.5),-.33,width/beams-(beams===1?0:.012),.66,far?0xbcb6ac:rock())
  }
  if(near){
   inclined(0,-.23,width-.026,.42,0x736e63)
   p.box(0,(ya-yb)*.5-.002,-len*.5,width-.04,.012,.025,0x78756c,slope)
  }
  for(const sign of [-1,1]){
   const x=sign*(width/2-.14)
   if(!far)inclined(x,-.012,.29,.19,granite)
   inclined(x,.63,.19,far?.4:.22,far?0xb0aca4:0xbcb7ac)
   const posts=far?0:Math.ceil(len/(near?2.38:5.25))
   for(let j=0;j<posts;j++){
    const along=(j+.06)/posts
    const y=(yb-ya)*(along-.5)
    const z=(along-.5)*len
    p.box(x,y+.45,z,.245,.9,.257,near?rock():granite)
    if(near && j%2===0)p.box(x,y+.9,z,.267,.096,.28,lightStone)
   }
  }
 }
 const span=(a:number,b:number,width:number,earth=false)=>{
  const points=[a,...[...axis.map(v=>v[1]),22-END,END-22].filter(z=>z>a+.02&&z<b-.02).sort((a,b)=>a-b),b]
  for(let i=1;i<points.length;i++)stretch(points[i-1],points[i],width,earth)
 }
 function pier(z:number,both:boolean){
  const top=deck(z)-.64,h=top+4
  const base=cutwaters[Number(both)]
  p.at(pathX(z),z,-atan2(pathX(z+1)-pathX(z-1),2))
  p.primitive(base,0,-4,0,1,h,1,far?0x908c80:darkStone)
  if(far)return
  p.primitive(base,0,-3.9,0,1.045,3.07,1.055,0x5d6357)
  p.primitive(base,0,top-.31,0,1.035,.29,1.035,granite)
  p.box(0,top-.06,0,4.89,.16,3.18,0xaaa397)
  if(!near)return
  // Horizontal courses, damp granite, and scattered pale oyster clusters on the tidal band.
  for(let y=-.86;y<top-.39;y+=.45){
   p.primitive(base,0,y,0,1.005+r()*.016,.423,1.006+r()*.017,y<-.41?0x747669:rock())
  }
  for(let i=0;i<3;i++){
   const x=r()*5.2-2.6
   for(const sign of [-1,1])p.ball(x,-.86+r()*.36,1.33*sign,.12+r()*.16,.17,.124,0x9d9c86)
  }
 }
 function run(a:number,b:number,n:number){
  if(!near)span(a,b,4.5)
  for(let i=0;i<n;i++){
   const z=a+(b-a)*i/n
   if(near)span(z,a+(b-a)*(i+1)/n,4.5)
   if(i)pier(z,n===7&&i%2===0)
  }
 }
 run(-END,A,40)
 run(B,C,7)
 span(C,END,7,true)
 p.at()
}

/** Seven historically distinct silhouettes, from octagonal pagodas to the conical 镇风塔. */
function pagodas(p:Pen,level:Detail,split:(id:string)=>void){
 const near=level===0,far=level===2
 const block=(y:number,w:number,h:number,color=granite)=>p.box(0,y+h/2,0,w,h,w,color)
 const ring=(y:number,t:number,b:number,h:number,n:number,c=granite)=>p.cyl(0,y+h/2,0,t,b,h,c,n,0,PI/n)
 function rooflets(n:number,stories:number,total:number){
  block(0,2.44,.32,darkStone)
  ring(.32,1.07,1.26,.42,n,granite)
  const dy=(total-1.32)/stories
  for(let i=0;i<stories;i++){
   const y=.74+i*dy,s=1.02-i*.09
   ring(y,.65*s,.67*s,dy*.76,n,0xb3ad9f)
   if(!far){
    ring(y,.765*s,.79*s,.115,n,lightStone)
    if(near)for(let k=0;k<n;k++){
     const a=2*PI*k/n,d=.66*s*cos(PI/n)
     p.box(sin(a)*d,y+dy*.422,cos(a)*d,s*.29,dy*.386,.04,0x69675e,0,a)
    }
   }
   ring(y+.71*dy,.54*s,1.07*s,.29*dy,n,0x959289)
   if(near)ring(y+.68*dy,1.066*s,1.064*s,.066,n,lightStone)
  }
  ring(total-.58,.09,.35,.49,n,darkStone)
  p.ball(0,total-.115,0,.14,.19,.14,granite)
 }
 function plinth(z:number,x:number,w:number){
  const h=deck(z),cx=pathX(z)+x
  p.at(cx,z,0,h)
  p.box(0,-.34,0,w,.68,w,darkStone)
  if(h<2.5||z>C)p.box(0,-2.95,0,w-.23,5.1,w-.23,0x8f8d7f)
 }
 for(const side of [-1,1]){
  plinth(-353.8,side*3.39,2.65)
  rooflets(8,5,5.85)
  split(side<0?'luoyang-nw':'luoyang-ne')
 }
 plinth(283.7,-4.38,2.8)
 rooflets(6,3,5.2)
 split('luoyang-six')
 plinth(283.7,4.38,2.8)
 block(0,2.56,.42,darkStone)
 ring(.42,1.02,1.22,.44,8)
 ring(.86,.995,1,1.65,12,0xb5ac9e)
 if(!far){
  p.box(0,1.56,.977,.65,1.14,.12,0x6b655e)
  p.box(0,2.22,1,.89,.18,.27,0x898379)
  for(const side of [-1,1])p.box(.415*side,1.56,1,.135,1.3,.23,lightStone)
 }
 ring(2.51,.79,1,.36,12)
 ring(2.87,.98,1.2,.2,6,darkStone)
 ring(3.07,.43,.97,.36,6)
 ring(3.43,.24,.34,1.04,8)
 for(let j=0;j<3;j++)ring(3.53+j*.293,.56-.086*j,.585-.086*j,.12,8,lightStone)
 p.ball(0,4.66,0,.29,.34,.29,granite,near?1:0)
 split('luoyang-round')
 p.at(-9.4,194,0,H)
 block(0,2.1,.38,darkStone);ring(.38,.06,1.015,2.62,near?18:8,0xadab9f)
 if(near){
  p.box(.69,.615,-1.02,.25,1.23,.48,granite)
  inscription(p,'洛陽橋鎮風塔',.824,.652,-1.02,.226,1.053,PI/2)
 }
 split('luoyang-wind')
 // Moonlight Bodhisattva scripture pillar on its own upstream pier extension.
 const moon=-END+(A+END)*21/40
 for(const [x,z] of [[pathX(moon)-3.32,moon],[-19.8,100.6]]){
  p.at(x,z,0,H)
   if(z===moon) p.box(0,-.35,0,2.41,.7,2.46,darkStone)
  block(0,2.12,.32,darkStone);block(.32,1.62,.47)
  block(.79,1.86,.19,lightStone);block(.98,1.28,1.32,0xb4afa4)
  block(2.3,1.84,.29,darkStone)
  if(!far){
   for(const s of [-1,1])for(const t of [-1,1])p.box(s*.718,2.8,t*.718,.267,.42,.267,granite)
   for(let k=0;k<4;k++)ring(2.57+k*.157,.59-.082*k,.63-.082*k,.168,4,lightStone)
  }
  ring(2.6,.062,.425,1.04,6,darkStone)
  if(near&&z===moon)inscription(p,'己亥歲造',.648,1.64,0,.29,1.07,PI/2,'#56493a')
  split(z===moon?'luoyang-moon':'luoyang-islet')
 }
 p.at()
}

// Four concave roof slopes, lifted at the corners. Each surface has a real fascia
// and underside; the eave curves and hip ribs remain legible from the pathway.
function pavilionRoof(p:Pen,level:Detail,eave:number,rise:number,half:number,red:boolean){
 const steps=[8,4,2][level],rows=[5,3,1][level],edge=red?0xb26241:tileRim
 const pos:number[]=[],idx:number[]=[]
 for(let side=0;side<4;side++){
  const a=side*PI*.5
  const sample=(u:number,t:number,offset=0):V=>{
   const extent=half*(1-t*.975),x=u*extent
   return [x*cos(a)+extent*sin(a),eave+rise*(.22*t+.78*t*t)+.48*u**4*(1-t)**2+offset,extent*cos(a)-x*sin(a)]
  }
  const start=pos.length/3
  for(let j=0;j<=rows;j++)for(let k=0;k<=steps;k++){
   pos.push(...sample(k*2/steps-1,j/rows))
   if(j===rows||k===steps)continue
   const i=start+j*(steps+1)+k,q=i+steps+1
   idx.push(i,i+1,q,q,i+1,q+1)
  }
  for(let k=0;k<steps;k++){
   const a=k*2/steps-1,b=(k+1)*2/steps-1
   p.line(sample(a,0),sample(b,0),.117,edge,5)
  }
  for(let j=0;j<rows;j++){
   const a=j/rows,b=(j+1)/rows
   p.line(sample(1,a,.065),sample(1,b,.065),.132,edge,5)
   if(level===0)for(let k=-5;k<6;k++)p.line(sample(k/6,a,.019),sample(k/6,b,.019),.044,red?0xa14e33:0x696f6b,4)
  }
  if(level!==2)p.line(sample(1,.06,.095),sample(1,-.056,.31),.137,edge,6,.28)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geom.setIndex(idx);geom.computeVertexNormals()
 p.primitive(geom,0,0,0,1,1,1,red?0x95452d:tile)
 geom.setIndex([...idx].reverse());geom.computeVertexNormals()
 p.primitive(geom,0,-.092,0,1,1,1,red?0x622f22:0x4b5049)
 geom.dispose()
 p.cyl(0,eave+rise+.13,0,.13,.35,.42,edge,8)
 p.ball(0,eave+rise+.436,0,.202,.31,.202,granite,level===0?1:0)
}
function pavilionsAndTablets(p:Pen,level:Detail,split:(id:string)=>void){
 for(const [i,[x,z]] of pavilions.entries()){
  p.at(x,z,-PI/2,H)
  if(level!==2)p.shade(0,0,7.56,7.56,.028)
  p.box(0,.078,0,5.72,.156,5.72,granite)
  for(const s of [-1,1]){
   for(const t of [-1,1]){
    p.box(s*2.08,1.7,t*2.08,.284,3.1,.284,lightStone)
    if(level!==2){
     p.box(s*2.08,.31,t*2.08,.468,.354,.468,darkStone)
     p.box(s*2.08,2.964,t*2.08,.496,.246,.496,granite)
     if(level===0)for(const d of [.45,.77]){
      p.box(s*2.08,2.818+d*.449,t*2.08,d+.07,.165,d+.07,lightStone)
     }
    }
   }
   p.box(0,3.27,s*2.08,5.61,.33,.3,granite)
   p.box(s*2.08,3.27,0,.3,.324,5.65,granite)
   if(level!==2){
    p.box(s*2.08,.636,0,.37,.175,4.15,lightStone)
    for(const t of [-1,1])p.box(s*2.08,.408,t*1.27,.258,.47,.28,darkStone)
   }
  }
  if(i===1){
   p.box(0,.35,0,2.68,.4,1.3,darkStone)
   p.box(0,1.72,0,1.96,2.39,.47,0xbdbaae)
   p.box(0,2.93,0,2.21,.21,.61,granite)
   if(level===0)inscription(p,'西川甘雨',0,1.737,.243,.55,2.09,0)
  }
  if(level!==2){
   p.box(0,3.034,2.258,2.73,.537,.11,0x68665d)
   inscription(p,i?'天下第一橋':'中亭',0,3.034,2.321,i?2.33:1.01,.448,0,'#f1e8ca')
  }
  pavilionRoof(p,level,3.43,1.794,3.235,i===0)
  split(i?'luoyang-stele':'luoyang-ting')
 }
 if(level<2)for(const [i,[x,z]] of steles.entries()){
  p.at(x,z,-PI/2,H)
  const height=1.53+(i%4)*.264
  if(level===0)p.shade(0,0,2.65,1.86,.026)
  p.box(0,.19,0,1.69,.37,1.059,darkStone)
  p.box(0,.33+height/2,0,1.245,height,.37,i%3===0?0x848882:granite)
  p.box(0,.42+height,0,1.427,.19,.52,lightStone)
  if(level===0){
   p.box(0,.32+height/2,.188,1.039,height-.18,.014,0x787873)
   for(let k=0;k<9;k++)p.box((k-4)*.103,.34+height/2,.198,.022,height-.386-(k%3)*.13,.016,0xa29f8f)
  }
 }
 p.at()
}

// Separate gable slopes with an upswept swallowtail ridge and curved tile courses.
function hallRoof(p:Pen,level:Detail,z:number,w:number,d:number,y:number,rise:number){
 const segments=[10,6,2][level],rows=[4,2,1][level]
 const pos:number[]=[],idx:number[]=[]
 for(const side of [-1,1]){
  function point(u:number,v:number,dy=0):V{
   const bend=Math.pow(abs(u),4)
   return [u*w*.5,y+rise*(v*.56+v*v*.44)+bend*(.47+.38*v)+dy,z+side*(1-v)*d*.5]
  }
  const base=pos.length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<=segments;i++){
   pos.push(...point(2*i/segments-1,j/rows))
   if(i===segments||j===rows)continue
   const k=base+i+j*(segments+1),n=k+segments+1
   if(side>0)idx.push(k,k+1,n,k+1,n+1,n)
   else idx.push(k,n,k+1,k+1,n,n+1)
  }
  for(let i=0;i<segments;i++){
   const a=i*2/segments-1,b=(i+1)*2/segments-1
   p.line(point(a,0),point(b,0),.122,0xe1aa75,5)
   if(side>0)p.line(point(a,1,.08),point(b,1,.08),.205,vermilion,6)
  }
  for(const x of [-1,1]){
   for(let j=0;j<rows;j++)p.line(point(x,j/rows),point(x,(j+1)/rows),.147,0xe5bb94,5)
   if(side>0&&level!==2){
    const end:V=[x*(w*.5+.54),y+rise+1.75,z]
    p.line(point(x,1,.11),end,.218,vermilion,6,.13)
    p.line(point(x,1,.08),[end[0],end[1]-.42,z+.32],.156,0xe5bb94,5,.22)
   }
  }
  if(level===0){
   const count=Math.floor(w/.352)
   for(let i=1;i<count;i++)for(let j=0;j<rows;j++){
    const u=2*i/count-1
    p.line(point(u,j/rows,.025),point(u,(j+1)/rows,.025),.061,0xc16a48,4)
   }
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geom.setIndex(idx);geom.computeVertexNormals()
 p.primitive(geom,0,0,0,1,1,1,0xae5232)
 geom.setIndex([...idx].reverse());geom.computeVertexNormals()
 p.primitive(geom,0,-.09,0,1,1,1,0x613226)
 geom.dispose()
 // The end walls follow the raised tile profile, closing the space under the ridge.
 const wallX=z>0?8.48:8.345,wallZ=z>0?1.82:4.47
 const edge=(wallX/(.5*w))**4
 const profile:Pair[]=[[-wallZ,-.23],[wallZ,-.23]]
 for(let i=0;i<=2*rows;i++){
  const a=wallZ*(1-i/rows),v=1-2*abs(a)/d
  profile.push([a,rise*(v*.56+v*v*.44)+edge*(.47+.38*v)-.054])
 }
 const facade=new T.ExtrudeGeometry(new T.Shape(profile.map(([z,h])=>new T.Vector2(z,h))),{bevelEnabled:false,depth:.19}).rotateY(PI/2)
 for(const sign of [-1,1]){
  p.primitive(facade,sign*wallX-.098,y,z,1,1,1,0xd2ad86)
  p.box(sign*(wallX+.019),y-.04,z,.273,.205,wallZ*2+.2,0x923a29)
  if(level!==2)p.cyl(sign*(wallX+.104),y+.65,z,.337,.337,.139,0x673d2d,8,PI/2,PI/2)
 }
 facade.dispose()
}
function sanctuary(p:Pen,level:Detail){
 p.at(templeX,templeZ,-templeYaw)
 if(level!==2)p.shade(0,0,25.4,26.7,.042)
 p.box(0,.02,0,17.34,.32,21.4,granite)
 // Five bays across the entrance. The middle passage opens onto a small courtyard.
 for(const sign of [-1,1]){
  p.box(sign*5.03,1.96,8.28,6.97,3.68,3.65,walls)
  p.box(sign*7.39,1.84,2.48,2.39,3.55,8.68,0xc68a63)
  p.box(sign*7.39,3.7,2.49,3.24,.46,9.55,tile)
  p.box(sign*5.04,.651,10.136,6.98,1.054,.18,granite)
  if(level!==2)for(const a of [3.37,6.72]){
   p.box(sign*a,2.119,10.13,2.051,1.683,.12,0xdfc6a2)
   p.box(sign*a,2.119,10.242,1.832,1.48,.12,0x503b2f)
   if(level===0)for(let k=-3;k<=3;k++)p.box(sign*a+k*.224,2.116,10.315,.063,1.521,.061,0xb97852)
  }
 }
 p.box(0,3.63,8.33,16.98,.63,3.72,vermilion)
 p.box(0,2.18,-5.69,16.71,4.09,8.99,walls)
 p.box(0,2.01,-1.14,8.36,3.81,.21,0x583329)
 for(let k=0;k<6;k++){
  const x=(k-2.5)*3.3
  p.cyl(x,2.05,10.51,.188,.208,3.85,vermilion,level===0?10:6)
  if(level!==2){
   p.cyl(x,.429,10.51,.272,.313,.536,granite,8)
   p.cyl(x,2.16,-.46,.19,.211,4,vermilion,8)
   p.box(x,3.67,10.51,.85,.24,.78,0xd39b54)
  }
 }
 p.box(0,3.423,10.268,3.274,.787,.171,0x592a1b)
 if(level!==2){
  inscription(p,'昭惠廟',0,3.432,10.366,2.47,.628,0,'#ffda7d')
  for(const s of [-1,1]){
   p.ball(s*2.079,2.825,10.82,.347,.424,.347,0xc73621,1)
   p.cyl(s*2.079,2.324,10.82,.087,.062,.296,0xe7b447,6)
  }
 }
 hallRoof(p,level,8.416,18.5,5.98,3.981,1.745)
 hallRoof(p,level,-5.665,18.74,10.94,4.35,2.436)
 p.at()
}
function islet(p:Pen,level:Detail){
 const r=random(1607),paving=random(1053)
 p.at()
 p.primitive(islandSlab,0,-4,0,1,H+3.772,1,0x858477)
 p.primitive(islandSlab,0,H-.229,0,1,.229,1,0xb8b2a3)
 // A band of longitudinal granite flags connects the decks through the bend.
 // Draw just the upper face to keep this strip inexpensive at ground level.
 if(level<2)for(let k=4;k<7;k++){
  const [x,z]=axis[k],[u,v]=axis[k+1],len=hypot(u-x,v-z)
  p.at((x+u)/2,(z+v)/2,-atan2(u-x,v-z),H)
  const n=level===0?Math.ceil(len/3.2):1
  for(let j=0;j<n;j++)for(let i=-3;i<=3;i++){
   const dz=(j+.5)*len/n-len/2
   const tint=abs(i)===3?0xa29e93:stone[Math.floor(paving()*stone.length)]
   p.primitive(plane,i*.647,.012+.002*(k%2),dz,.627,len/n-.023,1,tint,-PI/2)
  }
 }
 p.at()
 for(let i=0;i<island.length;i++){
  const [x,z]=island[i],[u,v]=island[(i+1)%island.length],len=hypot(x-u,z-v)
  if(i>=10&&i<=15){
   p.at((x+u)/2-.25,(z+v)/2,-atan2(u-x,v-z),H)
   p.box(0,.617,0,.216,.225,len+.13,0xbdb9b0)
   p.box(0,.052,0,.38,.117,len+.07,granite)
   const n=Math.ceil(len/(level===0?2.48:4.82))
   for(let k=0;k<n;k++)p.box(0,.459,len*(k/n-.5),.263,.919,.272,granite)
   p.at()
  }
  if(level!==2){
   for(let k=0;k<len;k+=level===0?2.72:6.2){
    const px=x+(u-x)*k/len,pz=z+(v-z)*k/len
    if((abs(px-pathX(pz))<3.1)&&(pz<A+3||pz>B-3))continue
    p.ball(px,1.24-r()*.9,pz,1.65+r(),1.73+r()*.3,1.24+r()*1.32,stone[Math.floor(r()*stone.length)],0,undefined,r()*PI)
   }
  }
 }
 for(const [x,z,s] of banyans){
  // Use a separate seed for each tree so the crowns stay put across LOD changes.
  const rng=random(Math.round((x+z)*12345))
  p.at(x,z,rng()*PI,H)
  const top=s*7.85
  if(level!==2)p.shade(0,0,12.7*s,11.9*s,.026)
  p.cyl(0,top*.421,0,.55*s,1.1*s,top*.86,0x75604b,7)
  const n=[11,7,4][level]
  for(let i=0;i<n;i++){
   const a=i*2.39996,u=cos(a)*s,v=sin(a)*s
   const spread=i===0?.62:3.8+rng()*2.42
   const w=3.4+rng()*1.77,y=top*(i===0?1.31:.76+rng()*.42)
   if(level!==2)p.line([u*.21,top*.396,v*.21],[u*spread,y,v*spread],.395*s,0x75634f,6,.41)
   if(level===2)p.ball(u*spread,y,v*spread,w*s,w*s*.63,w*s,0x547744)
   else bough(p,u*spread,y,v*spread,w*s,w*s*.63,[0x577846,0x5f8043,0x6c9047,0x829b4a,0x719849][i%5],a)
   if(level===0){
    bough(p,u*(spread+.98),y+w*s*.32,v*(spread+1.36),w*s*.758,w*s*.52,[0x738941,0x90ab50,0x719146][i%3],a*.73)
    p.line([u*.36,1.83*s,v*.36],[u*1.71,.02,v*1.71],.357*s,0x78644d,6,.5)
    if(i%2)p.line([u*2.62,top*.732,v*2.62],[u*2.52,1.74*s+r()*2.69,v*2.52],.049*s,0x7a6855,4,.38)
   }
  }
 }
 p.at()
 // Low tile-roofed rest building on the island's mapped western footprint.
 p.at(-37.6,151.25,-.064,H)
 p.box(0,1.504,0,10.13,3.005,12.86,0xd2bb9c)
 for(const sign of [-1,1]){
  p.box(5.124,1.601,sign*3.81,.18,1.478,2.43,0x675345)
  p.box(sign*5.1,.377,0,.18,.72,12.88,granite)
 }
 p.box(5.123,1.25,0,.17,2.489,2.39,0x6f392a)
 const gable=new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-5.065,2.97),new T.Vector2(5.065,2.97),new T.Vector2(0,4.53)]),{bevelEnabled:false,depth:.19})
 for(const sign of [-1,1])p.primitive(gable,0,0,sign*6.32-.095,1,1,1,0xd2bb9c)
 gable.dispose()
 for(const sign of [-1,1])p.box(sign*2.777,3.74,0,5.953,.206,13.84,tile,0,0,-sign*.284)
 p.box(0,4.6,0,.33,.291,13.91,tileRim)
 p.at()
 if(level===0){
  for(const [x,z,s] of boulders){
   p.ball(x,H+.43,z,1.21*s,1.13*s,1.08*s,0xa09987,1)
  }
  p.box(-28.34,H+.87,121.152,2.161,.926,.14,0xa69e8e)
  inscription(p,'萬古安瀾',-28.34,H+.87,121.23,2.01,.583,0)
 }
}
/** 0 = close, 1 = middle, 2 = skyline. Pen batches all masonry, roofs and foliage by material. */
export function luoyang(level:Detail):T.Group {
 const p=new Pen()
 const g=new T.Group()
 function split(id:string){
  const source=p.finish()
  source.userData.heritagePart=id
  g.add(source)
 }
 stoneBridge(p,level)
 split('luoyang-bridge')
 pagodas(p,level,split)
 pavilionsAndTablets(p,level,split)
 islet(p,level)
 g.add(p.finish())
 sanctuary(p,level)
 split('luoyang-zhaohui')
 g.name='洛阳桥 · 中洲 · 昭惠庙'
 return g
}
