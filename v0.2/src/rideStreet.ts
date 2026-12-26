import * as T from 'three'
import {Pen,Bounds,clamp,random,type Region,type Pair} from './geometry'
import type {Area} from './county'
import {oldRoad,northbound,southbound,hillEast,hillWest,mainEast,mainWest,bayNorth,baySouth,arms} from './rideStreetLine'
import {gate,streetBoard,traffic,shadeTree,lamp,signpost} from './rideStreetCraft'
import {curbDetails} from './rideCurb'

/* 钟楼 → 朝天门 → 泉山路 → 北清东路。世界单位为米，地面基准 y=0。
 * 双幅路使用两组实测图线内插，车道数、路幅与岛内轮廓据 OSM。
 * 路口开口按连接道路布置，树列、铺装、每段标线和信号灯为场景近似。
 * 路侧环境参考 https://www.qzwb.com/gb/content/2025-05/09/content_9166164.htm
 * 与 https://zyghj.quanzhou.gov.cn/xxgk/zdxxgk/ghcg/zxgh/201312/t20131207_2411085.htm
 */
const {sin,cos,atan2,min,max,PI,hypot,abs}=Math
const kerb=0xc0b8a9,stone=0xb8afa0,white=0xeeeada,yellow=0xe7b640,asphalt=0x63676b
const cx=91.85,cz=-1076.4
type Sample={x:number,z:number,a:number,d:number,half:number,median:number}
const point=(s:Sample,offset:number):Pair=>[s.x-sin(s.a)*offset,s.z+cos(s.a)*offset]
const between=(a:Pair,b:Pair,f:number):Pair=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
function length(a:Pair,b:Pair){return hypot(b[0]-a[0],b[1]-a[1])}
function lineDistance(p:Pair,path:Pair[]){
 let best=Infinity
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],dx=path[i][0]-x,dz=path[i][1]-z
  const t=clamp(((p[0]-x)*dx+(p[1]-z)*dz)/(dx*dx+dz*dz),0,1)
  best=min(best,hypot(p[0]-x-t*dx,p[1]-z-t*dz))
 }
 return best
}
function sample(right:Pair[],left:Pair[]|null,width:number){
 const path:Pair[]=[right[0]]
 for(let i=1;i<right.length-1;i++){
  const a=right[i-1],b=right[i],c=right[i+1]
  const d=min(6,length(a,b)*.36,length(b,c)*.36)
  const u=between(b,a,d/length(a,b)),v=between(b,c,d/length(b,c))
  path.push(u,between(b,between(u,v,.5),.5),v)
 }
 path.push(right[right.length-1])
 const pts:Pair[]=[path[0]]
 for(let i=1;i<path.length;i++){
  const n=Math.ceil(length(path[i-1],path[i])/3.26)
  for(let k=1;k<=n;k++)pts.push(between(path[i-1],path[i],k/n))
 }
 const result:Sample[]=[]
 let d=0
 for(let i=0;i<pts.length;i++){
  const u=pts[max(0,i-1)],v=pts[min(pts.length-1,i+1)]
  const a=atan2(v[1]-u[1],v[0]-u[0])
  const distance=left?lineDistance(pts[i],left):0
  const centre=distance*.5,half=centre+width
  if(i)d+=length(pts[i],pts[i-1])
  result.push({x:pts[i][0]+sin(a)*centre,z:pts[i][1]-cos(a)*centre,d,a,half,median:max(0,centre-width)})
 }
 return result
}
// Draw a ribbon with shared edges across bends. Stamp one quad at a time directly
// in the existing colour batch so lane lines do not pile up at the corners.
const quad=new T.PlaneGeometry()
function fill(p:Pen,a:Pair,b:Pair,c:Pair,d:Pair,y:number,tint:number){
 const v=quad.attributes.position
 v.setXYZ(0,a[0],y,a[1]);v.setXYZ(1,b[0],y,b[1])
 v.setXYZ(2,c[0],y,c[1]);v.setXYZ(3,d[0],y,d[1])
 p.at().primitive(quad,0,0,0,1,1,1,tint)
}
quad.rotateX(-PI/2)
function strip(p:Pen,a:Sample,b:Sample,l1:number,r1:number,l2:number,r2:number,y:number,tint:number){
 fill(p,point(a,l1),point(b,l2),point(a,r1),point(b,r2),y,tint)
}
function dash(p:Pen,a:Sample,b:Sample,o1:number,o2:number,w:number,y:number,tint:number){
 strip(p,a,b,o1-w/2,o1+w/2,o2-w/2,o2+w/2,y,tint)
}
const plaque=new T.PlaneGeometry()
function patch(p:Pen,x:number,z:number,w:number,h:number,y:number,color:number,angle=0){
 p.primitive(plaque,x,y,z,w,h,1,color,-PI/2,-angle)
}
function transport(p:Pen,points:Pair[],width:number,h:number,paint:boolean){
 const list=sample(points,null,width*.5)
 for(let i=1;i<list.length;i++){
  const a=list[i-1],b=list[i]
  strip(p,a,b,-a.half,a.half,-b.half,b.half,h,asphalt)
  if(paint&&a.d>7&&i+3<list.length)dash(p,a,b,0,0,.115,.062,white)
 }
}
type Portal=[number,number,number]
// Openings at mapped side streets and pedestrian approaches. Include cross streets
// beyond a given road's last station to keep terminal curbs clear.
const openings:Portal[]=[
 [17,-62,5],[59.6,-183,7],[99,-233,5],[101,-250,4],[127,-392,5],[133,-477,5],
 [131,-588,12],[132,-664,9],[120,-813,10],[110,-869,8],[93,-981,10],
 [170,-1310,9],[155,-1398,12],[151,-1379,7],[154,-1448,9],[171,-1557,15],
 [208,-1721,12],[221,-1733,12],[233,-1816,42],[96,-2065,12],[-141,-2324,10],
 [-215,-2362,28],[-238,-2368,17]
]
function open(s:Sample,extra=0){
 return openings.some(([x,z,d])=>hypot(x-s.x,z-s.z)<d+extra)
}
const isEntry=(x:number,z:number)=>x< -180&&x> -247&&z< -2338&&z> -2390
function cross(p:Pen,s:Sample,size=3.6){
 p.at(s.x,s.z,s.a)
 const n=Math.floor((s.half-.38)/.77)
 for(let i=-n;i<=n;i++)patch(p,0,i*.77,size,.392,.067,white)
 patch(p,-size*.5-1.86,s.half*.49,.334,s.half-.31,.067,white)
 patch(p,size*.5+1.86,-s.half*.49,.334,s.half-.31,.067,white)
}
function arrows(p:Pen,s:Sample,left:boolean){
 const lanes=max(1,Math.round((s.half-s.median)/3.56))
 for(let i=0;i<lanes;i++){
  const side=s.median+(i+.5)*(s.half-s.median)/lanes
  const [x,z]=point(s,side)
  p.at(x,z,s.a)
  patch(p,-.61,0,3.21,.2,.065,white)
  if(left&&i===0){
   patch(p,.95,-.39,.22,.95,.065,white)
   for(const t of [-1,1])patch(p,.95+t*.21,-.732,.765,.195,.065,white,-t*.792)
  }else{
   for(const t of [-1,1])patch(p,1.14,t*.212,1.26,.205,.065,white,-t*.387)
  }
 }
}
function turnLines(p:Pen){
 // Dashes bend through the oblique 泉山路/北清东路 intersection. These are
 // physical lane markings, separate from the dynamically drawn navigation path.
 const paths:Pair[][]=[
  [[223.4,-1789.4],[228.1,-1805.7],[230.8,-1819.4],[236.7,-1845.4]],
  [[217.3,-1789.9],[226.6,-1823.5],[231.4,-1846.8]],
  [[251.7,-1793.2],[239.5,-1809.6],[225,-1832.6],[218.1,-1845.8]],
  [[239.1,-1791.8],[230.7,-1807.2],[215.4,-1832.5],[208.7,-1842.2]]
 ]
 for(const coords of paths){
  const trace=sample(coords,null,.08)
  for(let i=1;i<trace.length;i++)if(Math.floor(trace[i].d/3.27)%2===0)
   dash(p,trace[i-1],trace[i],0,0,.124,.061,0xd5d2c4)
 }
}
function roundabout(p:Pen,walls:Bounds){
 for(let i=0;i<arms.length;i++)transport(p,arms[i],i<2?8.56:i>=6?9.64:10.25,.042+i*.0006,false)
 p.at(cx,cz)
 p.cyl(0,-.012,0,34.15,34.15,.127,asphalt,96)
 const exit=(x:number,z:number)=>arms.some(a=>lineDistance([x,z],a)<6.05)
 for(let i=0;i<144;i++){
  const a=(i+.5)*PI/72,cosA=cos(a),sinA=sin(a)
  p.at(cx,cz,a-PI/2)
  for(const u of [19.36,24,28.62,33.42]){
   if((u===24||u===28.62)&&i%6<3||u>31&&exit(cx+u*cosA,cz+u*sinA))continue
   patch(p,0,u,u*PI/72+.028,.149,.065,u===19.36?yellow:white)
  }
  if(!exit(cx+35.6*cosA,cz+35.6*sinA)){
   p.box(0,.051,36.22,1.7,.124,4.41,stone)
   p.box(0,.113,34.12,1.514,.137,.316,kerb)
  }
 }
 // Tapered pedestrian refuges between the inbound and outbound approaches.
 for(const [x,z,a,w,d] of [[92.36,-1038.08,.01,5.77,11.63],[91.72,-1112.89,PI,4.61,7.67],
                            [55.73,-1084.8,1.82,3.14,4.21],[126,-1093.8,-2.49,3.25,4.8]]){
  p.at(x,z,a)
  const outline=new T.Shape([new T.Vector2(-w,.18),new T.Vector2(0,-d),new T.Vector2(w,.18)])
  const island=new T.ExtrudeGeometry(outline,{depth:.14,bevelEnabled:false}).rotateX(-PI/2)
  p.primitive(island,0,0,0,1,1,1,kerb)
  p.primitive(island,0,.018,.43,.79,1,.8,0x84955b)
  island.dispose()
  for(const side of [-1,1]){
   p.cyl(side*w*.36,.451,.71,.075,.091,.72,0xb4a98c,6)
   p.cyl(side*w*.36,.68,.71,.076,.079,.134,yellow,6)
  }
 }
 p.at(cx,cz)
 p.cyl(0,.108,0,18.74,18.74,.264,0xbdb4a0,80)
 p.cyl(0,.197,0,18.36,18.36,.173,0x7f934f,80)
 for(let i=0;i<36;i++){
  const a=i*PI/18
  if(abs(cos(a))<.26)continue
  const x=cx+cos(a)*17.21,z=cz+sin(a)*17.21
  p.at(x,z,a)
  p.ball(0,.57,0,.85,.51,1.75,[0x557a43,0x597944,0x6f8443][i%3])
  if(i%3===0)p.ball(0,.91,0,.58,.294,.83,i%2?0xcc5f62:0xd99c54)
 }
 gate(p,walls)
}

