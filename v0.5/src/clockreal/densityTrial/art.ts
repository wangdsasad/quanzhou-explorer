import * as T from 'three'
import {Bounds,Pen,type Pair} from '../../geometry'
import {terrainY} from '../../terrain/height'
import {Envelopes} from '../towerMesh'
import {tower,face,Home,Apartments,Shophouse,Works,type Tower} from '../towerPlan'
import {balconyLife} from '../towerLife'
import {annexDetail,roofGeometry,scooter} from '../neighborhoodArt'
import type {Plot} from '../neighborhoodMap'

export type House=Plot&{floors:number,row:number}
export type Survey={id:string,ring:Pair[],base:[number,number,number,number,number][],h:number}

// Align the doorway to the local pavement. Keeping the roof horizontal
// and dropping the skirt below all four corners avoids sloped windows.
export function house(q:House){
 const {x,z,a,w,d,seed,zone,floors}=q
 const coast=zone===5,brick=zone===1,shop=zone===3
 const hill=zone===7,town=zone===4,works=zone===6
 const h=works?5.8+(floors-1)*3.24+seed%4*.38:(coast?3.11:3.21)*floors+(shop?1.08:.55)+(seed%5)*.071
 const body=tower(x,z,w,d,a,h,'',floors,true,works?Works:shop?Shophouse:floors>=4?Apartments:Home)
 const ground=terrainY(x-Math.sin(a)*d/2,z+Math.cos(a)*d/2)
 const colors=works?[0xa6b3b6,0xb3bdc1,0xc7c4bc,0xd4cfc3]:
  hill?[0xd8c7a8,0xc7ae8e,0xcbbdab,0xb69c84,0xbe9177]:
  town?[0xdbb09a,0xd6b792,0xc79e7b,0xb88676,0xe3d2b2,0xdacdc0]:
  coast?[0xb1aea4,0xd5ceba,0xc3b49c,0xbab7ac,0xd6c6b1,0xb2a899]:
  brick?[0xbe7254,0xc38565,0xce9674,0xd2b399]:
  [0xebdcc2,0xd5d0be,0xb0b9b9,0xc5a58e,0xe0d9cb,0xb8bab2,0xd3bda9,0xd6cabc]
 body.color=colors[(seed>>3)%colors.length]
 body.frame=coast?0xd7d1bb:brick?0xe4cbad:seed%3?0xe8e3d6:0xdbcebb
 body.trim=coast?0x6b6d67:brick?0x7b4737:[0x5c6661,0x806757,0x795044,0x596366][seed%4]
 body.frontage={datum:ground,foot:ground-1.85,unit:0,
  family:works?6:hill||town?7:coast?5:brick?3:shop?4:seed%5===2?2:1}
 body.pitched=works||hill&&seed%8!==0||town&&seed%5<3?true:coast?seed%5<2:brick&&seed%3!==1
 return body
}
export function shell(env:Envelopes,p:Pen,b:Tower,q:House,solids:Bounds){
 const {x,z,a,w,d,h,frame,color,roof}=b,{seed,zone}=q
 env.volume(b);solids.add(x,z,w,d,a,h)
 p.at(x,z,a,b.frontage!.datum)
 if(b.pitched){
  const rise=Math.min(1.98,d*.153),pitch=Math.atan2(rise,d/2)
  const tile=zone===6?[0x637b88,0x647e94,0x779096,0x7b878b][seed%4]:
   zone===7?[0x765446,0x94503c,0x715b51,0x8a5946][seed%4]:[0x9a5040,0xa35437,0xb0654e,0x884334,0xaa6653][(seed>>2)%5]
  p.primitive(roofGeometry,0,h,0,w,rise,d,color)
  for(const j of [-1,1])p.box(0,h+rise/2+.035,j*d/4,w+.55,.145,Math.hypot(rise,d/2)+.62,tile,j*pitch)
  p.box(0,h+rise+.152,0,w+.82,.19,.222,zone===6?0x405a66:0x783f33)
  if(zone===6){
   for(const j of [-1,1]){
    p.box(0,h+rise*.47+.17,j*d*.27,w*.65,.079,1.29,0x9cb8bd,j*pitch)
    p.box(0,h-.16,j*(d/2+.06),w+.37,.32,.23,0x546873)
   }
   p.box(0,2.22,d/2+.09,Math.min(w*.58,7.9),4.72,.19,0x596871)
  }
 }else{
  // Parapets, stair-heads and tanks remain part of the actual skyline.
  for(const j of [-1,1]){
   p.box(0,h+.2,j*(d/2-.1),w,.43,.2,frame)
   p.box(j*(w/2-.105),h+.2,0,.21,.43,d-.4,frame)
  }
  if(seed%6!==1){
   const u=(seed%2?1:-1)*w*.209,v=-d*.175,span=zone===5?2.36:Math.min(4.42,w*.308)
   p.box(u,h+.985,v,span,1.97,2.58,color)
   p.box(u,h+2,v,span+.29,.171,2.84,frame)
   if(seed%3)p.cyl(-u,h+.79,d*.19,.725,.725,1.61,0x9aabac,8)
   if(zone!==5&&seed%5===4)p.box(-u,h+.56,-d*.21,span*1.23,.111,2.76,0x536e7e,-.277)
  }else p.box(0,h+.16,-d*.24,w*.55,.3,1.8,roof)
 }
}

