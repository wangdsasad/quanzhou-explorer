import * as T from 'three'
import {Bounds,Pen,PI,lit,random,cos,sin,solid} from '../geometry'
import {lakePavilion} from '../lakePavilion'
import {clockTower} from '../belfry'
import type {RideInk,RideOptions} from './ride'
import {doorX} from './rideCabin'
import {passingTraffic} from './rideTraffic'

// A short moving diorama. Each band is real geometry at a different depth.
// No route through the drivable world is required. X is the direction of travel.
export const travel=43
const face=new T.PlaneGeometry()
const sand=0xe4d6bc,tile=0xc45634,metal=0x2b5151

function horizon(scene:T.Scene,o:RideOptions,ink:RideInk,seed:number){
 const mat=ink.art(1024,384,c=>{
  const sky=c.createLinearGradient(0,0,0,363),rng=random(seed+235)
  const colors=o.night?['#0c1531','#18416e','#536492']:o.rain?['#5a7683','#8eaab7','#d2dce0']:
   o.sunset?['#485d99','#d6999d','#ffe19c']:['#2f72af','#61b4e6','#f9f7d9']
  sky.addColorStop(0,colors[0]);sky.addColorStop(.61,colors[1]);sky.addColorStop(1,colors[2])
  c.fillStyle=sky;c.fillRect(0,0,1024,384)
  if(o.night&&!o.rain){
   c.fillStyle='#fff8df'
   for(let i=0;i<730;i++)c.fillRect(rng()*1024,rng()*342,rng()*1.47,rng()*1.47)
  }
  if(!o.rain){
   c.fillStyle='#ffffd8';c.shadowColor='#fff3be';c.shadowBlur=33
   c.beginPath();c.arc(o.variant===1?437:588,o.sunset?297:262,o.night?11:19,0,PI*2);c.fill()
   c.shadowBlur=0
  }
  c.fillStyle=o.night?'#29466a85':o.rain?'#5066772a':o.sunset?'#ffdebf9a':'#fffffca3'
  for(let i=0;i<22;i++){
   const x=rng()*1024,y=83+rng()*235
   c.beginPath()
   for(let j=0;j<7;j++){
    const a=x+rng()*91,b=y+rng()*9
    c.moveTo(a,b);c.ellipse(a,b,12+rng()*28,1+rng()*10,0,0,PI*2)
   }
   c.fill()
  }
 },true)
 mat.fog=false
 const sky=new T.Mesh(new T.PlaneGeometry(352,132),mat)
 sky.position.set(-9,56,-112)
 scene.add(sky)
}

function stop(p:Pen,ink:RideInk,o:RideOptions,x:number,name:string){
 const board=ink.art(1024,334,c=>{
  c.fillStyle='#fffef3';c.fillRect(0,0,1024,334)
  c.fillStyle=o.color;c.fillRect(0,0,1024,115)
  c.font='bold 62px Microsoft YaHei, sans-serif';c.textBaseline='middle'
  c.fillStyle='#fffcf3';c.fillText('泉 州 公 交',44,58)
  c.textAlign='right';c.fillText(o.line,962,58)
  c.fillStyle='#154744';c.textAlign='center'
  c.font='bold 129px Microsoft YaHei, sans-serif';c.fillText(name,512,218,938)
 },true)
 p.at(x,-2.73)
 p.box(0,1.17,0,2.45,.86,.134,metal)
 p.primitive(face,0,1.17,.07,2.33,.76,1,0xffffff,0,0,0,board)
 for(const s of [-1,1]){
  p.box(s*1.07,1.01,-.11,.087,2.6,.116,metal)
  p.box(s*1.07,-.07,-.11,.162,.47,.152,metal)
 }
 p.box(0,2.285,-.071,3.41,.139,1.79,metal)
 p.box(0,2.375,-.071,3.55,.056,1.91,tile)
 p.box(0,2.205,.33,1.98,.026,.093,0xffedba,0,0,0,lit)
 for(let j=-1;j<=1;j++)p.box(0,.169,j*.117+.143,2.18,.07,.097,0x8c5033)
 for(const s of [-1,1])p.box(s*.76,-.074,.157,.081,.434,.32,metal)
 p.at()
}