function entry(p:Pen,area:Area){
 // The turn lands on the open eastern side of the plaza, clear of its axial stone.
 const [x,z,a]=area.sites[0]
 const local=(u:number,v:number):Pair=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
 const center=local(24,208.43)
 transport(p,[[-195.2,-2352.9],[-208.84,-2359.27],[-215.5,-2362],[-218.5,-2366.48],[-219.04,-2369.6],center],10.95,.052,false)
 p.at(x,z,-a)
 patch(p,24,214.3,15.4,12.2,.0415,0xc7b7a2)
 patch(p,24,214.3,11.48,12.2,.0518,0xbcb4a8)
 for(const side of [-1,1])patch(p,24+side*5.57,214.3,.18,12.2,.057,0xe9dfcc)
 for(let i=0;i<8;i++)patch(p,24,209.04+i*1.48,10.96,.035,.057,0x968b81)
 p.at()
}
type Prop={x:number,z:number,angle:number,which:0|1,side:number,seed:number,scale:number,classic:boolean}
type Block={x:number,z:number,items:Prop[],level:number,models:(T.Group|undefined)[]}
function routeSamples(){
 return [
  sample(oldRoad,null,6.5),
  sample(northbound,southbound,3.5),
  sample(hillEast,hillWest,4.7),
  sample(mainEast,mainWest,5.5),
  sample(bayNorth,baySouth,5.5)
 ]
}
// Reserve physical clearance only after the trees, bus signs and buildings are in place.
export function rideKerbs(scene:T.Scene,walls:Bounds){
 const spots:[number,number,number][]=[]
 const rng=random(671)
 for(const [id,line] of routeSamples().entries()){
  let next=35
  for(const a of line){
   if(a.d<next||a.d>line.at(-1)!.d-26||open(a,11)||a.z< -2230||a.z> -61)continue
   const side=rng()<.5?-1:1
   const [x,z]=point(a,side*(a.half+.84))
   spots.push([x,z,side===1?a.a:a.a+PI])
   next=a.d+(id<=1?19:33)+rng()*33
  }
 }
 return curbDetails(scene,walls,spots)
}
function streets(p:Pen,walls:Bounds,area:Area){
 const blocks=new Map<string,Block>()
 const prng=random(720932)
 function station(s:Sample,side:number,kind:0|1,classic:boolean){
  const [x,z]=point(s,side*(s.half+(classic?.743:.977)))
  if(isEntry(x,z)||walls.obstructed(x,z,0,kind?.38:.62))return
  const i=Math.floor(x/150),j=Math.floor(z/150),key=i+','+j
  if(!blocks.has(key))blocks.set(key,{x:i*150+75,z:j*150+75,items:[],models:[],level:-1})
  const radius=kind?.218:.412
  walls.add(x,z,radius,radius,0,kind?6.95:4.25)
  blocks.get(key)!.items.push({x,z,angle:s.a,side,which:kind,scale:((classic?.925:1.09)+prng()*.27),seed:Math.floor(prng()*1e6),classic})
 }
 const routes=routeSamples()
 const nearest=(id:number,x:number,z:number)=>routes[id].reduce((a,b)=>hypot(x-a.x,z-a.z)<hypot(x-b.x,z-b.z)?a:b)
 const crossings=[[0,39,-148],[0,132,-572],[1,132,-603],[1,123,-799],[1,100,-963],[1,93,-1007],[2,92,-1141],
   [2,109,-1177],[2,166,-1326],[3,165,-1536],[3,182,-1578],[3,222,-1783],[3,239,-1852],[4,256,-1788],
   [4,209,-1853],[4,83,-2073],[4,-144,-2315]].map(([id,x,z])=>({id,s:nearest(id,x,z)}))
 const walk=[2.5,2.8,3.8,4.4,4.4]
 for(const [id,path] of routes.entries()){
  const h=.038+id*.0024
  let tree=6.8,lampAt=15,divider=6.5
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i]
   const skip=open(a,1.84)||open(b,1.84)
   const zebra=crossings.some(q=>q.id===id&&abs(q.s.d-(a.d+b.d)*.5)<4.48)
   strip(p,a,b,-a.half,a.half,-b.half,b.half,h,asphalt)
   if(a.d<12&&id===0||skip)continue
   const mid=(a.median+b.median)*.5
   const lanes=id<2?2:id===2?2:3
   const sideWidth=walk[id]
   for(const t of [-1,1]){
    const [l1,r1,l2,r2]=t===1?[a.half,a.half+sideWidth,b.half,b.half+sideWidth]:[-a.half-sideWidth,-a.half,-b.half-sideWidth,-b.half]
    strip(p,a,b,l1,r1,l2,r2,.113,stone)
    dash(p,a,b,t*(a.half+.124),t*(b.half+.124),.24,.122,kerb)
    dash(p,a,b,t*(a.half+sideWidth*.739),t*(b.half+sideWidth*.739),.337,.118,0xc29f61)
    const [ax,az]=point(a,t*(a.half+.065)),[bx,bz]=point(b,t*(b.half+.065))
    p.at((ax+bx)/2,(az+bz)/2,atan2(bz-az,bx-ax))
    p.box(0,.063,0,hypot(bx-ax,bz-az)+.014,.115,.132,0xb8ac9b)
    if(i%2===0){
     p.at(a.x,a.z,a.a)
     patch(p,0,t*(a.half+sideWidth/2),.025,sideWidth,.121,0x9e9485)
    }
    if(i%16===0){
     p.at(a.x,a.z,a.a)
     patch(p,0,t*(a.half-.244),.794,.387,.055,0x484945)
     for(let k=-3;k<=3;k++)patch(p,k*.1,t*(a.half-.244),.038,.331,.058,0x898276)
    }
    dash(p,a,b,t*(a.half-.36),t*(b.half-.36),.109,.059,white)
    for(let k=1;k<lanes;k++){
     if(Math.floor(a.d/3.95)%2)continue
     const lane=(v:Sample)=>v.median+(v.half-v.median)*k/lanes
     dash(p,a,b,t*lane(a),t*lane(b),.134,.06,white)
    }
    if(zebra)continue
    if(mid>.54){
     dash(p,a,b,t*(a.median+.197),t*(b.median+.197),.137,.06,yellow)
    }else if(id!==0||t===1)dash(p,a,b,t*(id===0?0:.119),t*(id===0?0:.119),.136,.064,yellow)
   }
   if(zebra)continue
   if(mid>.54){
    strip(p,a,b,-a.median,a.median,-b.median,b.median,.16,0x7e894d)
    for(const t of [-1,1]){
     const [u,v]=point(a,a.median*t),[x,z]=point(b,b.median*t)
     p.at((x+u)/2,(v+z)/2,atan2(z-v,x-u))
     p.box(0,.125,0,hypot(x-u,z-v)+.024,.191,.195,0xc3b69e)
    }
    if(a.d>divider){
     p.at(a.x,a.z,a.a)
     p.ball(0,.447,0,1.74+prng()*.82,.47+prng()*.27,min(a.median*.9,1.5),i%4===0?0x985451:i%3===0?0x708947:0x547948)
     if(a.median>2.34&&i%4===0){
      p.cyl(0,1.742,0,.09,.177,3.27,0x79604a,6)
      p.ball(0,3.65,0,1.89,1.59,1.96,0x527e48)
      p.ball(.94,4.18,.14,1.35,1.2,1.32,0x77934c)
     }
     divider=a.d+2.34
    }
   }
   if(a.d>lampAt&&!open(a,6)){
    for(const side of [-1,1])station(a,side,1,id<2)
    lampAt=a.d+(id===0?36:42)
    tree=max(tree,a.d+5.25)
   }else if(a.d>tree&&lampAt-a.d>4.4&&!open(a,3.6)){
    for(const side of [-1,1])station(a,side,0,id<2)
    tree=a.d+(id===0?14.25:id===1?11.48:12.18)+prng()*2.1
   }
  }
 }
 // Short, flush aprons join the OSM half-width changes. At the 4-way crossing
 // leave all four central reservation ends open for the turn towards 北清东路.
 for(const [x,z,r] of [[132,-588.1,7.16],[158.24,-1412.6,10.21],[93.64,-1015.14,9.21],[92.3,-1130,7.28],[230.62,-1816.1,20.9]]){
  p.at(x,z);p.cyl(0,-.032,0,r,r,.166,asphalt,32)
 }
 // West and east side-road mouths, including the channelised right turn.
 transport(p,[[87.9,-1015.18],[100.67,-1033]],7.56,.049,false)
 transport(p,[[128.7,-588.1],[103,-587.08]],6.05,.049,false)
 transport(p,[[162,-1556.4],[127,-1548.7]],7.86,.049,false)
 transport(p,[[220.84,-1733],[230.4,-1740.4],[244.7,-1748.4],[260.1,-1751.5],[275.64,-1750.17]],7.48,.0495,false)
 // A painted yield channel and pedestrian crossings are offset from the asphalt.
 turnLines(p)
 for(const {id,s} of crossings){
  cross(p,s,id===0?3.25:4)
 }
 for(const [id,x,z,left] of [[0,32,-113,0],[0,131,-546,1],[1,120,-777,0],[1,101,-946,0],[2,162,-1268,0],[3,147,-1509,0],[3,211,-1757,1],[4,293,-1750,0],[4,127,-1997,0],[4,-115,-2301,0]]){
  arrows(p,nearest(id,x,z),!!left)
 }
 for(const [id,x,z,reverse] of [[0,129,-573,0],[1,134,-603,1],[3,166,-1537,0],[3,181,-1578,1],[3,225,-1781,0],[3,240,-1853,1],[4,257,-1788,0],[4,208,-1853,1]]){
  const s=nearest(id,x,z),a=s.a+reverse*PI
  traffic(p,walls,s.x,s.z,a,s.half,id!==4)
 }
 for(const [id,x,z,index] of [[0,48,-164,0],[0,130,-510,1],[1,103,-923,2],[2,155,-1239,3],[3,160,-1475,4],[3,191,-1650,5],[4,103,-2010,6],[4,-74,-2274,7]]){
  const s=nearest(id,x,z)
  streetBoard(p,walls,s.x,s.z,s.a,s.half,index)
 }
 for(const [id,x,z,index] of [[0,16,-57,0],[1,128,-706,1],[2,139,-1207,2],[3,180,-1610,2],[4,139,-1965,3],[4,-177,-2336,4]]){
  const s=nearest(id,x,z)
  signpost(p,walls,s.x,s.z,s.a,s.half,index)
 }
 roundabout(p,walls)
 entry(p,area)
 return blocks
}
/** The route's pavement is continuous. Tree and lamp details stream in 150 m cells. */
export function rideStreet(_data:Region,area:Area,walls:Bounds,scene:T.Scene):(x:number,z:number)=>void{
 const p=new Pen(),cells=streets(p,walls,area)
 const base=p.finish()
 base.name='钟楼至闽台缘 · 街道与朝天门'
 scene.add(base)
 let px=Infinity,pz=Infinity
 return (x:number,z:number)=>{
  if(hypot(x-px,z-pz)<12)return
  px=x;pz=z
  base.visible=x> -1450&&x<1370&&z<850&&z> -3500
  for(const block of cells.values()){
   const d=hypot(x-block.x,z-block.z)
   const level=d<(block.level===0?307:268)?0:d<690?1:-1
   if(level===block.level)continue
   if(block.level>=0)scene.remove(block.models[block.level]!)
   if(level>=0){
    if(!block.models[level]){
     const pen=new Pen()
     for(const item of block.items){
      pen.at(item.x,item.z,item.angle)
      if(item.which)lamp(pen,item.side,item.classic,level===0)
      else shadeTree(pen,item.scale,item.seed,level===0)
     }
     block.models[level]=pen.finish()
     block.models[level]!.name='北行街景 · 行道树与路灯'
    }
    scene.add(block.models[level]!)
   }
   block.level=level
  }
 }
}
