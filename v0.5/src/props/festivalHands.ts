import * as T from 'three'
import {Pen,PI,sin,cos,clamp,lit,random} from '../geometry'
import {duration,type FestivalToy,type FX} from './festivalTypes'
import {jet} from './festivalBurn'
import {sword} from './festivalTorch'

// Model space follows the avatar: Y up, Z forward, origin at the main fist.
// Only solid pieces that actually move get a separate group.
const tau=2*PI, gold=0xffbd43, honey=0xff8427, ivory=0xffefba, white=0xfffaf4
const ink=0x233151, jade=0x15b59e, deep=0x145765, aqua=0x62faff
const red=0xe33242,rose=0xff5686, blush=0xffb5cc, purple=0x9965ed
const enamel=new T.MeshLambertMaterial({vertexColors:true,emissive:0x261432,emissiveIntensity:.28})
const crystal=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,opacity:.24})
const foil=new T.MeshPhongMaterial({vertexColors:true,specular:0xb6a17d,shininess:38})
const leaf=new T.IcosahedronGeometry(1,1)
const spectrum=[0xff4773,0xff853b,0xffdc50,0x6df594,0x46eaff,0x8b84ff,0xff83da]
const unit=(v:number)=>clamp(v,0,1)
function smooth(v:number){
 v=unit(v)
 return v*v*(3-2*v)
}
function addPart(model:T.Group,p:Pen,x:number,y:number,z:number){
 const part=p.finish()
 part.position.set(x,y,z)
 model.add(part)
 return part
}
function grip(p:Pen,x:number,color:number,h=.23){
 p.cyl(x,h*.5-.076,0,.019,.024,h+.12,color,12,0,0,enamel)
 for(const y of [-.118,.09,h-.029])p.cyl(x,y,0,.026,.026,.022,gold,12,0,0,enamel)
 p.ball(x,-.143,0,.033,.024,.033,gold,1,enamel)
}
const brass=0xcb863b, paper=0xd8ad74, silver=0xfff1ca, ember=0xff922b
const burn=(t:number,start:number,end:number,rise=.28,fade=.46)=>smooth((t-start)/rise)*smooth((end-t)/fade)
type Vec=[number,number,number]
type Port=ReturnType<typeof port>

// A rolled paper sleeve, crimped foil lip and recessed dark opening. Keep the tip
// and the spray axis in the same local coordinates as the rotating hardware.
function port(p:Pen,rng:()=>number,base:Vec,velocity:Vec,r:number,wrap:number){
 const origin=new T.Vector3(...base),v=new T.Vector3(...velocity)
 const axis=v.clone().normalize(),tip=origin.clone().addScaledVector(axis,2.7*r)
 const at=(n:number):Vec=>[base[0]+axis.x*r*n,base[1]+axis.y*r*n,base[2]+axis.z*r*n]
 p.line(at(-.45),at(2.1),r,wrap,12,.97,enamel)
 p.line(at(.15),at(.56),r*1.06,brass,12,1,foil)
 p.line(at(1.44),at(1.7),r,paper,12,1,enamel)
 p.line(at(1.93),at(2.56),r*1.05,0xcba974,12,.96,foil)
 p.line(at(2.56),at(2.68),r*.84,0x8e623c,12,.91,enamel)
 p.line(at(2.68),at(2.7),r*.63,0x221912,12,1,enamel)
 const point=new T.Vector3(),speed=new T.Vector3()
 return (fx:FX,t:number,dt:number,power:number,spread:number,rate:number,life:number,
  color:number,kind:Parameters<typeof jet>[14]='fine',rotor?:T.Group)=>{
  if(power<.025)return
  point.copy(tip)
  speed.copy(v).multiplyScalar(.32+.68*power)
  if(rotor){
   point.applyQuaternion(rotor.quaternion).add(rotor.position)
   speed.applyQuaternion(rotor.quaternion)
  }
  jet(fx,t,dt,rng,point.x,point.y,point.z,speed.x,speed.y,speed.z,spread,rate*power,life,color,kind)
 }
}

