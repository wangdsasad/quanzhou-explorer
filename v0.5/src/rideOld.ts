import * as T from 'three'
import {Pen, Bounds, PI, hypot, sin, type Region, type Pair} from './geometry.ts'
import type {Area} from './area'
import {zhongshan as zhong,beimen,beimenBack,entry} from './rideSurvey.ts'
import {streetRow, trades, plaque, type Layer, type Row, heritage, institution, institutionBody, greenEdge, forecourt, lion, villas,parkInterior} from './rideOldArt.ts'
import {ShopPicker} from './shopPlan.ts'

// OpenStreetMap contributors, local snapshot data/source/quanzhou-old-town.osm.
// The two one-way streets and the forks have separate tangents at the roundabout.
const west:Pair[]=[...[...beimenBack].reverse(),[82.61,-1038.26],[73.13,-1057.8]]
const east:Pair[]=[...beimen,...entry.slice(2)]

function sample(line:Pair[],t:number){
 let i=1
 while(i<line.length-1 && -line[i][1]<t)i++
 const [x,a]=line[i-1],[y,b]=line[i],m=(y-x)/(a-b)
 return {x:x+(t+a)*m,m}
}

// Called before either city generator runs. The surveyed frontages immediately
// beside the clock tower (house kind >= 100) remain owned by the original scene.
export function oldFront(x:number,z:number,w:number,d:number):boolean{
 const t=-z,r=hypot(w,d)/2
 if(t+r<42||t-r>1045||x+r< -15||x-r>215)return false
 if(t>1032&&hypot(x-91.8,z+1076.4)<38.8)return false
 const u=sample(t<588?zhong:west,t).x
 const v=t<588?u:sample(east,t).x
 if(x+r>u-22.8&&x-r<v+23.9)return true
 const hit=(lo:number,hi:number,a:number,b:number)=>x+r>lo&&x-r<hi&&t+r>a&&t-r<b
 return hit(42,136,101,169)||hit(28,103,208,296)||hit(38,122,287,567)||hit(81,97,563,576)||
   hit(131,177,311,369)||hit(148,193,365,406)||hit(46,120,589,659)
}

type Draw=(p:Pen,l:Layer)=>void
type Slice={x:number,z:number,forms:Draw[],base?:T.Group,medium?:T.Group,fine?:T.Group}
const sides=[-1,1] as const

