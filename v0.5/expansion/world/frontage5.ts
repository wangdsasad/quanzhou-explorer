import {type Pen, type Pair, PI, sin, cos, hypot} from '../../src/geometry'
import {panel,windows} from '../../src/junction/materials'
import {PlaneGeometry,DataTexture,MeshLambertMaterial,SRGBColorSpace,LinearFilter,LinearMipMapLinearFilter} from 'three'
import {upperWindow,windowType} from '../../src/streetscape/facade'
import {mixSeed} from '../../src/shopPlan'
import type {GeoFootprint,StreetBuilding} from './streets'
import type {SurveyFacade} from '../../src/footageFacade'
import type {District} from '../../src/districtPlan'

type Face={x:number,z:number,yaw:number,width:number,center:number,gap:number}
type Level=0|1|2
const {min,max,abs}=Math
// Every surveyed edge has its own outward axis. A parcel's oriented bounding
// rectangle is unrelated to the actual door in a stepped or concave building.
export function frontage(b:StreetBuilding,fp?:GeoFootprint){
 const [x,z]=b.door as Pair
 if(!fp){
  const c=cos(b.yaw),s=sin(b.yaw),dx=x-b.x,dz=z-b.z
  const main={x:b.x+s*b.d/2,z:b.z+c*b.d/2,yaw:b.yaw,width:b.w,center:dx*c-dz*s,gap:dx*s+dz*c-b.d/2}
  return {main,others:[] as Face[]}
 }
 const ring=fp.ring,faces:Face[]=[]
 let area=0
 for(let i=1;i<ring.length;i++)area+=ring[i-1][0]*ring[i][1]-ring[i-1][1]*ring[i][0]
 const sign=area>0?-1:1
 let score=Infinity,main:Face|undefined
 for(let i=1;i<ring.length;i++){
  const [u,v]=ring[i-1],[a,d]=ring[i],width=hypot(a-u,d-v)
  if(width<.1)continue
  const c=sign*(a-u)/width,s=-sign*(d-v)/width,mx=(u+a)/2,mz=(v+d)/2
  const center=(x-mx)*c-(z-mz)*s,gap=(x-mx)*s+(z-mz)*c
  const face={x:mx,z:mz,yaw:Math.atan2(s,c),width,center,gap}
  faces.push(face)
  if(gap<=0||abs(center)>width/2-.3)continue
  const error=abs(gap-1.2)
  if(error<score){score=error;main=face}
 }
 if(!main||score>.003)throw Error('Unable to project surveyed doorway '+b.id)
 return {main,others:faces.filter(f=>f!==main&&f.width>=3.8)}
}