function tree(p:Pen,rng:()=>number,x:number,z:number,h:number){
 p.at(x,z)
 p.cyl(0,h*.237,0,.061,.121,h*.61,0x624838)
 for(let i=0;i<7;i++){
  const a=PI*.76*i,y=h*(.83-.05*i),r=.22*h
  const u=cos(a)*r*.63,v=sin(a)*r*.63
  p.line([0,h*.28,0],[u,y,v],.067,0x624838,6,.58)
  p.ball(u,y,v,r*(.84+rng()*.42),r*.72,r,[0x8db24f,0x70a54d,0x509359,0x5b8845,0x487545,0x407443,0x397058][i],1)
 }
 if(z> -6){
  p.cyl(0,-.25,0,.499,.517,.148,0xa6987d,12)
  p.cyl(0,-.172,0,.437,.451,.017,0x63543f,12)
  for(let j=0;j<12;j++){
   const a=j*PI/6
   p.ball(.31*sin(a),-.112,.31*cos(a),.135,.141,.168,j%2?0x668f4a:0x749645)
  }
 }
 p.at()
}

function shops(p:Pen,o:RideOptions,ink:RideInk,opening:boolean,jinjiang:boolean){
 const center=o.area==='city'
 const names=jinjiang?['古厝茶馆','土笋冻','拳头母','满煎糕','深沪鱼丸','安海小吃','南音社','姜母鸭']:
  center?['鲜果时光','便利店','刺桐书屋','清源花店','咖啡研究所','丰泽药房','闽南小吃','旧物集']:
  ['府城茶行','面线糊','春生堂','海丝花铺','闽南古早味','花巷小馆','西街书局','四果汤']
 const atlas=ink.art(512,1024,c=>{
  c.textAlign='center';c.textBaseline='middle';c.font='bold 86px KaiTi, serif'
  names.forEach((name,i)=>{
   const y=i*128
   c.fillStyle=(center?['#de662b','#448256','#984935','#1d607e']:['#9d392b','#2f6663','#493537','#1e4551'])[i%4];c.fillRect(0,y,512,128)
   c.strokeStyle='#f2cb85';c.lineWidth=2;c.strokeRect(7,y+7,498,114)
   c.fillStyle='#fff1b7';c.fillText(name,256,y+66,451)
  })
 },o.night)
 for(let i=-12;i<=5;i++){
  if(opening&&i>=-6&&i<=-3)continue
  const x=i*5.8,h=6.41+(i%3)*.32
  const plaster=(center?[0xc0cfcc,0xe7e5da]:[0xe5d2ad,0xe8ddbd,0xb55638,0xe6d1bd])[Math.abs(i)%(center?2:4)]
  p.at(x,-14)
  p.box(0,h*.5-.2,-1.66,5.78,h,3.35,plaster)
  p.box(0,h-.11,.03,5.92,.23,.74,sand)
  p.box(0,h+.14,-.14,6,.18,1.03,center?metal:tile)
  p.box(0,3.29,.17,5.78,.3,.64,sand)
  p.box(0,1.24,.041,5.11,2.99,.124,center?0x476272:0x2c4542)
  p.box(0,-.152,.61,5.09,.269,1.16,0xa4a294)
  for(let j=0;j<4;j++)p.box(0,.521+.376*j,.136,4.851,.028,.07,0xc98455)
  for(const offset of [-1.615,1.615]){
   p.box(offset,.375,.44,1.21,.819,.58,center?0xe0ded8:0xa85f3e)
   p.box(offset,.787,.452,1.313,.077,.65,sand)
   for(let j=0;j<5;j++)p.ball(offset-.464+.237*j,.943,.459,.129,.158,.11,j%2?0xe5ae5a:0xbf5a2f)
  }
  for(const s of [-1,1]){
   p.box(s*2.6,1.337,.257,.368,3.36,.57,sand)
   p.box(s*2.6,.138,.257,.529,.78,.68,0xaca897)
   p.box(s*2.6,2.873,.257,.576,.38,.6,sand)
   if(!center){
    p.ball(s*2.214,2.083,.65,.204,.266,.204,0xda3824,1,o.night?lit:solid)
    p.cyl(s*2.214,1.757,.65,.019,.044,.245,0xfab844)
   }
   for(let j=0;j<4;j++)p.box(s*(.327+j*.57),.951,.129,.047,2.54,.035,0x9f6038)
  }
  for(const offset of [-1.53,0,1.53]){
   const glow=o.night&&(offset===0||i%3===1)
   p.box(offset,4.41,.054,center?1.5:1.134,1.452,.105,glow?0xf7c27b:0x42606a,0,0,0,glow?lit:solid)
   p.box(offset,4.41,.12,.051,1.452,.073,sand)
   p.box(offset,4.685,.12,1.114,.051,.073,sand)
   p.box(offset,3.701,.13,1.325,.119,.328,sand)
  }
  const placard=face.clone(),uv=placard.attributes.uv
  for(let k=0;k<uv.count;k++)uv.setY(k,(uv.getY(k)+7-(i+16+3*o.variant)%8)/8)
  p.primitive(placard,0,2.674,.616,3.978,.96,1,0xffffff,0,0,0,atlas)
 }
 p.at()
}

