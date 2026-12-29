import * as T from 'three'
import type {Locomotion} from './locomotion'
import {cast,costume,sleeve,forearm,type Expression} from './costumes'
import {traveler as streetWalker} from './performer'
import {carImpacts} from './car/pedestrians'
import type {SedanMotion} from './car/motion'
import {westEntrance} from './clockJunction'
import {Pen,PI,sin,cos,random,Region,lit,solid,atan2,hypot,Bounds,clamp} from './geometry'
const cream=0xfff1d3,iron=0x344449
const DOWN=new T.Vector3(0,-1,0)
const vec=()=>new T.Vector3()
const goal=vec(),joint=vec(),axis=vec(),bend=vec()
// Opaque actor pixels carry a mask in the offscreen target's spare alpha channel.
// Dilation in the final pass gives the whole silhouette one continuous ink line.
const figure=new T.MeshLambertMaterial({vertexColors:true})
figure.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
  '#include <opaque_fragment>\n gl_FragColor.a=0.;')
}
function ink(group:T.Group){
 group.traverse(item=>{
  if(item instanceof T.Mesh&&item.material===solid)item.material=figure
 })
 return group
}

// Two rigid segments, with the elbow/knee pole projected into the bend plane.
function reach(upper:T.Group,lower:T.Group,end:T.Vector3,pole:T.Vector3,a:number,b:number){
 axis.subVectors(end,upper.position)
 const d=clamp(axis.length(),.001,a+b-.00001)
 axis.normalize()
 const along=(a*a-b*b+d*d)/(2*d)
 bend.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize()
 joint.copy(upper.position).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
 upper.quaternion.setFromUnitVectors(DOWN,bend.subVectors(joint,upper.position).normalize())
 lower.position.copy(joint)
 lower.quaternion.setFromUnitVectors(DOWN,bend.subVectors(end,joint).normalize())
}
const forward=new T.Vector3(0,0,1)
// The model origin is the main grip. Optional second grip is model-local.
export interface CarryPose {model:T.Group,lift:number,grip?:T.Vector3,support?:T.Vector3,turn:number,crouch?:number}
const portraitPoses=[
  {turn:-.1,tilt:0,spread:.135,toe:.055,wrist:[[-.166,.352,.128],null]},
  {turn:.14,tilt:.062,spread:.095,toe:-.082,wrist:[[-.057,.057,.171],[.032,.026,.195]]},
  {turn:-.18,tilt:0,spread:.148,toe:.067,wrist:[[-.128,.227,.221],[.136,.238,.213]]},
  {turn:.18,tilt:-.066,spread:.156,toe:-.068,wrist:[null,[.204,.141,.055]]},
  {turn:-.095,tilt:.015,spread:.151,toe:.028,wrist:[[-.114,.336,.162],null]}
]
export function protagonist(id=0,expression:Expression='waiting'){
 return traveler(cast[id].shirt,true,0,0,id,expression)
}
export function traveler(outfit=0x28675e,hero=true,hat=0xffcc6b,style=0,id=0,expression:Expression='waiting'){
 const variant=id>0&&hero?cast[id]:undefined
 const root=new T.Group(),body=new T.Group(),p=new Pen()
 root.add(body)
 const face=variant?.skin??[0xd99c76,0xe6ae8d,0xbf805d,0xd59870,0xe2a47a,0xbf8668][style%6]
 const denim=hero?cast[id].denim:[0x334653,0x504138,0x73644d,0x28363a,0x4a3f49,0x354344][style%6]
 const boot=hero?cast[id].boot:style%2?0xe9dfcb:0x4d4340,leather=0x593727,zip=0x412f24
 const black=variant?variant.hair:style===2?0x736962:style===5?0x433022:0x211d1c
 // Elliptical cross-sections keep seams flush while preserving a soft outline.
 function shell(levels:number[][],c:number,x=0,z=0,n=16){
  const g=new T.BufferGeometry(),v:number[]=[],indices:number[]=[]
  levels.forEach(([y,w,d,off],j)=>{
   for(let a=0;a<n;a++){
    const u=a*2*PI/n
    v.push(w*cos(u),y,d*sin(u)+(off||0))
    if(j){const k=(j-1)*n+a,l=(j-1)*n+(a+1)%n;indices.push(k,k+n,l,l,k+n,l+n)}
   }
  })
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(indices);g.computeVertexNormals()
  p.primitive(g,x,0,z,1,1,1,c)
 }
 const costumeParts=variant?costume(p,shell,id,expression):null
 const head=costumeParts?.pivot??new T.Group()
 if(costumeParts)body.add(costumeParts.body)
 else{
 shell([[-.109,.025,.04],[-.062,.162,.116],[.06,.17,.107],[.12,.148,.095]],denim)
 shell([[-.01,hero?.195:.185,.13],[.031,hero?.196:.189,.129],[.06,.178,.125],[.073,.188,.122],[.126,.17,.117],[.16,.175,.119],[.207,.165,.108],[.38,.189,.13],[.455,.211,.12],[.487,.205,.104],[.53,.105,.091],[.546,.071,.07]],outfit)
 p.cyl(0,.571,0,.066,.074,.153,face,14)
 p.cyl(0,.533,0,.087,.099,.028,hero?0x1e4542:outfit,18)
 if(hero){
  p.cyl(0,.547,0,.077,.085,.009,0xe4cba4,18)
  p.line([0,.515,.093],[0,.383,.131],.013,0x20423d)
  for(let j=0;j<3;j++)p.ball(0,.49-j*.043,.112+j*.012,.005,.005,.005,cream,1)
 }
 if(hero){body.add(p.finish());head.position.y=.581;body.add(head)}
 shell([[.581,.036,.064,.049],[.6,.067,.086,.037],[.65,.087,.097,.025],[.72,.091,.103,.015],[.783,.079,.088],[.811,.015,.031]],face)
 p.ball(0,.76,-.016,.101,.106,.109,black,2)
 if(!hero&&(style===1||style===4||style===5)){
  p.ball(0,.682,-.066,.105,.11,.074,black,2)
  p.ball(0,.73,-.14,.074,.08,.07,black,1)
  if(style===1)p.ball(0,.625,-.139,.052,.142,.045,black,2)
  if(style===4)for(let j=0;j<12;j++){
   const u=j*PI/6
   p.ball(.11*cos(u),.774,.139*sin(u),.031,.029,.032,[0xc23934,cream,0xf6a447][j%3],1)
  }
 }
 p.ball(0,.709,-.054,.093,.084,.072,black,2)
 const rng=random(112)
 if(hero)for(let i=0;i<34;i++){
  const a=i*2.4,h=rng()*.096
  const r=Math.sqrt(1-(h/.123)**2)
  p.ball(.086*cos(a)*r,.736+h,.103*sin(a)*r-.01,.018+rng()*.022,.014+rng()*.028,.031,pickHair(),1,undefined,a)
 }
 function pickHair(){return [0x292520,0x211e1a,0x24211d,0x312924][Math.floor(rng()*4)]}
 for(const i of [-1,1]){
  p.ball(i*.091,.677,.006,.016,.034,.021,face,1)
  p.ball(i*.091,.722,.028,.009,.041,.025,black,1)
  if(hero&&expression==='happy'){
   p.line([i*.02,.681,.119],[i*.036,.69,.119],.004,black)
   p.line([i*.036,.69,.119],[i*.054,.681,.109],.004,black)
   p.line([i*.021,.709,.118],[i*.062,.711,.096],.005,black)
  }else if(hero){
   p.ball(i*.037,.686,.114,.015,.008,.005,cream,2)
   p.ball(i*.036,.686,.118,.007,.008,.004,black,2)
   p.line([i*.021,.691,.118],[i*.056,.695,.109],.003,black)
   p.line([i*.021,.709,.118],[i*.062,.711,.096],.005,black)
  }else{
   p.ball(i*.038,.688,.114,.011,.005,.005,black,1)
   p.line([i*.021,.704,.118],[i*.063,.705,.096],.005,black)
  }
 }
 p.ball(0,.663,.12,.015,.023,.016,face,1)
 if(hero)for(const s of [-1,1])p.line([s*.019,.631,.123],[0,expression==='unsure'?.637:expression==='happy'?.617:.626,.124],.0035,0x874e38)
 else p.line([-.019,.631,.123],[.019,.631,.123],.0035,0x874e38)
 if(hero){const features=p.finish();features.position.y=-head.position.y;head.add(features)}
 if(hero){
  for(const i of [-1,1]){
   p.line([i*.12,.438,-.169],[i*.133,.519,-.03],.025,leather,8)
   p.line([i*.133,.519,-.03],[i*.14,.479,.094],.024,leather,8)
   p.line([i*.14,.479,.094],[i*.151,.244,.094],.024,leather,8)
   p.line([i*.151,.244,.094],[i*.167,.151,-.12],.014,zip,8)
   p.line([i*.04,.441,-.171],[i*.031,.508,-.165],.008,zip)
   p.ball(i*.159,.155,-.175,.031,.082,.063,leather,1)
  }
  p.line([-.031,.508,-.165],[.031,.508,-.165],.008,zip)
  shell([[.035,.08,.058],[.054,.16,.096],[.126,.174,.107],[.345,.161,.098],[.41,.141,.084],[.465,.09,.055],[.471,.031,.018]],0x99502c,0,-.183)
  shell([[.033,.023,.025],[.049,.157,.095],[.098,.175,.109],[.109,.175,.109]],leather,0,-.184)
  shell([[.118,.136,.058],[.313,.155,.066],[.391,.131,.056],[.438,.077,.044],[.445,.014,.01]],0xae6034,0,-.224)
  for(const i of [-1,1]){
   p.line([i*.153,.183,-.224],[i*.141,.361,-.221],.0075,zip)
   p.line([i*.141,.361,-.221],[i*.104,.422,-.219],.0075,zip)
   p.line([i*.104,.422,-.219],[i*.056,.452,-.207],.0075,zip)
   p.line([i*.056,.452,-.207],[0,.459,-.202],.0075,zip)
   p.box(i*.11,.134,-.287,.02,.094,.01,0x784123)
  }
  shell([[.095,.048,.022],[.105,.129,.047],[.234,.128,.055],[.25,.115,.044],[.258,.068,.04]],0x984924,0,-.278)
  p.box(0,.223,-.328,.204,.008,.009,zip)
  p.box(.085,.204,-.335,.009,.039,.006,0xbf9f65,.05,0,.36)
  p.box(0,.326,-.293,.081,.047,.008,0xdebf90)
  for(const s of [-1,1]){
   p.line([s*.031,.339,-.299],[s*.017,.324,-.299],.004,0x873d2b)
   p.line([0,.327,-.299],[s*.017,.324,-.299],.004,0x873d2b)
  }
  p.box(0,.315,-.299,.042,.005,.003,0x873d2b)
 }else if(hat){
  p.ball(0,.798,0,.116,.078,.133,hat,1);p.ball(0,.77,.031,.14,.014,.166,hat,1)
 }

 if(!hero&&style%3===1){
  p.line([-.15,.493,.075],[.156,.138,.12],.015,leather,8)
  p.line([-.15,.493,.075],[-.14,.5,-.082],.015,leather,8)
  p.line([-.14,.5,-.082],[.147,.159,-.119],.014,leather,8)
  p.box(.175,.086,0,.092,.18,.235,0x8e5432)
  p.box(.216,.128,0,.026,.108,.236,0xb97648)
 }
 body.add(p.finish())
 }
 // A folded letter rides in the front pocket until it reaches the recipient.
 if(hero){
  p.box(0,.26,-.312,.162,.081,.007,cream,.04,0,-.085)
  for(const i of [-1,1])p.line([i*.079,.297-i*.006,-.317],[0,.252,-.318],.0033,0xbb7651,5)
  p.ball(0,.254,-.32,.012,.012,.003,0xae3227,1)
 }
 const letter=p.finish();letter.visible=false;body.add(letter)
 if(hero){
  p.cyl(0,.167,-.335,.031,.031,.012,0xe4b560,12,PI/2)
  p.cyl(0,.167,-.343,.025,.025,.008,0xa94329,12,PI/2)
  for(let i=0;i<5;i++)p.ball(.011*cos(i*PI*.4),.167+.011*sin(i*PI*.4),-.349,.008,.008,.004,cream,1)
 }
 const badge=p.finish();badge.visible=false;body.add(badge)
 if(costumeParts){
  const {x,y,z}=costumeParts.pocket
  letter.position.set(x,y-.207,z+.308)
  badge.position.set(x+.046,y-.188,z+.334)
 }
 if(hero){
  // Open-face helmet with a fabric band, subtle centre stripe and short peak.
  shell([[.711,.12,.135],[.744,.128,.141],[.806,.124,.139],[.857,.098,.112],[.884,.059,.078],[.897,.001,.001]],cast[id].helmet,0,-.006,24)
  shell([[.704,.121,.135],[.721,.126,.14]],0x253331,0,-.006,24)
  shell([[.748,.13,.143],[.757,.13,.143]],variant?variant.accent:0x357269,0,-.006,24)
  p.ball(0,.728,.107,.126,.012,.093,0x253331,2)
  for(const i of [-1,1]){
   p.ball(i*.104,.686,0,.022,.051,.045,cast[id].helmet,2)
   p.line([i*.101,.672,.02],[i*.051,.588,.068],.009,0x3a3227)
  }
 }
 const helmet=p.finish()
 if(hero){
  helmet.position.y=-head.position.y
  head.add(helmet)
 }else body.add(helmet)
 const limbs=[-1,1].map(i=>{
  shell([[-.451,.049,.05],[-.424,.069,.068],[-.395,.066,.074],[-.367,.071,.071],[-.347,.067,.07],[-.105,.091,.099],[.016,hero?.081:.09,hero?.082:.092]],denim)
  p.ball(0,-.418,0,.069,.069,.069,denim,1)
  if(id===2){
   p.box(i*.077,-.226,.002,.048,.152,.145,0x515d45)
   p.box(i*.094,-.17,.002,.031,.046,.162,0x727a57)
   p.ball(i*.111,-.174,0,.005,.009,.009,0xb5a37a,1)
  }
  const thigh=p.finish()
  shell([[-.407,.053,.052],[-.385,.063,.064],[-.355,.061,.059],[-.341,.066,.064],[-.32,.059,.06],[-.139,.073,.08,-.009],[0,.065,.069]],denim)
  p.cyl(0,-.39,0,.065,.064,.021,variant?denim:hero?0x4b5b68:denim,12)
  if(id===1||id===4)shell([[-.376,.086,.08],[-.33,.087,.086],[-.065,.079,.086],[0,.075,.076]],denim)
  const shin=p.finish()
  if(id===3){thigh.scale.x=.91;shin.scale.x=.88}
  if(id===1||id===4)thigh.scale.x=1.07
  p.ball(0,-.016,.038,.068,.054,.139,boot,2)
  p.ball(0,-.046,.043,.07,.025,.143,hero?0xbfb4a2:0x81776d,2)
  p.primitive(new T.CylinderGeometry(1,.98,1,18),0,-.062,.044,.064,.024,.136,hero?0xada698:0x675c55)
  p.ball(0,-.008,-.023,.066,.062,.073,boot,1)
  p.box(0,-.017,-.094,.078,.02,.013,variant?variant.accent:0x5b6b63)
  for(let k=0;k<3;k++)p.box(0,.039-k*.006,.042+.022*k,.071,.008,.009,cream)
  if(variant){
   p.ball(0,-.014,.128,.057,.035,.058,id===2||id===3?cream:boot,3)
   if(id===1){
    p.line([-.042,.025,.092],[.042,.025,.092],.006,0xd9975b)
    p.ball(0,.031,.092,.014,.009,.011,cream,1)
   }
  }
  if(id===3||id===2){
   p.box(0,-.005,-.09,.085,.041,.019,cast[id].shirt)
   for(let j=0;j<2;j++)p.box(i*.065,.003,.015+.033*j,.009,.054,.015,cast[id].shirt,.42)
  }
  const shoe=p.finish()
  if(variant)sleeve(p,id,i)
  else{
  p.ball(0,-.023,0,.078,.081,.088,outfit,2)
  p.cyl(0,-.098,0,.077,.072,.164,outfit,14)
  p.cyl(0,-.173,0,.073,.073,.016,outfit,14)
  p.cyl(0,-.161,0,.074,.074,.008,hero?0xe4cba4:outfit,14)
  p.line([0,-.16,0],[0,-.293,0],.051,face,12,.79)
  p.ball(0,-.292,0,.043,.046,.044,face,1)
  }
  const arm=p.finish()
  p.line([0,0,0],[0,-.074,0],.042,face,12,1.1)
  p.line([0,-.074,0],[0,-.254,0],.046,face,12,.63)
  if(variant)forearm(p,id)
  if(id===1&&i===1)p.cyl(0,-.206,0,.042,.042,.023,0x5fb292,18)
  if(id===4&&i===1)for(let j=0;j<12;j++)p.ball(.039*sin(j*PI/6),-.208,.039*cos(j*PI/6),.012,.012,.012,j%3?0x6e3721:0xeea63e,1)
  if(hero&&i===-1&&id!==1&&id!==3){
   p.cyl(0,-.224,0,.035,.035,.031,black,12)
   p.box(-.034,-.224,0,.012,.036,.035,0xb9b3a1)
  }
  const elbow=p.finish()
  if(hero){
   p.ball(0,-.277,.003,.027,.043,.039,face,2)
   for(let digit=0;digit<4;digit++){
    const z=-.024+.018*digit,tip=[-.339,-.352,-.36,-.353][digit]
    p.line([0,-.295,z],[-i*.003,-.327,z],.0106,face,8,.93)
    p.line([-i*.003,-.327,z],[-i*.015,tip,z-.002],.0098,face,8,.9)
    p.ball(-i*.015,tip,z-.002,.009,.01,.009,face,1)
   }
   p.line([-i*.009,-.262,.024],[-i*.024,-.291,.043],.015,face,10,.82)
   p.line([-i*.024,-.291,.043],[-i*.03,-.311,.042],.0123,face,10,.85)
   p.ball(-i*.03,-.311,.042,.01,.011,.01,face,1)
  }else{
   p.ball(0,-.29,.008,.033,.069,.038,face,2)
   p.ball(-i*.021,-.277,.04,.019,.041,.019,face,1)
  }
  const hand=p.finish();elbow.add(hand)
  if(expression==='happy'&&i===-1){
   p.ball(0,0,0,.053,.052,.037,face,2)
   for(let j=0;j<4;j++)p.ball(.017,.033-.022*j,.022,.039,.013,.019,face,2)
   p.line([-.022,.021,.007],[-.029,.099,.021],.021,face,12,.7)
   p.ball(-.029,.099,.021,.015,.018,.015,face,2)
  }else{
   p.ball(0,.019,-.012,.05,.038,.049,face,2)
   for(let j=0;j<4;j++)p.ball(.02*j-.03,.004,.026,.012,.033,.016,face,1)
   p.ball(-i*.035,-.008,-.019,.019,.022,.034,face,1)
  }
  if(expression==='tasting'&&i===-1){
   p.line([-.062,.006,.038],[.139,.026,-.029],.0085,cream,8,.85)
   p.ball(.147,.024,-.031,.036,.013,.023,cream,2)
   p.ball(.142,.037,-.035,.017,.009,.013,0xe3a64a,1)
  }
  const fist=p.finish()
  root.add(thigh,shin,shoe,arm,elbow,fist)
  return {i,thigh,shin,shoe,arm,elbow,hand,fist,pole:new T.Vector3(i*.41,-1,-.4)}
 })
 ink(root)
 p.shade(0,0,.88,.61)
 const shadow=p.finish();root.add(shadow)
 // A relaxed standing pose for the close-up viewer. Wrist targets are
 // expressed relative to the torso so they follow each character's turn.
 const portraitPose=portraitPoses[id]
 const outward=vec()
 function pose(phase:number,step:number,jump:number,ride=false,portrait=false){
  const run=clamp((step-.7)/.28,0,1),air=clamp(jump*6,0,1)
  // Shorten ground contact on a run, with a brief flight between footfalls.
  // Stance moves backwards at ground speed, avoiding a planted-foot slide.
  const contact=1-.32*run,span=(.5-.04*run)*step,stance=(phase/PI)%1
  const arc=stance<contact?Math.pow(2*stance/contact-1,2):1-.76*sin(PI*(stance-contact)/(1-contact))
  const bounce=step*(.094+run*.041)*arc
  const hip=ride?.839:portrait?.886:.9-bounce+jump
  body.position.set(ride?0:cos(phase)*.013*step,hip,ride?-.214:0)
  body.rotation.set(ride?.154:step*(.081+run*.11),ride?0:cos(phase)*step*.076,0)
  if(portrait)body.rotation.set(.015,portraitPose.turn,portraitPose.tilt*.38)
  if(hero)head.rotation.set(ride?-.134:portrait?-.042:0,portrait?-portraitPose.turn*.85:0,portrait?portraitPose.tilt:0)
  helmet.visible=ride
  if(costumeParts)costumeParts.hat.visible=!ride
  shadow.visible=!ride
  shadow.scale.setScalar(1+jump*.15)
  for(const {i,thigh,shin,shoe,arm,elbow,hand,fist,pole} of limbs){
   const t=(phase/PI+(i>0?1:0))%2
   const progress=(t-contact)/(2-contact)
   const swing=t<contact?0:sin(progress*PI)
   const z=t<contact?1-2*t/contact:-cos(progress*PI)
   const lift=(.135+.17*run)*swing*step
   thigh.position.set(.094*i+body.position.x,hip,ride?-.214:0)
   shoe.position.set(i*(ride?.128:.113),ride?.4166:.089+jump+lift+air*(.14+i*.084),ride?.079:z*span+air*i*.15)
   shoe.rotation.set(ride?0:lift*1.76+air*.31,i*.048,0)
   if(portrait){
    shoe.position.set(portraitPose.spread*i,.089,portraitPose.toe*i)
    shoe.rotation.y=i*.21+portraitPose.turn*.54
   }
   reach(thigh,shin,shoe.position,forward,.421,.402)
   arm.position.set(i*(variant?.shoulder??.211),.444,0).applyQuaternion(body.quaternion).add(body.position)
   hand.visible=!ride;fist.visible=ride
   hand.position.y=0;hand.scale.y=1
   const target=portrait?portraitPose.wrist[i===1?1:0]:null
   if(target){
    goal.fromArray(target).applyQuaternion(body.quaternion).add(body.position)
    outward.set(i*(id===3?1.42:.48),-1,id===1?.22:id===2?.04:-.48)
    reach(arm,elbow,goal,outward,.293,.254)
   }else if(ride){
    // Grip centres are in world metres after the scooter's chassis scale.
    fist.position.set(i*.312,1.016,.337)
    goal.copy(fist.position).addScaledVector(axis.subVectors(arm.position,fist.position).normalize(),.038)
    reach(arm,elbow,goal,pole,.293,.254)
   }else{
    const sway=-cos(phase+.32*run)*i*step
    arm.rotation.set(sway*(.54+.36*run)+.14+run*.32-air*.77,0,i*(.105+air*.61))
    if(portrait)arm.rotation.set(.12,portraitPose.turn,i*.174)
    elbow.position.set(0,-.293,0).applyQuaternion(arm.quaternion).add(arm.position)
    elbow.rotation.set(arm.rotation.x-.28-step*.41-run*.45,0,-i*.032)
   }
  }
 }
 // The street and the wardrobe use the same articulated pose. Separate world
 // contacts drive the legs. Pelvis, shoulders and gaze lead at different rates.
 const mix=T.MathUtils.lerp
 const hips=new T.Group()
 hips.name='pelvis';body.name='chest';head.name='head'
 if(hero)root.add(hips)
 const wrist=vec(),baseHand=vec()
 function perform(m:Locomotion,carry?:CarryPose){
  const {time,style,run,sprint,cycle,air,landing,seat,park,mountSide}=m
  const onFoot=1-seat,ground=(1-air)*onFoot,effort=m.weight*ground
  const idle=(1-m.weight)*ground,breath=sin(time*2.35+id*.74)
  const sway=mix(sin(cycle-.15),cos(cycle-.74),run)*effort,idleShift=sin(time*.93+id)*idle
  const phase=m.beat%1
  // Walking vaults over a straight supporting leg. Running compresses that
  // leg in mid-stance, then extends into flight.
  const support=cos((phase-m.stance*.5)*PI*2)
  const wave=mix(-.031*cos(phase*PI*2),-(.023+.009*sprint)*support,run)
  const midway=sin(PI*seat),compress=m.load*.092+landing*.119+.06*m.impact+.245*m.stumble-m.groundOffset
  const hipX=-sway*(.028-.015*run)+.021*idleShift+mountSide*(.033*park-.053*midway)
  let hip=mix(.868+.007*breath*idle+effort*(wave*style.bob-.009*run)-compress+m.height,.839,seat)+midway*.034
  // In a run the leading hip travels forward with the knee. The opposite
  // shoulder drives the arm, with a small phase lead over the pelvis.
  const yaw=mix(-.086*cos(cycle),.105*cos(cycle+.38),run)*effort+.096*m.turn*onFoot
  const lean=-m.lean+(.042-.017*run)*sway+.022*idleShift+.08*m.avoid+.155*m.stumble
  const forwardLean=mix((.054+run*(.058+.066*sprint+.013*support))*effort*style.lean+.122*m.drive+.094*m.load+
   .175*landing+.19*m.slope+.068*air+.19*m.vault-.12*m.impact+.22*m.stumble+.017*idle,.154,seat)+.11*midway
  const shoulderYaw=mix(.106*cos(cycle+.12),-(.10+.036*sprint)*cos(cycle+.56),run)*effort+.23*m.glance+.14*m.avoid+.024*idleShift
  helmet.visible=seat>.61
  if(costumeParts)costumeParts.hat.visible=!helmet.visible
  shadow.visible=seat<.62
  shadow.scale.setScalar(1-.18*m.height)
  // First position both feet. A fixed foot constrains pelvis height, never the
  // reverse. A foot rolling onto its toe pivots about that point of contact.
  for(let index=0;index<2;index++){
   const {i,shoe}=limbs[index],f=m.feet[index]
   const leading=i===(cos(cycle)>0?-1:1)?1:-1
   const tuck=clamp(.68+m.vertical*.072+.26*m.vault,.13,1)
   let fx=mix(f.lateral,i*.145,air),fy=mix(f.up,.079+.21*tuck+.10*leading*tuck,air)+m.height
   let fz=mix(f.forward,leading*(.13+.11*tuck)-.034,air)
   let pitch=mix(f.pitch+f.rock,.39-.2*leading,air)
   const near=i===mountSide,groundFoot=near?park:0
   // The step-through scooter has a low central footboard. Bring the far
   // foot across first and leave the near shoe on the ground until seated.
   const raise=T.MathUtils.smoothstep(seat,near?.46:.13,near?.98:.79)
   fx=mix(fx,i*(.128+.197*groundFoot),seat)+i*midway*.065
   fy=mix(fy,mix(.4166,.079,groundFoot),raise)+sin(raise*PI)*(near?.057:.191)
   fz=mix(fz,.079-.235*groundFoot,seat)+midway*(near?-.054:.093)
   pitch=mix(pitch,0,seat)
   shoe.position.set(fx,fy,fz)
   shoe.rotation.set(pitch,mix(f.twist,i*.058,1-ground),f.roll*ground,'YXZ')
   if(seat<.02&&f.fixed){
    const u=fx-hipX-i*.094*cos(yaw),v=fz+i*.094*sin(yaw)
    hip=Math.min(hip,fy+Math.sqrt(Math.max(.24,.821**2-u*u-v*v)))
   }
  }
  const crouch=(carry?.crouch??0)*(1-air)*(1-seat)
  const hipZ=-.214*seat-.125*crouch
  hip-=.32*crouch
  hips.position.set(hipX,hip,hipZ)
  hips.rotation.set(.016,yaw,(.032-.063*run)*sway+.018*idleShift,'YXZ')
  body.position.copy(hips.position)
  body.rotation.set(forwardLean+.55*crouch,shoulderYaw,lean-.09*midway*mountSide,'YXZ')
  head.rotation.set(-forwardLean*.72-.026*air+.013*breath*idle,
   m.glance*.76+.15*m.avoid+.16*idle*sin(time*.68+id)*sin(time*.38)-shoulderYaw*.43,-lean*.48,'YXZ')
  // Aim only the upper body. This preserves planted feet while looking
  // around, strafing, or backing away from the landing point.
  if(carry){
   const {model,turn}=carry
   model.position.y=hip+carry.lift
   body.rotation.y=turn+shoulderYaw*.36
   head.rotation.y=-shoulderYaw*.18
   if(model.parent!==root)root.add(model)
  }
  for(const {i,thigh,shin,shoe,arm,elbow,hand,fist,pole} of limbs){
   thigh.position.set(.094*i,0,0).applyQuaternion(hips.quaternion).add(hips.position)
   // A very high step or a fast interrupted swing must not separate the
   // shin mesh from the ankle. Limit only the unweighted swing target.
   axis.subVectors(shoe.position,thigh.position)
   if(axis.lengthSq()>.823**2&&(!m.feet[i===1?1:0].fixed||seat>.02||air>.01)){
    shoe.position.copy(thigh.position).addScaledVector(axis.normalize(),.822)
   }
   outward.set(.13*i+.22*m.turn,0,1)
   reach(thigh,shin,shoe.position,outward,.421,.402)
   const avoid=m.avoid*i>0?Math.abs(m.avoid):0
   arm.position.set(i*((variant?.shoulder??.211)-.035*avoid),.444,0).applyQuaternion(body.quaternion).add(body.position)
   if(carry&&(i===-1||carry.support)){
    const {model,turn}=carry
    hand.visible=false;fist.visible=true
    const hold=i===-1?carry.grip:carry.support
    if(hold)fist.position.copy(hold).applyQuaternion(model.quaternion).add(model.position)
    else fist.position.copy(model.position)
    fist.rotation.set(0,turn,0)
    wrist.copy(fist.position).addScaledVector(axis.subVectors(arm.position,fist.position).normalize(),.038)
    outward.set(i*.66,-1,-.25).applyAxisAngle(T.Object3D.DEFAULT_UP,turn)
    reach(arm,elbow,wrist,outward,.293,.254)
    continue
   }
   fist.rotation.set(0,0,0)
   // Flex the elbow on the forward drive and open it on the backswing.
   // The wrist travels in toward the chest while the elbow clears the ribs.
   const swing=-i*cos(cycle+.43*run)*effort*style.arm
   const pump=run*effort
   arm.rotation.set(.13+swing*(.42+run*(.184+.158*sprint))+pump*(.197+.05*sprint)+idle*breath*.019-air*.54+landing*.38+.24*avoid,
    -.06*i*effort,i*(.101+pump*(.058+.035*swing)+.53*air+.19*landing-.065*avoid))
   elbow.position.set(0,-.293,0).applyQuaternion(arm.quaternion).add(arm.position)
   const flex=mix(.26+.32*effort,1.43+.095*sprint-.23*swing+.065*i*sin(cycle+.43),pump)
   elbow.rotation.set(arm.rotation.x-flex-.11*air,0,-i*(.04+pump*(.209-.161*swing)))
   hand.scale.y=1-.23*pump
   hand.position.y=.254*(hand.scale.y-1)
   // Reach the nearer handle first while stepping alongside the scooter.
   const grip=T.MathUtils.smoothstep(seat,i===mountSide?.025:.29,i===mountSide?.55:.79)
   const brace=Math.max(m.impactHand,m.vault,m.stumble)
   hand.visible=grip<.92;fist.visible=!hand.visible
   if(grip>0||brace>.005){
    baseHand.set(0,-.254,0).applyQuaternion(elbow.quaternion).add(elbow.position)
    if(grip>0){
     fist.position.set(i*.312+m.handleX,1.016,.337+m.handleZ)
     wrist.copy(fist.position).addScaledVector(axis.subVectors(arm.position,fist.position).normalize(),.038)
     axis.subVectors(wrist,arm.position)
     if(axis.length()>.545){
      wrist.copy(arm.position).addScaledVector(axis.normalize(),.545)
      fist.position.copy(arm.position).addScaledVector(axis,.583)
     }
    }else wrist.set(i*.187,hip+.41-.32*m.vault-.396*m.lowBrace,.237)
    goal.copy(baseHand).lerp(wrist,grip||brace)
    reach(arm,elbow,goal,pole,.293,.254)
   }
  }
 }
 pose(0,0,0)
 function jointState(){
  return {hip:hips.position.y,torso:body.rotation.x,headYaw:head.rotation.y,
   shoes:limbs.map(({shoe,thigh})=>({world:shoe.getWorldPosition(vec()).toArray(),reach:shoe.position.distanceTo(thigh.position)}))}
 }
 // Applied after the ambient walk pose, without changing path or avoidance.
 function surprised(t:number){
  const start=clamp(t*7,0,1),fade=clamp((1.15-t)*3.1,0,1)
  const w=start*fade
  body.rotation.x-=.21*w
  body.rotation.y+=sin(t*15)*.14*w
  for(const {i,arm,elbow,pole} of limbs){
   arm.position.set(i*.211,.444,0).applyQuaternion(body.quaternion).add(body.position)
   baseHand.set(0,-.254,0).applyQuaternion(elbow.quaternion).add(elbow.position)
   if(i<0)wrist.set(-.085+sin(t*13)*.09,.58,.22)
   else wrist.set(.57,.34,.26)
   wrist.applyQuaternion(body.quaternion).add(body.position)
   reach(arm,elbow,baseHand.lerp(wrist,w),pole,.293,.254)
  }
 }
 function atCounter(t:number){
  pose(0,0,0)
  const good=expression==='happy',doubt=expression==='unsure'
  const nod=good?Math.sin(Math.min(t, .8)*Math.PI*2.5)*.15:0
  head.rotation.set(.023*Math.sin(t*2.1)+nod,.045*Math.sin(1.06*t),doubt?.13:good?-.075:0)
  root.position.y=.005*Math.sin(t*2.33)
  if(expression==='tasting'){
   const smooth=(v:number)=>{v=clamp(v,0,1);return v*v*(3-2*v)}
   const reachUp=smooth((t-.38)/.61)-smooth((t-1.24)/.4)
   const dip=Math.sin(PI*clamp((t-.15)/1.38,0,1))
   head.rotation.set(.04+.18*dip,-.12*(1-reachUp),-.04*dip)
   const {arm,elbow,hand,fist}=limbs[0]
   hand.visible=false;fist.visible=true
   fist.position.set(-.23+.078*reachUp,1.035+.437*reachUp,.399-.217*reachUp)
   wrist.copy(fist.position);wrist.x-=.019
   reach(arm,elbow,wrist,outward.set(-.58,-1,.05),.293,.254)
  }
  if(good){
   const {arm,elbow,fist,hand}=limbs[0]
   hand.visible=false;fist.visible=true
   const lift=Math.min(1,t*3.4)
   fist.position.set(-.197,1.17+.245*(1-(1-lift)**3),.33)
   wrist.copy(fist.position);wrist.y-=.044
   reach(arm,elbow,wrist,outward.set(-.49,-1,-.13),.293,.254)
  }
 }
 return {root,pose,perform,letter,badge,jointState,surprised,atCounter}
}

