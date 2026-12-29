import * as T from 'three'
import {Pen,Bounds,random} from '../geometry'
import {terrainY} from '../terrain/height'
import {plantings} from './planting'
import {spray} from '../streetscape/materials'
import {tower,Works,Apartments,Home} from './towerPlan'
import {Envelopes} from './towerMesh'
import {bicycle} from './xinhuaStreet'
import type {Art} from './assets'
import type {Plot} from './neighborhoodMap'

const metal=0x465857,wood=0x976d4b,stone=0xb9ae99,white=0xeee7ce
const scooterPaint=[0x427d77,0xb3583a,0x445464,0x8f9897,0xeadcc1,0x4d7485]
const tyre=new T.TorusGeometry(.213,.052,5,11)
// All parts share a compact local footprint. Can be placed in a verified
// building shoulder as well as in the neighbourhood's bicycle shelters.
export function scooter(p:Pen,seed:number,detail:boolean){
 const tint=scooterPaint[seed%6]
 for(const x of [-.573,.573]){
  p.primitive(tyre,x,.29,0,1,1,1,0x282d2c)
  p.cyl(x,.29,0,.15,.15,.143,0x9d9f98,8,Math.PI/2)
  if(detail)p.cyl(x,.29,0,.075,.075,.17,0x455151,8,Math.PI/2)
 }
 p.box(-.117,.335,0,1.041,.137,.401,0x343c3f)
 p.box(-.446,.56,0,.725,.331,.405,tint,0,0,-.068)
 p.ball(-.36,.764,0,.443,.102,.236,0x383331,1)
 p.box(.356,.602,0,.184,.654,.35,tint,0,0,-.307)
 p.line([.577,.29,0],[.392,.916,0],.038,metal)
 p.line([.414,.78,0],[.337,1.06,0],.046,metal)
 p.line([.34,1.043,-.326],[.34,1.043,.326],.031,0x343434)
 p.ball(.39,1.032,0,.134,.128,.156,tint)
 p.box(.506,1.042,0,.034,.107,.164,white)
 p.box(-.812,.617,0,.054,.085,.235,0x963a27)
 if(detail){
  for(const s of [-1,1]){
   p.line([.36,1.042,.191*s],[.379,1.247,.337*s],.012,metal)
   p.ball(.379,1.24,.337*s,.052,.072,.075,0x39484b)
  }
  p.box(.611,.758,0,.314,.204,.353,0x344647)
  p.box(.611,.869,0,.278,.022,.321,0x263231)
  p.line([-.141,.296,0],[-.214,.015,.203],.024,metal)
 }
}
export function bins(p:Pen,seed:number,detail:boolean){
 for(let j=-1;j<=1;j++){
  const x=j*.595,c=[0x396c65,0x477489,seed%2?0x946041:0x606660][j+1]
  p.box(x,.48,0,.52,.847,.512,c)
  p.box(x,.928,0,.564,.095,.546,c)
  p.box(x,.614,.26,.27,.186,.018,0xd6dbcc)
  if(detail){
   p.box(x,.635,.273,.16,.038,.014,c)
   p.box(x,.982,.125,.183,.057,.038,0x363e3c)
   for(const side of [-1,1])p.cyl(x+.211*side,.081,-.222,.084,.084,.06,0x282a26,6,0,Math.PI/2)
  }
 }
}

