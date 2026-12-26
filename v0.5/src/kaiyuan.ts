import {Pen,Bounds,PI,cos,sin,abs,hypot,atan2,V} from './geometry'

// OSM 329620575, c. 27.9 x 17.3 m. Five bays, single ridge and three depth bays.
// All painted ornament, including the ridge pair, is a new geometric interpretation.
export function entrance(p:Pen,bounds?:Bounds){
 const ox=-562.22,oz=-109.28,a=.004,stone=0xbfb29f,ivory=0xe8d8b7,red=0x9d3729,wood=0x642d24
 const ochre=0xd49f55,jade=0x287368,blue=0x365779,dark=0x3c2b24
 p.at(ox,oz,a)
 const wall=(x:number,z:number,w:number,d:number,h:number)=>bounds?.add(...p.point(x,z),w,d,a,h)
 p.shade(0,0,46,31)
 for(const s of [-1,1]){
  p.box(s*8,2.55,0,11.92,5.1,13.73,red);wall(s*8,0,11.92,13.73,6.42)
  p.box(s*8,.628,0,12,1.255,13.91,stone)
  p.box(s*8,1.284,0,12.03,.108,14.05,ivory)
  p.box(s*13.727,2.563,0,.49,5.14,17.22,0xbe5738)
  wall(s*13.727,0,.49,17.22,5.78)
  if(!bounds)continue
  const u=2.18*s
  p.box(u,.166,7.426,.68,.327,1.09,stone)
  p.box(u,.594,7.426,.55,.735,.886,stone)
  p.line([u-.276,1.096,7.439],[u+.276,1.096,7.439],.462,stone,20)
  for(let i=0;i<4;i++)p.box(u,.462+i*.13,7.899,.58,.053,.078,ivory)
  wall(u,7.416,.712,1.109,1.6)
  for(const z of [-2.85,2.85]){
   p.cyl(s*2.48,2.537,z,.312,.342,5.078,wood,12)
   p.cyl(s*2.48,.405,z,.365,.378,.81,stone,12)
  }
  for(const side of [-1,1]){
   const edge=6.917*side
   for(let j=0;j<2;j++){
    const center=s*(5.63+5.42*j)
    p.box(center,2.502,edge,4.719,2.31,.207,wood)
    p.sign(center,2.491,edge+.114*side,4.548,2.155,42,side>0?0:PI)
    for(let k=-2;k<=2;k++)if(k!==0)p.box(center+k*.966,2.501,edge+.142*side,.073,2.309,.085,red)
    for(const y of [1.392,3.665])p.box(center,y,edge+.114*side,4.871,.152,.196,red)
   }
   for(const x of [3.01,8.49,13.72]){
    const xx=x*s,z=8.264*side
    p.box(xx,2.538,z,.402,5.026,.401,stone)
    wall(xx,z,.47,.47,5.5)
    p.box(xx,.18,z,.541,.36,.54,0x8d8274)
    for(let j=0;j<3;j++){
     p.box(xx,4.17+.178*j,z,.56+.355*j,.186,.631+j*.311,wood)
     p.box(xx,4.24+.178*j,z,.544+j*.297,.061,.699+j*.347,j===1?ochre:jade)
    }
    for(const d of [-1,1]){
     p.line([xx,4.081,z],[xx+d*1.22,4.69,z],.115,wood,6,.68)
     p.line([xx,4.095,z+.139],[xx+d*1.184,4.64,z+.139],.032,ochre)
    }
    p.ball(xx,4.132,z+.258*side,.152,.157,.143,jade,1)
    p.cyl(xx,4.157,z+.258*side,.166,.154,.063,ochre,10)
   }
  }
 }
 p.box(0,4.52,0,4.4,1.17,13.77,wood)
 for(const side of [-1,1]){
  for(const z of [7.22,8.27,9.14])p.box(0,4.861,z*side,28.12,.308,.34,wood)
  if(bounds)for(let i=-45;i<=45;i++)p.box(i*.31,4.951,side*8,.146,.144,3.198,0xc28c5a,side*.162)
  p.box(0,3.861,6.915*side,4.595,.279,.303,red)
 }
 for(let i=-2;i<=2;i++)p.box(0,4.083,i*2.98,5,.32,.328,wood)
 p.box(0,4.146,8.544,2.792,1.146,.178,0xd6bd96)
 p.sign(0,4.147,8.643,2.756,1.115,32)
 p.box(0,3.326,3.16,1.453,1.862,.104,wood)
 p.sign(0,3.327,3.224,1.411,1.827,43)
 p.lightPool(0,8.36,10,6)
 for(const side of [-1,1]){
  // Three decreasing pitches form the shallow curved pan tiles.
  const roof=[[0,8.11],[3.86,6.477],[6.98,5.532],[9.65,5.106]]
  for(let j=1;j<roof.length;j++){
   const [z,h]=roof[j-1],[z1,h1]=roof[j],pitch=atan2(h-h1,z1-z)
   p.box(0,(h+h1)/2,(z+z1)*.5*side,28.61,.196,hypot(z1-z,h-h1)+.07,0x9a4629,pitch*side)
   if(bounds)for(let k=-65;k<=65;k++){
    const x=k*.218
    p.line([x,h+.095,z*side],[x,h1+.095,z1*side],.075,k%3?0xc47444:0xd18852,6)
    if(j===3)p.cyl(x,5.166,9.669*side,.102,.102,.13,0xe4a062,7,PI/2)
   }
  }
 }
 p.box(0,8.266,0,28.58,.48,.45,0xc37442)
 if(!bounds)return
 for(let u=-13;u<=13;u+=2)p.sign(u,8.25,.239,1.99,.405,127)
 for(const s of [-1,1]){
  let last:V=[0,8.54,0]
  for(let k=1;k<=23;k++){
   const x=14.32*k/23,y=8.54+.93*(x/14.32)**3
   const next:V=[x*s,y,0]
   p.line(last,next,.117,ochre,7)
   p.box((x-.311)*s,(y+8.318)/2,0,.651,y-8.27,.208,0xa74e36)
   last=next
  }
  for(let j=0;j<3;j++)p.ball(s*(13.59+.21*j),9.531+.286*j,0,.281-.05*j,.33,.236,[jade,ochre,red][j],1)
  let prev:V=[s*1.66,8.732,.292]
  for(let j=1;j<=14;j++){
   const next:V=[s*(1.66+j*.247),8.784+.358*sin(j*.49),.286]
   p.line(prev,next,.152,jade,8,.953)
   p.line([prev[0],prev[1]+.145,.293],[next[0],next[1]+.145,.293],.047,ochre)
   prev=next
  }
  p.ball(s*1.535,8.945,.282,.42,.266,.24,jade,1)
  p.ball(s*1.416,9.021,.499,.077,.086,.043,ivory,1)
  p.line([s*1.578,9.086,.328],[s*1.94,9.463,.305],.075,ochre,6,.27)
  p.line([s*1.355,8.836,.373],[s*.873,8.832,.383],.07,red,6,.28)
 }
 p.cyl(0,8.985,0,.059,.256,1.58,ochre,8)
 for(let j=0;j<6;j++)p.cyl(0,8.541+.205*j,0,.232-j*.023,.294-j*.023,.125,0xb07e3b,8)
}