function bouquet():FestivalToy{
 const p=new Pen(),rng=random(2041)
 // Flared pleated paper, gilt edging, ribbon and satin knot.
 p.cyl(0,-.039,0,.037,.062,.23,0x852648,12,0,0,enamel)
 p.cyl(0,.25,0,.223,.041,.35,0xc61e47,12,0,0,enamel)
 p.cyl(0,.416,0,.225,.215,.02,gold,12,0,0,enamel)
 p.cyl(0,.37,0,.241,.102,.154,blush,14,0,0,enamel)
 for(let i=0;i<12;i++){
  const a=tau*i/12,dx=sin(a),dz=cos(a)
  p.line([dx*.043,.088,dz*.043],[dx*.208,.414,dz*.208],.0035,i%2?rose:gold,5,1,enamel)
  p.primitive(leaf,.205*dx,.462,.205*dz,.028,.086,.014,i%2?jade:deep,.38,a,0,enamel)
 }
 p.cyl(0,.1,0,.06,.048,.042,gold,12,0,0,enamel)
 for(const s of [-1,1]){
  p.ball(.052*s,.11,-.057,.062,.038,.023,rose,1,enamel)
  p.box(.048*s,.038,-.06,.038,.158,.012,red,0,0,.5*s,enamel)
 }
 p.ball(0,.1,-.072,.029,.028,.023,ivory,1,lit)
 const flowers:Port[]=[],end=duration(1)
 for(let j=0;j<8;j++){
  const a=j*tau/7,r=j?.165:0,x=sin(a)*r,z=cos(a)*r
  const y=j?.476:.546
  p.cyl(x,(y+.408)/2,z,.034,.028,y-.408,deep,9,0,0,enamel)
  p.cyl(x,y-.018,z,.062,.031,.038,jade,9,0,0,enamel)
  for(let i=0;i<10;i++){
   const angle=i*2.4,rad=.014+.0038*i
   const c=i<3?0xba123f:i<6?red:j%3===1?blush:rose
   p.primitive(leaf,x+rad*sin(angle),y+.024-.003*i,z+rad*cos(angle),.037,.047,.017,c,.22+.052*i,angle,.31,enamel)
  }
  flowers.push(port(p,rng,[x,y+.034,z],[x*10,j?5.3:6.2,1.35+z*5],.016,0x9b2132))
 }
 const model=p.finish()
 return {model,animate(t,dt,fx,action){
  for(let i=0;i<flowers.length;i++){
   const fire=flowers[i],age=t-i*.25,peak=smooth((t-end+3.5)*1.7)
   const power=burn(age,0,end-i*.32,.42)*(.77+.11*sin(age*3)+.14*peak+.14*action)
   const redPhase=age%2.65<1.72
   fire(fx,t,dt,power,.16,i?43:76,.64,redPhase?0xff3944:0xff9842,peak>.7?'crackle':'fine')
   if(!i||redPhase)fire(fx,t,dt,power,.27,i?12:28,.79,i?0xffbf50:0xff3851,i?'fine':'pearl')
  }
  if(t>=end-3&&t-dt<end-3)fx.sound('crackle')
 }}
}