function stoneTower(p:Pen,x:number,z:number,scale:number,hourNight:boolean){
 p.at(x,z)
 for(let i=0;i<5;i++){
  const y=3.16*i*scale,r=(4.13-i*.342)*scale
  p.cyl(0,y+1.5*scale,0,.697*r,.715*r,3.12*scale,0x908879,8,0,PI/8)
  p.cyl(0,y+2.7*scale,0,.87*r,.819*r,.41*scale,0x615b50,8,0,PI/8)
  p.cyl(0,y+3.03*scale,0,.61*r,r,.625*scale,0x525453,8,0,PI/8)
  for(let k=0;k<8;k++){
   const a=PI*k/4
   p.box(.689*r*sin(a),y+1.08*scale,.689*r*cos(a),.617*scale,1.42*scale,.16*scale,
    hourNight?0xffb86f:0x493f38,0,a,0,hourNight?lit:solid)
  }
 }
 p.cyl(0,17.7*scale,0,.079,.571*scale,4.69*scale,0x6b5643)
 for(let j=0;j<4;j++)p.cyl(0,(16.192+j*.598)*scale,0,.642*scale,.713*scale,.219*scale,0x614c32,8)
 p.at()
}

// A deep, tiled front hall. Sweep the tiled eaves and the split ends of
// the ridge up independently so their silhouettes read against the sky.
function courtyard(p:Pen,o:RideOptions){
 const scarlet=0xac3d27,wood=0x743728,edge=0xecc99b,slate=0x415c58
 p.at(-22,-22)
 for(let j=0;j<4;j++)p.box(0,-.252+.153*j,2.18-.347*j,18.48-j*.27,.167,2.01,sand)
 p.box(0,2.288,-1.51,17.88,4.142,4.55,scarlet)
 p.box(0,.667,.794,17.89,.822,.292,0xb9a391)
 p.box(0,1.126,.858,17.92,.123,.33,edge)
 for(let j=0;j<11;j++)p.box(0,1.388+j*.232,.772,17.81,.019,.029,0xd66a3b)
 for(let j=-2;j<=2;j++){
  const x=j*3.466
  p.box(x,2.29,.875,3.21,4.213,.214,edge)
  p.box(x,2.03,1.008,2.671,3.54,.109,wood)
  for(let m=-1;m<=1;m++){
   const a=x+m*.831
   p.box(a,2.196,1.078,.739,2.972,.091,scarlet)
   p.box(a,2.536,1.131,.635,1.644,.061,o.night?0xfac573:slate,0,0,0,o.night?lit:solid)
   for(let k=-1;k<=1;k++){
    p.box(a+.166*k,2.534,1.174,.032,1.661,.039,wood)
    p.box(a,2.531+.315*k,1.174,.67,.034,.039,wood)
   }
  }
 }
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const x=s*(1.736+j*3.466)
   p.cyl(x,2.25,1.632,.153,.19,4.038,scarlet,12)
   p.cyl(x,.571,1.632,.268,.318,.555,0x897d70,8)
   p.box(x,3.922,1.632,.651,.314,.684,wood)
   p.box(x,4.171,1.632,1.287,.206,.85,scarlet)
   p.cyl(x-.498*s,3.735,2.266,.022,.022,.763,wood)
   p.ball(x-.498*s,3.27,2.266,.35,.404,.35,0xf13d23,1,o.night?lit:solid)
   p.cyl(x-.498*s,2.778,2.266,.053,.089,.294,0xffbf48)
  }
  for(let j=0;j<23;j++){
   const x=.215+j*.43,q=Math.max(0,(x-6)/4)**2
   p.box(s*x,5.514+q*.762,-.281,.464,.211,5.59,tile,.404,0,0)
   p.box(s*x,4.43+q*.762,2.323,.462,.241,.32,edge)
   p.line([s*x,4.48+q*.762,2.318],[s*x,6.75+q*.762,-2.864],.071,scarlet,6)
   p.box(s*x,6.737+q*1.433,-2.817,.493,.37,.359,slate,0,0,.46*q*s)
  }
  const crest:[number,number,number]=[s*9.625,8.011,-2.817]
  p.line(crest,[s*10.79,9.228,-2.817],.216,slate,8,.13)
  p.line(crest,[s*10.901,8.567,-2.817],.171,slate,8,.12)
 }
 p.box(0,4.152,2.056,17.992,.222,.373,slate)
 p.at()
}

