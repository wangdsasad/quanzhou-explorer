import * as T from 'three'
import {Pen,Bounds,PI,cos,sin,hypot,random,type V} from './geometry.ts'
import {bough} from './foliage.ts'
import {shopWindow} from './storefront.ts'
import type {Panel,Shop} from './shopPlan.ts'

export type Layer=0|1|2
export type Row={x:number,z:number,angle:number,w:number,d:number,shops:Shop[],kind:'arc'|'south'|'north',seed:number,post:boolean}
const brick=0xa34832,pale=0xe7d8bd,stone=0xb7ab99,slate=0x505c5e,red=0xbc452a,iron=0x394441
const white=0xf3e6cd,wood=0x7f392a,glass=0x44606b,roof=0xb75636,gold=0xeeb455
const signs=[-1,1]
export const trades:[string,Panel][]=[
 ['茶叶','tea'],['面线糊','noodle'],['手工花灯','lantern'],['装裱','frames'],['茶具','teashop'],
 ['五金','hardware'],['木雕','antique'],['旧书','book'],['水丸','kitchen'],['洗衣','laundry'],
 ['小吃','wok'],['陶瓷','china'],['面包','bakery'],['鲜果','fruit'],['润饼皮','wrap'],
 ['裁缝','tailor'],['花艺','flower'],['食杂','grocery'],['茶点','teahouse'],['干货','dried'],
 ['香铺','incense'],['肉粽','zongzi'],['米粉','diner'],['糕点','pastry'],['布艺','silk'],['日用百货','utensils']
]
const boardStyles={
 lane:['#14536a','#f7f2e6'], tablet:['#292b25','#f8c677'], school:['#e6d6b7','#9c392a'],
 ward:['#ecf0eb','#22605e'], post:['#11664f','#fff8e7'], dark:['#45352e','#eac98f'],
 rust:['#923d2c','#f7ddb1'], green:['#2a5451','#f1dba4'], linen:['#ded2b8','#753d2a'],
}
type Finish=keyof typeof boardStyles
const plates=new Map<string,T.PlaneGeometry>()
let lettering:T.MeshLambertMaterial,ctx:CanvasRenderingContext2D
// The local labels share one atlas. Business signs name trades or foods, not
// specific shops. The hardware and ornaments use the existing city atlas.
export function plaque(p:Pen,s:string,x:number,y:number,z:number,w:number,h:number,finish:Finish='tablet',angle=0){
 const key=finish+'-'+s
 if(!lettering){
   const cv=document.createElement('canvas')
   cv.width=2048;cv.height=2048;ctx=cv.getContext('2d')!
   const map=new T.CanvasTexture(cv)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   lettering=new T.MeshLambertMaterial({map,side:T.DoubleSide})
 }
 let tile=plates.get(key)
 if(!tile){
   const i=plates.size
   const u=(i%4)*512,v=Math.floor(i/4)*128
   const [bg,fg]=boardStyles[finish]
   ctx.save();ctx.translate(u,v);ctx.fillStyle=bg;ctx.fillRect(0,0,512,128)
   ctx.shadowColor='#1d171238';ctx.shadowOffsetY=2
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.fillStyle=fg;ctx.strokeStyle=fg
   const modern=['ward','lane','school','post'].includes(finish)
   if(!modern||finish==='lane'){
     ctx.lineWidth=3;ctx.strokeRect(10,8,492,112)
     if(!modern){ctx.lineWidth=1;ctx.strokeRect(15,13,482,102)}
   }
   const size=modern?80:83
   ctx.font='bold '+size+'px '+(modern?'"Microsoft YaHei",sans-serif':'KaiTi, STKaiti, serif')
   const str=s.length<5?Array.from(s).join(' '):s
   ctx.fillText(str,256,67,451)
   ctx.restore()
   tile=new T.PlaneGeometry()
   const uv=tile.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setXY(j,(u+4+uv.getX(j)*504)/2048,1-(v+124-uv.getY(j)*120)/2048)
   plates.set(key,tile)
   lettering.map!.needsUpdate=true
 }
 p.primitive(tile,x,y,z,w,h,1,0xffffff,0,angle,0,lettering)
}

function obstruction(p:Pen,walls:Bounds,x:number,z:number,w:number,d:number,a:number,h:number){
 walls.add(...p.point(x,z),w,d,a,h)
}

