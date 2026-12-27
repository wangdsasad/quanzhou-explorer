import * as T from 'three'
import {Pen,PI,cos,lit,sin,solid} from '../geometry'
import type {RideOptions} from './ride'

// Side views for the lane beyond the bus stop. The two axles rotate together,
// but the body only moves along the lane, keeping the tyres on the road.
function streetCar(world:T.Group,o:RideOptions,near:boolean){
 const p=new Pen(),tram=near&&o.area==='old'
 const main=tram?0xf7f3df:near?[0x379c9c,0xc34830,0xe0ac44][o.variant]:0xebe2c9
 const trim=tram?0x1c7369:0x273944,window=0x385765,cream=0xfcf3cd
 const length=tram?4.65:3.84,axle=tram?1.65:1.24
 const radius=tram?.306:.328
 p.box(0,.039,0,length,.02,1.63,0x585c5b)
 p.box(0,.54,0,length,.425,1.67,main)
 p.box(0,.787,0,length-.102,.171,1.72,main)
 p.box(0,.394,0,length+.045,.138,1.74,trim)
 p.box(0,.851,.875,length-.125,.062,.031,tram?0xd3a852:trim)
 if(tram){
  p.box(0,1.29,0,4.105,.858,1.49,window)
  p.box(.003,1.792,0,4.73,.148,1.82,main)
  p.box(0,1.715,0,4.72,.064,1.807,trim)
  p.box(-.46,1.914,0,1.145,.101,1.314,main)
  for(let j=-2;j<=2;j++){
   const x=j*1.045
   p.box(x,1.29,.767,.071,.846,.106,main)
   if(j<2){
    // A driver and a few seated passengers seen through the tinted glass.
    if(j!==0||o.variant===1){
     const a=x+.61,h=j===-2?1.312:1.283+.018*j
     p.ball(a,h-.22,.753,.183,.174,.022,j===-2?0x5b8288:0x677688,1)
     p.ball(a-.045,h,.755,.114,.136,.024,0xba9376,1)
     p.ball(a-.02,h+.06,.766,.134,.095,.023,0x293f48,1)
    }
    p.box(x+.175,1.338,.782,.032,.634,.01,0x688892,0,0,-.306)
    p.box(x+.516,1.52,.76,.944,.028,.02,main)
    p.box(x+.516,.943,.766,.93,.074,.025,trim)
    p.box(x+.516,.628,.848,.317,.088,.025,trim)
   }
  }
 }else{
  // Sloped windscreens and two offset door panels.
  p.box(0,1.027,0,2.11,.415,1.49,window)
  for(const s of [-1,1]){
   p.box(s*1.068,1.063,0,.275,.53,1.484,window,0,0,-s*.73)
   p.line([s*1.472,.822,.775],[s*.953,1.352,.775],.051,main)
   p.box(s*.692,.704,.876,.19,.043,.024,trim)
  }
  p.box(0,1.37,0,2.067,.107,1.582,main)
  p.box(.04,1.099,.765,.11,.48,.074,trim,0,0,.13)
  p.box(.072,.629,.875,.019,.43,.021,trim)
 }
 for(const side of [-1,1]){
  const x=side*(length*.5-.087)
  p.box(x,.691,.868,.205,.099,.04,(side>0)!==near?cream:0xf24f35,0,0,0,lit)
  p.box(x,.48,.879,.145,.051,.026,0xed8730)
 }
 p.box(near?-1.1:1.1,.989,.926,.168,.1,.121,main)
 const body=p.finish(),wheel=new Pen()
 wheel.cyl(0,0,0,radius,radius,.171,0x273138,20,PI/2)
 wheel.cyl(0,0,.089,.209,.209,.026,0xb6c3c0,20,PI/2)
 for(let j=0;j<5;j++){
  const a=j*PI*.4
  wheel.box(.135*cos(a),.135*sin(a),.104,.095,.057,.013,trim,0,0,a)
 }
 const front=wheel.finish(),rear=front.clone()
 front.position.set(axle,radius,.853);rear.position.set(-axle,radius,.853)
 body.add(front,rear)
 world.add(body)
 const v=near?-4.7:5.1
 body.position.set(0,-.321,near?-7.75:-11.15)
 return (t:number)=>{
  // Keep the centre landmark unobstructed at the peak of the pan.
  const distance=v*(t-(near?4.05:2.69))
  body.position.x=(near?-31.2:-10.7)+distance
  front.rotation.z=rear.rotation.z=-distance/radius
 }
}

