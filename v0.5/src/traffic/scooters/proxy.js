import * as T from 'three'

// Far traffic. +Z forward, origin between tyre contacts, in metres.
const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
material.name='远景车流'
const cache=new Map()
const paint=[0x303a42,0xffc400,0x66beae,0xd84435,0x284767,0x28624e]
const helmets=[0xffcf14,0xffd119,0xffdf98,0xf9efd5,0x272f3a,0xed7e29]
const coats=[0xffc704,0xffc202,0xf2e3c9,0x294469,0x547391,0x285949]
const pants=[0x252832,0x242934,0x69868b,0xa38b6b,0x253041,0x49443c]
const black=0x1a2129,iron=0x37404b,yellow=0xffc600
const sides=[-1,1]

function build(i,person,night){
 const P=[],C=[],rgb=new T.Color()
 const tint=paint[i],thin=i===2||i===5,sport=i===4
 const ax=thin?.55:.565,r=thin?.26:.249
 function vertex(pt,col){
  P.push(...pt)
  if(Array.isArray(col))rgb.setHex(col[0]).multiplyScalar(col[1])
  else rgb.setHex(col)
  C.push(rgb.r,rgb.g,rgb.b)
 }
 function face(col,a,b,c,d){
  vertex(a,col);vertex(b,col);vertex(c,col)
  if(d){vertex(a,col);vertex(c,col);vertex(d,col)}
 }
 function row(y,z,w,d){return [[-w,y,z-d],[w,y,z-d],[w,y,z+d],[-w,y,z+d]]}
 function hull(a,b,col,top,front=col){
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   face(j===2?front:col,a[j],b[j],b[k],a[k])
  }
  if(top!==undefined)face(top,b[3],b[2],b[1],b[0])
 }
 function panel(y,z,w,h,col){
  face(col,[-w,y-h,z],[w,y-h,z],[w,y+h,z],[-w,y+h,z])
 }
 // The hubs fade towards the sidewall without adding a second set of rings.
 for(const sign of sides){
  const z=sign*ax,w=thin?.054:.074
  const ring=sides.map(s=>Array.from({length:6},(_,k)=>[w*s,r+r*Math.cos(k*Math.PI/3),z+r*Math.sin(k*Math.PI/3)]))
  const [l,h]=ring
  for(let j=0;j<6;j++){
   const k=(j+1)%6
   face(black,l[j],l[k],h[k],h[j])
   for(const line of ring){
    vertex([line[j][0],r,z],sport?0x527085:0x98a3a5)
    vertex(line[j],black);vertex(line[k],black)
   }
  }
 }
 const seat=[black,black,0x70452d,0x612f22,0x17202f,0x483328][i]
 const a=row(.205,.045,.175,.355),b=row(.26,.045,.175,.355)
 face(iron,...b)
 for(const j of [2,3])face(tint,a[j],b[j],b[3-j])
 const rear=thin?-.74:-.84
 const shell=row(.25,-.22,thin?.126:.174,.205)
 shell[0][1]=shell[1][1]=sport?.485:.36
 shell[0][2]=shell[1][2]=sport?-.596:thin?-.48:-.74
 const upper=row(.693,(rear-.045)*.5,thin?.146:i===3?.225:.198,(-rear-.045)*.5)
 hull(shell,upper,tint)
 const cushion=row(.753,(rear-.037)*.5,upper[1][0]*.94,(-rear-.097)*.5)
 hull(upper,cushion,seat,seat)
 // Match the rear incline, which is much steeper on the small carriers.
 const end=y=>shell[0][2]+(rear-shell[0][2])*(y-shell[0][1])/(.693-shell[0][1])-.003
 const lo=thin?.547:.565,hi=lo+.078
 face(night?[0xff3419,4.2]:0x92202c,[-.114,lo,end(lo)],[.114,lo,end(lo)],[.114,hi,end(hi)],[-.114,hi,end(hi)])
 const cowl=row(1.065,.398,thin?.078:sport?.185:.144,.086)
 hull(row(.177,.319,thin?.063:.167,.084),cowl,tint,undefined)
 // Fork blades sit just outside the tyre and meet the steering tube.
 const fork=thin?.066:.087
 for(const s of sides){
  const x=s*fork
  face(iron,[x,r-.014,ax-.034],[x,r-.014,ax+.038],[x,.647,.427],[x,.647,.343])
 }
 face(iron,[-fork,.473,ax-.04],[fork,.473,ax-.04],[fork,.647,.427],[-fork,.647,.427])
 // Tilt the handlebar so the silhouette survives both high and low views.
 face(black,[-.342,1.015,.416],[.342,1.015,.416],[.342,1.069,.352],[-.342,1.069,.352])
 const lamp=night?[0xffefa9,4.8]:0xd0d7cc
 if(sport){
  for(const s of sides)face(lamp,[s*.02,.667,.459],[s*.08,.773,.467],[s*.16,.773,.467])
 }else panel(1.034,.49,thin?.084:.123,.052,lamp)
 if(i<2||i===5){
  const large=i===1,base=i===5?.68:.727,w=large?.292:i===5?.22:.255
  const z=large?-.708:-.67,d=large?.283:i===5?.224:.245
  const y=large?1.229:i===5?1.02:1.17
  hull(row(base,z,w,d),row(y,z,w,d),large?0x272d31:i===5?0xb47b42:0xffbf00,i===5?0xd4a76e:yellow)
  if(large){
   panel(1.071,-.994,.292,.065,yellow)
   for(const s of sides){
    const x=s*(w+.002)
    face(yellow,[x,1.006,z-d],[x,1.006,z+d],[x,1.136,z+d],[x,1.136,z-d])
   }
  }
 }
 if(i===1||i===2)hull(row(.608,.596,.163,.183),row(.843,.663,.214,.16),i===2?0xbc844b:iron,i===2?0x69a246:black)
 if(person){
  const scale=i===2||i===3?.92:1,coat=coats[i],sleeve=i===1?0x303640:coat
  hull(row(.743,-.182,.142*scale,.126),row(1.344,-.105,.188*scale,.124),coat,coat)
  for(const s of sides){
   const x=s*.155
   face(pants[i],[x,.856,-.175],[s*.181,.801,.232],[s*.095,.651,.212],[x,.727,-.175])
   face(pants[i],[s*.192,.708,.1],[s*.093,.732,.234],[s*.056,.265,.179],[x,.265,.038])
   const shoulder=[s*.162,1.338,-.126],elbow=[s*.248,1.133,.1],inner=[s*.237,1.018,.092]
   face(coat,shoulder,elbow,inner,[s*.173,1.194,-.134])
   face(sleeve,elbow,[s*.298,1.076,.395],[s*.261,1.012,.393],inner)
  }
  const brim=row(1.55,-.068,.127,.144)
  brim[0][1]=brim[1][1]=1.457
  hull(row(1.325,-.06,.074,.075),brim,0x44332a,undefined,0xe4a576)
  hull(brim,row(1.682,-.076,.087,.098),helmets[i],helmets[i])
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(P,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(C,3))
 geo.computeVertexNormals()
 geo.computeBoundingSphere()
 return geo
}

export function proxy(index,withRider=true,night=false){
 const key=index*4+(withRider?2:0)+(night?1:0)
 if(!cache.has(key))cache.set(key,build(index,withRider,night))
 const mesh=new T.Mesh(cache.get(key),material)
 mesh.name='远景电动车 '+index
 return mesh
}