export function scooter(color=0x7da69a){
 const p=new Pen()
 p.shade(0,0,1.4,2.85)
 for(const s of [-1,1]){
  const z=s*.619
  p.line([-.079,.27,z],[.079,.27,z],.267,0x20252a,32)
  p.line([-.084,.27,z],[.084,.27,z],.166,0xb7c3ba,24)
  p.line([-.088,.27,z],[.088,.27,z],.09,iron,10)
  p.line([s*.103,.273,.619],[s*.103,.642,.454],.032,iron,8)
  p.line([s*.296,1.128,.374],[s*.411,1.397,.43],.016,iron)
  p.ball(s*.414,1.406,.433,.099,.068,.025,iron,1)
  p.ball(s*.414,1.406,.41,.085,.056,.015,0xb1d8e1,1)
  p.line([s*.128,.631,-.813],[s*.224,.671,-.844],.024,iron)
  p.ball(s*.224,.676,-.851,.05,.046,.045,0xff932c,1,lit)
 }
 p.ball(0,.507,.629,.148,.071,.307,color,1)
 p.box(0,.288,.043,.437,.082,.808,iron)
 p.ball(0,.532,-.487,.292,.266,.48,color,3)
 p.ball(0,.719,-.435,.267,.127,.445,0x372d29,3)
 p.ball(0,.632,-.926,.172,.073,.051,0xb6241d,2,lit)
 p.box(0,.479,-.956,.262,.142,.029,0x145832)
 p.box(0,.615,.416,.412,.658,.118,color,.179)
 p.cyl(0,.926,.433,.068,.064,.432,iron,8)
 p.box(0,1.109,.371,.849,.067,.067,iron)
 p.cyl(0,.986,.427,.14,.069,.108,color)
 p.ball(0,1.118,.447,.285,.149,.166,color,2)
 p.cyl(0,1.119,.581,.119,.129,.084,0x95968e,20,PI/2)
 p.cyl(0,1.119,.627,.104,.105,.016,0xcbcec1,20,PI/2)
 p.ball(0,1.12,.634,.096,.089,.026,0xe2e2d8,2)
 for(let i=-2;i<=2;i++)p.box(i*.032,1.12,.66,.004,.116,.003,0xa5b1b4)

 p.box(0,.442,-.927,.276,.233,.032,iron)
 for(let i=-2;i<=2;i++)p.box(i*.039,.476,-.976,.021,.051,.004,0xf2ede1)
 p.box(0,.52,-.976,.177,.011,.004,0xffffff)
 p.ball(0,.632,.426,.255,.373,.111,color,2)
 p.box(0,.639,.342,.337,.479,.065,0x394341,.158)
 p.box(0,.653,.31,.206,.187,.055,0x272e2e,.158)
 p.box(0,.711,.265,.188,.03,.048,0x6a716e,.158)
 p.ball(0,.777,.312,.042,.027,.031,0xa9a599,1)
 p.line([-.146,.692,-.932],[.146,.692,-.932],.017,0x998879)
 for(let i=-2;i<=2;i++)p.box(i*.061,.362,.07,.021,.014,.476,0x4f5250)
 for(const s of [-1,1]){
  p.ball(s*.26,.418,-.477,.049,.047,.269,0x60645d,1)
  p.line([s*.224,.35,.183],[s*.246,.682,.382],.019,0x98978b)
  p.ball(s*.227,.677,-.852,.063,.052,.05,0xe39843,2)
  p.line([s*.093,.27,-.62],[s*.092,.27,-.16],.045,0x22292a)
  p.line([s*.233,.37,-.086],[s*.295,.437,-.538],.014,0xc5c7bb)
  p.line([s*.295,.437,-.538],[s*.224,.493,-.775],.014,0xc5c7bb)
 }
 p.box(0,.34,.075,.436,.035,.614,0x272a2b)
 p.box(0,1.147,.302,.214,.066,.054,0x293232,.36)
 p.box(0,1.16,.27,.176,.032,.024,0xa8b9b8,.36)
 for(const s of [-1,1]){
  p.line([s*.31,1.114,.37],[s*.456,1.114,.366],.035,0x222322,12)
  p.line([s*.276,1.115,.396],[s*.446,1.143,.429],.012,0xb8b7ae,8)
  p.line([s*.257,.653,-.44],[s*.18,.731,-.89],.019,0xabab9e,8)
  p.line([s*.18,.731,-.89],[0,.731,-.946],.019,0xabab9e,8)
  
  p.line([s*.152,.283,-.628],[s*.17,.55,-.684],.028,0x99998f,8)
  p.ball(s*.166,.269,-.521,.044,.107,.29,iron,2)
  p.ball(s*.302,.547,-.485,.012,.026,.105,0xb9bcb1,1)
 }
 const group=ink(p.finish())
 group.scale.set(.823,.904,.914)
 for(const i of [-1,1])p.line([i*.16,.287,-.478],[i*.203,.005,-.28],.015,iron,8)
 const stand=ink(p.finish());group.add(stand)
 p.lightPool(0,3,2.5,6.3)
 const beam=p.finish();group.add(beam);beam.visible=false
 group.userData.mounted=(ride:boolean)=>{stand.visible=!ride;beam.visible=ride}
 return group
}

