import * as T from 'three'
import {terrainY} from '../terrain/height'
import {villageCourt} from './villageCourt'
import {villageStops} from './villageStops'
import {Pen,lit} from '../geometry'
import type {Platform} from './stations'
import {canopyLetters,roofBadge} from './stationScreens'

const plane=new T.PlaneGeometry()
const silver=0xd3dbe2,aluminium=0xa7b4bf,edge=0xf1f5f8,steel=0x647586
const ink=0x152334,navy=0x24374c,rubber=0x090f19,ice=0xe2f6ff
const left=.68
// At the outer villages a float32 world coordinate can advance ~4 mm at a
// time. Keep lettering and timetable faces clear of their backing plates.
const faceGap=.012
export const middle=(span:number)=>left-span*.5
export const width=(span:number)=>Math.min(3.96,span-1.02)

// Constant depth sections, extruded along the pavement. In this profile the
// first coordinate points out towards the road, and the second is height.
function section(path:T.Shape){
 return new T.ExtrudeGeometry(path,{depth:1,bevelEnabled:false,curveSegments:10}).translate(0,0,-.5)
}
function bentPost(trim:number){
 const s=new T.Shape()
 s.moveTo(-.38+trim,0);s.lineTo(.09-trim,0);s.lineTo(.09-trim,2.12)
 s.bezierCurveTo(.09-trim,2.75,.61,3.01+trim,1.09,3.05+trim)
 s.lineTo(1.29,3.07+trim);s.lineTo(1.44,3.35);s.lineTo(.18,3.38)
 s.bezierCurveTo(-.23,3.38,-.38+trim,3.05,-.38+trim,2.52)
 s.closePath()
 return section(s)
}
const rib=bentPost(0),inset=bentPost(.092)
function eave(){
 const s=new T.Shape()
 s.moveTo(-.69,3.19);s.lineTo(1.57,3.32)
 s.quadraticCurveTo(1.67,3.33,1.67,3.43)
 s.lineTo(1.67,3.52);s.quadraticCurveTo(1.67,3.57,1.6,3.57)
 s.lineTo(-.49,3.45);s.lineTo(-.73,3.26);s.closePath()
 return section(s)
}
const cap=eave()
let letters:T.Material|undefined,badge:T.Material|undefined
function support(p:Pen,u:number){
 p.primitive(rib,u,0,0,1,1,.365,silver,0,Math.PI/2)
 p.primitive(inset,u,0,0,1,1,.373,navy,0,Math.PI/2)
 p.primitive(rib,u,0,-.012,1,1,.192,aluminium,0,Math.PI/2)
 p.box(u,.078,.145,.44,.15,.54,steel)
 p.box(u,.159,.145,.406,.035,.51,edge)
 p.box(u,1.13,-.108,.072,1.86,.018,edge)
 for(const dx of [-.16,.16])p.box(u+dx,1.14,-.096,.014,1.93,.015,edge)
}
function canopy(p:Pen,span:number){
 const mid=middle(span),length=span+1.42
 support(p,left);support(p,left-span)
 p.primitive(cap,mid,0,0,1,1,length,silver,0,Math.PI/2)
 p.box(mid,3.228,-.457,length-.055,.167,2.18,ink,.057)
 p.box(mid,3.424,-1.667,length-.085,.123,.021,aluminium)
 p.box(mid,3.507,-1.673,length-.054,.022,.024,edge)
 p.box(mid,3.342,-1.669,length-.066,.026,.022,steel)
 badge??=roofBadge()
 p.box(mid,3.56,-1.63,1.92,.32,.143,steel)
 p.box(mid,3.56,-1.706,1.877,.291,.024,edge)
 p.primitive(plane,mid,3.56,-1.718-faceGap,1.845,.263,1,0xffffff,0,Math.PI,0,badge)
 for(const side of [-1,1])p.box(mid+side*.961,3.56,-1.63,.068,.313,.143,steel,0,0,-side*.27)
 p.box(mid,3.303,-1.57,length-.255,.023,.109,ice,0,0,0,lit)
 p.box(mid,3.183,.44,length-.32,.017,.082,ice,0,0,0,lit)
 // Roof seams and recessed lighting between the two swept ribs.
 for(let i=1;i<7;i++){
  const u=mid+length*(i/7-.5)
  p.box(u,3.515,-.56,.024,.029,2,aluminium,.057)
  p.box(u,3.422,-1.681,.011,.14,.008,steel)
 }
 for(const s of [-1,1]){
  const u=mid+s*(length/2-.048)
  p.box(u,3.217,-.46,.084,.186,2.18,steel,.057)
  p.box(u,3.139,-.46,.091,.028,2.16,edge,.057)
  for(const pos of [.23,.47,.71]){
   p.cyl(mid+span*pos*.5*s,3.205,-1.275,.087,.087,.021,steel,12)
   p.cyl(mid+span*pos*.5*s,3.191,-1.275,.059,.059,.013,ice,12,0,0,lit)
  }
 }
 p.box(mid,2.98,.136,span-.32,.4,.31,navy)
 p.box(mid,2.784,.133,span-.37,.045,.29,ink)
 letters??=canopyLetters()
 for(const side of [-1,1]){
  p.primitive(plane,mid,2.946,.136+side*(.155+faceGap),Math.min(3.16,span-.67),.343,1,0xffffff,0,side===1?0:Math.PI,0,letters)
 }
 p.lightPool(mid,-.32,span+1.6,3.44,.047)
 p.shade(mid,-.14,length+.32,1.98,.039)
}