function drums():FestivalToy{
 const p=new Pen(),rng=random(2302),model=new T.Group()
 const drums:T.Group[]=[],clappers:T.Group[]=[]
 const jets:Port[]=[],angles=[0,0],end=duration(2)
 for(const x of [0,.64]){
  grip(p,x,red,.26)
  p.line([x,.191,0],[x,.211,-.091],.018,red,10,1,enamel)
  p.line([x,.211,-.091],[x,.365,-.091],.018,red,10,1,enamel)
  p.cyl(x,.365,-.081,.026,.026,.055,brass,12,PI/2,0,foil)
  addPart(model,p,0,0,0)
  p.cyl(0,0,0,.158,.158,.085,red,32,PI/2,0,enamel)
  for(const s of [-1,1]){
   p.cyl(0,0,.04*s,.165,.165,.021,gold,32,PI/2,0,enamel)
   p.cyl(0,0,.055*s,.143,.143,.012,0xc41d30,32,PI/2,0,enamel)
   p.cyl(0,0,.063*s,.047,.047,.01,ivory,16,PI/2,0,enamel)
   for(let i=0;i<16;i++){
    const a=tau*i/16
    p.ball(.133*sin(a),.133*cos(a),.06*s,.009,.009,.006,ivory,0,lit)
    if(i%2===0)p.primitive(leaf,.079*sin(a),.079*cos(a),.064*s,.016,.032,.005,gold,0,0,-a,lit)
   }
   p.ball(0,0,.069*s,.031,.031,.009,jade,1,enamel)
  }
  // Opposing tangents turn the two drums in opposite directions.
  for(const s of [-1,1]){
   const tangent=(x?1:-1)*s
   p.line([.127*s,0,.018],[.163*s,0,.047],.021,brass,10,1,foil)
   jets.push(port(p,rng,[.163*s,0,.047],[0,tangent*2.84,2.13],.019,0x9d1b22))
  }
  const wheel=addPart(model,p,x,.365,0)
  drums.push(wheel)
  for(const side of [-1,1]){
   p.line([0,0,0],[side*.103,-.048,0],.005,red,6,1,enamel)
   p.ball(side*.103,-.048,0,.027,.027,.027,gold,1,enamel)
   clappers.push(addPart(wheel,p,side*.155,0,-.04))
  }
 }
 return {model,support:new T.Vector3(.64,0,0),animate(t,dt,fx,action){
  for(let j=0;j<2;j++){
   const age=t-.43*j,power=burn(age,0,end-j*.43,.82,.68)*(.88+.12*sin(age*4)+action*.18)
   const dir=j?-1:1
   angles[j]+=dir*dt*power*(11+2.4*sin(age*2.1))
   drums[j].rotation.z=angles[j]
   for(let i=0;i<2;i++){
    clappers[2*j+i].rotation.z=-dir*.52*power+.35*sin(age*15+i)*power
    jets[2*j+i](fx,t,dt,power,.14,108,.42,age%3<2?0xffb52f:0xffdb73,t>end-2?'crackle':'fine',drums[j])
   }
  }
 }}
}

function planet():FestivalToy{
 const p=new Pen(),rng=random(12091)
 grip(p,0,purple,.34)
 for(let i=0;i<7;i++)p.cyl(0,.126+.027*i,0,.024,.024,.017,i%2?aqua:blush,10,0,0,lit)
 p.cyl(0,.322,0,.094,.037,.073,0x7455dd,12,0,0,enamel)
 for(const s of [-1,1])p.ball(.053*s,.273,0,.061,.041,.027,rose,1,enamel)
 p.ball(0,.277,-.032,.03,.029,.022,gold,1,lit)
 const cy=.491
 p.cyl(0,cy-.013,0,.026,.036,.318,0x6e47b8,14,0,0,enamel)
 p.ball(0,cy,0,.095,.095,.095,0x386cdb,2,enamel)
 p.ball(0,cy,0,.176,.176,.176,0x60eaff,3,crystal)
 for(const s of [-1,1]){
  for(let i=0;i<7;i++){
   const a=-1.34+i*.091
   p.ball(.169*sin(a)*s,cy+.174*cos(a),-.042*s,.009,.008,.009,white,0,lit)
  }
 }
 const center=port(p,rng,[0,cy+.137,0],[0,6.3,1.48],.024,0x973c89)
 const model=p.finish()
 for(let i=0;i<48;i++){
  const a=tau*i/48,b=tau*(i+1)/48
  p.line([.224*cos(a),0,.224*sin(a)],[.224*cos(b),0,.224*sin(b)],.009,i<24?aqua:gold,6,1,lit)
  if(i%12===0)p.line([.09*cos(a),0,.09*sin(a)],[.224*cos(a),0,.224*sin(a)],.007,brass,8,1,foil)
  if(i%6===0)p.ball(.224*cos(a),0,.224*sin(a),.02,.02,.02,i%12?ivory:rose,1,enamel)
 }
 const jets=[-1,1].map(s=>port(p,rng,[.224*s,0,0],[.9*s,5.45,-.68*s],.018,0x693abc))
 const ring=addPart(model,p,0,cy,0)
 const colors=[0xff5246,0x72ff98,0xffbe4d,0x86bdff,0xff7141],end=duration(3)
 ring.rotation.x=.29
 return {model,animate(t,dt,fx,action){
  const power=burn(t,0,end,.4)*(.92+.09*cos(4*t)+.12*action)
  center(fx,t,dt,power,.15,118,.72,silver)
  ring.rotation.y+=dt*(5+1.4*sin(t*2.5))*power
  for(let i=0;i<2;i++){
   const age=t-.38-.32*i,phase=Math.floor(Math.max(0,age)*1.4)
   const flare=power*smooth(age*3)*(.68+.33*sin(age*8.8))
   jets[i](fx,t,dt,flare,.12,48,.95,colors[(phase+i*2)%colors.length],'pearl',ring)
   jets[i](fx,t,dt,flare,.19,72,.52,0xffbe62,'fine',ring)
  }
 }}
}