// Tea shop collection point. The enamel case and its letter share the same
// outline pass as the player. The shop facade is supplied by the street model.
export function letterBox(scene:T.Scene,walls:Bounds){
 const p=new Pen(),x=-138.18,z=-23.75
 p.shade(0,0,1.32,1.08)
 p.cyl(0,.046,0,.24,.27,.092,iron,16)
 p.cyl(0,.386,0,.065,.092,.72,0x214d45,12)
 p.cyl(0,.13,0,.13,.14,.12,0x234238,12)
 p.box(0,.956,0,.536,.69,.395,0x286c59)
 p.box(0,.956,.196,.466,.61,.036,0x1b4d44)
 p.box(0,.635,0,.566,.048,.434,0x183d37)
 p.box(0,1.306,0,.596,.057,.451,0x185344)
 p.box(0,1.274,0,.566,.018,.433,0xd3ad65)
 p.box(0,1.144,.221,.372,.065,.024,0x191e19)
 p.box(0,1.19,.238,.399,.025,.068,0xc99e59)
 p.box(0,.86,.226,.312,.169,.012,cream)
 for(const i of [-1,1])p.line([i*.154,.937,.234],[0,.848,.234],.009,0xb79369)
 p.ball(0,.848,.249,.023,.023,.014,0xb43823,2)
 const stand=ink(p.finish())
 const sign=document.createElement('canvas');sign.width=512;sign.height=128
 const g=sign.getContext('2d')!
 g.fillStyle='#f6dfb7';g.fillRect(0,0,512,128);g.fillStyle='#204c40'
 g.font='bold 98px KaiTi,serif';g.textAlign='center';g.fillText('西街茶铺',256,98)
 const art=new T.CanvasTexture(sign);art.colorSpace=T.SRGBColorSpace
 for(const side of [-1,1]){
  const label=new T.Mesh(new T.PlaneGeometry(.35,.0875),new T.MeshBasicMaterial({map:art}))
  label.position.set(side*.269,1.014,0);label.rotation.y=side*PI/2;stand.add(label)
 }
 stand.position.set(x,0,z);stand.rotation.y=.48;scene.add(stand)
 walls.add(x,z,.53,.4,-.48,1.33)
}
export function streetLife(scene:T.Scene,data:Region,walls?:Bounds,parked?:T.Group){
 const impacts=carImpacts(walls)
 const rng=random(92173),west=data.roads.find(v=>v.id==='166164157')!
 const path=west.p,entry=westEntrance(west)
 const passers:((x:number,z:number,t:number)=>void)[]=[]
 const reactions=new Map<T.Group,(t:number)=>void>(),splashes=new Map<T.Group,number>()
 // Keep the original 45 schedules and bollard turns. Only nearby walkers
 // need articulated models. Return them to the pool outside the street.
 type Actor=ReturnType<typeof streetWalker>
 const available:Actor[]=[]
 let lightweight=false
 for(let i=0;i<45;i++){
  const outfit=[0xc95536,0x356d75,0xeeb453,0xdac4a6,0xa4bc9e,0x5e687b,0xc57560][i%7]
  let actor:Actor|undefined
  const height=.888+rng()*.137,width=.86+rng()*.23
  const side=i%2?1:-1,off=side*(1.43+rng()*1.18),speed=side*(.82+rng()*.64)
  const k=i<8?i*4+rng()*5:i<18?49+(i-8)*8+rng()*4:i*15
  passers.push((x:number,z:number,t:number)=>{
   const u=-14-(((k+t*speed)%690+690)%690)
   if(hypot(x-u,z-u*.155)>(lightweight?36:52)||neighbors.length>=(lightweight?3:8)){
    if(actor){
     actor.root.visible=false;splashes.delete(actor.root);impacts.release(actor.root)
     available.push(actor);actor=undefined
    }
    return
   }
   if(!actor){
    actor=available.pop()
    if(!actor){
     actor=streetWalker(outfit,false,i%5?0:i%2?0xeac07c:0x38524c,i%6)
     impacts.register(actor)
     reactions.set(actor.root,actor.surprised);scene.add(actor.root)
    }
    actor.root.scale.set(height*width,height,height)
   }
   const {root,pose}=actor
   root.visible=true
   const j=path.findIndex(p=>p[0]<u),[x0,z0]=path[j-1],[x1,z1]=path[j]
   const lane=z0+(u-x0)*(z1-z0)/(x1-x0)
   const shift=Math.min(1,Math.abs(u+138)*.22)
   // Converge before the bollards instead of jumping sideways on contact.
   const open=T.MathUtils.smoothstep(Math.abs(u-entry.gate[0]),1.1,6)
   const lateral=off*(side===-1?.58+.42*shift:1)
   root.position.set(u,0,lane+T.MathUtils.lerp(side*.92,lateral,open))
   avoid(root,lane)
   root.rotation.y=atan2(side*(x1-x0),side*(z1-z0))
   const step=.395+Math.abs(speed)*.172
   pose(t*Math.abs(speed)*PI/(step*root.scale.y),step,0)
  })
 }
 const gathering=[entry.point(4.53,-4.7),entry.point(4.92,-6.08),[4.75,12.1],[5.85,12.7],[6.6,-8.2],[-10.3,-10]]
 for(let j=0;j<gathering.length;j++){
  const walker=streetWalker([0x9e5b39,0xcebe9d,0x627276,0xe2e0ce,0x50645f,0x854b36][j],false,j===1||j===2?0xc69954:0,(j+1)%6)
  impacts.register(walker)
  const {root,pose,surprised}=walker
  reactions.set(root,surprised)
  root.scale.setScalar(.91+rng()*.1);scene.add(root)
  const [u,v]=gathering[j]
  const facing=[-.54,2.69,-1.65,-1.4,-1.18,-.4][j]
  root.position.set(u,0,v);root.rotation.y=facing
  passers.push((x,z,t)=>{
   root.visible=hypot(x-u,z-v)<(lightweight?48:67)
   if(!root.visible)return
   root.position.set(u,0,v)
   if(j!==2&&j!==3&&j!==4){root.rotation.y=facing;pose(0,0,0)}
   if(j===4){
    root.position.z=v+3.85*sin(t*.26);root.rotation.y=atan2(-.03,cos(t*.26))
    // Use the north crossing when cars are present. Its tangent follows
    // the painted stripes, clear of the turn beside the tower.
    if(carMode){
     const f=7.65*sin(t*.16)
     root.position.set(3.97+.969*f,0,-15.58+.247*f)
     root.rotation.y=atan2(.969*cos(t*.16),.247*cos(t*.16))
    }
    pose(5.4*t,.51*Math.abs(cos(t*.26)),0)
   }
   if(j===2||j===3){
    const q=t*.155
    root.position.x=u-5.7*sin(q);root.position.z=v+.45*sin(q)
    root.rotation.y=atan2(-cos(q),.11)
    pose(5.1*t,.49*Math.abs(cos(q)),0)
   }
   neighbors.push(root)
  })
 }
 let carMode=false,crossings=false
 function addCrossings(){
  crossings=true
  // Walk along the painted east and south zebra crossings at the clock.
  for(const [u,v,a,offset,color] of [[17,6.55,.23,-.71,0xf8af36],[-4.3,16.6,1.82,1.33,0x5682ac]]){
   const walker=streetWalker(color,false,0,1)
   const {root,pose,surprised}=walker
   impacts.register(walker);reactions.set(root,surprised)
   scene.add(root)
   passers.push((x,z,t)=>{
    root.visible=carMode&&hypot(x-u,z-v)<76
    if(!root.visible)return
    const q=.19*t+offset,d=6.9*sin(q),k=cos(q)
    root.position.set(u-sin(a)*d,0,v+cos(a)*d)
    root.rotation.y=-a+(k<0?PI:0)
    pose(6.8*t,.56*Math.abs(k),0)
    neighbors.push(root)
   })
  }
 }
 const bikes=new T.Group()
 // Keep the southwest pair on the apron beside the arcade. Their former
 // parking row projected into the curve around the clock tower.
 for(const [x,z,c] of [[12.7,13.78,0x465451],[11.6,13.63,0xc5c4b5],[-11.48,9.1,0x677577],[-12.65,7.55,0xb7945d],
  [...entry.point(5.64,4.52),0xd9663a],[...entry.point(6.58,5.87),0xeec166],
  [10.25,13.17,0xa84435],[-61,-3.9,0x6b9290],[-119,-21.03,0xe4bf9b],[-430,-62.8,0xcc3831],[-553,-79.5,0xebba47]]){
  const a=.6+rng()*.76
  if([-.56,0,.56].some(d=>walls?.obstructed(x+d*sin(a),z+d*cos(a),0,.32)))continue
  const b=scooter(c);b.position.set(x,.009,z);b.rotation.y=a;bikes.add(b)
  walls?.add(x,z,.58,1.52,-b.rotation.y,1.22)
 }
 scene.add(bikes)
 const neighbors:T.Group[]=[]
 function avoid(root:T.Group,lane:number){
  const p=root.position
  if(walls?.obstructed(p.x,p.z,0,.31))p.z=lane+(p.z-lane)*.58
  for(const n of neighbors){
   const d=hypot(p.x-n.position.x,p.z-n.position.z)
   if(d<.61)p.z+=(p.z>=n.position.z?1:-1)*(.61-d)
  }
  neighbors.push(root)
 }
 function update(x:number,z:number,t:number,heading:number,low=false,car?:SedanMotion,playing=false){
  carMode=!!car
  if(car&&!crossings)addCrossings()
  const clearanceRadius=playing?1.57:car?0:1.12
  lightweight=low
  neighbors.length=0
  passers.forEach(f=>f(x,z,t))
  impacts.prune()
  for(const [person,at] of splashes){
   if(t-at>1.15||!person.visible)splashes.delete(person)
   else reactions.get(person)?.(t-at)
  }
  let clearance=0
  for(const n of neighbors){
   if(impacts.update(n,t))continue
   const p=n.position
   if(parked?.visible&&hypot(parked.position.x-x,parked.position.z-z)>.55){
    const dx=p.x-parked.position.x,dz=p.z-parked.position.z,d=hypot(dx,dz)
    if(d<1.3)p.z+=(dz>=0?1:-1)*(1.3-d)
   }
   const dist=hypot(x-p.x,z-p.z)
   if(dist<1.4){
    const amount=clamp((1.4-dist)/.76,0,1)
    const side=(p.x-x)*cos(heading)-(p.z-z)*sin(heading)
    if(amount>Math.abs(clearance))clearance=(side<0?-1:1)*amount
   }
   if(dist<clearanceRadius){
    const sign=p.z>=z?1:-1
    const dodge=sign*(clearanceRadius-dist)
    if(!walls?.obstructed(p.x,p.z+dodge,0,.28))p.z+=dodge
    else p.x+=Math.sign(p.x-x||1)*(.9-dist)
   }
   if(car){
    const u=p.x-car.x,v=p.z-car.z,c=cos(car.a),s=sin(car.a)
    const front=u*s+v*c,side=u*c-v*s
    if(Math.abs(front)<2.69&&Math.abs(side)<1.285&&(Math.abs(car.speed)<=.55||Math.sign(car.speed)*front<1.25)){
     if(2.69-Math.abs(front)<1.285-Math.abs(side)){
      const k=Math.sign(front)*2.69-front;p.x+=k*s;p.z+=k*c
     }else{
      const k=(Math.sign(side)||1)*1.285-side;p.x+=k*c;p.z-=k*s
     }
    }
   }
   walls?.solve(p,.25,0)
  }
  return clearance
 }
 return Object.assign(update,{neighbors,bump:(car:SedanMotion)=>impacts.bump(car,neighbors),impacts:impacts.snapshot,
  splash:(person:T.Group,t:number)=>splashes.set(person,t),clear:()=>{splashes.clear();impacts.clear()}})
}