function bench(p:Pen,mid:number,w:number){
 const length=w-.18
 // Ribbed aluminium bench, inset arm rests and ventilated end covers.
 for(const side of [-1,1]){
  const u=mid+side*(length*.5-.15)
  p.box(u,.234,-.18,.128,.42,.45,steel)
  p.box(u,.064,-.163,.245,.11,.59,navy)
  p.box(u,.124,-.163,.23,.034,.57,silver)
 }
 p.box(mid,.386,-.205,length,.097,.537,ink)
 for(let i=0;i<6;i++)p.box(mid,.471,.015-.087*i,length,.085,.079,i%2?aluminium:silver)
 p.box(mid,.433,-.49,length,.13,.072,silver)
 p.box(mid,.632,.004,length,.266,.091,steel)
 for(let i=0;i<4;i++)p.box(mid,.575+i*.079,-.061+i*.009,length,.071,.065,silver,-.11)
 for(const dx of [-.5,0,.5]){
  const u=mid+dx*length
  p.line([u,.475,-.391],[u,.682,-.355],.026,steel,8)
  p.line([u,.682,-.355],[u,.706,-.031],.029,aluminium,8)
 }
}

function screen(p:Pen,mat:T.Material,u:number,v:number,cy:number,w:number,h:number){
 // Separate coatings for the cabinet, stainless rim, gasket and glass.
 p.box(u,cy,v,w+.17,h+.17,.207,navy)
 p.box(u,cy,v,w+.128,h+.128,.229,steel)
 p.box(u,cy,v,w+.105,h+.105,.241,rubber)
 for(const side of [-1,1]){
  p.primitive(plane,u,cy,v+side*(.241/2+faceGap),w,h,1,0xffffff,0,side===1?0:Math.PI,0,mat)
  p.box(u+side*(w*.5+.075),cy,v,.026,h+.135,.22,aluminium)
  p.box(u+side*(w*.5-.101),cy-h*.5-.029,v+side*.124,.065,.01,.006,0x71ffd6,0,0,0,lit)
 }
}
function kiosk(p:Pen,u:number,mat:T.Material,compact:boolean){
 const w=compact?1.76:1.22,h=compact?2.32:2.14,base=compact?.352:.384
 for(const side of [-1,1]){
  const a=u+side*(w/2+.111)
  p.box(a,(base+h)/2,0,.083,base+h+.076,.201,steel)
  p.box(a,.088,0,.14,.17,.351,navy)
  p.box(a,.028,0,.2,.056,.456,aluminium)
  p.box(a,1.366,-.104,.049,2.339,.02,silver)
 }
 p.box(u,.133,0,w+.256,.057,.14,steel)
 screen(p,mat,u,0,base+h/2,w,h)
 p.box(u,base+h+.119,0,w+.338,.107,.286,silver)
 p.box(u,base+h+.066,-.15,w+.188,.027,.023,ice,0,0,0,lit)
 p.shade(u,0,w+.79,.79,.039)
}
function paving(p:Pen,{span,directory}:Platform){
 // Extend down into the lawn where a road has no pre-existing sidewalk.
 const min=span?left-span-.48:-1.25,max=directory?directory+1.01:2.57
 const length=max-min,count=Math.round(length/1.02),unit=length/count
 for(let i=0;i<count;i++){
  const u=min+(i+.5)*unit
  p.box(u,-.063,-.11,unit,.168,1.69,0x858787)
  for(let row=0;row<2;row++)p.box(u,.023,.361-row*.705,unit-.012,.014,.693,
   [0xbbb9b2,0xbcbcb7,0xb3b3af,0xc2bfb6][(i+row*2)%4])
  p.box(u,.023,-.826,unit-.01,.014,.233,0x979c9f)
  p.box(u,.031,-.81,unit-.02,.005,.067,0xe8b74c)
 }
}
export function buildStation(stop:Platform,board:T.Material,directory?:T.Material){
 const {x,z,heading,y,span}=stop,p=new Pen().at(x,z,heading,y)
 paving(p,stop)
 if(span){
  const mid=middle(span),w=width(span)
  canopy(p,span)
  for(const s of [-1,1]){
   const u=mid+s*(w/2-.017)
   p.box(u,1.395,.14,.153,2.79,.239,navy)
   p.box(u,.453,.14,.162,.886,.257,steel)
   for(let i=0;i<6;i++)p.box(u,.159+.052*i,.006,.1,.018,.016,ink)
  }
  screen(p,board,mid,.142,1.827,w-.11,1.764)
  bench(p,mid,w)
  if(directory)kiosk(p,stop.directory,directory,false)
 }else kiosk(p,0,board,true)
 const court=villageStops.get(stop.name)
 if(court)villageCourt(p,court.village,court.index)
 const root=p.finish()
 // On gentle grades and surveyed ground, fit the paving and the ends of
 // supports to the existing terrain. Both displays and the seat stay level.
 if(!court){
  const base=terrainY(x,z)
  for(const mesh of root.children){
   const points=(mesh as T.Mesh).geometry.getAttribute('position')
   for(let i=0;i<points.count;i++){
    const h=points.getY(i)
    if(h-y>.2)continue
    const rise=terrainY(points.getX(i),points.getZ(i))-base
    points.setY(i,h+rise)
   }
  }
 }
 root.name='泉州公交 · '+stop.name
 return root
}