export const roofGeometry=(()=>{
 // Long ridge in local X, continuous masonry gables underneath both eaves.
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([
  -.5,0,-.5,-.5,0,.5,-.5,1,0, .5,0,-.5,.5,0,.5,.5,1,0
 ],3))
 g.setIndex([0,1,2,3,5,4,1,4,5,1,5,2,0,2,5,0,5,3])
 g.computeVertexNormals()
 return g
})()
const homes=[0xd3c7af,0xd7c9ae,0xb6b8ac,0xe0d2b9,0xc7ad95,0xcdbfb0]
function annex(p:Pen,env:Envelopes,b:Plot,close:boolean,solids:Bounds,ground:number){
 const {w,d,x,z,a,seed,zone}=b
 const works=zone===6,coast=zone===5,town=zone===4||zone===7||zone===1
 const floors=works?1:zone===2?3+seed%4:2+seed%2
 const h=works?5.95+seed%4*.55:floors*3.21+.36
 const body=tower(x,z,w,d,a,h,'',floors,true,works?Works:zone===2?Apartments:Home)
 body.color=works?[0xa4b0b3,0xc3c5c2,0xb9b3a1][seed%3]:zone===1?0xb5694c:coast?0xb2aea2:homes[seed%6]
 body.roof=works?0x637d88:0x999589
 body.frontage={family:[0,3,1,4,7,5,6,7,0][zone],unit:0,datum:ground,foot:ground-.92}
 env.volume(body)
 solids.add(x,z,w,d,a,h)
 p.at(x,z,a,ground)
 const eaves=works||town&&seed%3!==0||coast&&seed%5===1
 const top=eaves?(works?.81:1.47):.38
 if(eaves){
  const pitch=Math.atan2(top,d*.5)
  const roof=works?[0x607c89,0x527288,0x7f9296][seed%3]:[0xb5674e,0x9a5141,0x996354,0xa85139][seed%4]
  p.primitive(roofGeometry,0,h,0,w,top,d,body.color)
  for(const j of [-1,1]){
   p.box(0,h+top*.5+.04,j*d/4,w+.58,.149,Math.hypot(top,d/2)+.62,roof,j*pitch)
   if(close&&works)for(let k=1;k<w/3;k++)p.box(k*3-w/2,h+top*.5+.144,j*d/4,.052,.072,Math.hypot(top,d/2),0x8b9ea7,j*pitch)
  }
  p.box(0,h+top+.14,0,w+.66,.21,.23,works?0x425566:0x804d38)
 }else{
  for(const j of [-1,1]){
   p.box(0,h+.193,j*(d/2-.11),w,.417,.22,body.frame)
   p.box(j*(w/2-.11),h+.193,0,.22,.417,d-.45,body.frame)
  }
  p.box(w*.201,h+.92,-d*.168,2.48,1.86,2.14,body.color)
  p.box(w*.201,h+1.91,-d*.168,2.67,.17,2.31,body.frame)
  if(seed%2)p.cyl(-w*.231,h+.85,d*.18,.726,.726,1.75,0x999f9e,9)
 }
 const f=d*.5,door=works?Math.min(5.18,w*.45):1.52,dh=works?4.1:2.51
 p.box(0,dh*.5-.26,f+.056,door+.33,dh+.78,.14,0x5b5951)
 p.box(0,dh*.5-.28,f+.136,door,dh+.6,.057,works?0x65777b:0x634e3e)
 p.box(0,dh+.24,f+.49,door+.86,.151,1.3,works?0x50687b:0xb5ab98)
 if(close)annexDetail(p,b,h,floors,ground)
}

export function annexDetail(p:Pen,b:Plot,h:number,floors:number,ground:number){
   const {x,z,a,w,d,seed}=b,works=b.zone===6,f=d*.5,door=works?Math.min(5.18,w*.45):1.52
   p.at(x,z,a,ground)
  if(works)for(let j=1;j<15;j++)p.box(0,j*.271,f+.18,door,.043,.054,0x4a5c60)
  else{
   p.box(0,1.2,f+.174,.058,2.41,.046,0x443d34)
   p.box(.366,1.89,f+.182,.553,.672,.037,0x536363)
   p.box(-.366,1.89,f+.182,.553,.672,.037,0x536363)
   p.box(-1.37,1.43,f+.156,.391,.565,.27,0x697a77)
   p.box(-1.37,1.49,f+.302,.233,.153,.032,0x343c38)
   if(seed%4!==1)for(let k=0;k<2;k++){
    const x=(seed%2===0?1:-1)*(w*.5-.82-.59*k)
    const [px,pz]=p.point(x,f+.41)
    p.at(px,pz,a,terrainY(px,pz))
    p.cyl(0,.138,0,.254,.163,.44,k?0x9c6245:0x8c7666,8)
    plant(p,0,0,.83-k*.113,k?0x5a733e:0x667642,true)
    p.at(b.x,b.z,a,ground)
   }
  }
  for(const j of [-1,1]){
   const px=j*(w*.5-.32)
   p.box(px,h*.5-.21,f+.107,.117,h+.47,.139,0x978b78)
   if(floors>=2){
    p.box(px-j*1.07,3.93,f+.26,.94,.62,.52,0xbaafa1)
    p.cyl(px-j*1.07,3.93,f+.539,.221,.221,.04,0x616868,8,Math.PI/2)
   }
  }
}