function skiff(world:T.Group,o:RideOptions){
 const p=new Pen(),lake=o.area==='lake',river=o.area==='river'
 const wood=0x743d27,rail=0xbf874a,rope=0x45362d,ivory=0xffe8b0
 const side=new T.Shape()
 side.moveTo(-4.4,1.23);side.lineTo(-3.3,-.24);side.lineTo(3.18,-.24)
 side.lineTo(4.87,1.38);side.lineTo(3.58,1.094);side.lineTo(2,.9)
 side.lineTo(-2,.9);side.lineTo(-4.4,1.23)
 const hull=new T.ExtrudeGeometry(side,{depth:1.95,bevelEnabled:false})
 p.primitive(hull,0,0,-.975,1,1,1,lake?0x8d3728:wood)
 for(const s of [-1,1]){
  p.box(0,.896,s*.963,4.213,.115,.098,rail)
  for(const end of [-1,1]){
   p.line([end*2,.9,.96*s],[end<0?-4.4:4.87,end<0?1.23:1.38,s*.96],.063,rail)
   p.line([end*2,.31,.982*s],[end<0?-3.66:3.79,.36,.982*s],.055,ivory)
  }
  p.box(0,.312,s*.984,4.06,.092,.043,ivory)
 }
 p.box(-1.3,1.38,0,2.95,1.03,1.56,rail)
 p.box(-1.3,1.56,.766,2.72,.604,.065,0x3a4e51)
 for(let i=-2;i<=2;i++)p.box(-1.3+i*.672,1.57,.799,.062,.676,.056,wood)
 p.box(-1.3,1.97,0,3.45,.13,2.09,lake?0x266367:0xa53623)
 for(const x of [-2.58,.006])p.ball(x,1.62,.934,.132,.179,.123,0xfa782c,1,o.night?lit:solid)
 if(!lake){
  // Each sail is built out of a series of bowed cloth panels on battens.
  for(const mizzen of [false,true]){
   const x=mizzen?-2.63:1.1,h=mizzen?4.05:6.76,w=mizzen?1.82:2.98
   const top=h+1.51
   p.cyl(x,top*.5,0,.05,.097,top,wood)
   p.line([x,top-.4,0],[mizzen?-4.28:4.63,1.25,0],.017,rope)
   p.box(x+.455,top-.216,0,.951,.265,.047,0xe84428)
   const shade=river?[0xe5b972,0xf5d294]:o.variant===2?[0xd3532a,0xeb7c36]:[0xb23824,0xd05224]
   // Build a gently curved main sheet with a high, swept-up clew.
   let prev:number[]=[]
   for(let i=0;i<=7;i++){
    const f=i/7,y=2.13+f*(h-1.13)
    const a=x-w*(.803+.13*sin(f*PI)-.202*f*f),b=x+w*(.198-.098*f)
    const l=y+f*.42,r=y-.093
    p.line([a,l,.085],[b,r,.085],.029,wood)
    const [a0,l0,b0,r0]=prev
    prev=[a,l,b,r]
    if(i===0)continue
    const panel=new T.BufferGeometry()
    panel.setAttribute('position',new T.Float32BufferAttribute([
     a0,l0,0,b0,r0,0,(a0+a)/2,(l0+l)/2,.115,(b0+b)/2,(r0+r)/2,.115,a,l,0,b,r,0
    ],3))
    panel.setIndex([0,1,2,1,3,2,2,3,4,3,5,4])
    panel.computeVertexNormals()
    p.primitive(panel,0,0,0,1,1,1,shade[i%2])
   }
  }
 }
 // The wake stays on the water's surface as the hull pitches.
 const boat=p.finish(),wake=new Pen()
 const scale=lake?.64:river?.82:1
 boat.scale.setScalar(scale)
 for(let j=0;j<7;j++){
  const start=-3-j*.59
  wake.line([start,0,1+j*.11],[start-1.27,-.004,1.26+j*.11],.03,0xc1e3d8,4,.15)
 }
 const foam=wake.finish()
 foam.scale.setScalar(scale)
 world.add(boat,foam)
 const centre=lake?-29:o.variant===2?-27:river?-16:-22
 const z=lake?-21:-25
 return (t:number)=>{
  const x=centre+(t-3.425)*(lake?.9:1.52)
  boat.position.set(x,-.711+.03*sin(2.57*t),z)
  boat.rotation.set(.031*sin(2.71*t),-.1,.017*sin(2.05*t))
  foam.position.set(x,-.677,z)
 }
}

function gulls(world:T.Group){
 const stone=0x334654,pearl=0xfff7e2
 const birds=Array.from({length:3},(_,i)=>{
  const p=new Pen()
  p.ball(0,0,0,.114,.119,.328,pearl,1)
  p.ball(.067,.055,.189,.092,.094,.129,pearl,1)
  p.line([.096,.052,.236],[.176,.046,.391],.039,0xf0a43c,5,.04)
  p.box(0,-.011,-.333,.153,.037,.232,pearl)
  const bird=p.finish()
  const wings=[1,-1].map(s=>{
   p.line([0,0,0],[s*.402,.122,-.02],.096,pearl,5,.674)
   p.line([s*.39,.122,-.02],[s*.655,.054,-.106],.067,pearl,5,.58)
   p.line([s*.642,.055,-.106],[s*.825,-.035,-.235],.042,stone,5,.1)
   const wing=p.finish()
   bird.add(wing)
   return wing
  })
  bird.rotation.y=.42
  bird.scale.setScalar(.78+i*.095)
  world.add(bird)
  return (t:number)=>{
   const u=t-3.425
   bird.position.set(-18+u*2.59+i*2.02,5.19-i*.51+.346*sin(2.1*t+i),-22+i*1.72+u*1.87)
   const flap=sin(8.9*t+i)*(.296+.232*sin(2.51*t+i))
   wings[0].rotation.z=.092+flap;wings[1].rotation.z=-.092-flap
   bird.rotation.z=.139*sin(1.42*t+i)
  }
 })
 return (t:number)=>birds.forEach(f=>f(t))
}

export function passingTraffic(world:T.Group,o:RideOptions){
 const urban=o.area==='old'||o.area==='city'||o.area==='hills'
 const moves=urban?[streetCar(world,o,true),streetCar(world,o,false)]:[skiff(world,o)]
 if(!urban&&!o.rain&&!o.night)moves.push(gulls(world))
 return (seconds:number,_speed:number,reduced:boolean)=>{
  const t=reduced?3.425:seconds
  for(const advance of moves)advance(t)
 }
}