// One close batch per block. Entrances, shutters, drying rails and utility
// gear are not present on the aerial meshes.
export function frontage(p:Pen,q:House,b:Tower){
 const {w,h,d,x,z,a,base,step,trim,frame}=b,{seed,zone,floors}=q
 const f=d/2,shop=zone===3,coast=zone===5
 const y=b.frontage!.datum
 p.at(x,z,a,y)
 if(zone===6){annexDetail(p,q,h,floors,y);return}
 const door=shop?Math.min(w*.54,6.12):coast?1.77:2.16
 const dh=shop?3.04:coast?2.36:2.63
 const canopy=shop?Math.min(w-.61,door+2.35):door+.96
 p.box(0,dh*.5-.26,f+.072,door+.41,dh+.76,.16,trim)
 p.box(0,dh*.5-.26,f+.167,door,dh+.5,.067,shop?0x73817e:seed%2?0x624636:0x4c5352)
 p.box(0,dh+.246,f+.54,canopy,.167,1.24,shop?seed%2?0x42716f:0xa64e3a:frame,shop?.117:0)
 if(shop){
  for(let j=0;j<12;j++)p.box(0,.17+j*.25,f+.216,door,.033,.037,0x535d5c)
  p.box(0,dh+.353,f+1.117,canopy,.267,.095,seed%2?0x42716f:0xa64e3a)
 }else{
  p.box(0,dh/2,f+.219,.065,dh,.062,trim)
  for(const s of [-1,1]){
   p.box(s*door*.246,dh*.714,f+.208,door*.389,dh*.338,.044,0x607271)
   p.box(s*.104,1.193,f+.268,.036,.44,.073,0xbfa077)
  }
 }
 for(const j of [-1,1]){
  const edge=j*(w*.5-.29)
  p.box(edge,h*.5-.33,f+.095,.134,h+.59,.13,coast?0x747b75:0x9b988e)
  if(floors>1){
   const px=edge-j*1.32
   p.box(px,base+.66,f+.245,1.09,.638,.476,0xc2bcad)
   p.cyl(px-.091,base+.66,f+.501,.245,.245,.041,0x56605f,8,Math.PI/2)
  }
 }
 if(coast||b.pitched){
  for(const j of [-1,1])p.box(j*(w*.5-.23),h*.5-.39,f+.065,.46,h+.8,.125,frame)
  p.box(0,h-.191,f+.14,w+.1,.174,.29,frame)
  if(b.pitched){
   const r=Math.min(1.98,d*.153)
   for(const s of [-1,1])p.box(s*(w*.5+.24),h+r+.246,0,.58,.161,.217,0x974a32,0,0,s*.32)
  }
 }
 if(floors>=2&&(!coast||seed%3!==1)){
  // One or two vertical runs, facing the lane. The open section varies
  // with plot width and the back faces of the urban flats get loggias.
  const n=w>16.4?2:1
  const width=n===2?w*.296:Math.min(w*.56,5.64)
  for(const j of (coast||seed%3!==0?[1]:[1,-1])){
   p.at(x,z,a+(j===1?0:Math.PI),y)
   for(let k=0;k<n;k++){
    const u=n===2?(k-.5)*w*.518:((seed>>2)%3-1)*w*.138
    for(let i=0;i<floors-1;i++){
     const top=base+step*i,reach=coast?.76:.97
     p.box(u,top+.043,f+reach*.5,width,.17,reach,frame)
     p.box(u,top+.495,f+reach-.061,width-.08,.764,.134,seed%3===0?trim:frame)
     p.box(u,top+.991,f+reach-.058,width,.069,.102,trim)
     for(const s of [-1,1])p.box(u+s*(width*.5-.059),top+.531,f+reach*.51,.123,.941,reach,frame)
     if(i<3){
      const side=face(b,j===1?0:2)
      p.at(side.x,side.z,side.a,y)
      balconyLife(p,b,j===1?0:2,k,i,u,top+.06,width,reach)
      p.at(x,z,a+(j===1?0:Math.PI),y)
     }
    }
   }
  }
 }
 if(seed%4===1||coast&&seed%3===0){
  const [u,v]=p.at(x,z,a).point((seed%2?1:-1)*(w/2-1.16),f+.42)
  p.at(u,v,a,terrainY(u,v))
  p.box(0,.174,0,1.22,.467,.561,coast?0x94836e:0xa6664b)
  p.box(0,.407,0,1.3,.081,.633,0xc2ad8f)
  for(const j of [-1,0,1])p.ball(j*.361,.65+(j===0?.102:0),0,.348,.392,.317,j===0?0x628047:0x496536)
 }
 if(seed%8===3){
  const [u,v]=p.at(x,z,a).point(w*.31,f+.527)
  p.at(u,v,a,terrainY(u,v));scooter(p,seed,false)
 }
}