export function plant(p:Pen,x:number,z:number,h:number,tone:number,close:boolean,base=0,width=h,depth=h){
 // Small dark heart behind overlapping, outward-leaning leafy shoots.
 // Use the shared street atlas so beds and pots batch with tree crowns.
 if(!close){p.ball(x,base+h*.45,z,width*.57,h*.51,depth*.52,tone);return}
 const phase=x*2.74+z*.84+h*3.4,flower=Math.sin(phase*8.7)>.38
 p.ball(x,base+h*.42,z,width*.32,h*.33,depth*.31,tone)
 for(let j=0;j<13;j++){
  const a=phase+j*2.399,u=j<8?.357:.198,w=.92+.19*Math.sin(j*3.44+phase)
  const tint=j<8?0x9abb82:0xc4df9e
  spray(p,0,x+width*Math.sin(a)*u,base+h*(j<8?.415:.674),z+depth*Math.cos(a)*u,
   (width+depth)*.5*w,h*(j<8?.89:.81),a,j<8?.18:-.42,.32*Math.sin(j+phase),tint)
 }
 if(flower)for(let i=0;i<4;i++){
  const a=phase+i*1.61
  spray(p,2,x+.38*width*Math.sin(a),base+h*(.63+i*.052),z+.38*depth*Math.cos(a),width*.67,h*.59,a,-.33,Math.sin(i)*.48,0xf4dfda)
 }
}
// The isolated density preview also draws legacy beds without a street stream.
function leafyCrown(p:Pen,x:number,y:number,z:number,a:number,seed:number,dark:boolean,tint:number,close:boolean){
 const core=close?.754:1.16
 p.ball(x,y,z,core*1.08,core,core,tint)
 const twigs=random(seed)
 for(let k=0;k<(close?17:4);k++){
  const rot=a+k*2.41,rx=Math.sin(rot),rz=Math.cos(rot)
  const ring=k<8?.89:.62,top=k<8?-.394:k<14?.458:.87
  spray(p,dark?0:1,x+rx*ring,y+top+.345*twigs(),z+rz*ring,
   1.69+twigs()*.434,1.61+twigs()*.41,rot,k<8?.42:-.51,.83*twigs()-.44,k<8?0x879c75:0xbed699)
 }
}

