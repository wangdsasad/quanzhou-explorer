import * as T from 'three'
import {Pen, PI, cos, sin, clamp, random, lit, type V} from '../geometry'
import type {FestivalToy} from './festivalTypes'
import {Burn,jet} from './festivalBurn'
// The audience faces the -Z side of the toy. Moving parts are separate Pen batches.
const tau=2*PI, ivory=0xfff0cb, brass=0xfaac36, gold=0xffcf50, lemon=0xfff3a7
const rose=0xed4472, blush=0xff95ae, ruby=0xbc243f, jade=0x158e80, mint=0x69f4d7
const ink=0x252039, blue=0x25416c, ice=0x7ae5ff, lilac=0xb789ff, white=0xfffaff
const paints=[rose,gold,mint,ice,lilac,blush]
const silver=0xfff5de, amber=0xffae45, copper=0xf87727, paper=0xbd8457
const ease=(v:number)=>{ const x=clamp(v,0,1);return x*x*(3-2*x) }
const pulse=(t:number,start:number,end:number,ramp=.55)=>ease((t-start)/ramp)*ease((end-t)/ramp)
const crossed=(t:number,dt:number,at:number)=>t>=at&&t-dt<at
function part(p:Pen,name:string,parent?:T.Group){
 const g=p.finish()
 g.name=name
 g.children.forEach(o=>o.castShadow=false)
 parent?.add(g)
 return g
}
function stand(p:Pen,r:number,c:number){
 p.cyl(0,.043,0,r,r*.94,.086,c,32)
 p.cyl(0,.088,0,r,r,.022,brass,32,0,0,lit)
 p.cyl(0,.125,0,r*.89,r*.97,.057,c,32)
}
// Short rolled-paper collars make the jet source readable in the equipment preview.
// The dark cap and brass foil lip sit flush with the local particle origin.
function port(p:Pen,[x,y,z]:V,[dx,dy,dz]:V,r=.04){
 const d=Math.hypot(dx,dy,dz)
 const at=(q:number):V=>[x+dx*q/d,y+dy*q/d,z+dz*q/d]
 p.line(at(-2.68*r),at(-.34*r),r,paper,14,.97)
 p.line(at(-1.98*r),at(-1.48*r),r*1.03,ruby,14)
 p.line(at(-.48*r),at(-.04*r),r*1.07,brass,14)
 p.line(at(-.1*r),at(0),r*.77,0x241417,14)
}
function trim(p:Pen,r:number,c:number){
 for(let i=0;i<20;i++){
  const a=i*PI/10
  p.box(r*sin(a),.045,r*cos(a),.048,.048,.012,i%2?c:brass,0,a,PI*.25)
 }
}
// 09. A telescoping lens, two exposures and a little instant print of the twin pagodas.
function instant():FestivalToy{
 const p=new Pen(),rng=random(1099)
 stand(p,.41,blue)
 p.box(0,.163,0,.564,.047,.284,blue)
 p.box(0,.46,0,1,.57,.39,0x3ac4c8)
 p.box(0,.75,0,.98,.13,.375,ivory)
 p.box(.23,.86,0,.38,.13,.27,blue)
 p.box(.23,.86,-.14,.28,.083,.016,ice,0,0,0,lit)
 p.cyl(-.32,.846,0,.065,.065,.065,rose,16)
 trim(p,.406,ivory)
 for(const s of [-1,1]){
  port(p,[.465*s,.895,.026],[s*.428,1,0])
  for(let j=0;j<5;j++)p.box(s*.46,.298+j*.046,-.192,.066,.013,.012,brass)
 }
 for(const s of [-1,1]){
  p.box(s*.475,.46,.002,.09,.555,.34,blue)
  p.cyl(s*.397,.616,-.203,.053,.053,.03,brass,14,PI/2)
  p.cyl(s*.397,.616,-.227,.039,.039,.02,s===1?white:ruby,14,PI/2,0,lit)
 }
 p.box(0,.248,-.207,.76,.1,.034,blue)
 p.box(0,.248,-.228,.66,.025,.014,ink)
 for(let i=0;i<5;i++)p.box((i-2)*.045,.713,-.199,.045,.2,.013,paints[i],0,0,0,lit)
 const model=part(p,'海蓝相机')
 for(const [z,r,c] of [[0,.218,blue],[-.046,.203,ivory],[-.086,.165,rose],[-.114,.148,ink],[-.14,.099,blue]]){
  p.cyl(0,0,z,r,r,.052,c,28,PI/2)
 }
 p.ball(.036,.036,-.167,.029,.029,.012,white,1,lit)
 const lens=part(p,'伸缩镜头',model)
 lens.position.set(0,.5,-.21)
 p.box(0,0,0,.48,.384,.014,ivory,0,0,0,lit)
 p.box(0,.028,-.01,.416,.26,.01,0x215276,0,0,0,lit)
 p.ball(0,.082,-.021,.04,.04,.009,lemon,1,lit)
 for(const s of [-1,1]){
  p.box(s*.11,-.015,-.021,.059,.176,.01,brass,0,0,0,lit)
  for(let j=0;j<5;j++)p.box(s*.11,-.07+j*.04,-.031,.125-j*.011,.014,.01,ink)
 }
 const print=part(p,'双塔纪念相片',model)
 print.position.set(0,.248,-.243)
 print.scale.y=.001
 print.visible=false
 return {model,animate(t,dt,f){
  const u=t%6
  lens.position.z=-.21-.104*pulse(u,.1,5.8)
  print.visible=u>1.34&&u<5.9
  const h=pulse(u,1.34,5.9,.76)
  print.scale.y=Math.max(.001,h)
  print.position.set(0,.248-.126*h,-.243-.17*h)
  print.rotation.x=.9*h
  const shot=u-1.25,second=t>=6
  if(crossed(u,dt,1.25)){
   f.sound('pop')
   for(let i=0;i<96;i++){
    const a=tau*rng(),r=1+rng()*4
    f.spark(.23,.87,-.17,cos(a)*r,1.25+sin(a)*r,-.35-rng()*2.6,silver,.065+rng()*.073,.19+rng()*.32,9.8,.55,3)
   }
  }
  if(shot>=0&&shot<.22){
   const hot=1-ease(shot/.22)
   f.nozzle?.(.23,.86,-.16,1570*hot,silver)
   f.dot(.23,.86,-.16,white,3.76,hot,1)
   f.dot(0,.5,-.524,ice,1.08,hot)
  }
  // A short sputter gives way to a dense white fan. The second exposure
  // carries a finer, longer stream of amber embers behind the flash.
  for(const s of [-1,1]){
   const flicker=.97+.062*sin(22*t+s)+.04*sin(41*t-3*s)
   const strength=.35*pulse(u,.015,1.27,.28)+pulse(u,1.19,5.76,.19)*(.66+.34*ease((4.47-u)*.64))
   const hot=strength*flicker
   if(hot<.03)continue
   jet(f,t,dt,rng,.465*s,.895,.026,s*2.24*hot,(second?6.4:6.9)*hot,.14,
    second?.36:.29,hot*272,.73,second&&shot>.5?0xffd389:silver,second?'willow':'fine')
   if(shot>=0&&shot<2.95)jet(f,t,dt,rng,.465*s,.895,.026,s*2.01,5.5,-.09,.51,51,.51,silver,'crackle')
  }
 }}
}
// A small carved pony. Local nose points left, with legs and mane in a walking pose.
function pony(p:Pen,hair:number,body:number){
 p.ball(0,0,0,.335,.166,.16,body,2)
 p.line([-.205,.01,0],[-.33,.28,0],.151,body,12,.66)
 p.ball(-.346,.29,0,.16,.139,.116,body,2)
 p.ball(-.474,.233,0,.114,.083,.091,0xffb59f,1)
 p.ball(.014,.113,0,.138,.067,.177,hair,1)
 for(const s of [-1,1]){
  p.ball(-.37,.307,.104*s,.033,.04,.015,ink,1)
  p.ball(-.38,.32,.119*s,.01,.011,.005,ivory,1,lit)
  p.line([-.301,.38,.058*s],[-.269,.509,.091*s],.056,body,9,.06)
  p.line([-.482,.273,s*.069],[-.341,.24,s*.117],.009,brass)
  p.ball(.018,.071,.161*s,.083,.08,.022,brass,1)
  for(const k of [-1,1]){
   const x=k*.198,y=-.307+(s*k>0?.079:0),z=s*.084
   p.line([x,-.056,z],[x+.061*s,y,z],.059,body,8,.64)
   p.cyl(x+.061*s,y-.016,z,.05,.055,.067,brass)
  }
 }
 for(let j=0;j<5;j++){
  p.ball(-.36+.068*j,.396-.02*j*j,0,.089,.082,.093,j%2?hair:blush,1)
  p.ball(.292+.047*j,.053-.017*j*j,0,.089,.092,.075,j%2?hair:blush,1)
 }
}