function planter(p:Pen,x:number,z:number,s=1){
 p.cyl(x,.23*s,z,.3*s,.23*s,.46*s,0x9d563b,8)
 p.cyl(x,.448*s,z,.34*s,.34*s,.066*s,0xb77a51,8)
 for(let k=0;k<5;k++){
   const a=k*2.4
   p.ball(x+.192*s*cos(a),(.638+.06*(k%3))*s,z+.192*s*sin(a),.22*s,.31*s,.219*s,k%2?0x698347:0x587949)
 }
}

// The park boundary and its paths are surveyed. Individual trees and beds
// are interpolated in the open spaces between the mapped walks.
export function parkInterior(p:Pen,walls:Bounds,l:Layer,t:number,lawn:boolean){
 if(t===570){
   // OSM node 10079879844 at the south side of the Aiguo Road junction.
   const a=PI-.035
   p.at(89,-570,a)
   if(l===0){
     p.box(0,1.942,0,8.32,3.884,5.26,brick)
     obstruction(p,walls,0,0,8.32,5.26,a,3.91)
     for(const s of signs){
       p.cyl(s*3.53,1.964,3.236,.171,.197,3.93,stone,8)
       obstruction(p,walls,s*3.53,3.236,.392,.392,a,3.96)
     }
   }else if(l===1){
     p.sign(0,1.74,2.666,2.89,3.31,42)
     for(const s of signs)p.sign(s*2.7,1.817,2.676,1.72,2.733,124)
     p.box(0,3.329,3.03,4.28,.942,.208,wood)
     plaque(p,'泉山土地公宫',0,3.329,3.149,4.12,.844)
   }
   pavilionRoof(p,l,10.42,7.72,3.923,1.55,roof)
   return
 }
 if(l!==0)return
 p.at()
 const north=t===453
 const beds=north?[
   [[44,424],[96,411],[113,418],[115,479],[81,491],[77,518],[44,518]],
   [[46,527],[71,526],[82,548],[54,546]]
 ]:[
   [[43,305],[81,302],[79,331],[70,370],[68,385],[44,399]],
   [[88,329],[95,325],[106,369],[103,379],[94,375]]
 ]
 if(lawn)for(const points of beds){
   const geo=new T.ShapeGeometry(new T.Shape(points.map(([x,t])=>new T.Vector2(x,t))))
   p.primitive(geo,0,.019,0,1,1,1,0x95a76b,-PI/2)
   geo.dispose()
 }
 const list=north?[[47,432],[65,428],[79,438],[93,428],[77,457],[65,451],[49,475],[68,477],[73,504],[50,506],[53,536],[67,536]]:
   [[50,313],[71,311],[48,333],[65,346],[54,371],[65,379],[50,382],[94,345],[99,363]]
 for(const [x,z] of list)gardenTree(p,walls,x,-z,1.22+.25*cos(z),0,Math.round(x*307+z))
}

function gardenTree(p:Pen,walls:Bounds,x:number,z:number,s:number,angle:number,seed:number){
 const r=random(seed)
 p.cyl(x,1.71*s,z,.115*s,.261*s,3.42*s,0x625344,7)
 obstruction(p,walls,x,z,.44*s,.44*s,angle,3.54*s)
 for(let i=0;i<4;i++){
   const a=2.4*i+seed,dx=cos(a)*1.58*s,dz=sin(a)*1.58*s,y=(4.58+r()*1.62)*s
   p.line([x,2.15*s,z],[x+dx,y,z+dz],.135*s,0x5e5146,6,.42)
   bough(p,x+dx,y,z+dz,2.03*s,2.24*s,[0x8fa46e,0x658958,0x8b9b57,0x597f57][i],a)
 }
 p.shade(x,z,7.06*s,6.45*s)
}