function concourse(p:Pen,o:RideOptions,ink:RideInk,name:string){
 const white=0xe5e6db,blue=0x325269
 const letters=ink.art(768,128,c=>{
  c.fillStyle='#173750';c.fillRect(0,0,768,128)
  c.fillStyle='#ffefae';c.textAlign='center';c.textBaseline='middle'
  c.font='bold 84px Microsoft YaHei, sans-serif';c.fillText(name,384,64,710)
 },true)
 p.at(-22,-21)
 p.box(0,3.081,-1.754,23.7,6.641,3.896,blue)
 for(let j=-10;j<=10;j++){
  const x=j*1.113
  for(let k=0;k<3;k++){
   const glow=o.night&&((j+17+k)%3===1||k===0)
   p.box(x,.796+k*2.18,.235,1.053,2.104,.153,glow?0xe8a55c:k===2?0x73a9ba:0x45748e,0,0,0,glow?lit:solid)
  }
 }
 p.box(0,6.529,-.57,24.836,.395,7.85,white)
 p.box(0,6.303,3.298,24.75,.121,.136,0x94b2bd)
 p.box(0,3.093,1.95,22.936,.185,3.73,white)
 p.box(0,3.01,3.823,22.957,.193,.094,blue)
 for(let j=-3;j<=3;j++){
  const x=j*3.61
  p.box(x,1.33,.388,1.811,2.778,.138,blue)
  p.box(x,1.38,.477,.049,2.8,.1,white)
  p.box(x,2.929,3.12,2.748,.048,.322,0xffe6a0,0,0,0,lit)
  if(!j)continue
  p.cyl(x,1.375,3.256,.113,.169,3.573,white)
  for(const s of [-1,1])p.line([x,3.101,3.256],[x+.961*s,6.4,3.06],.106,white)
 }
 p.box(0,5.329,3.072,10.667,1.862,.3,blue)
 p.primitive(face,0,5.33,3.238,10.348,1.75,1,0xffffff,0,0,0,letters)
 p.at()
}

function waterfront(p:Pen,o:RideOptions,rng:()=>number){
 const lake=o.area==='lake',sea=o.area==='coast'
 p.box(-22,-.86,-55,280,.3,99,lake?0x388f90:0x2b86a8)
 for(let j=0;j<490;j++)p.box(-72+rng()*100,-.69,-7-rng()*41,.21+rng()*2,.018,.09,
  o.night?0x6486a2:o.sunset?0xffce8b:0xb2e4e4,0,0,0,lit)
 // Embankment and open stone balustrade.
 p.box(-22,-.27,-5.497,146,.86,.34,0xa69f8b)
 for(let i=-38;i<14;i++){
  p.box(i*1.896,.23,-5.5,.136,1.12,.13,sand)
  p.ball(i*1.896,.84,-5.5,.14,.14,.14,sand,1)
 }
 p.box(-22,.62,-5.5,146,.117,.143,sand)
 p.box(-22,.181,-5.5,146,.082,.124,sand)
 if(lake){
  p.box(-25,-.618,-44,37,1.28,18,0x697b39)
  for(let i=0;i<25;i++)tree(p,rng,-25+(i%2?1:-1)*(7+rng()*13),-43+rng()*6,3+rng()*5)
 }else{
  if(!sea||o.to.includes('桥')||o.from.includes('桥')){
   for(let i=-14;i<=11;i++){
    p.at(i*6.56,-39)
    p.box(0,.41,0,1.95,2.77,2.27,0x9b8a74)
    p.box(0,1.71,0,3.43,.784,2.44,0xbda98f)
    p.box(0,2.35,0,6.54,.65,2.62,sand)
    for(const s of [-1,1])p.box(s*1.66,3.14,1.211,.203,1.119,.217,sand)
    p.box(0,3.58,1.211,6.64,.149,.18,sand)
   }
  }
  for(const x of [-58,-42,-3,11]){
   // Keep the centre of the boat channel free for the moving junk.
   p.at(x,-30-rng()*5,rng()*.7-.35)
   p.box(0,-.226,0,5.491,.536,1.525,x<-50||x===-3?0x995342:0x287681)
   p.box(0,.08,0,5.72,.129,1.56,sand)
   p.box(-.659,.662,0,1.954,1.168,1.182,sand)
   p.box(-.659,.89,.626,1.76,.42,.095,0x35454e)
   p.box(-.659,1.27,0,2.36,.179,1.631,tile)
   p.cyl(.689,1.681,0,.043,.074,4.43,metal)
   p.box(1.165,3.598,0,.923,.489,.042,0xd24c2f)
   for(const s of [-1,1])p.line([.69,3.19,0],[s*2.61,.159,0],.018,metal)
  }
 }
 p.at()
}