export function rideOld(data:Region,area:Area,walls:Bounds,scene:T.Scene):(x:number,z:number)=>void{
 const street=data.roads.find(r=>String(r.id)==='294931672')
 const south=street?.p.length===zhong.length?[...street.p].sort((a,b)=>b[1]-a[1]):zhong
 const mainWidth=Math.max(street?.w??13,13)
 const cells=new Map<number,Slice>()
 // Keep the original draw functions as fallbacks. They still register each
 // obstruction once, even when only one landmark in a cell gets a GLB.
 const separate:ReadonlyMap<string,string>|undefined=scene.userData.heritageStreets
 const landmarkDraws=new Map<Draw,string>()
 function add(x:number,z:number,draw:Draw,source?:string){
   const slot=source&&separate?.get(source)
   if(slot)landmarkDraws.set(draw,slot)
   const i=Math.floor(-z/62),j=Math.floor(x/80),key=i*100+j
   if(!cells.has(key))cells.set(key,{x:(j+.5)*80,z:-(i+.5)*62,forms:[]})
   cells.get(key)!.forms.push(draw)
 }
 const route=(t:number,side:number)=>t<588?south:side===1?east:west
 function pose(t:number,side:number,extra=0){
   const {x,m}=sample(route(t,side),t)
   const angle=side*PI/2+Math.atan(m)
   // Allow even the projecting balcony trim to clear the pedestrian zone.
   const dist=(t<588?mainWidth/2+3.39:7.18)+extra
   return {x:x+side*dist*hypot(1,m),z:-t,angle,m}
 }
 const picker=ShopPicker.forTrades(trades)
 let seed=9901
 function houses(side:number,from:number,to:number,depth=10.5){
   const cuts=[from,...route((from+to)/2,side).map(q=>-q[1]).filter(t=>t>from+3.7&&t<to-3.7),to]
   for(let j=1;j<cuts.length;j++){
     const a=cuts[j-1],b=cuts[j]
     if(b-a<3.2)continue
     const n=Math.max(1,Math.round((b-a)/15.5))
     for(let i=0;i<n;i++){
       const t=a+(b-a)*(i+.5)/n
       // The outward bend beside the hospital is unusually sharp. Give the
       // south block its own setback rather than trimming the footpath.
       const {x,z,angle,m}=pose(t,side,side===1&&t>174&&t<183?1.83:0)
       const w=(b-a)/n*hypot(1,m)-.065
       const id=seed++,count=Math.max(1,Math.round(w/(t<176?4.65:5.62)))
       const row:Row={x,z,angle,w,d:depth+(depth>8?1.1*sin(id*7.7):0),seed:id,
         shops:picker.row(x,z,angle,w,count,id),kind:t<178?'arc':t<580?'south':'north',
         post:side<0&&from===891&&i===0&&j===1}
       add(x,z,(p,l)=>streetRow(p,walls,l,row))
     }
   }
 }
 // Ends follow the crossing streets, including the service lane at the clock
 // tower, the hospital forecourt and the unbuilt connector at the north gate.
 for(const [a,b,d] of [[46.7,58.5,9],[72,147,10],[151,173,8],[600.5,657.3,10],[673.4,740,10],
   [741,801.4,10],[820,872,10],[872.5,890.8,9],[891,915,7.3],[915.5,925.5,5.3],
   [990.4,1013.8,9],[1015.7,1033.6,9]])houses(-1,a,b,d)
 for(const [a,b,d] of [[47,96,10],[177,181.3,6],[183.95,190,6],[192,205.7,7],[209.7,217.4,7],[239,260,10],[262,315,10],[367,381,9],
   [398,470.4,10],[483.7,527,11],[527.1,579.5,10],[596,656.5,10],[672.3,761,11],[761.4,806,10],
   [826.4,862.2,10],[878,915,9],[916,973,8.5],[990,1023.2,9]])houses(1,a,b,d)
 function place(kind:'hospital'|'school'|'annex',x:number,z:number,angle:number){
   add(x,z,(p,l)=>institution(p,walls,l,kind,x,z,angle),'ride:'+kind)
   if(kind!=='annex')add(x,z,(p,l)=>institutionBody(p,walls,l,kind,x,z,angle),kind==='hospital'?'ride:huishi':'ride:newschool')
   if(kind==='hospital')add(x,z,(p,l)=>institutionBody(p,walls,l,'ward',109,-143.6,angle),'ride:ward')
 }
 const med=pose(132.3,1,5.05),school=pose(342,1,1.65)
 place('hospital',med.x,med.z,med.angle)
 place('school',school.x,school.z,school.angle)
 place('annex',185.7,-397.42,PI/2+.112)
 // Surveyed Weiyuan footprint and U-shaped Quanshan wall, respectively
 // OSM ways 1508872238 and 1108941779. Neither crosses Zhongshan North Rd.
 add(64.3,-276.06,(p,l)=>heritage(p,walls,l,true),'ride:weiyuan')
 add(97.3,-521.6,(p,l)=>heritage(p,walls,l,false),'ride:quanshan')
 add(64,-235,(p,l)=>forecourt(p,walls,l))
 for(const s of [-1,1])add(64,-235,(p,l)=>lion(p,walls,58.2+s*6.2,-246.3+s*1.58,s,l),s>0?'ride:lion-east':'ride:lion-west')
 for(let i=0;i<4;i++)add(78,-618,(p,l)=>villas(p,walls,l,i),'ride:huaqiao-'+i)
 const covered=area.parks.some(rings=>rings[0]?.some(([x,z])=>x>35&&x<123&&z<-290&&z>-471))
 for(const t of [341,453,570])add(71,-t,(p,l)=>parkInterior(p,walls,l,t,!covered),t===570?'ride:earth':undefined)
 // The old west.json omits parks. Supply only this street-facing strip,
 // leaving the park's central round path, its gate and radial walks open.
 for(const [start,end] of [[297,324],[324,353],[353,379],[405.5,428],[428,453],[453,482],[532,559]]){
   const t=(start+end)/2,{x,z,angle,m}=pose(t,-1,1.45)
   add(x,z,(p,l)=>greenEdge(p,walls,l,x,z,angle,(end-start)*hypot(1,m),t))
 }
 const entries:[number,number,string][]=[
   [174,-1,'镇抚司'],[264,-1,'威远楼'],[381.7,1,'县后街'],[405,-1,'中山公园'],
   [470.2,1,'米仓巷'],[577.8,1,'模范巷'],[596.8,-1,'爱国路'],[805.1,1,'都督巷'],[1024,1,'文胜巷']]
 for(const [t,side,name] of entries){
   const {x,z,angle}=pose(t,side,-.23)
   walls.add(x,z,.18,.24,angle,3.42)
   add(x,z,(p,l)=>{
     if(l!==1)return
     p.at(x,z,angle)
     p.box(0,1.69,-.12,.087,3.38,.087,0x404340)
     p.box(0,3.12,-.073,2.12,.72,.126,0xeee8d0)
     plaque(p,name,0,3.12,.006,2.04,.651,'lane')
   })
 }
 // Geometry is kept once built. A near pass adds shutters, eaves, plant pots
 // and joinery without re-creating the shell or changing any ground collision.
 function layer(c:Slice,l:Layer){
   const p=new Pen()
   const landmarks:T.Object3D[]=[]
   for(const draw of c.forms){
     const slot=landmarkDraws.get(draw)
     if(!slot){draw(p,l);continue}
     const part=new Pen()
     draw(part,l)
     for(const mesh of part.finish().children){
       mesh.userData.heritagePart=slot
       landmarks.push(mesh)
     }
   }
   const g=p.finish()
   for(const mesh of landmarks)g.add(mesh)
   g.name='中山北路与北门街 / '+['轮廓','立面','细部'][l]
   if(l===2)g.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false})
   scene.add(g)
   return g
 }
 for(const c of cells.values()){
   c.base=layer(c,0)
   c.base.visible=false
 }
 let px=Infinity,pz=Infinity
 const far=1040
 return (x,z)=>{
   if(hypot(x-px,z-pz)<3)return
   px=x;pz=z
   for(const c of cells.values()){
     const d=hypot(x-c.x,z-c.z)
     c.base!.visible=d<far
     if(d<223&&!c.medium)c.medium=layer(c,1)
     if(d<117&&!c.fine)c.fine=layer(c,2)
     if(c.medium)c.medium.visible=d<228
     if(c.fine)c.fine.visible=d<122
   }
 }
}