function corridor(p:Pen,walls:Bounds,l:Layer,a:number,w:number,z:number,floors:number,d:number,heritage=false){
 const h=floors*3.62+.49
 if(l===0){
   p.box(0,h/2,z-d/2,w,h,d,heritage?brick:0xe1d5bf)
   p.box(0,h+.081,z-d/2,w+.53,.287,d+.53,heritage?roof:stone)
   obstruction(p,walls,0,z-d/2,w,d,a,h)
   if(heritage){
     p.box(0,h*.61,z+.61,6.75,h*1.22,2.85,brick)
     for(const s of signs)p.box(s*1.722,h*1.22+.79,z+.67,4.02,.27,3.21,pale,0,0,-s*.386)
     for(let i=-8;i<=8;i++){
       const y=1.46*(1-Math.abs(i)/8)+.004
       p.box(i*.396,h*1.22+y*.5,z+.65,.403,y,2.73,brick)
     }
     obstruction(p,walls,0,z+1.13,6.75,2.1,a,h*1.22)
   }
   return
 }
 const count=Math.max(3,Math.floor(w/3.43))
 for(let k=0;k<floors;k++){
   const y=2.05+k*3.62
   if(l===1){
     p.box(0,y-1.68,z+.426,w,.23,1.41,stone)
     for(let j=0;j<count;j++){
       const u=w*((j+.5)/count-.5)
       p.sign(u,y,z+.05,w/count*.754,2.29,heritage?124:76+(k+j)%4)
       if(heritage&&Math.abs(u)<3.3)p.sign(u,y,z+2.063,1.95,2.43,72+j%3)
     }
     for(let j=0;j<=count;j++){
       const u=w*(j/count-.5)
       if(k===1&&heritage)p.cyl(u,y,z+.78,.145,.184,3.56,pale,10)
       else p.box(u,y,z+.78,.298,3.56,.298,pale)
     }
   }else if(k>0){
     for(let j=0;j<count;j++)p.sign(w*((j+.5)/count-.5),y-1.13,z+.93,w/count,.772,126)
     p.box(0,y-.701,z+.925,w,.106,.131,white)
   }
 }
 if(l===1&&heritage)plaque(p,'惠世楼',0,h*1.22-.986,z+2.067,4.57,1.29,'school')
}

export function institution(p:Pen,walls:Bounds,l:Layer,kind:'hospital'|'school'|'annex',x:number,z:number,a:number){
 const hospital=kind==='hospital',annex=kind==='annex'
 const title=hospital?'福建医科大学附属第二医院':annex?'泉州市实验小学':'泉州市新村小学'
 p.at(x,z,a)
 if(annex){
   // The new passage joins the west entrance inside Xianhou Street.
   // The gate does not span the street. The school remains behind the lane.
   if(l===0){
     p.box(0,1.24,-1.55,13.8,2.48,1.28,0xb69576)
     obstruction(p,walls,0,-1.55,13.8,1.28,a,2.48)
     for(const s of signs){
       p.box(s*6.9,2.1,-1.55,.97,4.21,1.39,brick)
       p.box(s*6.9,4.22,-1.55,1.24,.27,1.68,pale)
     }
   }else if(l===1)plaque(p,title,0,1.53,-.892,10.76,1.15,'school')
   return
 }
 const wide=hospital?57:43
 if(l===0){
   for(const s of signs){
     const length=(wide-11)*.5
     const u=s*(length+11)/2
     p.box(u,.48,-.091,length,.942,.386,stone)
     obstruction(p,walls,u,-.091,length,.386,a,2.35)
     p.box(u,2.03,-.091,length,.136,.24,hospital?0x44615e:0x83583c)
     p.box(s*5.83,2.01,0,1.04,4.02,.965,hospital?white:brick)
     p.box(s*5.83,3.94,0,1.25,.243,1.32,stone)
     p.box(s*5.83,4.18,0,1.5,.215,1.52,hospital?glass:roof)
     p.box(u,1.211,-4.2,length,.28,1.51,0x698249)
     for(let j=0;j<3;j++)gardenTree(p,walls,s*(8.5+j*(hospital?8:5.54)),-5.1,1+.18*(j%2),a,51+j+Math.round(s*8))
   }
   // Free passage through the gate until the hospital / school doors.
   p.box(0,4.23,-.286,13.11,1.12,1.65,hospital?0xeee9d6:stone)
   p.box(0,4.91,-.306,13.87,.25,2.03,hospital?0x31635e:roof)
   p.box(0,.102,-12,10,.18,19,0xbcae9e)
   p.box(-9,1.53,-2.12,4.68,3.06,3.51,0xb6ad94)
   p.box(-9,3.15,-2.12,5.08,.275,3.91,stone)
   obstruction(p,walls,-9,-2.12,4.68,3.51,a,3.42)
 }else if(l===1){
   plaque(p,title,0,4.244,.547,hospital?12.46:9.41,1.062,hospital?'ward':'school')
   p.box(-9,1.85,-.333,4.126,1.376,.09,glass)
   if(hospital)plaque(p,'鲤城院区',-9,2.851,-.278,3.23,.495,'ward')
   for(const s of signs)for(let i=6.3;i<wide/2;i+=2.76){
     p.box(s*i,1.18,-.068,.397,2.36,.518,hospital?pale:brick)
     p.box(s*i,2.392,-.066,.469,.133,.602,white)
   }
 }else{
   for(const s of signs)for(let i=6.47;i<wide/2;i+=.283)p.box(s*i,1.451,-.12,.046,1.214,.061,iron)
   for(const s of signs)planter(p,s*5.181,-.18,1.22)
 }
}

