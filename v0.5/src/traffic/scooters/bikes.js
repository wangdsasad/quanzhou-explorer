import * as T from 'three'
import {rider,trafficRider} from './rider.js'

export const models=[
 ['轻骑速送','窄车身 · 亮黄保温箱','配送'],
 ['大箱快送','黄前罩 · 前篮和大尾箱','配送'],
 ['早市青','薄荷绿 · 藤篮蔬菜','买菜'],
 ['刺桐红','奶白滚边 · 复古圆灯','复古'],
 ['海风蓝','切面侧壳 · 双列头灯','运动'],
 ['茶行绿','长货架 · 捆扎纸箱','载物']
]
const {PI,cos,sin}=Math, both=[-1,1]
const tire=0x20242c,black=0x1a2129,iron=0x37404b,al=0xb4bfc0,white=0xf6eed8,yellow=0xffc600
const surface=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
surface.name='电动车 · 共用顶点色'
const cache=new Map()
const c=new T.Color()
const vec=a=>new T.Vector3(...a)

// Coordinates in metres. +Z is forward. All colouring is baked into vertices,
// including seams, reflectors, hubcaps and cargo. No texture or skeleton.
function sculpt(lite){
 const P=[],C=[]
 function face(tint,...pts){
  if(Array.isArray(tint))c.setHex(tint[0]).multiplyScalar(tint[1])
  else c.setHex(tint)
  for(let i=1;i+1<pts.length;i++){
   P.push(...pts[0],...pts[i],...pts[i+1])
   for(let j=0;j<3;j++)C.push(c.r,c.g,c.b)
  }
 }
 function rings(rows,tints,ends=3){
  const n=rows[0].length
  if(ends&1)face(tints[0],...rows[0])
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
   const k=(i+1)%n,a=rows[j-1],b=rows[j]
   face(tints[j-1],a[i],a[k],b[k],b[i])
  }
  if(ends&2)face(tints.at(-1),...rows.at(-1))
 }
 // Sections [height, depth centre, half width, half length, corner radius].
 function loft(rows,colors,ends=3){
  rings(rows.map(([y,z,w,d,r])=>
   (lite?[[-w,-d],[w,-d],[w,d],[-w,d]]:[[-w+r,-d],[w-r,-d],[w,-d+r],[w,d-r],[w-r,d],[-w+r,d],[-w,d-r],[-w,-d+r]]).map(([x,u])=>[x,y,z+u])
  ),colors,ends)
 }
 function block(k,x,y,z,w,h,d,ends=3){
  rings([y-h/2,y+h/2].map(v=>[[x-w/2,v,z-d/2],[x+w/2,v,z-d/2],[x+w/2,v,z+d/2],[x-w/2,v,z+d/2]]),[k],ends)
 }
 function side(k,x,y,z,w,h){for(const s of both)face(k,[s*x,y-h/2,z-w/2],[s*x,y-h/2,z+w/2],[s*x,y+h/2,z+w/2],[s*x,y+h/2,z-w/2])}
 function back(k,z,y,w,h,x=0){face(k,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z])}
 function rod(k,a,b,r,n=4,ends=0,r2=r){
  if(lite)n=3
  const p=vec(a),q=vec(b),u=q.clone().sub(p).normalize()
  const i=u.clone().cross(Math.abs(u.x)>.76?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize()
  const f=u.clone().cross(i)
  rings([p,q].map((pt,j)=>Array.from({length:n},(_,k)=>{
   const t=(k+.5)*PI*2/n,rr=j===0?r:r2
   return pt.clone().addScaledVector(i,cos(t)*rr).addScaledVector(f,sin(t)*rr).toArray()
  })),[k],ends)
 }
 function extrude(k,w,pts){
  rings(both.map(s=>pts.map(([y,z])=>[s*w,y,z])),[k])
 }
 function finish(extra){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('color',new T.Float32BufferAttribute(C,3))
  g.computeVertexNormals()
  if(extra){
   const src=extra.geometry.index?extra.geometry.toNonIndexed():extra.geometry
   for(const name of ['position','normal','color']){
    const a=g.attributes[name].array,b=src.attributes[name].array
    const buf=new Float32Array(a.length+b.length);buf.set(a);buf.set(b,a.length)
    g.setAttribute(name,new T.BufferAttribute(buf,3))
   }
   if(src!==extra.geometry)src.dispose()
   extra.geometry.dispose()
  }
  g.computeBoundingSphere()
  return g
 }
 return {face,rings,loft,rod,block,side,back,extrude,finish}
}
function assemble(id,hasRider,night,lite){
 const {face,rings,loft,rod,block,side,back,extrude,finish}=sculpt(lite)
 const paint=[0x303a42,0xffc400,0x66beae,0xd84435,0x284767,0x28624e][id]
 const trim=[yellow,0x282d35,white,0xffe5b6,0x52cbe4,0xe1b46e][id]
 const seat=[black,black,0x70452d,0x612f22,0x17202f,0x483328][id]
 const lamp=night?[0xffefa9,4.8]:0xbfcac6,tail=night?[0xff381c,4.2]:0x841d23
 const slim=id===2||id===5,sport=id===4,retro=id===3,courier=id<2
 const R=slim?.26:.249,tread=slim?.052:.073,ax=slim?.55:.565
 // A flat disc between tyre and hub avoids individual spokes on traffic bikes.
 for(const j of both){
  const n=lite?8:12
  const ring=(x,r)=>Array.from({length:n},(_,i)=>[x,R+r*cos(PI*2*i/n),j*ax+r*sin(PI*2*i/n)])
  rings([ring(-tread,R),ring(tread,R)],[tire])
  for(const s of both){
   const rim=(r,offset)=>ring(s*(tread+offset),r)
   face(retro?white:slim?al:0x737f85,...rim(slim?.20:.179,.002))
   if(!lite)face(sport?0x182938:iron,...rim(slim?.164:.145,.004).filter((_,i)=>!(i%2)))
   const x=s*(tread+.007)
   if(!lite&&(sport||slim)){
    for(let i=0;i<5;i++){
     const t=i*2*PI/5
     const at=(r,t)=>[x,R+cos(t)*r,j*ax+sin(t)*r]
     face(sport?trim:al,at(.02,t),at(.17,t+.04),at(.15,t+.31))
    }
   }
   face(lite?iron:slim?iron:al,...rim(lite?.115:.068,.01).filter((_,i)=>!(i%2)))
  }
 }
 for(const s of both){
  rod(iron,[s*.103,R,-ax],[s*.105,.269,-.115],.045)
  rod(black,[s*.094,R,ax],[s*.106,.674,.395],.036)
  if(!lite)rod(al,[s*.095,.312,ax-.018],[s*.104,.484,ax-.09],.022)
 }
 const frontR=R+.04
 const ar=Array.from({length:lite?4:7},(_,i)=>-1.07+i*(lite?.72:.36))
 const pts=(x,r)=>ar.map(t=>[x,R+r*cos(t),ax+r*sin(t)])
 for(const s of both){
  const a=pts(s*.096,frontR),b=pts(s*.096,frontR-.039)
  for(let i=0;i<ar.length-1;i++)face(paint,a[i],a[i+1],b[i+1],b[i])
 }
 const l=pts(-.096,frontR),r=pts(.096,frontR)
 for(let j=0;j<ar.length-1;j++)face(paint,l[j],l[j+1],r[j+1],r[j])
 block(iron,0,.205,.035,.367,lite?.104:.084,.676)
 if(!lite)block(black,0,.246,.039,.365,.022,.592,2)
 side(sport?trim:paint,.184,.205,.051,.585,.044)
 if(slim){
  extrude(paint,.134,[[.677,-.328],[.654,-.076],[.313,-.058],[.222,-.141],[.321,-.355]])
  for(const s of both){
   const x=s*.145
   rod(iron,[x,R,-ax],[x,.616,-.38],.029)
   rod(iron,[x,.602,-.744],[x,.602,-.25],.027)
   if(!lite)rod(paint,[x,.617,-.522],[x,.69,-.205],.024)
  }
  side(trim,.135,.52,-.21,.196,.053)
  if(!lite)block(iron,0,.542,-.598,.166,.041,.348)
  rod(iron,[0,.592,-.2],[0,.73,-.2],.049,6)
 }else if(retro){
  loft([[.325,-.451,.159,.29,.083],[.442,-.452,.228,.397,.111],[.586,-.46,.24,.394,.115],[.689,-.412,.192,.335,.085]],[paint,paint,trim])
  if(!lite)for(const s of both)face(white,[s*.237,.533,-.284],[s*.24,.561,-.68],[s*.236,.533,-.693],[s*.232,.472,-.31])
 }else if(sport){
  extrude(paint,.207,[[.738,-.849],[.665,-.34],[.681,-.097],[.252,-.023],[.226,-.244],[.51,-.624]])
  for(const s of both){
   const x=s*.208
   face(trim,[x,.685,-.801],[x,.603,-.399],[x,.418,-.184],[x,.529,-.499])
   face(iron,[x,.523,-.517],[x,.37,-.169],[x,.282,-.159],[x,.475,-.49])
  }
 }else{
  extrude(paint,.198,[[.36,-.194],[.235,-.075],[.508,-.06],[.678,-.119],[.68,-.737],[.54,-.815],[.418,-.749]])
  for(const s of both){
   const x=s*.201
   face(trim,[x,.437,-.724],[x,.548,-.778],[x,.497,-.251],[x,.415,-.213])
  }
 }
 const len=retro||sport?.323:slim?.151:.204
 const center=-.033-len
 if(lite)block(seat,0,.717,center,.345,.082,len*2,2)
 else loft([[.675,center,.156,len-.013,.056],[.703,center,.184,len,.063],[.758,center,.169,len-.013,.062]],[iron,seat],2)
 // Leg shield profile, footwell and steering stem.
 if(slim){
  rod(paint,[0,.226,.294],[0,.625,.45],.062,6)
  rod(iron,[0,.607,.448],[0,1.05,.387],.035,6)
  block(paint,0,.665,.442,.165,.176,.111)
  back(trim,.499,.674,.128,.034)
 }else{
  const shoulder=sport?.265:retro?.238:.207
  loft([[.188,.316,.166,.062,.031],[.556,.43,.166,.076,.033],[.722,.427,shoulder,.117,.063],[.89,.409,sport?.153:.136,.073,.041]],[iron,paint,paint],2)
  if(sport){
   for(const s of both){
    face(iron,[s*.201,.723,.547],[0,.591,.515],[0,.786,.532],[s*.095,.867,.493])
    face(lamp,[s*.205,.751,.548],[s*.077,.646,.54],[s*.045,.698,.551],[s*.12,.78,.556])
   }
  }else if(retro){
   face(trim,[-.054,.57,.515],[.054,.57,.515],[.063,.72,.547],[-.063,.72,.547])
   face(trim,[-.063,.72,.547],[.063,.72,.547],[.042,.88,.49],[-.042,.88,.49])
  }else{
   face(trim,[-.158,.728,.548],[.158,.728,.548],[.09,.645,.534],[-.09,.645,.534])
  }
  rod(iron,[0,.851,.409],[0,1.046,.397],.049,6)
 }
 // Common grips match rider wrists. No indicators or licence plates.
 for(const s of both){
  if(lite){rod(black,[0,1.04,.4],[s*.34,1.048,.355],.03,3,2);continue}
  rod(iron,[0,1.032,.424],[s*.277,1.048,.355],.023)
  rod(black,[s*.201,1.048,.355],[s*.341,1.048,.355],.029,6,2)
  rod(iron,[s*.192,1.04,.388],[s*.302,1.23,.445],.011)
  extrudeMirror(s)
 }
 function extrudeMirror(s){
  block(iron,s*.315,1.233,.442,.116,.074,.032)
  back(0x93b5bf,.425,1.234,.09,.052,s*.315)
 }
 if(sport){
  extrude(paint,.184,[[.992,.304],[1.086,.352],[1.072,.486],[.956,.57]])
  back(black,.301,1.041,.151,.056)
 }else if(slim||retro){
  if(lite){
   block(paint,0,1.039,.407,.208,.186,.19)
   face(lamp,...Array.from({length:6},(_,i)=>[.093*cos(i*PI/3),1.043+.093*sin(i*PI/3),.507]))
  }else{
  rod(paint,[0,1.034,.327],[0,1.043,.482],.103,10,1,.128)
  rod(al,[0,1.043,.481],[0,1.043,.51],.127,10)
  rod(lamp,[0,1.043,.509],[0,1.043,.517],.098,10,2)
  face(al,...Array.from({length:10},(_,i)=>[.128*cos(i*PI/5),1.043+.128*sin(i*PI/5),.51]))
  }
 }else{
  extrude(paint,.191,[[.986,.329],[1.112,.341],[1.105,.47],[.979,.505]])
  face(iron,[-.164,.987,.505],[.164,.987,.505],[.164,1.094,.477],[-.164,1.094,.477])
  face(lamp,[-.119,1.004,.503],[.119,1.004,.503],[.142,1.075,.487],[-.142,1.075,.487])
 }
 // Front carriers.
 if(id===1||id===2){
  const garden=id===2,m= garden?0xb97b43:iron
  const row=[[.604,.652,.162,.126,.03],[.829,.665,.212,.153,.033]]
  rod(black,[0,.654,.39],[0,.618,.697],.033)
  loft(row,[m],1)
  if(!lite)loft([[.815,.665,.216,.157,.033],[.846,.665,.218,.159,.032]],[garden?0xe6b96f:black],0)
  if(!lite)block(garden?0x65452a:black,0,.801,.665,.374,.006,.261,2)
  else face(garden?0x65452a:black,[-.21,.829,.514],[.21,.829,.514],[.21,.829,.816],[-.21,.829,.816])
  for(let i=lite?1:0;i<(lite?2:3);i++){
   const y=.636+i*.06,dx=.162+(y-.604)*.222,dz=.778+(y-.604)*.18
   side(garden?0xf3c885:0x161d22,dx+.003,y,.662,.214,.024)
   back(garden?0xf3c885:0x161d22,dz+.001,y,.269,.021)
  }
  if(garden){
   for(let j=0;j<(lite?3:5);j++){
    const s=j%2?1:-1
    rod([0x448646,0x70af43,0x397545,0x9fc24e,0x579c5c][j],[-.08,.792,.648],[s*(.07+j*.024),.889+.035*(j%3),.654+.022*j],.022,4,2,.066)
   }
   if(!lite)for(let j=0;j<2;j++)block(j?0xf1ae24:0xe37825,.06+.046*j,.844+.012*j,.684-.02*j,.08,.096,.089)
  }
 }
 // Rear rack plus courier boxes. Graphics deliberately restricted to colour
 // breaks, piping, corner pads and silver safety tape.
 if(courier||id===5){
  const large=id===1
  const base=id===5?.69:.736
  for(const s of both){
   rod(iron,[s*.141,.597,-.338],[s*.141,base-.019,-.766],.026)
   if(!lite)rod(iron,[s*.149,.273,-ax],[s*.149,base-.019,-.741],.024)
  }
  block(black,0,base-.015,-.678,.457,.047,.53)
  if(courier){
   const x=large?.288:.252,z=large?-.708:-.67,d=large?.283:.242,h=large?.473:.415,y=base+h
   const shell=large?0x272d31:0xffbf00
   block(shell,0,base+h/2,z,2*x,h,2*d)
   if(!lite)block(black,0,base+.025,z,2*x+.012,.049,2*d+.012,0)
   block(black,0,y-.044,z,2*x+.026,.064,2*d+.026,1)
   block(yellow,0,y+.008,z,2*x+.026,.04,2*d+.026,2)
   if(large){side(yellow,x+.001,y-.142,z,2*d,.132);back(yellow,z-d-.001,y-.142,2*x,.132)}
   side(0xe4f0db,x+.002,base+.118,z,2*d,.027)
   back(0xe4f0db,z-d-.002,base+.118,2*x,.027)
   for(const s of both){
    side(ink(),x+.003,base+h/2,z+s*(d-.016),.036,h)
    back(ink(),z-d-.003,base+h/2,.037,h,s*(x-.017))
    if(!lite)side(black,x+.004,y-.109,z-s*.125,.039,.144)
   }
   if(!lite)back(black,z-d-.014,y-.116,.061,.136)
   if(!lite)back(al,z-d-.015,y-.104,.041,.033)
  }else{
   block(0xb47b42,0,base+.107,-.674,.462,.211,.452)
   block(0xd4a76e,0,base+.269,-.69,.397,.122,.382)
   for(const s of both){
    back(0x725635,-.903,base+.112,.032,.207,s*.109)
    face(0x705534,[s*.111-.016,base+.332,-.881],[s*.111+.016,base+.332,-.881],[s*.111+.016,base+.332,-.499],[s*.111-.016,base+.332,-.499])
    back(0x705534,-.883,base+.267,.032,.127,s*.111)
   }
   side(0xe3d9b2,.232,.802,-.68,.428,.033)
  }
 }
 function ink(){return 0x20252b}
 const rearZ=courier?-.849:id===2?-.742:retro?-.819:-.844
 const rearY=slim?.572:sport?.641:.597
 if(slim||courier||sport)block(iron,0,rearY,rearZ+.058,.261,.088,.163)
 back(tail,rearZ-.027,rearY,.224,.055)
 return finish(hasRider?(lite?trafficRider:rider)(id):null)
}
export function bike(index,withRider=true,night=false,lite=false){
 const key=[index,withRider,night,lite].join('-')
 if(!cache.has(key))cache.set(key,assemble(index,withRider,night,lite))
 const mesh=new T.Mesh(cache.get(key),surface)
 mesh.name=models[index][0]+(lite?' · 车流':'')+(withRider?' · 骑行':' · 空车')
 return mesh
}
