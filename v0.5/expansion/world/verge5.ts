import * as T from 'three'
import {type Pair,type Pen,PI,atan2,hypot,lit,surface} from '../../src/geometry'
import {mixSeed} from '../../src/shopPlan'
import type {Corridor} from './streets'
import oldLinks from './buildingLinks.json?raw'
import connecting from '../../src/roadRouterLinks.json?raw'

type Line={id:string,roadId:string,a:Pair,b:Pair,width:number}
type Cell={i:number,j:number,walkCandidates:Line[]}
type Box={x:number,z:number,w:number,d:number,a:number}
type Link={a:Pair,b:Pair,pad:number}
type Decor={x:number,z:number,a:number,side:number,seed:number,light:boolean,bed:number,scale:number,coast:boolean}
type Request={box:Box,light:boolean,scale:number}
type Test=(q:Request)=>boolean
const plane=new T.PlaneGeometry()
const {min,max,floor}=Math
const regionKey=(x:number,z:number)=>x*65536+z
const greens=[0x739858,0x638946,0x7a9b54,0x678e4f,0x508254,0x70934e]
const roadside=[0x687d37,0x698644,0x699151,0x719449,0x91a443]
const shrubs=[0x8aa24d,0x70944f,0x93a84b,0x6e8844,0x789947]

// A single repeating granite swatch, in metres rather than one square per
// line segment. The seams remain narrow when the camera is close to the ground.
function stoneTexture(){
 const n=256,pixels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const row=y>>6,u=(x+32*(row%2))%128,v=y%64,i=(y*n+x)*4
  const tone=mixSeed(row*29+floor((x+32*(row%2))%256/128))
  const a=209+tone%23+mixSeed(i)%16
  const edge=u<2||v<2?-48:u===2||v===2?14:0
  const fleck=mixSeed((x>>2)*907+(y>>2))%8
  const gray=min(255,a+edge+fleck)
  pixels.set([gray,gray-3,gray-9,255],i)
 }
 const map=new T.DataTexture(pixels,n,n)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true
 return surface(new T.MeshLambertMaterial({vertexColors:true,map}))
}
const stone=stoneTexture(),slabs=new Map<number,T.PlaneGeometry>()
export function granite(p:Pen,length:number,width:number,top:number,tint:number){
 const along=max(1,Math.round(length/1.58)),across=max(1,Math.round(width/1.58)),key=along*128+across
 let slab=slabs.get(key)
 if(!slab){
  slab=new T.PlaneGeometry()
  const uv=slab.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*along,uv.getY(j)*across)
  slabs.set(key,slab)
 }
 p.primitive(slab,0,top,0,length,width,1,tint,-PI/2,0,0,stone)
}

function lamp(p:Pen,r:Decor,near:boolean){
 const h=4.55+r.scale*1.23,arm=-r.side,iron=r.coast?0x496669:0x3b5353
 p.cyl(0,h*.5,0,.047,.081,h+.1,iron,6)
 p.line([0,h-.32,0],[0,h+.11,arm*.76],.047,iron,5)
 p.box(0,h+.103,arm*.963,.34,.105,.686,iron)
 if(!near)return
 p.cyl(0,.286,0,.123,.167,.71,0x66706a,7)
 p.cyl(0,.652,0,.126,.127,.078,0xb39158,7)
 p.line([0,h-.57,0],[0,h+.079,arm*.694],.025,iron,4)
 p.box(0,h+.04,arm*.994,.256,.041,.512,0xffeac2,0,0,0,lit)
 p.box(0,h+.176,arm*.958,.235,.052,.432,0x73827e)
}
function crown(p:Pen,r:Decor,near:boolean,mat:T.Material){
 const {seed,scale}=r,h=scale*(4.5+seed%129*.01),w=scale*(2.05+(seed>>7&31)*.017)
 const color=greens[seed%greens.length],angle=seed%137*.021
 p.cyl(0,h*.256,0,.061*scale,.113*scale,h*.539,0x6f5940,near?6:4)
 if(near){
  p.cyl(0,.419,0,.109*scale,.122*scale,.93,seed%5?0xcac7ac:0x77634a,6)
  for(const s of [-1,1]){
   const x=s*w*.322,z=s*w*.214
   p.line([0,h*(s>0?.34:.394),0],[x,h*.655,z],.063*scale,0x66513c,5,.45)
   p.primitive(plane,x,h*.676,z,w*1.42,h*.511,1,greens[(seed+(s>0?3:1))%greens.length],s*.37,angle+s*.81,0,mat)
  }
 }
 const layers=near?4:2
 for(let i=0;i<layers;i++)p.primitive(plane,0,h*.703,0,w*2.13,h*.749,1,color,i%2?-.27:.31,angle+i*PI/layers,0,mat)
 if(near)p.primitive(plane,0,h*.818,0,w*1.51,w*1.53,1,color,1.287,angle,0,mat)
}

function bed(p:Pen,r:Decor,mat:T.Material){
 const length=r.bed,deep=.99
 p.box(0,-.032,0,length,.114,deep,0x918d70)
 p.box(0,.022,0,length-.12,.034,deep-.112,0x6e7841)
 const count=length>2?5:2
 for(let i=0;i<count;i++){
  const x=length*((i+.5)/count-.5),seed=mixSeed(r.seed+i),h=.28+.135*(seed%11)/10
  const g=shrubs[seed%shrubs.length]
  p.primitive(plane,x,h*.46,0,length/count*1.77,h*1.44,1,g,.27,i*.24,0,mat)
  p.primitive(plane,x,h*.44,0,length/count*1.42,.988,1,roadside[(seed>>7&31)%5],1.33,i*.36,0,mat)
  if(i===2&&seed%5===0||i===1&&r.scale===0&&seed%3!==0)for(let k=-1;k<=1;k++)p.ball(x+k*.117,h*.76,-.21,.075,.069,.075,k?0xc86568:0xe99780)
 }
}