// Each frontage, main building and rear block retains its original ground
// dimensions and can independently receive an architectural detail layer.
export function institutionBody(p:Pen,walls:Bounds,l:Layer,kind:'hospital'|'school'|'ward',x:number,z:number,a:number){
 p.at(x,z,a)
 if(kind==='ward')corridor(p,walls,l,a,44,-1,7,15)
 else{
   const hospital=kind==='hospital'
   corridor(p,walls,l,a,hospital?33.74:36.72,hospital?-23:-17,hospital?3:4,12,hospital)
 }
}

export function greenEdge(p:Pen,walls:Bounds,l:Layer,x:number,z:number,a:number,w:number,t:number){
 p.at(x,z,a)
 const r=random(Math.floor(t*203))
 if(l===0){
   // Planting stops short of the curved park path and the gate's stonework.
   p.box(0,.113,-1.332,w-.34,.233,2.613,0x928e77)
   p.box(0,.232,-1.31,w-.48,.118,2.253,0x6b9047)
   obstruction(p,walls,0,-1.29,w-.39,2.532,a,.69)
   const n=Math.floor(w/6.73)
   for(let i=0;i<n;i++){
     const u=w*((i+.5)/n-.5)
     gardenTree(p,walls,u,-2.17,.9+r()*.45,a,Math.floor(t)+i)
     if(t<354||t>429)gardenTree(p,walls,u,-14.2,1.23+r()*.31,a,Math.floor(t)+i+47)
   }
   p.box(0,.577,-1.02,w-.66,.631,1.58,0x698645)
 }else if(l===1){
   for(let u=-w/2+.638;u<w/2-.45;u+=1.07)p.ball(u,.737,-.89,.87,.528,.818,r()>.5?0x789249:0x61834e)
   if(t>400&&t<427){
     p.box(-w*.286,1.38,-.43,6.42,1.97,.692,0x887f71)
     plaque(p,'中山公园',-w*.286,1.52,-.07,5.264,1.146,'school')
   }
 }else{
   for(let u=-w*.48;u<w*.48;u+=.345)p.ball(u,.724+r()*.224,-.161,.18,.139,.132,r()>.6?0xcf6442:0xc6a540)
 }
}

export function lion(p:Pen,walls:Bounds,x:number,z:number,s:number,l:Layer){
 p.at(x,z,s*.16)
 if(l===0){
   p.box(0,.58,0,1.87,1.16,1.88,0x9f998c)
   for(const h of [.186,1.081])p.box(0,h,0,2.06,.212,2.066,stone)
   p.ball(0,1.952,-.08,.817,1.029,.841,stone,1)
   p.ball(0,2.769,.332,.735,.72,.719,0xa19a8c,1)
   walls.add(x,z,2.06,2.07,s*.16,3.41)
 }else if(l===1){
   for(const k of signs){
     p.ball(k*.352,1.585,.458,.278,.554,.351,stone,1)
     p.ball(k*.224,2.848,.995,.111,.112,.102,0x665e52)
   }
   p.ball(0,2.636,.989,.46,.311,.187,0xb6a68e,1)
   for(let j=0;j<12;j++)p.ball(.679*cos(j*PI/6),2.81+.66*sin(j*PI/6),.506,.202,.188,.162,stone)
 }
}

export function forecourt(p:Pen,walls:Bounds,l:Layer){
 p.at(63.2,-233,.249)
 if(l===0){
   p.box(0,.014,0,30,.029,38,0xb8aea1)
   for(const k of signs){
     for(let j=0;j<3;j++){
       const u=14.1*k,v=-14+j*10.8
       // The paved path entering from Zhenfusi stays between the lions.
       if(k>0&&j===2)continue
       p.box(u,.225,v,2.41,.443,5.025,stone)
       p.box(u,.58,v,2.22,.426,4.712,0x819355)
       obstruction(p,walls,u,v,2.41,5.03,.249,.78)
     }
   }
 }
}

