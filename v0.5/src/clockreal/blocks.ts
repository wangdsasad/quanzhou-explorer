import {spray} from '../streetscape/materials'
import * as T from 'three'
import {Pen,random,cos,sin,PI,type Region,type Bounds} from '../geometry'
import {arcadePlans} from '../arcadePlan'
import {lantern,local} from '../clock100/detail'
import {manhole,treeFoot} from './verge'
import {locations,landscape} from './landscape'
import type {Art} from './assets'
import {grove} from './grove'
import {eastPoles} from './lamps'
import {facingRows,shopfront} from './fronts'
import {foodAt} from '../foodSites'
import type {Corridor} from './alignment'

const length=30,limit=150
const blade=new T.CircleGeometry(1,6)
function pavement(p:Pen,axis:Corridor,start:number,end:number){
 const lo=start<0?start:Math.max(start,axis.eastEnd)
 const hi=start<0?Math.min(end,axis.westEnd):end
 if(hi<=lo)return
 const r=random(91553+start),n=Math.ceil((hi-lo)/.91),w=(hi-lo)/n
 for(let i=0;i<n;i++){
  const s=lo+(i+.5)*w,half=axis.half(s),{x,z,a}=axis.at(s)
  p.at(x,z,a)
  for(const side of [-1,1]){
   const d=side*half,clear=axis.clear(s,side,w/2)
   if(s>0){
    p.box(0,.012,side*.092,w+.001,.012,.098,0xd8a555)
    if(clear)p.box(0,.01,d-side*.32,w+.001,.013,.1,0xcfc4aa)
   }
   if(!clear)continue
   const c=[0xa79e91,0x978f82,0xb5ac9f,0xaca697][Math.floor(r()*4)]
   p.box(0,.035,d,w-.009,.08,.245,c)
   p.box(0,.071,d-side*.119,w-.011,.021,.026,c,.79)
   p.box(0,.021,d+side*.222,w-.009,.043,.207,0x9a9185)
   for(let j=0;j<3;j++){
    const t=d+side*(.544+j*.293)
    p.box(0,.019,t,w-.007,.039,.29,j===1?0xbaa47a:0xb5a995)
    if(j===1)for(let k=-1;k<=1;k++)p.box(0,.042,t+k*.069,w-.058,.01,.027,0xc1ad80)
   }
   if(i%11===4){
    p.box(0,.012,d-side*.46,.68,.012,.21,0x605f59)
    for(let k=-5;k<=5;k++)p.box(k*.055,.022,d-side*.46,.027,.009,.149,0x292c2f)
   }
   for(let k=0;k<3;k++){
    p.primitive(blade,(r()-.5)*w,.01+r()*.004,d-side*(.25+Math.pow(r(),4)*1.65),
     .035+r()*.05,.015+r()*.015,1,[0x956e47,0xbf9756,0x796137][k],-PI/2,r()*PI)
   }
  }
 }
 for(const s of [-109.6,-66.4,65.2,101.74,137.1]){
  if(s<lo||s>=hi)continue
  const offset=(Math.floor(s)%2?1:-1)*Math.min(2.65,axis.half(s)-1)
  const {x,z,a}=axis.at(s,offset)
  manhole(p,x,z,a,0)
 }
 if(lo>0){
  for(let s=axis.eastEnd+3.18;s<limit-1.6;s+=6.6){
   if(s<lo||s>=hi)continue
   const {x,z,a}=axis.at(s);p.at(x,z,a)
   for(const side of [-1,1])p.box(0,.012,side*2.98,3.14,.012,.131,0xddd8c9)
  }
 }
}
function facades(data:Region,axis:Corridor){
 const rows=arcadePlans(data),units=[]
 for(const h of data.houses){
  const [x,z,w,d,a,k]=h
  if(Math.abs(x)>172||Math.abs(z)>65)continue
  const row=rows.get(h)
  if(!row&&k!==2&&k!==1)continue
  const fx=x-sin(a)*d/2,fz=z+cos(a)*d/2
  const {s,offset}=axis.project(fx,fz)
  if(Math.abs(offset)>19||Math.abs(s)<39||Math.cos(axis.at(s).a-a)*offset>=0)continue
  const n=Math.max(1,Math.round(w/4.3)),bays=row?.bays??Array.from({length:n},(_,i)=>({x:w*((i+.5)/n-.5),width:w/n}))
  for(const {x:u,width} of bays){
   const bx=fx+u*cos(a),bz=fz+u*sin(a),q=axis.project(bx,bz)
   if(Math.abs(q.s)>limit||Math.abs(bx*cos(.15)+bz*sin(.15))<=49)continue
   units.push({s:q.s,x:bx,z:bz,a,width,inset:row?.front.inset??(k===2?1.35:0),east:k===2})
  }
 }
 return units
}
function awning(p:Pen,unit:ReturnType<typeof facades>[number],warm:T.MeshBasicMaterial){
 const {x,z,a,width:w,inset,s,east}=unit,r=random(Math.floor((s+200)*381))
 p.at(x,z,a)
 const deep=inset>=1.2
 const light=deep?-inset+.62:.39,y=deep?3.82:3.96
 p.box(0,y,light,w*.85,.092,.41,0x473a30)
 p.box(0,y-.056,light+.09,w*.68,.035,.081,0xffffff,0,0,0,warm)
 p.box(0,4.01,.31,w-.035,.047,.23,0x826d53)
 if(deep&&r()<.63){
  lantern(p,-w*.33,3.01,.67)
  p.lightPool(-w*.32,.92,4.4,4.6)
 }
 if(east||r()<.64){
  const tone=[0x354745,0x684032,0x785439,0x455454][Math.floor(r()*4)]
  p.box(0,4.2,.54,w-.074,.077,1.12,tone,.125)
  p.box(0,4.113,1.08,w-.037,.11,.055,0xb5956e)
  for(const side of [-1,1])p.line([side*w*.38,4.76,.02],[side*w*.38,4.15,1.02],.018,0x4a443a)
 }
 if(r()>.43){
  const cx=w*.21
  p.box(cx,4.53,.445,.93,.21,.33,0x854c32)
  p.box(cx,4.63,.445,1,.06,.39,0xbd774b)
  for(let k=0;k<10;k++)spray(p,k%4===0?3:1,cx+r()*.91-.45,4.68+r()*.22,.59,.42+r()*.28,.39+r()*.4,r()-.5,r()-.78,r()*3)
 }
}
function pole(p:Pen,axis:Corridor,s:number,side:number,warm:T.MeshBasicMaterial,gap:number){
 const {x,z,a}=axis.at(s,(axis.half(s)+.66)*side)
 p.at(x,z,a)
 if(gap<axis.half(s)+1.1){
  const base=(gap-axis.half(s)-.66)*side
  p.box(0,6.84,base-side*.27,.26,.59,.21,0x534f48)
  p.line([0,6.98,base-side*.26],[0,7.57,-1.59*side],.052,0x77736b,8)
 }else{
  p.cyl(0,3.68,0,.062,.099,7.36,0x87847c,10)
  p.cyl(0,.432,0,.128,.19,.86,0x716e67,10)
  p.line([0,7.34,0],[0,7.61,-1.52*side],.048,0x807e79,8)
 }
 p.box(0,7.57,-1.593*side,.33,.118,.79,0x747067)
 p.box(0,7.5,-1.593*side,.225,.064,.59,0xffffff,0,0,0,warm)
 p.lightPool(0,-1.6*side,11,11)
}
export function blocks(quarter:T.Scene,data:Region,art:Art,axis:Corridor,walls:Bounds,kit=grove(art)){
 const rows=facingRows(axis,['osm-way-1509403880-p01-lc','osm-way-1509435149-p01-lc'])
 const units=facades(data,axis).filter(u=>!Number.isFinite(rows.wall(u.s,Math.sign(axis.project(u.x,u.z).offset))))
 const warm=new T.MeshBasicMaterial({color:0xffd7a4})
 // The authored junction is a single shared landmark, including sign backs.
 // The expensive specimens themselves belong to the normal street cells.
 const junction=landscape(art,data,warm).root
 quarter.add(junction);junction.visible=false
 const plants=locations.map(([u,v,kind,yaw,w,h,tint])=>{
  const [x,z]=local(u,v)
  return {x,z,s:axis.project(x,z).s,kind,yaw,w,h,tint,y:u<0?.205:.08,bed:false}
 })
 for(const [u,v] of [[-73,-5.9],[-79.3,-9.9],[-85.1,-5.6],[-90.5,-10.2],[-99.9,-3.92],[-120.8,-3.42]]){
  const [x,z]=local(u,v)
  plants.push({x,z,s:axis.project(x,z).s,kind:'elm',yaw:u*.23,w:2.32,h:2.14,tint:0xd9e5b8,y:.12,bed:false})
 }
 for(let i=0;i<10;i++){
  const s=53+9.72*i,side=i%2||rows.wall(s,1)<axis.half(s)+1.8?-1:1
  const {x,z,a}=axis.at(s,(axis.half(s)+.78)*side)
  if(!axis.clear(s,side,1.4)||walls.obstructed(x,z,.37,.77)||eastPoles.some(([u,v])=>side===v&&Math.abs(u-s)<2.1))continue
  plants.push({x,z,s,kind:i%4?'elm':'bay',yaw:(side>0?PI:0)+a+.29*(i%3),w:i%4?2.32:1.71,h:i%4?2.07:1.74,
   tint:[0xc2ce84,0xe7ecc4,0xd9e5b8,0xe4d078][i%4],y:.13,bed:true})
 }
 const stats={built:0,released:0,peak:0,resident:[] as number[],lod:[0,0,0,0],active:false,station:0,offset:0,units:units.length,shopfronts:rows.units.length,plants:plants.length,tiles:limit*2/length}
 function build(id:number){
  const start=id*length,end=start+length,p=new Pen(),root=new T.Group()
  const contains=(s:number)=>s>=start&&s<end
  root.name='东西街 · '+start+' ~ '+end+' m'
  pavement(p,axis,start,end)
  for(const unit of units)if(contains(unit.s))awning(p,unit,warm)
  for(const [s,side] of eastPoles)if(contains(s))pole(p,axis,s,side,warm,rows.wall(s,side))
  for(const unit of rows.units)if(contains(unit.s)&&!foodAt(unit.x,unit.z,3.5,2.25))shopfront(p,unit,warm)
  const trees=[]
  for(const spec of plants)if(contains(spec.s)){
   const {x,z,s,kind,yaw,w,h,tint,y,bed}=spec
   const item=kit.plant(kind,x,z,y,yaw,w,h,tint)
   root.add(item.tree);trees.push(item)
   if(!bed)continue
   p.at(x,z,axis.at(s).a)
   p.shade(0,0,3.2,2.4,.055)
   p.box(0,.103,0,1.74,.125,1.12,0xa69984)
   p.box(0,.17,0,1.55,.026,.94,0x483828)
   treeFoot(p,Math.abs(Math.floor(s*472)),.183,1.53,.93)
  }
  const batches=p.finish()
  root.add(batches);quarter.add(root);stats.built++
  return {trees,release(){
   quarter.remove(root)
   for(const m of batches.children)(m as T.Mesh).geometry.dispose()
   stats.released++
  }}
 }
 const loaded=new Map<number,ReturnType<typeof build>>()
 // Load from the eye outwards, one cell per frame on the approach. Do not
 // unload until 18 m past the request radius, including on a U-turn.
 function update(active:boolean,s:number,offset:number,eye:T.Vector3,pressure=0){
  stats.active=active;stats.station=s;stats.offset=offset;stats.lod.fill(0)
  junction.visible=active&&Math.abs(s)<131
  for(const [i,cell] of loaded)if(!active||Math.abs((i+.5)*length-s)>108){
   cell.release();loaded.delete(i)
  }
  if(active){
   const mid=Math.floor(s/length),wanted=[]
   for(let i=Math.max(-limit/length,mid-3);i<=Math.min(limit/length-1,mid+3);i++){
    const d=Math.abs((i+.5)*length-s)
    if(!loaded.has(i)&&d<=90)wanted.push({i,d})
   }
   wanted.sort((a,b)=>a.d-b.d)
   const started=performance.now()
   for(const {i,d} of wanted){
    loaded.set(i,build(i))
    if(d>39||performance.now()-started>2.6-pressure*1.2)break
   }
   for(const cell of loaded.values())for(const item of cell.trees){
    const d=item.tree.position.distanceToSquared(eye)
    stats.lod[item.choose(eye,pressure>.63&&d>81?d>576?2:1:0)]++
   }
  }
  stats.resident.length=0
  for(const i of loaded.keys())stats.resident.push(i*length)
  stats.peak=Math.max(stats.peak,loaded.size)
 }
 return {warm,update,stats}
}