// Bake all nine leaves together to stamp one rosette per plant.
const rosette=(()=>{
 const g=new T.BufferGeometry(),verts:number[]=[],tri:number[]=[]
 for(let k=0;k<9;k++){
  const t=k*2.4,c=Math.cos(t),s=Math.sin(t),r=.84-k*.057,h=.56+k*.056
  const n=verts.length/3
  for(const [x,y,z] of [[.02,.07,0],[r*.52,h*.82,.24],[r*.61,h*.68,0],[r*.52,h*.82,-.24],[r,h,0]])
   verts.push(x*c-z*s,y,x*s+z*c)
  tri.push(n,n+1,n+2,n,n+2,n+3,n+1,n+4,n+2,n+2,n+4,n+3)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setIndex(tri);g.computeVertexNormals()
 return g
})()
function garden(p:Pen,b:Plot,close:boolean,solids:Bounds,raised=false){
 const {w,d,seed,zone}=b,r=random(seed)
 if(b.type===6){
  for(const s of [-1,1]){
   p.box(0,.11,s*(d/2-.096),w,.271,.18,stone)
   p.box(s*(w/2-.086),.11,0,.17,.27,d-.203,stone)
  }
  const count=Math.floor(w/.946)
  for(let j=0;j<count;j++){
   const x=w*((j+.5)/count-.5),tint=[0x718344,0x83924b,0x687f3f,0x57713c][(j+seed)%4]
   p.box(x,.063,0,.68,.184,d-.63,0x8b694a)
   if(close)for(let k=-3;k<=3;k++){
    const h=.385+r()*.134,z=k*.671
    p.primitive(rosette,x,.135,z,h,h*.85,h,tint,0,r()*6)
    p.ball(x,h*.65+.138,z,h*.227,h*.26,h*.228,0x95a351)
   }
   else p.box(x,.246,0,.551,.297,d-.956,tint)
  }
  if(close){
   p.box(0,.246,-d/2+.291,w-.46,.047,.046,0x343f3a)
   for(let j=0;j<count;j++)p.box(w*((j+.5)/count-.5)+.317,.175,0,.032,.032,d-.55,0x454636)
  }
  solids.add(b.x,b.z,w,d,b.a,.38)
  return
 }
 const h=(zone===7?6.2:zone===5?3.82:4.89)+r()*1.43
 const colors=zone===5?[0x667445,0x4e724b,0x70805c]:[0x36613e,0x516d36,0x668144,0x64823a]
 const trunk=0x665541
 solids.add(b.x,b.z,.48,.48,b.a,h*.68)
 const sites=plantings.get(solids)
 if(sites)sites.push({x:b.x,z:b.z,h,source:'garden',coast:zone===5,axis:b.a,base:raised?.232:0,room:raised?2.05:Math.max(1.8,Math.min(3.7,w*.56,d*.56))})
 else{
  p.cyl(0,h*.296,0,.105,.206,h*.71,trunk,7)
  for(let j=0;j<5;j++){
   const a=j*2.41+seed,z=Math.sin(a),x=Math.cos(a),y=h*(.7+.057*j)
   p.line([0,h*.39,0],[x*1.035,y,z*1.035],.113,trunk,5,.35)
   leafyCrown(p,x*1.02,y,z*.99,a,(seed+1)*137+j,zone===5||j%3!==0,colors[(j+seed)%colors.length],close)
  }
 }
 for(let j=0;j<6;j++){
  const a=j*2.399,t=raised?.78+r()*.073:1.4+r()*.5
  const x=t*Math.cos(a),z=t*Math.sin(a)
  if(raised){
   if(close)for(let i=0;i<4;i++)spray(p,i===3&&j%2?2:0,x,.42,z,.73,.57,a+i*1.71,-.28,.26*i,0xc6ddae)
  }else{
   const height=.52+r()*.466
   if(close)p.cyl(x,.155,z,.029,.047,.42,trunk,5)
   plant(p,x,z,height,colors[j%colors.length],close)
  }
 }

}
// An eight-metre residential court. The open centre meets the return
// walk. All fixed furniture shares the checked footprint and the tile.
function smallCourt(p:Pen,b:Plot,close:boolean,solids:Bounds){
 const {x,z,a,seed}=b,side=seed%2?1:-1
 const at=(u:number,v:number)=>p.at(x,z,a).point(side*u,v)
 const block=(u:number,v:number,w:number,d:number,h:number)=>{
  const [px,pz]=at(u,v)
  solids.add(px,pz,w,d,a,h)
 }
 const [tx,tz]=at(-2.04,-.26)
 p.at(tx,tz,a)
 garden(p,{...b,x:tx,z:tz,type:4},close,solids,true)
 p.cyl(0,.074,0,1.38,1.43,.284,0xbab3a1,12)
 p.cyl(0,.221,0,1.21,1.21,.025,0x716347,12)
 block(-2.04,-.26,2.39,2.39,.23)
 // Granite edging and planting along the rear boundary.
 p.box(0,.134,-2,7.96,.432,.69,0xb5ae9d)
 p.box(0,.354,-2,7.6,.017,.507,0x796248)
 block(0,-2,7.96,.69,.362)
 for(let j=0;j<10;j++)plant(p,(j-4.5)*.75,-1.99,.94+(seed+j)%3*.109,j%3?0x577241:0x74904f,close)
 if(seed%3===0){
  // Low stools and a stone chess table.
  const u=1.85
  p.cyl(u*side,.343,0,.168,.252,.84,0x827b72,8)
  p.box(u*side,.793,0,1.05,.13,1.05,0xd0c5af)
  block(u,0,1.05,1.05,.861)
  if(close)for(let k=-4;k<=4;k++){
   p.box(u*side+k*.093,.86,0,.007,.009,.745,0x746351)
   p.box(u*side,.86,k*.093,.745,.009,.007,0x746351)
  }
  for(const [du,v] of [[1.19,0],[-1.19,0],[0,1.18],[0,-1.18]]){
   p.cyl((u+du)*side,.17,v,.223,.264,.471,0x9d9588,9)
   p.cyl((u+du)*side,.409,v,.303,.303,.104,0xbeb19c,10)
   block(u+du,v,.531,.531,.46)
  }
 }else{
  for(const u of [.67,2.62]) {
   p.box(u*side,.183,-.956,.164,.502,.59,metal)
   p.box(u*side,.612,-1.206,.098,.757,.102,metal,-.104)
  }
  for(let k=0;k<4;k++)p.box(side*1.645,.454,k*.14-1.136,2.66,.09,.12,wood)
  for(let k=0;k<3;k++)p.box(side*1.645,.621+k*.145,-1.19-.018*k,2.66,.118,.079,wood,-.104)
  block(1.645,-.955,2.66,.66,.996)
  if(close)p.shade(1.645*side,-.94,2.94,1.13)
 }
}

function boundary(p:Pen,b:Plot,close:boolean,solids:Bounds){
 const {zone,d,w,seed}=b,stoneWall=zone===5,wooden=zone===7
 const color=stoneWall?0xafa997:zone===1||zone===4?0xb37255:0xb6b0a1
 const h=zone===2?.47:zone===6?1.55:1.12
 p.box(0,h*.5,0,.22,h,d,color)
 p.box(0,h+.056,0,.308,.131,d,wooden?wood:0x877f72)
 const n=Math.ceil(d/3.13)
 for(let j=0;j<=n;j++){
  const z=(d-.387)*(j/n-.5)
  p.box(0,h*.5+.064,z,.369,h+.173,.357,stone)
  p.box(0,h+.197,z,.41,.099,.394,0xe4d6b8)
  if(j<n&&close)plant(p,w*.273,z+.686,.72,0x5c7844,true)
 }
 if(close&&stoneWall)for(let j=1;j<=3;j++)p.box(0,j*.292,0,.238,.027,d,0x817d72)
 solids.add(b.x,b.z,.41,d,b.a,h+.23)
}

export function plotArt(group:T.Group,p:Pen,env:Envelopes,solids:Bounds,b:Plot,close:boolean,art:Art){
 const {x,z,w,d,a,type,seed,zone}=b
 const y=terrainY(x,z)
 if(type<=2){annex(p,env,b,close,solids,y);return}
 // Props are draped once per batch. Rigid shells and cloned cars use
 // their own world datum and do not pass through that operation.
 p.at(x,z,a)
 if(type===11){smallCourt(p,b,close,solids);return}
 if(type===4||type===6){garden(p,b,close,solids);return}
 if(type===7){boundary(p,b,close,solids);return}
 const pos=(u:number,v:number)=>p.at(x,z,a).point(u,v)
 const add=(u:number,v:number,l:number,t:number,h:number)=>{
  const [xx,zz]=pos(u,v)
  solids.add(xx,zz,l,t,a,h)
 }
 if(type===5){
  for(let j=0;j<=3;j++)p.box((j-1.5)*2.48,-.013,0,.1,.014,5.35,white)
  p.box(0,-.013,-2.66,7.46,.014,.088,white)
  for(let j=0;j<3;j++){
   const u=(j-1)*2.48
   p.box(u,.112,-2.18,1.6,.198,.164,0x565851)
   if(close)for(const side of [-1,1])p.box(u+side*.52,.117,-2.18,.223,.202,.167,0xeeb440)
   add(u,-2.18,1.61,.17,.21)
   if(j===(seed%3)||j===1&&seed%4===0)continue
   const id=(seed+j)%4,src=art.cars[id],car=src.clone()
   const [xx,zz]=pos(u,.268)
   car.position.set(xx,terrainY(xx,zz)+.011,zz);car.rotation.y=-a+(seed%2===0?Math.PI:0)
   car.userData.sharedCar=true;car.userData.carModel=id
   group.add(car)
   add(u,.268,1.86,[4.54,3.97,4.65,4.61][id],1.52)
   p.shade(u,.268,2.16,4.72,.032)
  }
  return
 }
 const shed=zone===6,rail=d*.37
 for(const u of [-1,1])for(const v of [-1,1]){
  p.box(u*(w/2-.255),1.375,v*rail,.122,2.83,.122,metal)
  add(u*(w/2-.255),v*rail,.15,.15,2.78)
 }
 p.box(0,2.782,0,w,.151,d,shed?0x547683:0x63877e,-.091)
 for(const v of [-1,1])p.box(0,2.788+v*d*.044,v*d*.49,w,.196,.087,metal)
 if(close)for(let j=0;j<Math.floor(w/.65);j++)p.box(-w*.5+.34+j*.65,2.87,0,.045,.065,d,0xa3b9b6,-.091)
 if(shed){
  for(const u of [-1,1]){
   const x=u*w*.25
   p.box(x,.14,0,2.13,.068,1.48,wood)
   for(const j of [-1,0,1])p.box(x+j*.879,.025,0,.233,.172,1.44,0x765538)
   for(let k=0;k<3;k++)for(let j=0;j<(seed+k+(u===1?1:0))%3+1;j++){
    const xx=x+(k-1)*.658,y=.478+j*.617
    p.box(xx,y,0,.63,.601,1.25,(j+k)%2?0xb18854:0xb89a6c)
    if(close){
     p.box(xx,y,0,.084,.605,1.256,0x997344)
     p.box(xx+.163,y+.088,.63,.155,.126,.011,0xece4cb)
     p.box(xx+.163,y+.071,.638,.111,.028,.009,0x634c38)
    }
   }
   add(x,0,2.13,1.48,2)
  }
 }else{
  const count=Math.min(5,Math.floor((w-.95)/1.02))
  // Charging rail against the rear posts, with an open front bay.
  p.box(0,1.061,-rail,w-.45,.11,.086,metal)
  add(0,-rail,w-.45,.09,1.12)
  for(let j=0;j<=count;j++)p.box((j-count/2)*1.005,-.014,.1,.05,.012,2.27,white)
  if(close)for(let j=0;j<count;j++){
   const u=(j-(count-1)/2)*1.005
   p.box(u,1.116,-rail+.037,.181,.26,.133,0xe3e4d7)
   p.box(u,1.062,-rail+.111,.122,.084,.02,0x556662)
   p.box(u,1.186,-rail+.113,.088,.04,.021,0x68af82)
  }
  for(let j=0;j<count;j++){
   const u=(j-(count-1)/2)*1.005,[xx,zz]=pos(u,0)
   p.at(xx,zz,a+1.423)
   if(close&&(seed+j)%4===1)bicycle(p,scooterPaint[j%6])
   else scooter(p,seed+j,close)
   add(u,0,.81,1.89,1.26)
  }
 }
}