// Terraces and groves pass at different depths on the inland routes.
function foothills(p:Pen,rng:()=>number,o:RideOptions){
 p.box(-22,-.88,-47,220,.98,85,0x7e9852)
 for(let i=-8;i<=5;i++){
  p.ball(i*13,-1,-84,25,15+rng()*13,18,0x3b6963,2)
  p.ball(i*11,-2,-61,16,9+rng()*8,13,0x4e774f,2)
 }
 for(let j=0;j<6;j++){
  const z=-16-j*5.2,y=-.4+j*.52
  p.box(-24,y-.52,z,165,1,5.4,0x91794d)
  p.box(-24,y,z,165,.12,5.15,j%2?0xb0b558:0x869b37)
  for(let k=-22;k<13;k++)p.ball(k*3.5+j*.43,y+.23,z+1.85,1.98,.34+rng()*.38,.76,j%2?0x627e3d:0x486e32,1)
 }
 for(let k=-10;k<7;k++){
  const x=k*7
  tree(p,rng,x,-43,7+rng()*5)
  if(k%3===0)tree(p,rng,x,-13.1,4+rng()*2)
 }
 for(const x of [-52,-26,-16,8]){
  p.at(x,-35)
  p.box(0,3.89,0,8,5.87,5.6,0xbc6145)
  for(const s of [-1,1]){
   p.box(0,7.28,s*1.62,8.98,.27,3.61,tile,-s*.33)
   p.box(s*4.24,7.86,0,1.32,.25,.47,sand,0,0,s*.39)
   for(const dx of [-.54,.54])p.box(s*2.13+dx,5.22,2.83,.9,1.47,.08,o.night?0xffd292:0x354b50,0,0,0,o.night?lit:solid)
  }
  p.box(0,7.9,0,8.46,.28,.46,sand)
 }
 p.at()
}

function skyline(p:Pen,rng:()=>number,o:RideOptions,station:boolean){
 if(o.area==='hills')return foothills(p,rng,o)
 const water=o.area!=='city'&&o.area!=='old'
 if(water){
  p.box(-22,-.458,-88,270,1.78,69,0x647847)
  for(let j=-8;j<5;j++){
   p.ball(j*14,0,-93,29,11+8*sin(j*.63+1),23,0x527e68,1)
   p.ball(j*14,0,-78,16,6+5*cos(j*.96),13,0x527963,1)
  }
 }
 for(let i=-12;i<=6;i++){
  const x=i*10,z=(o.area==='city'?(station?-35:-23):-62)-rng()*12,h=5.62+rng()*(o.area==='lake'?6:17)
  if((water||o.area==='old')&&i>-6&&i<=0)continue
  p.at(x,z)
  const tint=[0xc8c4b6,0xb0bebc,0xc6b29d,0xb6afa8][Math.abs(i)%4]
  p.box(0,h*.5-.55,0,9.37,h+1.25,8.24,tint)
  p.box(.874,h,-.36,5,2.14,4.81,tint)
  for(let k=1;k<h-1;k+=2.14)for(let n=-2;n<=2;n++){
   const glow=o.night&&rng()<.42
   p.box(n*1.73,k,4.182,1.304,1.261,.12,glow?0xffcd8f:0x486672,0,0,0,glow?lit:solid)
  }
 }
 p.at()
}