function guitar():FestivalToy{
 const p=new Pen(),rng=random(8773)
 // Rounded acoustic silhouette with separate front and back binding.
 const shape=new T.Shape()
 shape.moveTo(-.185,0)
 shape.bezierCurveTo(-.185,.186,-.026,.23,.087,.153)
 shape.bezierCurveTo(.172,.077,.212,.162,.28,.145)
 shape.bezierCurveTo(.44,.119,.44,-.119,.28,-.145)
 shape.bezierCurveTo(.212,-.162,.172,-.077,.087,-.153)
 shape.bezierCurveTo(-.026,-.23,-.185,-.186,-.185,0)
 const body=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:12})
 const tilt=.278
 p.primitive(body,0,0,-.053,1,1,.106,0xac214e,0,0,tilt,enamel)
 for(const s of [-1,1]){
  p.primitive(body,0,0,.053*s-.004,1,1,.008,ivory,0,0,tilt,enamel)
  p.primitive(body,0,0,.06*s-.004,.976,.942,.008,rose,0,0,tilt,enamel)
  for(const [r,c,z] of [[.086,ivory,.066],[.077,0x972f54,.068],[.069,gold,.07],[.062,ink,.072]])
   p.cyl(.155,.045,z*s,r,r,.004,c,30,PI/2,0,enamel)
  p.box(-.034,-.011,.072*s,.039,.127,.021,ink,0,0,tilt,enamel)
  for(let i=0;i<5;i++){
   const a=tau*i/5
   p.primitive(leaf,-.095+.022*cos(a),-.032+.022*sin(a),.067*s,.012,.017,.005,ivory,0,0,a,enamel)
  }
  for(let j=-2;j<=2;j++){
   const y=.013*j
   if(s>0){
    p.line([-.038,-.012+y,.084],[.111,.031+y,.084],.0025,ivory,4,1,foil)
    p.line([.2,.057+y,.084],[.8,.23+y,.084],.0025,ivory,4,1,foil)
   }else p.line([-.038,-.012+y,-.084],[.8,.23+y,-.084],.0025,ivory,4,1,foil)
  }
  for(let j=0;j<12;j++)p.box(.27+j*.042,.077+j*.012,.078*s,.005,.086,.005,gold,0,0,tilt,enamel)
 }
 body.dispose()
 p.box(.515,.148,0,.57,.088,.144,ink,0,0,tilt,enamel)
 p.box(.857,.244,0,.182,.115,.073,0xe03667,0,0,tilt,enamel)
 for(const s of [-1,1])for(let i=0;i<3;i++)
  p.ball(.805+.05*i-.018*s,.232+.014*i+.074*s,0,.022,.022,.023,gold,1,enamel)
 const head=port(p,rng,[.924,.265,.013],[2,6.15,2.8],.022,0xa11333)
 const hole=port(p,rng,[.155,.046,.076],[-.58,3.1,5.15],.03,0x952040)
 const end=duration(4)
 const model=p.finish()
 return {model,grip:new T.Vector3(.075,.022,-.096),support:new T.Vector3(.63,.18,-.09),animate(t,dt,fx,action){
  const beat=.52,measure=beat*2,phase=t%measure,overlap=smooth((t-end+2)*2)
  const a=burn(phase,0,.78,.12,.43),b=burn((phase+beat)%measure,0,.82,.1,.56)
  const power=burn(t,0,end,.16)*(.92+action*.23)
  const neck=power*Math.max(a,.77*overlap)
  const body=power*Math.max(b,.82*overlap)*smooth((t-.33)*6)
  head(fx,t,dt,neck,.17,232,.74,t%3.12<2.08?0xffb037:silver,overlap>.2?'crackle':'fine')
  hole(fx,t,dt,body,.24,185,.56,0xff982c)
  hole(fx,t,dt,body,.18,29,.68,0xff4831,'pearl')
  if(Math.floor(t/beat)>Math.floor((t-dt)/beat))fx.sound('crackle')
 }}
}