// Vegetation and poles are lightweight scenery only. Unlike the historic
// infill generator they do not register solids or change a walkable floor.
export function vergeIndex(rows:Corridor[],size:number,clear:Test,hits:(a:Pair,b:Pair,box:Box,pad:number)=>boolean){
 const corridors=new Map<string,Corridor>(),access=new Map<number,Link[]>()
 const add=(path:Pair[],pad:number)=>{
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],r=pad+4
   const link={a,b,pad}
   for(let u=floor((min(a[0],b[0])-r)/size);u<=floor((max(a[0],b[0])+r)/size);u++)
    for(let v=floor((min(a[1],b[1])-r)/size);v<=floor((max(a[1],b[1])+r)/size);v++){
     const k=regionKey(u,v),list=access.get(k)??[];list.push(link);access.set(k,list)
    }
  }
 }
 for(const c of rows)if(c.id.startsWith('q5-')){
  if(!c.bridge&&!c.tunnel&&Number(c.layer??0)===0&&!c.island)corridors.set(c.id,c)
  for(const b of c.buildings){
   if(Array.isArray(b.door)&&Array.isArray(b.roadPoint))add((b.doorPath??b.path??[b.door,b.roadPoint]) as Pair[],1.46)
  }
 }
 for(const r of JSON.parse(oldLinks))add(r.path,1.52)
 for(const r of JSON.parse(connecting))add(r.points,r.width/2+.93)
 function clearAccess(box:Box){
  const links=access.get(regionKey(floor(box.x/size),floor(box.z/size)))
  return !links?.some(l=>hits(l.a,l.b,box,l.pad))
 }
 const plans=new WeakMap<Cell,Decor[]>()
 function plan(cell:Cell){
  const cached=plans.get(cell)
  if(cached)return cached
  const out:Decor[]=[]
  for(const line of cell.walkCandidates){
   const c=corridors.get(line.id)
   if(!c||line.width<2.5||/^(track|path|footway|steps|cycleway|motorway|motorway_link|trunk|trunk_link)$/.test(String(c.highway)))continue
   const [x,z]=line.a,dx=line.b[0]-x,dz=line.b[1]-z,n=hypot(dx,dz)
   if(n<7.7)continue
   const a=atan2(dz,dx),tx=dx/n,tz=dz/n
   const urban=c.highway==='residential'||c.highway==='living_street'||c.town.endsWith('街道')||c.highway==='pedestrian'
   const coast=/石狮|惠安|台商|泉港/.test(c.district)
   const phase=mixSeed(floor(x*79)^floor(z*115)^Number(c.wayId))
   const frequency=urban?14.4:line.width>=8?17.5:21
   const steps=max(1,Math.round(n/frequency))
   const built=c.buildings.length>0||urban
   if(!built&&c.highway==='service')continue
   for(let index=0;index<steps;index++)for(const side of [-1,1]){
    const seed=mixSeed(phase+index*104729+side*1471)
    const light=built&&((index+(phase%3)+(side>0?1:0))%3===0)
    if(!light&&(seed%100<(urban?9:built?17:41)))continue
    const shift=.5+side*.104+((seed>>8&63)/63-.5)*.187
    // Keep the full canopy away from walls. In a tight frontage a smaller
    // plant or a low bed can fit between driveways, never on the footpath.
    for(let trial=0;trial<(built?light?2:3:1);trial++){
     const short=trial===2
     const t=trial===0?shift:trial===1?1-shift:shift<.5?.72:.28
     const u=(index+t)/steps,cx=x+dx*u,cz=z+dz*u
     const anchor=(index+shift)/steps
     if(floor((x+dx*anchor)/size)!==cell.i||floor((z+dz*anchor)/size)!==cell.j)break
     const distance=line.width/2+(light?2.16:trial?2.19:2.52)+(seed%7)*(trial?.018:.056)
     const px=cx-tz*side*distance,pz=cz+tx*side*distance
     // Reserve half the planting interval at chunk boundaries. This keeps
     // adjacent chunks independent of load order and prevents a pair of
     // shrubs/poles on neighbouring road fragments occupying the same spot.
     const ix=px-cell.i*size,iz=pz-cell.j*size
     if(min(ix,iz,size-ix,size-iz)<2.45)continue
     const scale=light?1:short?0:trial?.656:(.887+(seed%89)*.003)*(coast?.94:1)*(line.width<4?.82:1)
     const bed=light?0:trial?1.82:built&&seed%5?min(4.27,n*.31):1.22
     const box={x:px,z:pz,w:light?.7:bed+.35,d:light?.72:1.29,a}
     if(!clearAccess(box))continue
     if(out.some(r=>(r.x-px)**2+(r.z-pz)**2<24))continue
     if(!clear({box,scale,light}))continue
     out.push({x:px,z:pz,seed,side,light,scale,a,bed,coast})
     break
    }
   }
  }
  plans.set(cell,out)
  return out
 }
 function draw(p:Pen,cell:Cell,lod:number,leaf:T.Material,distant:T.Material,planted=false){
  if(lod>=2||!corridors.size)return
  const plants=plan(cell),near=lod===0
  for(const item of plants){
   p.at(item.x,item.z,item.a)
   if(item.light)lamp(p,item,near)
   else{
    if(item.scale>0&&!planted)crown(p,item,near,near?leaf:distant)
    if(near)bed(p,item,leaf)
   }
  }
  return near?plants:plants.filter(item=>item.scale>0)
 }
 return {draw,clearAccess}
}