// Crop the existing texture atlas once. Adjacent shop windows share a
// continuous interior, and the two leaves share a single glass reflection.
function cutout(tile:number,l:number,t:number,r:number,b:number){
 const g=new PlaneGeometry(),uv=g.attributes.uv
 for(let i=0;i<uv.count;i++){
  uv.setXY(i,(tile%4+l+uv.getX(i)*(r-l))/4,1-(Math.floor(tile/4)+b-uv.getY(i)*(b-t))/4)
 }
 return g
}
const shelves=[12,14,15].map(tile=>[cutout(tile,.02,.205,.484,.891),cutout(tile,.516,.205,.98,.891)])
// The hardware is geometric. Do not magnify a photograph of an existing
// window or its off-centre brass fittings onto the entrance doors.
function makeGlass(){
 const n=256,pixels=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,a=u-v*.39,i=4*(y*n+x)
  const reflection=(a>.16&&a<.27?15:a>.28&&a<.3?9:a>.66&&a<.88?6:0)
  const horizon=v-.386-.037*sin(13*u)-.019*cos(29*u)-.01*sin(41*u)
  const light=reflection+min(1,max(0,horizon*17))*22+v*13+mixSeed(i)%5
  pixels.set([37+light,65+light,66+light,255],i)
 }
 const map=new DataTexture(pixels,n,n)
 map.colorSpace=SRGBColorSpace;map.magFilter=LinearFilter;map.minFilter=LinearMipMapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return new MeshLambertMaterial({map,vertexColors:true})
}
const glass=makeGlass()
const leaves=[0,1].map(k=>{
 const g=new PlaneGeometry(),uv=g.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setX(i,(k+uv.getX(i))*.5)
 return g
})
const stone=0xd4c6ad,slate=0x524d44,brass=0xc89c5e,iron=0x273734
const colors=[0x345851,0x794032,0x465660,0x674731,0x32555c]
export function districtFacade(p:Pen,b:StreetBuilding,lod:Level,fp:GeoFootprint|undefined,wall:number,roof:number,survey?:SurveyFacade,design?:District){
 const {main:f,others}=frontage(b,fp)
 const seed=mixSeed(Math.round(b.x*100)*31+Math.round(b.z*100))
 const shop=b.kind==='retail'||b.kind==='commercial',mill=b.kind==='industrial',flat=b.kind==='apartments'
 const zone=design?.kind??0,variant=design?.variant??seed
 const timber=design?zone===1||zone===7||zone===4&&b.roofType==='minnan':b.roofType==='minnan'||(!flat&&!mill&&!shop&&seed%3===0)
 const trim=design?.trim??(mill?0x415962:timber?0x6b3324:colors[seed%colors.length])
 const masonry=design?.stone??stone
 const frame=shop?trim:flat?iron:mill?0x384550:timber?0x532b1c:0x49362a
 const floorH=b.h/b.floors,h=min(mill?5.3:3.8,floorH),detail=lod===0
 const left=-f.width/2-f.center,right=f.width/2-f.center
 const half=min(mill?2.08:shop?1.035:flat?.93:.82,min(-left,right)-.16)
 const height=min(mill?4.35:shop?2.47:2.33,h-.56),lintel=height+.18
 const reveal=fp?.035:shop?-.228:mill?-.12:-.145
 const x=f.x+cos(f.yaw)*f.center,z=f.z-sin(f.yaw)*f.center
 p.at(x,z,-f.yaw)
 // On inferred rectangles leave a real recess below the upper storeys.
 // Mapped walls retain their entire surveyed extrusion and use a projecting surround.
 if(!fp){
  const cut=lod===2?0:-reveal+.058
  p.box(-f.center,b.h/2,-(b.d+cut)/2,b.w,b.h,b.d-cut,wall)
  if(cut>0){
   if(b.h>h)p.box(-f.center,(b.h+h)/2,-cut/2,b.w,b.h-h,cut,wall)
   p.box(-f.center,(h+lintel)/2,-cut/2,b.w,h-lintel,cut,wall)
   for(const side of [-1,1]){
    const end=side<0?left:right,span=abs(end)-half
    p.box((end+side*half)/2,lintel/2,-cut/2,span,lintel,cut,wall)
   }
  }
  if(b.roofType==='flat'){
   p.box(-f.center,b.h+.1,-b.d/2,b.w+.34,.2,b.d+.34,roof)
   if(detail)p.box(-f.center,b.h-.085,.035,b.w+.13,.112,.19,stone)
  }else{
   const rise=min(2.65,b.d*.214),pitch=Math.atan2(rise,b.d/2)
   for(const side of [-1,1])p.box(-f.center,b.h+rise/2,-b.d/2+side*b.d*.25,b.w+.47,.19,hypot(b.d/2,rise)+.38,roof,pitch*side)
   p.box(-f.center,b.h+rise,-b.d/2,b.w+.54,.2,.245,timber?0x723e30:trim)
  }
 }
 if(lod===2)return
 if(design){
  const cx=-f.center
  if(zone===1||zone===4||zone===7){
   const deep=zone===7?.69:zone===1?.46:.28
   p.box(cx,b.h-.21,deep*.43,b.w+.21,.19,deep,zone===4?roof:trim)
   p.box(cx,b.h-.36,.086,b.w,.114,.19,masonry)
   if(detail&&zone!==4){
    const n=min(14,Math.floor(b.w/1.55))
    for(let i=0;i<n;i++)p.box(cx+((i+.5)/n-.5)*b.w,b.h-.45,.16,.118,.29,deep*.85,trim,.28)
   }
  }
  if(zone===5||zone===6||zone===2){
   const inset=zone===5?.203:zone===6?.095:.34
   for(const side of [-1,1])p.box(cx+side*(b.w/2-inset),b.h*.5,.042,inset*1.81,b.h,.136,zone===5?masonry:trim)
   p.box(cx,b.h-.22,.057,b.w,.263,.19,zone===2?masonry:trim)
  }
 }
 const doorWidth=half*2,base=mill?.06:.093
 p.box(0,(height+base)/2,reveal-.013,doorWidth,height-base,.068,frame)
 p.box(0,base*.5,.08,doorWidth+.27,base,.69,0x887e6b)
 p.box(0,-.02,(f.gap+.37)/2,min(doorWidth+.25,1.7),.134,f.gap-.35,0xb9a990)
 const post=fp?.145:.09
 for(const side of [-1,1]){
  const u=side*(half+.067)
  p.box(u,lintel/2,post-.083,.15,lintel,.252,stone)
  p.box(side*(half-.031),height/2,reveal+.071,.079,height,.11,frame)
 }
 p.box(0,height+.068,post-.083,doorWidth+.292,.157,.252,stone)
 p.box(0,height-.038,reveal+.068,doorWidth,.083,.11,frame)
 const finish=mill?0x71848a:timber?0x733d28:trim
 const light=shop?0xf4e5cc:0xdacbbb
 const window=windowType(timber?'timber':shop?'shop':'home',seed)
 if(detail){
  if(mill){
   const count=Math.ceil((height-base)/.285)
   for(let n=0;n<count;n++){
    const step=(height-base)/count
    p.box(0,base+(n+.5)*step,reveal+.039,doorWidth-.15,step-.016,.029,n%2?finish:0x657880)
   }
   p.box(0,base+.08,reveal+.061,doorWidth-.14,.13,.071,iron)
   for(const side of [-1,1])p.box(side*half*.65,.8,reveal+.085,.31,.046,.08,brass)
  }else for(const side of [-1,1]){
   const u=side*half/2,leaf=half-.092,top=height-.102,rail=shop||flat?.37:.86
   const t=top-rail
   p.box(u,(top+base)/2,reveal+.034,half-.028,top-base,.044,finish)
   if(shop||flat)p.primitive(leaves[side<0?0:1],u,rail+t*.5,reveal+.066,leaf,t,1,0xf5fbff,0,0,0,glass)
   else panel(p,timber?6:16,u,rail+t*.5,reveal+.066,leaf,t,light,0,0,true)
   if(!shop&&!flat)panel(p,10,u,(base+rail)/2,reveal+.066,leaf,rail-base-.095,0xf7dcc4)
   p.box(u,rail,reveal+.08,leaf+.026,.079,.06,frame)
   p.box(u,top-.33,reveal+.083,leaf,.044,.047,frame)
   p.box(u,base+.045,reveal+.078,leaf,.076,.04,shop?brass:frame)
   p.box(side*.028,(height+base)*.5,reveal+.082,.048,height-base,.066,frame)
   const grip=side*min(shop?.235:.147,half*.29),lift=shop?.28:.197
   for(const y of [1.195-lift,1.195+lift]){
    p.box(grip,y,reveal+.089,.105,.084,.046,0x76512e)
    p.box(grip,y,reveal+.148,.067,.057,.108,brass)
   }
   p.cyl(grip,1.195,reveal+.192,.031,.031,lift*2+.058,0xd59e50,9)
   p.box(grip-.009,1.195,reveal+.222,.013,lift*2+.035,.008,0xfbe3a5)
  }
  for(const side of [-1,1]){
   p.box(side*(half+.069),.164,post-.067,.187,.328,.28,slate)
   p.box(side*(half+.069),height-.07,post-.033,.2,.113,.272,stone)
  }
  p.box(0,lintel+.016,.056,doorWidth+.405,.084,.35,trim)
  p.box(0,.055,.52,min(doorWidth,1.52),.019,.19,slate)
  if(!mill)for(let j=-2;j<=2;j++)panel(p,2,j*.2,.052,.747,.195,.195,light,0,-PI/2)
 }else panel(p,mill?7:shop||flat?11:6,0,(height+base)/2,reveal+.042,doorWidth-.13,height-base-.115,light)
 // Independent left and right bays stop before the portal jambs.
 for(const side of [-1,1]){
  const end=side<0?-left:right,start=half+.205,n=end-start
  if(n<.35)continue
  const mid=side*(end+start)/2
  p.box(mid,.189,.022,n,.4,.117,mill?0x717877:0x938677)
  const bays=min(12,Math.floor(n/(shop?1.97:mill?4:2.42)))
  if(!bays)continue
  const step=n/bays
  for(let i=0;i<bays;i++){
   const u=side*(start+step*(i+.5))
   if(shop){
    const w=step-.285,low=.427,top=height-.025,mid=(top+low)/2
    p.box(u,mid,.026,w+.157,top-low+.126,.126,frame)
    const index=(seed+(side>0?1:0)+Math.floor(i/2))%3
    const shutter=zone===3&&i===bays-1&&(variant+(side>0?2:0))%5===1
    if(shutter){
     p.box(u,mid,.103,w,top-low,.061,0x899694)
     if(detail)for(let j=1;j<=6;j++)p.box(u,low+j*(top-low)/7,.14,w,.031,.024,0x667373)
    }else if(bays%2&&i===bays-1)panel(p,[12,14,15][index],u,mid,.101,w,top-low,0xfff7ea,0,0,true)
    else p.primitive(shelves[index][side<0?1-i%2:i%2],u,mid,.101,w,top-low,1,0xfff7ea,0,0,0,windows)
    if(detail&&!shutter){
     p.box(u,low-.043,.116,w+.226,.119,.26,stone)
     p.box(u,top-.348,.137,w,.064,.077,frame)
     p.box(u,mid,.136,.056,top-low,.072,frame)
     p.box(u,low+.016,.143,w,.035,.058,brass)
    }
   }else{
    const ww=min(mill?3.62:1.65,step*.644),wh=mill?.88:min(1.52,h*.429)
    if(mill){
     p.box(u,height-.68,.022,ww,wh,.15,frame)
     for(let j=-1;j<=1;j++)p.box(u+j*ww/3,height-.68,.088,ww/3-.078,wh-.133,.058,0x849d9e)
     if(detail)p.box(u,height-.68,.117,ww,.054,.04,frame)
    }else upperWindow(p,u,1.63,.014,ww,wh,window,stone,seed+i,detail,timber&&detail&&n<9)
   }
  }
 }
 if(detail){
  const awning=shop?min(h-.19,lintel+.406):lintel+.211
  const overhang=shop||mill?.89:.63,cap=shop?f.width:min(doorWidth+.83,min(-left,right)*2)
  const cx=shop?-f.center:0
  p.box(cx,awning,.29,cap,.142,overhang,trim)
  p.box(cx,awning-.085,.26+overhang/2,cap+.025,.102,.087,shop?brass:stone)
  if(shop){
   if(zone===3&&variant%3===0){
    const n=min(27,Math.ceil(f.width/.62))
    for(let i=0;i<n;i++)p.box(cx+((i+.5)/n-.5)*f.width,awning-.058,.793,f.width/n,.082,.57,i%2?trim:0xeadcba,.24)
   }
   p.box(cx,awning-.166,.24,f.width-.02,.118,.53,frame)
   for(const side of [-1,1]){
    const u=side*(side<0?-left:right)-side*.148
    if(abs(u)<half+.34)continue
    p.box(u,(awning-.21)/2,.174,.257,awning-.21,.368,trim)
    p.box(u,.225,.173,.293,.45,.408,slate)
    p.box(u,awning-.284,.194,.31,.174,.439,stone)
    panel(p,3,u,awning-.473,.366,.189,.189,0xffedd4)
   }
  }else for(const side of [-1,1])p.line([side*cap*.39,awning-.31,.067],[side*cap*.39,awning-.065,.474],.04,frame,5)
 }
 function upper(width:number,mid:number,start:number,rich:boolean){
  const pitch=design?[0,2.82,3.83,3.52,3.26,2.67,5.82,3.66,4.35][zone]+(variant%4)*.148:3.18
  const n=min(16,max(1,Math.floor(width/pitch))),step=width/n
  const ww=min(step*[.49,.427,.64,.586,.51,.39,.762,.465,.64][zone],zone===6?4.1:zone===2?2.36:zone===5?1.24:1.61)
  const wh=min(zone===6?1.07:zone===1?1.78:1.54,floorH*(zone===6?.32:zone===5?.402:.473))
  for(let i=start;i<min(b.floors,rich?16:10);i++){
   if(rich||start&&zone===2)p.box(mid,i*floorH,.002,width,zone===2?.215:.092,zone===2?.33:.151,zone===1?trim:masonry)
   for(let j=0;j<n;j++){
    const u=mid-width/2+(j+.5)*step
    const y=(i+(zone===6?.669:.544))*floorH
    upperWindow(p,u,y,.005,ww,wh,window,masonry,seed+i*31+j,rich&&i<5)
    if(!start||!design||i>6)continue
    if(zone===5||zone===1||zone===7){
     p.box(u,y+wh*.5+.135,.093,ww+.39,zone===5?.22:.134,zone===7?.46:.213,zone===5?masonry:trim)
     if(rich&&zone===1)for(const s of [-1,1])p.box(u+s*(ww*.5+.145),y,.066,.16,wh+.225,.17,masonry)
    }else if(zone===2&&(j+variant)%3===1){
     const ledge=ww+.39
     p.box(u,i*floorH+.11,.32,ledge,.167,.75,masonry)
     p.box(u,i*floorH+.645,.665,ledge,.79,.082,trim)
     p.box(u,i*floorH+1.068,.665,ledge+.055,.065,.115,masonry)
     for(const s of [-1,1])p.box(u+s*(ledge*.5-.052),i*floorH+.635,.34,.098,.94,.66,masonry)
    }else if(zone===6&&j>0)p.box(u-step/2,(i+.5)*floorH,.082,.124,floorH,.225,trim)
    else if(rich&&zone===4)p.box(u,y-wh*.5-.085,.094,ww+.27,.112,.27,trim)
   }
  }
 }
 const front=survey&&hypot(survey.face.x-f.x,survey.face.z-f.z)<.03?survey:undefined
 if(front?.profile==='arches')upper(f.width,-f.center,2,detail)
 else if(!front?.upper||front.row.span)upper(f.width,-f.center,1,detail)
 if(!detail)return
 if(fp){
  for(const face of others){
   p.at(face.x,face.z,-face.yaw)
   upper(face.width,0,0,false)
  }
 }else{
  for(const side of [-1,1]){
   p.at(b.x+side*cos(b.yaw)*b.w/2,b.z-side*sin(b.yaw)*b.w/2,-b.yaw-side*PI/2)
   upper(b.d,0,0,false)
  }
  p.at(b.x-sin(b.yaw)*b.d/2,b.z-cos(b.yaw)*b.d/2,-b.yaw-PI)
  upper(b.w,0,0,false)
 }
}