function dragons():FestivalToy{
 const p=new Pen(),rng=random(7155)
 const jets:Port[]=[],end=duration(5)
 for(let j=0;j<2;j++){
  const x=j*.64,c=j?jade:red
  grip(p,x,ink,.135)
  p.box(x,.121,.117,.105,.1,.322,c,0,0,0,enamel)
  p.cyl(x,.15,.275,.074,.067,.171,gold,12,PI/2,0,enamel)
  p.ball(x,.191,.216,.093,.085,.104,c,1,enamel)
  p.cyl(x,.153,.367,.048,.051,.018,ink,12,PI/2,0,enamel)
  jets.push(port(p,rng,[x,.153,.369],[j?-1.43:1.43,4.35,5.65],.029,0x853114))
  for(const s of [-1,1]){
   p.line([x+.043*s,.24,.188],[x+.082*s,.294,.084],.023,gold,7,.04,enamel)
   p.ball(x+.071*s,.206,.259,.022,.026,.026,ivory,1,lit)
   p.ball(x+.086*s,.205,.27,.011,.014,.013,ink,1,enamel)
   p.line([x+.047*s,.14,.3],[x+.131*s,.069,.232],.008,gold,6,.24,enamel)
   p.line([x+.051*s,.158,.033],[x+.055*s,.158,.155],.011,gold,6,1,enamel)
  }
  for(let i=0;i<4;i++)p.box(x,.192,.13-i*.041,.043,.043,.037,gold,.67,0,0,enamel)
 }
 const model=p.finish()
 return {model,support:new T.Vector3(.64,0,0),animate(t,dt,fx,action){
  // The two streams meet just over a metre beyond the snouts, then diverge.
  for(let i=0;i<2;i++){
   const age=t-i*.6,beat=.5+.5*cos(age*5.23),cross=smooth((t-3.2)*1.1)
   const power=burn(age,0,end-i*.6,.32)*(.36+.64*Math.max(beat,cross*.89)+.14*action)
   const color=t>end-2.6?silver:i?0xffd058:0xff6a29
   jets[i](fx,t,dt,power,.094,187,.73,color,t>end-2.6?'crackle':'fine')
   jets[i](fx,t,dt,power,.19,53,.63,i?silver:ember)
  }
  if(t>=end-2.6&&t-dt<end-2.6)fx.sound('crackle')
 }}
}

function palm():FestivalToy{
 const p=new Pen(),rng=random(4690)
 grip(p,0,red,.22)
 p.cyl(0,.179,0,.093,.062,.086,0xb72532,12,0,0,enamel)
 p.cyl(0,.212,0,.1,.097,.027,gold,12,0,0,enamel)
 // A flat double-sided paper fan behind the five raised ribs.
 const fan=new T.Shape()
 fan.moveTo(-.066,.185)
 fan.lineTo(-.218,.37)
 fan.quadraticCurveTo(-.151,.568,-.042,.598)
 fan.quadraticCurveTo(.086,.59,.177,.493)
 fan.lineTo(.071,.185)
 fan.closePath()
 const shell=new T.ExtrudeGeometry(fan,{depth:1,bevelEnabled:false,curveSegments:10})
 p.primitive(shell,0,0,-.022,1,1,.044,0x922117,0,0,0,enamel)
 for(const s of [-1,1]){
  p.primitive(shell,0,.016,s*.023-.002,.946,.954,.004,0xe16a24,0,0,0,enamel)
  p.primitive(shell,0,.035,s*.026-.002,.879,.896,.004,0xb22514,0,0,0,enamel)
 }
 shell.dispose()
 const jets:Port[]=[],end=duration(6)
 // Wrist tilt supplies the forward component. The local fan opens in XY.
 const fingers=[
  [-.076,.27,-.2,.438,-4.15,7.25],[-.054,.298,-.132,.553,-2.26,8.12],
  [-.016,.309,-.033,.627,0,8.72],[.027,.302,.071,.591,2.04,8.26],
  [.065,.274,.157,.526,3.9,7.6]
 ]
 for(const [x,y,X,Y,vx,vy] of fingers){
  p.line([x,y,0],[X,Y,0],.033,0xe7932e,10,.82,enamel)
  for(const s of [-1,1])p.line([x,y,.032*s],[X,Y,.028*s],.008,0xffce59,6,.74,foil)
  jets.push(port(p,rng,[X,Y,0],[vx,vy,.12],.026,0xb82b14))
 }
 for(const s of [-1,1]){
  p.cyl(0,.308,.036*s,.065,.065,.013,red,14,PI/2,0,enamel)
  p.ball(0,.308,.047*s,.039,.039,.012,ivory,1,foil)
  for(let j=0;j<9;j++){
   const a=tau*j/9
   p.box(.081*sin(a),.308+.081*cos(a),.047*s,.017,.027,.007,honey,0,0,-a,enamel)
  }
 }
 const model=p.finish()
 return {model,animate(t,dt,fx,action){
  for(let i=0;i<jets.length;i++){
   const outer=i===0||i===4,age=t-.24*i,phase=age*5.8
   const middleOnly=outer?burn(t,4.4,6.15,.24,.22):0
   const power=burn(age,0,end-.24*i,.27,.56)*(1-middleOnly)*(.91+.084*sin(phase)+.1*action)
   jets[i](fx,t,dt,power,.085,178,.79,i%2?0xffbe46:0xffa133)
   jets[i](fx,t,dt,power,.178,54,.94,0xffd06b,t>end-2?'crackle':'willow')
  }
  if(t>=6&&t-dt<6)fx.sound('crackle')
 }}
}