function unicorn():FestivalToy{
 const p=new Pen(),rng=random(1103)
 stand(p,.512,0x753c9b)
 trim(p,.507,blush)
 p.cyl(0,.186,0,.312,.362,.078,0xb2cffa,20)
 for(let i=0;i<11;i++)p.ball(.39*sin(i*tau/11),.158,.39*cos(i*tau/11),.128,.082,.103,i%2?ivory:0xb2cffa,1)
 const model=part(p,'云朵底座')
 pony(p,lilac,0xffede2)
 // The horn and both stamped wings travel with the original carved horse.
 p.line([-.423,.376,0],[-.538,.596,0],.056,lemon,9,.52)
 for(let i=0;i<4;i++)p.ball(-.435-i*.024,.401+.047*i,0,.055-i*.007,.012,.052-i*.007,brass,1)
 port(p,[-.556,.628,0],[-.47,1,0],.034)
 for(const s of [-1,1]){
  for(let i=0;i<5;i++){
   const h=.255+.055*i
   p.line([-.064,.054,.119*s],[.366-i*.074,h,.409*s],.069,i%2?ivory:0xffabdb,8,.28)
   p.line([-.046,.067,.159*s],[.371-i*.074,h,.444*s],.014,brass,6,.34)
  }
  port(p,[.06,.538,.463*s],[0,1,.52*s],.043)
 }
 const horse=part(p,'追月独角兽',model)
 horse.rotation.y=-.92;horse.position.y=.566
 horse.updateMatrix()
 const xyz=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).applyMatrix4(horse.matrix)
 const horn=xyz(-.556,.628,0)
 const wings=[-1,1].map(s=>({
  origin:xyz(.06,.538,.463*s),
  axis:new T.Vector3(0,0,s).applyQuaternion(horse.quaternion)
 }))
 return {model,animate(t,dt,f){
  const centre=pulse(t,0,3.71,.42)+pulse(t,7.96,11.6,.52)
  if(centre>.01){
   const power=(.81+.21*sin(2.3*t)**2)*centre
   jet(f,t,dt,rng,horn.x,horn.y,horn.z,-1.36*power,6.74*power,-1.58*power,.23,368*power,.84,silver)
   jet(f,t,dt,rng,horn.x,horn.y,horn.z,-1.1*power,7*power,-1.32*power,.144,25*power,.73,0xff4665,'pearl')
  }
  for(let i=0;i<2;i++){
   const s=i?1:-1,{origin:o,axis}=wings[i]
   const sweep=pulse(t,2.18+i*1.92,4.8+i*1.92,.47),duet=pulse(t,6.16+i*.16,11.72-i*.17,.36)
   const hot=Math.max(sweep,duet)*(.93+.056*cos(5.1*t+s)+.038*sin(19.4*t))
   if(hot<.015)continue
   const height=hot*(t<7.8?6.31:5.1)
   jet(f,t,dt,rng,o.x,o.y,o.z,3.03*axis.x*hot,height,3.03*axis.z*hot,.24,
    (centre>.05?141:254)*hot,.83,silver,t>8.5?'crackle':'fine')
   jet(f,t,dt,rng,o.x,o.y,o.z,2.67*axis.x*hot,height*.94,2.67*axis.z*hot,.19,25*hot,.75,i?0x64ffb2:0xff6696,'pearl')
  }
 }}
}
function flowerDoll():FestivalToy{
 const p=new Pen(),rng=random(2003)
 stand(p,.39,jade)
 trim(p,.386,rose)
 p.cyl(0,.346,0,.166,.321,.43,ruby,20)
 p.cyl(0,.184,0,.318,.328,.046,brass,20,0,0,lit)
 p.cyl(0,.385,0,.233,.247,.036,mint,20)
 p.ball(0,.792,0,.35,.345,.322,ink,2)
 p.ball(0,.724,-.139,.29,.268,.238,0xffc49c,2)
 p.ball(0,1.053,.113,.238,.193,.213,ink,2)
 for(const s of [-1,1]){
  p.line([s*.145,.513,0],[s*.289,.365,-.109],.096,jade,10,1.22)
  p.ball(s*.277,.341,-.204,.064,.064,.059,0xffb491,1)
  p.ball(s*.116,.735,-.35,.032,.05,.023,ink,1)
  p.ball(s*.124,.753,-.369,.012,.013,.009,white,1,lit)
  p.ball(s*.194,.65,-.307,.046,.028,.011,rose,1,undefined,-.51*s)
  p.ball(s*.154,.937,-.199,.175,.115,.152,ink,2)
  p.line([s*.32,.813,-.124],[s*.32,.592,-.124],.01,brass,7,1,lit)
  p.ball(s*.32,.583,-.124,.033,.055,.033,gold,1,lit)
  p.line([.036*s,.642,-.363],[0,.629,-.362],.009,ruby)
 }
 for(const s of [-1,1]){
  p.line([s*.152,.459,-.126],[s*.05,.263,-.274],.019,brass)
  p.ball(s*.07,.266,-.264,.031,.039,.021,blush,1)
 }
 const model=part(p,'簪花姑娘')
 for(let j=0;j<12;j++){
  const a=tau*j/12,x=.352*cos(a),z=.352*sin(a),y=.997+.036*cos(2*a)
  for(let k=0;k<5;k++){
   const b=tau*k/5,r=.077*cos(b)
   p.ball(x+r*cos(a),y+.076*sin(b),z+r*sin(a),.06,.057,.057,paints[j%6],1)
  }
  p.ball(x*1.15,y,z*1.15,.046,.046,.046,lemon,1,lit)
  if(j%3===0)port(p,[.424*cos(a),y+.13,.424*sin(a)],[.72*cos(a),1,.72*sin(a)],.036)
 }
 const wreath=part(p,'蟳埔簪花围',model)
 const salvos=[.84,1.61,2.53,3.35,4.14,5.35,6.45,7.51,8.49,9.27,10.33,11.04]
 return {model,animate(t,dt,f){
  // Two opposite pairs of sparks rotating with the sculpted headdress.
  const rev=2.55*t-1.14*sin(t*.9)-.13*sin(3.4*t)
  const volley=salvos.some(at=>crossed(t,dt,at))
  wreath.rotation.y=rev
  for(let j=0;j<4;j++){
   const q=j*PI/2,b=q-rev,c=cos(b),s=sin(b)
   const pair=j%2,late=pulse(t,7.07+pair*.14,11.71-pair*.26,.54)
   const open=pulse(t,.05+pair*2.97,3.86+pair*3.88,.48)
   const hot=Math.max(late,open)*(.9+.07*sin(t*9.7+j)+.03*cos(t*49.1))
   if(hot<.01)continue
   const x=.424*c,y=1.127+.036*cos(2*q),z=.424*s
   const speed=late>0?3.33:2.59
   const vx=(speed*c-.46*s)*hot,vz=(speed*s+.46*c)*hot,vy=(pair?4.61:5.64)*hot
   jet(f,t,dt,rng,x,y,z,vx,vy,vz,.22,hot*(late>0?149:235),.8,pair?0xffc864:silver,pair?'willow':'fine')
   if(pair===0)jet(f,t,dt,rng,x,y,z,vx,vy+.28,vz,.19,18*hot,.6,0xff3058,'pearl')
   if(pair===1&&late>.1)jet(f,t,dt,rng,x,y,z,vx,vy,vz,.41,37*hot,.48,amber,'crackle')
   // The bright, fast kernels break into separate florets close to their apex.
   if(volley&&hot>.6)for(let i=0;i<3;i++){
    const a=b+(i-1)*.34,r=2.1+rng()*1.18
    f.spark(x,y,z,r*cos(a),5.71+1.73*rng(),r*sin(a),i===1?ivory:amber,.124,.43+.16*rng(),9.8,.48,3.6,Burn.Split)
   }
  }
 }}
}