// Top and soffit share the original concave survey. Keep the recessed
// ground-storey collision as two boxes, leaving the missing corner open.
export function mapped(env:Envelopes,p:Pen,solids:Bounds,s:Survey){
 const [x,z,w,d,a]=s.base[0]
 const ground=s.ring.map(([u,v])=>terrainY(u,v))
 const datum=(Math.max(...ground)+Math.min(...ground))*.5
 const b=tower(x,z,w,d,a,s.h,'',2,true,Home)
 b.color=0xd0b399;b.frame=0xd7c4a6;b.frontage={family:3,datum,foot:Math.min(...ground)-1.5,unit:0}
 const cut=4.29
 for(const [xx,zz,ww,dd,aa] of s.base){
  const block={...b,x:xx,z:zz,w:ww,d:dd,a:aa}
  for(let side=0;side<4;side++){
   const edge=face(block,side)
   env.wall(b,edge,-.1,cut,side%2?-1:1)
   if(side===0||side===1&&xx===x){
    p.at(edge.x,edge.z,edge.a,datum)
    for(let i=-edge.w/2+1.5;i<edge.w/2-.55;i+=5.64){
     const [cx,cz]=p.point(i,.17),lo=terrainY(cx,cz)-datum-.42
     p.box(i,(cut+lo)*.5,.132,.41,cut-lo,.28,0xc7b69f)
    }
    p.box(0,cut-.133,.257,edge.w,.251,.58,0xd6c5ab)
   }
  }
  solids.add(xx,zz,ww,dd,aa,s.h+1.55)
  p.at(xx,zz,aa,datum)
  for(let v=-dd/2+6;v<dd/2-2;v+=11.91){
   p.box(0,s.h+.391,v,ww*.64,.782,2.5,0xa7a699)
   p.box(0,s.h+.815,v,ww*.65,.153,2.77,0x7c9297)
  }
 }
 const points=s.ring.map(([x,z])=>new T.Vector2(x,z))
 const ccw=T.ShapeUtils.area(points)>0
 for(let k=0;k<s.ring.length;k++){
  const [x,z]=s.ring[k],[u,v]=s.ring[(k+1)%s.ring.length]
  const a=Math.atan2(v-z,u-x)+(ccw?Math.PI:0),w=Math.hypot(u-x,v-z)
  const f={x:(x+u)/2,z:(z+v)/2,w,a}
  env.wall(b,f,cut,s.h)
  p.at(f.x,f.z,a,datum)
  p.box(0,cut+.05,0,w+.12,.26,.25,0xe2cdb0)
  p.box(0,s.h+.156,0,w+.13,.466,.23,0xd9c9b2)
 }
 const geo=new T.BufferGeometry()
 const pos:number[]=[],ix:number[]=[]
 for(const y of [s.h,cut])for(const [xx,zz] of s.ring)pos.push(xx-x,y,zz-z)
 const n=points.length
 for(const [i,j,k] of T.ShapeUtils.triangulateShape(points,[]))ix.push(i,k,j,n+i,n+j,n+k)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals()
 p.at(x,z,0,datum).primitive(geo,0,0,0,1,1,1,0x958f80)
 geo.dispose()
}