export function streets(scene:T.Scene,o:RideOptions,ink:RideInk){
 // Seeding each trip keeps its trees, lights and clouds steady on a camera cut.
 const route=o.line+o.from+o.to
 let seed=81+o.variant
 for(const c of route)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0
 const p=new Pen(),world=new T.Group(),rng=random(seed),old=o.area==='old',city=o.area==='city'
 const jinjiang=/晋江|五店市|安海|草庵|紫帽|金交椅山|磁灶|陈埭|青阳|池店|桥南片区|八卦街|蔡氏古民居/.test(route)
 const terminal=city&&[o.to,o.from].find(s=>/机场|动车站|福厦|客运中心站|汽车站/.test(s))
 horizon(scene,o,ink,seed)
 p.box(-23,-.54,-1.29,196,.111,4.95,o.rain?0x515960:0x63696a)
 p.box(-23,-.47,-3.61,196,.318,4.525,o.rain?0x8d958f:0xc3bda9)
 p.box(-23,-.303,-1.753,196,.026,.106,0xe6b24b)
 for(let i=-79;i<33;i++){
  p.box(i+.006,-.396,-1.37,.981,.186,.22,0xdad0bb)
  p.box(i+.006,-.304,-3.49,.012,.022,4.02,0x939790)
 }
 skyline(p,rng,o,!!terminal)
 if(old||city||o.area==='hills'){
  if(old||city){
   p.box(-23,-.735,-35,252,.8,62,0x929690)
   shops(p,o,ink,old||!!terminal,jinjiang)
  }
  if(terminal)concourse(p,o,ink,terminal)
  if(old){
   // Low courtyard walls break up the open square beyond the clock tower.
   for(let i=-6;i<=0;i++){
    const x=i*7.88
    p.box(x,1.325,-42,7.84,3.286,3.5,i%2?0xe2c18f:0xc9704d)
    p.box(x,3.352,-42.01,7.973,.218,4.968,tile,.228)
    p.box(x,2.819,-39.59,7.953,.156,.338,0x735145)
    for(let j=-2;j<=2;j++)p.box(x+j*1.286,1.289,-40.196,.952,1.936,.12,0x594b43)
   }
   if(!jinjiang){
    stoneTower(p,-39,-53,.896,o.night)
    stoneTower(p,-16,-61,.943,o.night)
   }
   for(let i=-8;i<1;i++)tree(p,rng,i*5,-38,4.992+rng()*2)
  }
  if(old&&(jinjiang||o.variant===1))courtyard(p,o)
  else if(old){
   p.cyl(-24,-.213,-25,2.222,2.403,.239,sand,36)
   p.cyl(-24,-.088,-25,2.016,2.098,.093,0x557732,36)
   // Reuse the game's clock tower and its four clock hands at street scale.
   const tower=new T.Scene()
   clockTower(tower,new Bounds())(o.night?20:o.sunset?18:15)
   const landmark=new T.Group()
   landmark.add(...tower.children.slice())
   landmark.position.set(-24,-.038,-25);landmark.scale.setScalar(.645)
   world.add(landmark)
  }
  const base=old?0x9a9991:0x8d9693
  p.box(-23,-.333,-9.51,217,.024,7.17,base)
  for(let i=-21;i<=7;i++)p.box(i*4,-.318,-9.5,1.87,.012,.11,0xeee6cd)
  for(const s of [-1,1])p.box(-21,-.318,-9.51+s*3.317,217,.012,.102,0xdbac62)
  for(let i=-6;i<=6;i++)p.box(-23,-.312,-9.6+i*.487,3.948,.015,.276,0xdeddd5)
 }else{
  waterfront(p,o,rng)
  if(o.area==='lake'){
   const pavilion=lakePavilion(2)
   pavilion.scale.setScalar(.4);pavilion.position.set(-25,.01,-43)
   world.add(pavilion)
  }
 }
 for(let i=-11;i<=4;i++){
  const x=i*6.92+1.52
  if(Math.abs(x+23)<5.68)continue
  tree(p,rng,x,-4.68,4.59+rng()*1.48)
  if(i%3===0){
   p.cyl(x+1.75,1.852,-3.99,.041,.088,4.48,metal)
   p.cyl(x+1.75,4.018,-3.99,.373,.157,.225,metal)
   p.ball(x+1.75,4.337,-3.99,.25,.316,.25,0xffefbf,1,lit)
  }
 }
 stop(p,ink,o,doorX,o.from)
 stop(p,ink,o,doorX-travel,o.to)
 world.add(p.finish())
 const animate=passingTraffic(world,o)
 scene.add(world)
 return {world,animate}
}