// 12. A solid cut-paper red-brick house. Fire travels across its curved
// ridge as separate corner, centre and rear eave fountains catch in turn.
function courtyard():FestivalToy{
 const p=new Pen(),rng=random(953),tile=0x29616c,brown=0x732525,granite=0xc6ac8d
 p.box(0,.073,0,1.14,.146,.713,0x616174)
 p.box(0,.144,0,1.17,.041,.739,granite)
 p.box(0,.385,0,1.025,.452,.573,0xe0a377)
 // The stretcher bond is relief geometry on all four walls, including the gables.
 for(let j=0;j<8;j++){
  for(const s of [-1,1]){
   for(let i=0;i<10;i++){
    const x=(i-4.5)*.1+(j%2)*.038
    if(s<0&&Math.abs(x)<.118)continue
    p.box(x,.191+.052*j,s*.289,.095,.047,.016,(i+j)%3?0xb93b23:0xde562d)
   }
   for(let i=0;i<5;i++)p.box(.513*s,.191+.052*j,(i-2)*.106,.016,.047,.101,(i+j)%2?0xc73f23:0xe36a4d)
  }
 }
 p.box(0,.351,-.301,.239,.403,.036,ink)
 for(const s of [-1,1]){
  p.box(.055*s,.351,-.324,.1,.375,.018,brown)
  p.ball(.023*s,.356,-.338,.011,.015,.011,brass,1,lit)
  p.box(.142*s,.358,-.332,.047,.407,.053,ruby)
  p.box(.476*s,.376,-.32,.068,.43,.041,granite)
  p.box(.315*s,.391,-.315,.184,.213,.038,tile)
  p.box(.315*s,.391,-.336,.149,.175,.008,0xffbd54,0,0,0,lit)
  for(const k of [-1,1]){
   p.box(.315*s+k*.029,.391,-.346,.012,.18,.011,ink)
   p.box(.315*s,.391+k*.031,-.346,.152,.014,.011,ink)
  }
  // Lacquered lanterns under the porch brackets.
  p.line([.191*s,.646,-.373],[.191*s,.502,-.373],.005,brass)
  p.ball(.191*s,.485,-.373,.052,.068,.05,0xf0311e,2,lit)
  for(const y of [.421,.549])p.cyl(.191*s,y,-.373,.029,.029,.012,brass,10)
  p.cyl(.191*s,.39,-.373,.009,.016,.051,ruby,7)
 }
 p.box(0,.57,-.321,.318,.077,.043,brass)
 p.box(0,.57,-.347,.292,.056,.014,0x124a4b)
 for(const i of [-1,0,1])p.box(i*.083,.571,-.356,.031,.031,.009,lemon,0,0,.785,lit)
 p.box(0,.151,-.369,.334,.085,.141,granite)
 p.box(0,.084,-.419,.398,.077,.132,0x9b8778)
 p.box(0,.624,0,1.1,.059,.681,brown)
 p.box(0,.654,0,1.107,.019,.704,ivory)
 // Pan tiles follow an upswept roofline. Gold caps pick out the swallowtails.
 for(let i=-12;i<=12;i++){
  const x=i*.046,rise=.094*(i/12)**4
  for(const s of [-1,1]){
   const c=i%2?tile:0x193e54
   p.box(x,.742+rise,.187*s,.047,.042,.457,c,.454*s)
   p.line([x,.858+rise,0],[x,.682+rise,.383*s],.016,tile,7)
   p.ball(x,.679+rise,.389*s,.021,.021,.017,i%2?brass:ivory,0)
  }
 }
 for(const s of [-1,1]){
  p.line([0,.867,0],[s*.367,.881,0],.041,ivory,8)
  p.line([s*.367,.881,0],[s*.529,.977,0],.041,ruby,9,.77)
  p.line([s*.529,.977,0],[s*.6,1.098,0],.032,brass,8,.13)
  for(const d of [-1,1]){
   port(p,[.517*s,.826,.317*d],[s*.36,1,d*.26],.039)
  }
 }
 port(p,[0,.988,0],[0,1,0],.049)
 const model=part(p,'双燕尾 · 红砖厝')
 return {model,animate(t,dt,f){
  for(const s of [-1,1]){
   for(const d of [-1,1]){
    const start=d<0?(s<0?.03:.87):(s>0?3.23:4.02)
    const first=pulse(t,start,start+3.79,.38)
    const run=pulse(t,7.79+.29*(s+d),11.42+.17*d,.53)
    const power=Math.max(first,run)*(.94+.052*sin(12*t+3*s)+.03*cos(38*t+d))
    if(power<.02)continue
    const v=(d<0?5.28:6.63)*power
    jet(f,t,dt,rng,.517*s,.826,.317*d,s*2.2*power,v,d*1.51*power,.188,
      power*(run>0?114:154),d<0?.8:1.02,d<0?amber:silver,d<0?'willow':'fine')
   }
  }
  const centre=pulse(t,2.43,4.42,.28)+pulse(t,6.41,11.83,.48)
  if(centre>.01){
   const h=(6.37+.49*sin(5.68*t))*centre
   jet(f,t,dt,rng,0,.988,0,.01,h,.07,.15,193*centre,.89,ivory,'fine')
   jet(f,t,dt,rng,0,.988,0,.01,h*1.07,.04,.2,42*centre,.75,t<6?0xe63519:0xf43c27,'pearl')
   if(t>8.5)jet(f,t,dt,rng,0,.988,0,0,h,.03,.32,40*centre,.56,amber,'crackle')
  }
 }}
}
// 13. The deck carries the poles. The riders bob independently while the canopy spins.
function carousel():FestivalToy{
 const p=new Pen(),rng=random(315)
 stand(p,.736,ruby)
 trim(p,.728,ivory)
 p.cyl(0,.73,0,.152,.182,1.12,blue,24)
 for(const y of [.244,.259,.368,1.04,1.127])p.cyl(0,y,0,.188,.188,.038,y===.259?rose:brass,24,0,0,lit)
 const model=part(p,'旋转木马')
 p.cyl(0,.241,0,.662,.669,.055,0xffb395,32)
 p.cyl(0,.242,0,.673,.673,.018,ivory,32,0,0,lit)
 for(let i=0;i<4;i++){
  const a=tau*i/4
  p.cyl(.455*cos(a),.666,.455*sin(a),.016,.016,.925,lemon,10,0,0,lit)
 }
 const deck=part(p,'木马转盘',model)
 p.cyl(0,.181,0,.712,.712,.077,ruby,36)
 p.cyl(0,.194,0,.714,.714,.012,brass,36)
 for(const s of [-1,1])port(p,[.752*s,.181,0],[.59*s,.18,-s],.047)
 const wheel=part(p,'双喷地转轮',model)
 const horses:T.Group[]=[]
 for(let i=0;i<4;i++){
  const a=tau*i/4
  pony(p,[rose,jade,blue,lilac][i],i%2?0xffc9ae:ivory)
  const h=part(p,'小木马',deck)
  h.position.set(.455*cos(a),.598,.455*sin(a))
  h.rotation.y=-a+PI/2;h.scale.setScalar(.638);horses.push(h)
 }
 for(let i=0;i<16;i++){
  const a=i*tau/16,b=a+PI/16
  const wedge=new T.CylinderGeometry(.115,.755,.306,3,1,false,a,tau/16)
  p.primitive(wedge,0,1.306,0,1,1,1,i%2?ruby:ivory)
  wedge.dispose()
  p.ball(.678*sin(b),1.122,.678*cos(b),.14,.111,.068,i%2?rose:0x169c9b,1,undefined,b)
  p.ball(.75*sin(b),1.114,.75*cos(b),.046,.046,.046,lemon,1,lit)
  p.line([.755*sin(a),1.153,.755*cos(a)],[.115*sin(a),1.459,.115*cos(a)],.011,brass,6,1,lit)
 }
 p.cyl(0,1.155,0,.753,.753,.026,gold,40,0,0,lit)
 p.ball(0,1.473,0,.116,.093,.116,brass,2,lit)
 port(p,[0,1.633,0],[.249,1,0],.056)
 const roof=part(p,'条纹篷顶',model)
 return {model,animate(t,dt,f){
  const start=ease(t/1.8),angle=t*1.81*start
  deck.rotation.y=angle;roof.rotation.y=angle*.65
  horses.forEach((h,i)=>{
   h.position.y=.598+.101*start*sin(t*5.42+i*1.67)
   h.rotation.z=.108*start*cos(t*5.42+i*1.67)
  })
  const glow=pulse(t,0,12,.55)
  for(let j=0;j<16;j++){
   const a=(j+.5)*tau/16+roof.rotation.y
   f.dot(.767*sin(a),1.114,.767*cos(a),lemon,.145,glow*(.54+.21*sin(j+t*9)))
  }
  // The lower wheel has its own bearing. The jets are tangential to the rim;
  // released sparks travel ballistically while the next nozzle swings around.
  const q=-t*9.26*ease(t/1.52)-.28*sin(4.1*t),c=cos(q),s=sin(q)
  wheel.rotation.y=q
  const low=pulse(t,.05,11.47,.49)*(.89+.11*sin(6.21*t)**2)
  if(low>.01)for(const side of [-1,1]){
   const speed=low*side*(t<5?4.8:4.13)
   jet(f,t,dt,rng,.752*c*side,.181,-.752*s*side,speed*(.59*c-s),1.08*low,-speed*(.59*s+c),
    .145,low*(t<4?264:193),.51,side===1?amber:copper)
  }
  const top=pulse(t,3.83,11.83,.56)*(.86+.14*cos(4.7*t)**2)
  if(top<.01)return
  const vx=1.54*cos(roof.rotation.y)*top,vz=-1.54*sin(roof.rotation.y)*top
  jet(f,t,dt,rng,0,1.633,0,vx,6.32*top,vz,.19,283*top,.92,t<8?amber:silver,'willow')
  if(t>7.67)jet(f,t,dt,rng,0,1.633,0,vx,5.58*top,vz,.37,71*top,.52,amber,'crackle')
 }}
}
// 14. Bubble centres stay in local space so pointer rays and walk-through contacts agree.
function bubbleDragon():FestivalToy{
 const p=new Pen(),rng=random(1417)
 const lime=0x50c492,foam=0xffffcc
 stand(p,.451,0x1b898f)
 trim(p,.448,lemon)
 p.ball(0,.493,.058,.365,.396,.346,lime,2)
 p.ball(0,.439,-.119,.256,.29,.209,foam,2)
 p.line([0,.376,.15],[.307,.257,.491],.183,lime,10,.57)
 p.line([.307,.257,.491],[.61,.372,.48],.109,lime,10,.032)
 for(const s of [-1,1]){
  p.ball(s*.242,.211,-.132,.16,.099,.197,0x2d9c7e,2)
  p.ball(s*.328,.502,-.17,.109,.145,.115,lime,1)
  for(let j=0;j<3;j++)p.ball(s*.242+(j-1)*.067,.213,-.291,.036,.041,.053,ivory,1)
  // Round firecracker cases cradled in the dragon's paws.
  p.line([.312*s,.379,-.259],[.423*s,.653,-.218],.066,ruby,14)
  for(const k of [0,1,2])p.line([s*(.321+k*.027),.404+k*.068,-.255+k*.01],
   [s*(.329+k*.027),.424+k*.068,-.252+k*.01],.068,brass,14)
  port(p,[.453*s,.724,-.207],[.395*s,1,.15],.055)
 }
 const model=part(p,'吹泡泡的小龙')
 p.ball(0,0,0,.389,.363,.373,lime,3)
 p.ball(0,-.065,-.238,.277,.154,.209,0xbaf694,2)
 for(const s of [-1,1]){
  p.line([.228*s,.235,0],[.339*s,.421,.037],.097,lemon,10,.069)
  p.ball(.188*s,.073,-.303,.086,.111,.04,ivory,2,undefined,-s*.42)
  p.ball(.18*s,.059,-.342,.043,.073,.025,ink,2)
  p.ball(.166*s,.087,-.363,.017,.02,.012,white,1,lit)
  p.ball(.251*s,-.039,-.302,.056,.038,.027,rose,1,undefined,-s*.49)
  p.ball(.054*s,-.023,-.443,.019,.014,.011,jade,1)
 }
 for(let j=0;j<4;j++)p.ball(0,.362*cos(.52*j),.375*sin(.52*j),.056,.094,.098,0xff8066,1)
 port(p,[0,.523,.061],[0,1,.09],.055)
 const head=part(p,'翘角小龙头',model)
 head.position.y=.871
 const lips=new T.TorusGeometry(.079,.029,8,18)
 p.primitive(lips,0,0,0,1,1,1,0xe76552)
 lips.dispose()
 p.cyl(0,0,0,.065,.065,.03,ink,18,PI/2)
 const mouth=part(p,'泡泡口',head)
 mouth.position.set(0,-.119,-.427)
 // Sample the animated lip's position at birth. Evaluate later drift analytically so
 // both low frame rates and scrubbing a preview land on the same bubble centres.
 const interval=.907
 const bubbles=Array.from({length:12},(_,i)=>{
  const at=.36+i*interval
  const start=mouth.position.clone().applyEuler(new T.Euler(.117+.102*cos(at*4.5),.46*sin(3.61*at),0))
  start.y+=.871+.044*sin(5.2*at)
  return {at,start,c:i%2?ice:mint,p:new T.Vector3(),r:0,burst:false,hit:false,
   radius:.099+.119*rng(),speed:.46+.33*rng(),side:(i%2?1:-1)*(.25+.3*rng()),phase:rng()*tau}
 })
 const crown=new T.Vector3()
 function interact(ray:T.Ray){
  let near=Infinity,best:typeof bubbles[number]|undefined
  for(const b of bubbles){
   if(b.r<.05||b.hit||b.burst||ray.distanceSqToPoint(b.p)>(b.r+.041)**2)continue
   const dist=ray.origin.distanceToSquared(b.p)
   if(dist<near){near=dist;best=b}
  }
  if(!best)return false
  best.hit=true;return true
 }
 function touch(point:T.Vector3){
  let hit=false
  for(const b of bubbles){
   if(b.r<.05||b.hit||b.burst)continue
   const dy=b.p.y-clamp(b.p.y,point.y+.22,point.y+1.46)
   if((point.x-b.p.x)**2+dy*dy+(point.z-b.p.z)**2<(.256+b.r)**2)hit=b.hit=true
  }
  return hit
 }
 return {model,interact,touch,animate(t,dt,f){
  head.position.y=.871+.044*sin(5.2*t)
  head.rotation.y=.46*sin(3.61*t);head.rotation.x=.117+.102*cos(t*4.5)
  mouth.scale.y=.94+.27*sin(t*tau/interval)
  crown.set(0,.523,.061).applyEuler(head.rotation).add(head.position)
  const heat=pulse(t,.04,11.79,.63)*(.91+.063*sin(8.3*t)+.049*sin(37*t))
  if(heat>.01){
   const {x,y,z}=crown
   const vx=.6*sin(3.61*t)*heat,vz=1.21*heat
   // Dense silver spray above the head with small snapping gold stars.
   jet(f,t,dt,rng,x,y,z,vx,6.62*heat,vz,.32,heat*(t<3?307:250),.79,silver)
   jet(f,t,dt,rng,x,y,z,vx,5.44*heat,vz,.49,heat*(t<3?97:214),.45,t<6?ivory:amber,'crackle')
   for(let i=Math.floor(10*heat*dt+rng());i>0;i--){
    f.spark(x,y,z,vx+rng()-.5,2.9*heat+rng(),vz+.58,silver,.98+.33*rng(),2.18,-1.16,2.86,0,Burn.Smoke,dt*rng())
   }
  }
  for(const s of [-1,1]){
   const play=pulse(t,1.75+s*.41,5.3+s*.53,.37)+pulse(t,6.54-s*.38,11.53-s*.275,.43)
   const hot=play*(.94+.064*sin(t*14+s))
   if(hot<.01)continue
   jet(f,t,dt,rng,.453*s,.724,-.207,s*2.23*hot,5.4*hot,.86*hot,.28,121*hot,.82,s<0?amber:0xffcf80)
  }
  for(const b of bubbles){
   const u=t-b.at
   if(u<0||b.burst)continue
   b.p.x=b.start.x+u*b.side+.0525*(cos(b.phase)-cos(4*u+b.phase))
   b.p.y=b.start.y+u*b.speed+.04*sin(4*u)
   b.p.z=b.start.z-u*.427-.142*(sin(2.25*u+b.phase)-sin(b.phase))
   b.r=b.radius*ease(u/.32)
   const {x,y,z}=b.p
   if(b.hit||u>2.77||t>11.27+b.radius){
    b.burst=true
    if(b.hit)f.sound('pop')
    for(let i=0;i<11;i++){
     const a=rng()*tau,v=.5+.72*rng()
     f.spark(x+b.r*cos(a),y+b.r*sin(a),z,v*cos(a),v*sin(a),rng()-.5,i%2?ivory:b.c,.062,.29,6.3,.73,1)
    }
   }else{
    f.dot(x,y,z,b.c,b.r*2,.65,3)
    f.dot(x+b.r*.42,y+b.r*.44,z-.75*b.r,white,b.r*.27,.72)
   }
  }
 }}
}
export function makeToy(id:number):FestivalToy{
 switch(id){
  case 9:return instant()
  case 10:return unicorn()
  case 11:return flowerDoll()
  case 12:return courtyard()
  case 13:return carousel()
  case 14:return bubbleDragon()
  default:throw new RangeError('Invalid festival toy: '+id)
 }
}