export function villas(p:Pen,walls:Bounds,l:Layer,part:number){
 // Aiguo Road runs NW–SE with a small deflection. Three separate red-brick
 // villas face the lane. The gate writes the neighbourhood name on the wall.
 if(part<3){
   const j=part
   const x=62+j*17.1,z=-603.6-.64*j
   p.at(x,z,-.035)
   if(l===0){
     p.box(0,4.14,0,14.71,8.28,12.54,j===0?0xbd573e:brick)
     obstruction(p,walls,0,0,14.71,12.54,-.035,8.28)
     p.box(0,4.143,6.84,15.28,.292,2.156,pale)
     for(const s of signs)p.box(0,9.225,s*3.346,15.32,.266,7.067,roof,s*.285)
     p.box(0,10.24,0,15.67,.224,.358,red)
     for(let i=-2;i<=2;i++){
       p.cyl(i*3.379,4.143,7.199,.208,.248,8.28,pale,10)
       obstruction(p,walls,i*3.379,7.199,.495,.495,-.035,8.28)
     }
   }else if(l===1){
     for(let k=0;k<2;k++)for(let i=-2;i<=2;i++){
       p.sign(i*2.941,2.088+k*4.165,6.306,1.553,2.686,124+(j+k)%2)
       if(k===1)p.sign(i*2.91,4.76,7.676,2.88,.992,126)
     }
     p.box(0,5.326,7.64,14.517,.148,.259,pale)
     p.box(0,8.27,7.18,15.07,.376,1.96,pale)
   }else for(const s of signs)planter(p,s*5.38,7.847,1.162)
   return
 }
 p.at(115.7,-594.8,-.035)
 if(l===0){
   p.box(0,1.13,0,8.06,2.26,.605,0xb56045)
   p.box(0,2.28,0,8.33,.231,.786,pale)
   obstruction(p,walls,0,0,8.068,.62,-.035,2.4)
 }else if(l===1)plaque(p,'华侨新村',0,1.293,.319,6.01,1.09,'school')
}