function spiral():FestivalToy{
 const p=new Pen(),rng=random(7318),h=.435
 grip(p,0,blush,.297)
 for(let i=0;i<7;i++)p.cyl(0,.127+.019*i,0,.023,.023,.014,spectrum[i],10,0,0,lit)
 p.cyl(0,.238,0,.057,.04,.047,rose,12,0,0,enamel)
 p.line([0,.214,0],[0,.264,-.059],.016,rose,10,1,enamel)
 p.line([0,.264,-.059],[0,h,-.059],.016,rose,10,1,enamel)
 p.cyl(0,h,-.05,.023,.023,.06,ivory,12,PI/2,0,enamel)
 const model=p.finish()
 p.cyl(0,0,0,.192,.192,.051,ivory,40,PI/2,0,enamel)
 // Printed spiral stripes wrap both faces of a single spinning disc.
 for(let j=0;j<7;j++){
  const stripe=new T.Shape()
  for(let i=0;i<=61;i++){
   const u=i<=30?i/30:(61-i)/30,r=.018+.168*u
   const a=tau*((j+(i>30?.88:0))/7+u*.67)
   if(!i)stripe.moveTo(r*cos(a),r*sin(a))
   else stripe.lineTo(r*cos(a),r*sin(a))
  }
  stripe.closePath()
  const face=new T.ShapeGeometry(stripe)
  for(const s of [-1,1])p.primitive(face,0,0,.026*s,1,1,1,spectrum[j],s>0?0:PI,0,0,enamel)
  face.dispose()
 }
 p.cyl(0,0,0,.032,.032,.065,brass,16,PI/2,0,foil)
 p.ball(0,0,0,.019,.019,.047,ivory,1,enamel)
 const jets:Port[]=[],end=duration(7)
 for(let i=0;i<3;i++){
  const a=tau*i/3,x=cos(a),y=sin(a)
  p.line([.161*x,.161*y,0],[.192*x,.192*y,.022],.022,brass,10,1,foil)
  jets.push(port(p,rng,[.192*x,.192*y,.022],[3.46*y,-3.46*x,2.88],.021,spectrum[i*2]))
 }
 const colors=[0xff5636,0xffcd4e,0x88e7a2]
 const wheel=addPart(model,p,0,h,0)
 return {model,animate(t,dt,fx,action){
  const power=burn(t,0,end,.52,.87)*(.88+.12*cos(3.58*t)+.16*action)
  const rush=burn(t,3.6,7.86,.52,.95)+smooth((t-9.2)*2)
  wheel.rotation.z+=dt*power*(6.3+5.6*rush)
  for(let i=0;i<jets.length;i++){
   const on=power*smooth((t-i*.15)*4)
   const color=colors[(i+Math.floor(t/2.3))%3]
   jets[i](fx,t,dt,on,.117,116,.55,rush>.72?silver:0xffad47,t>end-1.9?'crackle':'fine',wheel)
   jets[i](fx,t,dt,on,.149,36,.65,color,'pearl',wheel)
  }
 }}
}

const handBuilders=[bouquet,drums,planet,guitar,dragons,palm,spiral,sword]
export function makeHand(id:number):FestivalToy{
 const build=handBuilders[id-1]
 if(!build)throw new RangeError('Unknown handheld firework '+id)
 return build()
}
