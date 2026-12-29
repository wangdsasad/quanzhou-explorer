import {BufferGeometry,Float32BufferAttribute,type Group} from 'three'
import type {Avatar} from './avatar'
import {PI,cos,sin,type Pen,type V} from './geometry'

// Each horizontal row has a raised centre fold and two slightly recessed edges.
type Row=[height:number,halfWidth:number,depth:number]
function fabric(p:Pen,color:number,rows:Row[]){
 const vertices:number[]=[]
 for(const side of [-1,1]){
  let last:V[]=[]
  for(const [y,w,z] of rows){
   const mid:V=[0,y,z+.007],edge:V=[side*w,y,z],back:V=[0,y,z-.009]
   const row=side>0?[mid,edge,back]:[back,edge,mid]
   if(last.length)for(let i=0;i<2;i++){
    vertices.push(...last[i],...row[i],...row[i+1],...last[i],...row[i+1],...last[i+1])
   }
   last=row
  }
 }
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(vertices,3))
 geo.computeVertexNormals()
 p.primitive(geo,0,0,0,1,1,1,color)
}

export function neckwear(p:Pen,a:Avatar){
 if(!a.neckwear)return
 const {tieColor:color,accent,jacket}=a
 // The five coats have different depths. End the photographer's tie above the camera.
 const chest=[.142,.158,.166,.181,.2][jacket],waist=[.132,.133,.17,.159,.18][jacket]
 const collar=[.128,.133,.138,.155,.18][jacket]
 if(a.neckwear===1){
  const end=jacket===2?.332:.164
  fabric(p,color,[[.51,.015,.112],[.457,.019,collar],[.376,.028,chest],
   [end+.04,.037,waist],[end,0,waist+.004]])
  for(const s of [-1,1])p.line([s*.035,end+.055,waist+.005],[0,end+.031,waist+.012],.004,accent)
  p.cyl(0,.521,.112,.031,.019,.044,color,6)
 }else if(a.neckwear===2){
  for(const s of [-1,1]){
   p.line([s*.008,.516,.125],[s*.085,.522,.116],.014,color,6,2.85)
   p.line([s*.077,.521,.117],[s*.084,.522,.116],.039,accent,6,1.05)
   p.box(s*.034,.477,collar+.005,.03,.083,.013,color,-.23,0,s*.47)
  }
  p.box(0,.516,.143,.043,.042,.029,color,0,0,PI/4)
 }else{
  p.cyl(0,.536,0,.087,.107,.047,color,16)
  p.cyl(0,.557,0,.088,.091,.009,accent,16)
  fabric(p,color,[[.543,.078,.085],[.497,.111,.126],[.442,.089,collar+.016],[.346,0,chest+.009]])
  for(const s of [-1,1])p.line([s*.094,.456,collar+.022],[0,.364,chest+.022],.005,accent)
 }
}

// Keep these in a separate batch so every hairstyle can put on a helmet.
export function attachHeadphones(p:Pen,a:Avatar,face:Group){
 if(!a.headphones)return
 const {earColor:color,accent}=a,pad=0x242430
 // A flat, segmented arch sits over the hair, with a slider above each ear.
 for(let i=-6;i<6;i++){
  const angle=(i+.5)*PI/12,r=.13*cos(PI/24)
  p.box(r*sin(angle),.745+r*cos(angle),0,.036,.014,.034,color,0,0,-angle)
 }
 for(const s of [-1,1]){
  p.box(s*.13,.724,0,.016,.058,.03,color)
  p.box(s*.13,.73,0,.018,.01,.032,accent)
  const centre=(x:number):V=>[s*x,.678,.008]
  p.line(centre(.092),centre(.119),.046,pad,12,1.08)
  p.line(centre(.117),centre(.142),.052,color,12,.95)
  p.line(centre(.141),centre(.147),.046,accent,12)
  p.line(centre(.146),centre(.155),.038,color,12,.92)
 }
 if(a.headphones===2){
  const hinge:V=[.145,.663,.04],elbow:V=[.119,.627,.108],tip:V=[.042,.624,.15]
  p.line(hinge,elbow,.0055,pad)
  p.line(elbow,tip,.0055,pad)
  p.ball(...hinge,.011,.011,.011,accent,1)
  p.ball(...tip,.021,.012,.013,pad,1)
 }
 const phones=p.finish()
 phones.name='headphones'
 face.add(phones)
}
