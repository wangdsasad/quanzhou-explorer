import * as T from 'three'
import {Pen,PI,sin,cos,random,Region,lit,atan2,hypot} from './geometry'
const cream=0xfff1d3,ink=0x1d2e3c,skin=0xffba87,hair=0x432923,orange=0xf28334
export function traveler(outfit=0x197c79,hero=true,hat=0xffcc6b){
 const root=new T.Group(),body=new T.Group(),p=new Pen()
 const parts:T.Group[]=[]
 root.add(body)
 p.ball(0,.322,0,.303,.365,.227,outfit,1)
 p.cyl(0,.233,0,.266,.29,.409,outfit,10)
 p.cyl(0,.048,0,.284,.281,.083,hero?0x145657:outfit,10)
 p.cyl(0,.601,0,.123,.132,.214,skin,10)
 p.ball(0,.862,.027,.278,.309,.261,skin,2)
 p.ball(0,.954,-.047,.311,.3,.29,hair,2)
 p.ball(0,.814,-.155,.294,.241,.205,hair,1)
 for(const i of [-1,1]){
  p.ball(i*.101,.871,.265,.028,.047,.021,0x352422,1)
  p.ball(i*.119,.796,.243,.046,.021,.013,0xf18769,1)
  p.ball(i*.267,.855,.04,.055,.073,.054,skin,1)
  p.ball(i*.229,.959,.115,.063,.143,.078,hair,1)
  p.ball(i*.185,1.058,.165,.105,.106,.085,hair,1)
 }
 p.ball(0,.771,.278,.035,.01,.008,0x853d35)
 if(hero){
  p.cyl(0,.564,0,.242,.208,.119,0xec5125,12)
  p.box(.112,.433,-.22,.095,.31,.042,0xe94923,0,0,.4)
  p.ball(0,1.114,-.025,.34,.211,.331,cream,2)
  p.cyl(0,1.084,-.021,.347,.35,.083,0xd9662e,16)
  p.ball(0,1.067,.23,.344,.046,.263,orange,1)
  p.ball(0,1.318,-.025,.052,.034,.055,orange,1)
  p.ball(0,1.086,-.356,.082,.038,.017,0xbd5623,1)
  p.box(0,1.086,-.37,.081,.025,.01,0xffd378)
  for(const i of [-1,1]){
   p.line([i*.167,.552,-.08],[i*.2,.498,.137],.043,0x784028)
   p.line([i*.2,.498,.137],[i*.2,.107,.16],.041,0x784028)
   p.box(i*.233,.237,-.29,.103,.185,.15,0xcc5622)
  }
  p.box(0,.275,-.27,.426,.408,.155,0x954222)
  p.ball(0,.269,-.303,.271,.269,.135,0xee7827,1)
  p.box(0,.213,-.393,.343,.23,.09,0xf69035)
  p.box(0,.364,-.412,.366,.113,.065,0xffb547,-.13)
  p.box(0,.33,-.462,.068,.101,.02,0x9f4d26)
  p.box(0,.304,-.48,.046,.039,.012,0xffdf87)
  p.ball(.094,.192,-.451,.047,.047,.018,cream,1)
  p.ball(.094,.192,-.466,.027,.027,.009,0x278989,1)
  p.cyl(-.248,.235,-.302,.058,.058,.219,0x6fa6a9)
  p.cyl(-.248,.359,-.302,.041,.041,.034,cream)
 }else if(hat){
  p.ball(0,1.12,0,.313,.195,.299,hat,1)
  p.ball(0,1.064,.037,.409,.04,.411,hat,1)
 }
 body.add(p.finish())
 for(const i of [-1,1]){
  p.cyl(0,-.163,0,.124,.107,.344,ink,9)
  p.ball(0,-.322,0,.111,.119,.11,ink,1)
  const leg=p.finish();leg.position.set(.137*i,.006,0)
  p.cyl(0,-.133,0,.104,.082,.31,0x304559,9)
  p.cyl(0,-.261,0,.087,.086,.071,cream)
  p.ball(0,-.344,.043,.121,.105,.179,cream,1)
  p.box(0,-.401,.038,.198,.049,.291,0xe6dfca)
  p.box(0,-.341,-.086,.145,.065,.055,0xd96b36)
  const knee=p.finish();knee.position.y=-.318;leg.add(knee)
  p.ball(0,-.113,0,.115,.204,.124,outfit,1)
  p.cyl(0,-.266,0,.098,.089,.227,outfit)
  p.cyl(0,-.352,0,.097,.091,.07,hero?0x155d5b:outfit)
  p.ball(0,-.422,.022,.081,.113,.085,skin,1)
  const arm=p.finish();arm.position.set(i*.286,.44,0)
  body.add(leg,arm);parts.push(leg,knee,arm)
 }
 p.shade(0,0,1.53,1.04)
 const shadow=p.finish()
 root.add(shadow)
 function pose(phase:number,step:number,jump:number,ride=false){
  body.position.y=(ride?.816:.75)+jump+(ride?0:absSin(phase)*step*.054)
  body.position.z=ride?-.161:0
  body.rotation.x=ride?.185:step*.096
  for(const i of [0,1]){
   const [leg,knee,arm]=parts.slice(i*3,i*3+3),s=i===0?1:-1
   leg.rotation.x=ride?-1.38:jump>.06?-.43-s*.32:s*sin(phase)*step*.846
   knee.rotation.x=ride?1.2:jump>.06?.8:Math.max(0,s*cos(phase))*step*.92
   arm.rotation.x=ride?-1.48:jump>.06?-.78:-s*sin(phase)*step*.72
   arm.rotation.z=ride?0:s*(jump>.06?-.81:-.094)
  }
 }
 pose(0,0,0)
 return {root,pose}
}
const absSin=(t:number)=>Math.abs(sin(t))
export function scooter(color=0x5dc8b3){
 const p=new Pen()
 p.shade(0,0,1.4,2.85);p.lightPool(0,3,2.5,6.3)
 for(const s of [-1,1]){
  const z=s*.619
  p.line([-.079,.27,z],[.079,.27,z],.267,0x20252a,18)
  p.line([-.084,.27,z],[.084,.27,z],.166,0xb7c3ba,14)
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
 p.ball(0,.532,-.462,.311,.306,.524,color,2)
 p.ball(0,.719,-.393,.287,.127,.484,0x633d31,2)
 p.ball(0,.632,-.926,.172,.083,.052,0xff4a2c,1,lit)
 p.box(0,.479,-.919,.256,.122,.029,cream)
 p.box(0,.615,.416,.471,.703,.118,color,.179)
 p.cyl(0,.926,.433,.068,.064,.432,iron,8)
 p.box(0,1.109,.371,.849,.067,.067,iron)
 p.cyl(0,.986,.427,.14,.069,.108,color)
 p.ball(0,1.118,.447,.285,.149,.166,color,2)
 p.cyl(0,1.119,.584,.123,.123,.092,cream,16,PI/2,0,lit)
 return p.finish()
}
const iron=0x344449
export function streetLife(scene:T.Scene,data:Region){
 const rng=random(92173),path=data.roads.find(v=>v.id==='166164157')!.p
 const passers:((x:number,z:number,t:number)=>void)[]=[]
 for(let i=0;i<45;i++){
  const outfit=[0xc95536,0x356d75,0xeeb453,0xdac4a6,0xa4bc9e,0x5e687b,0xc57560][i%7]
  const {root,pose}=traveler(outfit,false,i%3?0:0xeac07c)
  root.scale.setScalar(.722+rng()*.213)
  scene.add(root)
  const side=i%2?1:-1,off=side*(1.42+rng()*1.38),speed=side*(.65+rng()*.54)
  const k=i<8?i*4+rng()*5:i*15
  passers.push((x:number,z:number,t:number)=>{
   const u=-14-((k+t*speed+690)%690)
   root.visible=hypot(x-u,z-u*.155)<74
   if(!root.visible)return
   const j=path.findIndex(p=>p[0]<u),[x0,z0]=path[j-1],[x1,z1]=path[j]
   root.position.set(u,0,z0+(u-x0)*(z1-z0)/(x1-x0)+off)
   root.rotation.y=atan2(side*(x1-x0),side*(z1-z0))
   pose(t*speed*5.4,.59,0)
  })
 }
 const bikes=new T.Group()
 for(const [x,z,c] of [[-13.2,-4.07,0xd9663a],[-14.9,-4.36,0xeec166],[10.25,13.17,0xa84435],[-61,-3.9,0x6b9290],[-119,-21.03,0xe4bf9b],[-430,-62.8,0xcc3831],[-553,-79.5,0xebba47]]){
  const b=scooter(c);b.position.set(x,0,z);b.rotation.y=1.04;bikes.add(b)
 }
 scene.add(bikes)
 return (x:number,z:number,t:number)=>passers.forEach(f=>f(x,z,t))
}