// A four-sided swept tile roof. Adjacent slopes meet on the same upturned
// diagonal, so the ridge and hips remain intact at street level and from above.
function pavilionRoof(p:Pen,l:Layer,w:number,d:number,y:number,rise:number,color:number){
 const pos=(s:number,side:boolean,u:number,t:number):V=>{
   const end=w*(.5-.184*t),edge=d*.5*(1-t)
   const lift=(.925-.43*t)*(Math.pow(Math.abs(u),6)*(side?1-t:1)+(side?t:0))
   return [end*(side?s:u),y+rise*(.49*t+.51*t*t)+lift,edge*(side?u:s)]
 }
 if(l===0){
   const pts:number[]=[],ind:number[]=[]
   for(const s of signs)for(const side of [false,true]){
     const k=pts.length/3,n=side?10:22
     for(let j=0;j<=6;j++)for(let i=0;i<=n;i++)pts.push(...pos(s,side,2*i/n-1,j/6))
     for(let j=0;j<6;j++)for(let i=0;i<n;i++){
       const a=k+j*(n+1)+i,b=a+1,c=a+n+1
       if((s>0)!==side)ind.push(a,b,c,b,c+1,c)
       else ind.push(a,c,b,b,c,c+1)
     }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   geo.setIndex(ind);geo.computeVertexNormals()
   p.primitive(geo,0,0,0,1,1,1,color)
   // Looking up from the arcade, the underside of the eaves remains visible.
   for(let i=0;i<ind.length;i+=3)[ind[i],ind[i+1]]=[ind[i+1],ind[i]]
   geo.setIndex(ind);geo.computeVertexNormals()
   p.primitive(geo,0,-.112,0,1,1,1,wood)
   geo.dispose()
   p.box(0,y+rise+.15,0,w*.604,.394,.44,color)
   for(const s of signs){
     p.line([s*w*.296,y+rise+.14,0],[s*w*.327,y+rise+.47,0],.21,color,7,.86)
     p.line([s*w*.327,y+rise+.47,0],[s*w*.342,y+rise+.99,0],.18,color,7,.36)
     for(const side of [false,true]){
       const n=side?8:14
       for(let i=0;i<n;i++)p.line(pos(s,side,2*i/n-1,0),pos(s,side,2*(i+1)/n-1,0),.136,color,5)
     }
   }
 }else if(l===1){
   for(const s of signs)for(const side of [false,true]){
     const n=side?8:24
     for(let i=0;i<n;i++){
       const a=pos(s,side,2*i/n-1,0),b=pos(s,side,2*(i+1)/n-1,0)
       p.line([a[0],a[1]-.172,a[2]],[b[0],b[1]-.172,b[2]],.096,wood,5)
     }
     for(let j=0;j<5;j++)p.line(pos(s,side,-1,j/5),pos(s,side,-1,(j+1)/5),.176,color,6)
   }
 }else{
   for(const s of signs)for(const side of [false,true]){
     const n=Math.round((side?d:w)/.54)
     for(let i=1;i<n;i++){
       const u=2*i/n-1
       const tip=pos(s,side,u,0)
       p.line(tip,pos(s,side,u,.57),.052,color===slate?0x6b716e:0xcb6940,5)
       if(!side)p.cyl(tip[0],tip[1]-.035,tip[2]+s*.047,.09,.09,.104,color,7,PI/2)
     }
   }
 }
}

// Weiyuan 1508872238 and Quanshan 1108941779. The former is seven bays
// wide with a stone corridor. The latter sits on a blue-brick U-shaped wall.
export function heritage(p:Pen,walls:Bounds,l:Layer,wei:boolean){
 const x=wei?64.304:97.31,z=wei?-276.06:-521.635,a=wei?.2494:0
 const w=wei?35.6:34.66,d=wei?15.1:7.33,h=wei?6.5:6.24,r=wei?2.5:2.23
 const upper=wei?11:10.02,sw=wei?28.35:9.46,sd=wei?11.97:6.52
 const block=wei?0xb6ad9b:0x73776f
 p.at(x,z,a)
 if(l===0){
   for(const s of signs){
     const u=(w*.5+r)*.5*s
     p.box(u,h*.5,0,w/2-r,h,d,block)
     obstruction(p,walls,u,0,w/2-r,d,a,h)
     if(!wei){
       const len=s===1?21.7:12.12,th=s===1?4.86:5.54
       p.box(s*(w-th)*.5,h*.5,(d+len)*.5,th,h,len,block)
       obstruction(p,walls,s*(w-th)*.5,(d+len)*.5,th,len,a,h)
     }
   }
   for(let i=0;i<18;i++){
     const u=r*(2*(i+.5)/18-1),bottom=2.38+Math.sqrt(r*r-u*u)
     p.box(u,(h+bottom)*.5,0,2*r/18+.01,h-bottom,d,block)
   }
   p.box(0,h+.104,0,w+.38,.215,d+.38,stone)
   p.box(0,(h+upper)/2,0,sw-.24,upper-h,sd-.33,wei?wood:0x883e32)
   obstruction(p,walls,-(sw/2+r)/2,0,sw/2-r,sd,a,upper)
   obstruction(p,walls,(sw/2+r)/2,0,sw/2-r,sd,a,upper)
   if(wei){
     for(const s of signs){
       p.box(0,5.92,8.413*s,35.6,.233,2.64,slate,s*.26)
       p.box(s*18.4,5.92,0,2.64,.233,16.9,slate,0,0,-s*.26)
       for(let i=-6;i<=6;i++){
         const xx=i*2.818
         if(i===0)continue
         p.cyl(xx,2.82,s*9.05,.245,.282,5.65,0xbdb6a8,10)
         obstruction(p,walls,xx,s*9.05,.589,.589,a,5.75)
       }
       for(let i=0;i<6;i++){
         const zz=(i-2.5)*2.73
         p.cyl(s*18.92,2.82,zz,.245,.282,5.65,0xbdb6a8,10)
         obstruction(p,walls,s*18.92,zz,.589,.589,a,5.75)
       }
     }
   }
   p.shade(0,0,w*1.41,d*1.82)
 }
 if(l===1){
   for(const s of signs){
     const n=wei?7:3
     for(let j=0;j<n;j++){
       const xx=sw*((j+.5)/n-.5)
       p.sign(xx,(h+upper)/2,s*(sd/2-.13),sw/n-.54,upper-h-.84,42)
       p.box(xx,h+.59,s*(sd/2-.079),sw/n-.41,.46,.27,0x9a3925)
     }
     for(let i=0;i<=n;i++){
       const xx=sw*(i/n-.5)
       p.cyl(xx,(h+upper)/2,s*(sd/2+.192),.206,.255,upper-h,red,9)
       p.box(xx,upper-.31,s*(sd/2+.192),.847,.285,.704,0x9c4930)
       p.box(xx,upper-.093,s*(sd/2+.192),1.186,.207,1.07,pale)
     }
     p.box(0,upper-.35,s*(sd*.5+.251),sw+.25,.245,.341,0x3a5d58)
     for(const k of signs){
       const u=(w*.5+r)*.5*k
       for(const height of [.22,.56,h-.35])p.box(u,height,s*(d/2+.05),w/2-r,.122,.21,stone)
       if(wei)for(let j=0;j<3;j++){
         const xx=k*(r+3+4.33*j)
         p.box(xx,2.34,s*(d/2+.038),2.607,3.56,.102,0x806957)
         p.sign(xx,2.29,s*(d/2+.099),2.369,3.31,42)
       }
     }
     for(let i=0;i<18;i++){
       const u=PI*i/18,v=PI*(i+1)/18
       p.line([r*cos(u),2.38+r*sin(u),s*(d/2+.05)],[r*cos(v),2.38+r*sin(v),s*(d/2+.05)],.214,stone,5)
     }
     if(wei){
       p.box(0,h+.41,s*7.46,w,.59,.193,stone)
       for(let j=-8;j<=8;j++)p.sign(j*2.04,h+.738,s*7.56,2.03,.81,126)
       p.box(0,h+1.195,s*7.49,w,.15,.245,pale)
     }else{
       for(let j=-9;j<=9;j++)if(Math.abs(j)>2)p.box(j*1.83,h+.739,3.46*s,1.16,1.26,.53,block)
       for(let j=0;j<(s>0?12:7);j++)p.box(s*17.01,h+.76,j*1.84+4.3,.57,1.29,1.22,block)
     }
   }
   p.box(0,wei?9.62:5.64,wei?6.61:3.77,wei?6.81:3.35,wei?1.88:.93,.219,0x30291e)
   plaque(p,wei?'威遠樓':'泉山門',0,wei?9.62:5.64,wei?6.73:3.895,wei?6.59:3.22,wei?1.73:.844)
 }
 if(l===2){
   for(const s of signs){
     for(let i=-6;i<=6;i++)if(i!==0&&wei){
       p.cyl(i*2.818,.23,s*9.05,.355,.426,.46,stone,10)
       p.cyl(i*2.818,5.41,s*9.05,.433,.311,.388,pale,10)
       p.ball(i*2.818,5.1,s*9.298,.204,.275,.204,red,1)
       p.cyl(i*2.818,4.812,s*9.298,.061,.043,.24,gold,6)
     }
     if(!wei)for(let i=0;i<14;i++)for(const k of signs){
       const u=(w*.5+r)*.5*k
       p.box(u,.44+i*.393,s*(d/2+.011),w/2-r-.065,.031,.035,0x999688)
       for(let j=0;j<9;j++)p.box(k*(r+.416+(i%2)*.68+j*1.54),.613+i*.393,s*(d/2+.011),.024,.366,.029,0x9f9e8b)
     }
   }
 }
 pavilionRoof(p,l,wei?34.5:12.54,wei?17.1:9.4,upper,wei?5.4:2.28,wei?roof:slate)
}

function louvers(p:Pen,x:number,y:number,z:number){
 p.box(x,y,z,.85,.57,.39,0xcdcaba)
 p.cyl(x-.126,y,z+.201,.217,.217,.044,0x3c4d4a,12,PI/2)
 for(let i=-3;i<4;i++)p.box(x-.126,y+i*.054,z+.232,.41,.018,.024,0xbbb9ab)
 p.box(x+.245,y+.092,z+.207,.162,.097,.04,0x4a746c)
 for(const s of signs)p.box(x+s*.31,y-.318,z,.06,.056,.43,iron)
}

export function streetRow(p:Pen,walls:Bounds,l:Layer,f:Row){
 const {x,z,angle,w,d,shops,kind,seed:id,post}=f,n=shops.length
 const arc=kind==='arc',north=kind==='north',t=id%6
 const inset=arc?2.21:north&&t%3===0?1.82:.69
 const pitch=w/n,levels=arc?2+(id%4===2?1:0):north?3+(id%5===1?1:0):2+(id%3?1:0)
 const color=[brick,0xaf563b,0x9a4936,0xb85f45,0xb45a40,0x984734][t]
 const h=4+(levels-1)*3.24+(id%3)*.179,balcony=!arc&&t%2===1
 const plaster=arc&&t%3===1
 const roofed=(t!==1&&t!==4)||north
 p.at(x,z,angle)
 if(l===0){
   p.box(0,1.99,-(d+inset)/2,w,3.98,d-inset,0x5a4538)
   p.box(0,(h+3.98)/2,-d/2,w,h-3.98,d,plaster?pale:color)
   obstruction(p,walls,0,-(d+inset)/2,w,d-inset+.08,angle,h)
   p.box(0,3.99,-inset*.5,w,.26,inset+.27,pale)
   p.box(0,h,-d/2,w+.028,.21,d+.16,stone)
   if(roofed){
     const r=1.43,rake=Math.atan2(r,d/2+.25)
     for(const k of signs)p.box(0,h+r/2,-d/2+k*(d/4+.123),w+.01,.177,hypot(d/2+.25,r),roof,k*rake)
     p.box(0,h+r+.106,-d/2,w+.066,.213,.257,red)
   }else p.box(0,h+.36,.02,w,.76,.26,stone)
   for(let j=0;j<=n;j++){
     const bx=w*(j/n-.5)
     const r=inset>1?.49:.37
     p.box(bx,2,-.167,r,4,.507,arc||t%3===2?pale:color)
     obstruction(p,walls,bx,-.167,r,.516,angle,3.95)
   }
   p.shade(0,-d*.45,w*1.31,d*1.45)
   return
 }
 if(l===1){
   p.box(0,.067,-inset*.47,w,.132,inset+.106,stone)
   p.box(0,h-.139,.097,w+.012,.184,.314,pale)
   if(!roofed)p.sign(0,h+.35,.179,w-.18,.48,127)
   for(let j=0;j<=n;j++){
     const bx=w*(j/n-.5)
     p.box(bx,.295,-.167,.536,.59,.567,stone)
     p.box(bx,3.649,-.132,.662,.197,.64,pale)
     p.box(bx,3.808,-.13,.859,.127,.749,white)
     p.box(bx,(h+4)/2,.069,.243,h-4,.16,arc?pale:stone)
     if(arc)p.sign(bx,2.04,.096,.31,2.65,82)
   }
   if(post){
     p.box(0,3.25,-inset+.068,w-.32,.97,.18,0x23634e)
     plaque(p,'中国邮政',0,3.25,-inset+.17,Math.min(w-.37,6),.928,'post')
   }
 }
 for(let j=0;j<n;j++){
   const cx=-w/2+pitch*(j+.5),{sign:k,tile}=shops[j]
   const style=(['dark','green','rust','linen'] as const)[k%4],shop=-inset
   if(l===1){
     if(!plaster)p.sign(cx,(h+4.04)/2,.028,pitch-.19,h-4.09,80+(id+j)%4)
     if(post)p.sign(cx,1.49,shop+.044,pitch-.37,2.68,44)
     else shopWindow(p,tile,cx,1.49,shop+.044,pitch-.37,2.68)
     if(!post){
       p.box(cx,3.306,shop+.108,pitch-.34,.918,.185,0x513a30)
       plaque(p,trades[k][0],cx,3.302,shop+.207,pitch-.454,.789,style)
     }
     for(let m=1;m<levels;m++){
       const y=5.654+(m-1)*3.24
       const aw=arc?.73:.84
       const windows=pitch>4.3?2:1
       for(let a=0;a<windows;a++){
          const xx=cx+(a-(windows-1)*.5)*pitch*.393
          p.sign(xx,y,.083,Math.min(pitch*aw/windows,1.67),2.19,arc?124+(j+m)%2:72+((t+j+m)%8))
       }
       p.box(cx,y-1.12,.175,pitch*.82,.154,.32,pale)
       if(balcony&&m===1){
         p.box(cx,y-1.058,.356,pitch-.25,.19,.73,pale)
         p.sign(cx,y-.599,.705,pitch-.34,.761,126)
         p.box(cx,y-.176,.688,pitch-.244,.112,.143,white)
       }
     }
     if(!arc&&k%3===1){
       const cloth=[0x8e422e,0x446e62,0xab7542][(id+j)%3]
       p.box(cx,2.82,-.057,pitch-.508,.079,1.211,cloth,.302)
       p.box(cx,2.562,.506,pitch-.509,.211,.058,cloth)
     }
   }else{
     for(const k of signs)p.box(cx+k*(pitch*.47-.12),1.51,shop+.127,.103,2.81,.134,wood)
     p.box(cx,2.86,shop+.081,pitch-.204,.086,.104,pale)
     if(j===0){
       p.cyl(cx-pitch*.43,h/2+.02,.207,.046,.046,h-.148,0x8f8e83,6)
       for(let m=0;m<levels;m++)p.box(cx-pitch*.43,2.14+m*3.18,.207,.145,.07,.143,iron)
     }
     if(k%4===0)louvers(p,cx+.73,4.546,.402)
     if(inset>1&&j%2===0)planter(p,cx-pitch*.5+.657,-inset+.56,.83)
     if(roofed){
       for(let i=0;i<9;i++)p.cyl(cx+pitch*(i/9-.443),h-.036,.293,.078,.078,.23,0xbb5b38,6,PI/2)
       if(north&&t===2&&j===0)for(const s of signs){
         const a=s*(w*.5-.24)
         p.line([a-s*.69,h+.2,.232],[a,h+.4,.248],.097,pale)
         p.line([a,h+.4,.248],[a+s*.21,h+.78,.251],.082,roof,5,.4)
       }
     }
   }
 }
}
