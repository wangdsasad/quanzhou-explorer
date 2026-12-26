import * as T from 'three'
import {Bounds,Pen,lit,random,type V} from './geometry'

const {cos,sin,PI,hypot,abs,min,max}=Math
const metal=0x56605b,steel=0x929a98,black=0x242e2e,warm=0xffe4a4
const red=0xa13e29,brick=0x793125,sand=0xb2a692
const direction=[
 ['中山公园','ZHONGSHAN PARK','↑'],['北门街','BEIMEN JIE','↑'],
 ['朝天门','CHAOTIAN GATE','↑'],['泉山路','QUANSHAN LU','↑'],
 ['西湖街','XIHU JIE','←'],['北清东路','BEIQING DONG LU','←'],
 ['中国闽台缘博物馆','CHINA MUSEUM FOR FUJIAN-TAIWAN KINSHIP','↑'],
 ['闽台缘博物馆','FUJIAN-TAIWAN KINSHIP MUSEUM','↗'],
 ['中山北路','ZHONGSHAN BEI LU',''],['北门街','BEIMEN JIE',''],
 ['泉山路','QUANSHAN LU',''],['北清东路','BEIQING DONG LU',''],
 ['泉州博物馆','QUANZHOU MUSEUM','↑'],['朝天門','','']
]
let labels:T.MeshLambertMaterial|undefined
const patches:T.PlaneGeometry[]=[]
function board(p:Pen,index:number,x:number,y:number,z:number,w:number,h:number,yaw=-PI/2){
 if(typeof document==='undefined')return
 if(!labels){
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=1792
  const c=canvas.getContext('2d')!
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  labels=new T.MeshLambertMaterial({map})
  for(const [i,[cn,en,arrow]] of direction.entries()){
   const ox=(i%2)*1024,oy=Math.floor(i/2)*256
   c.save();c.translate(ox,oy)
   c.fillStyle=i===13?'#514438':i===6||i===7||i===12?'#79442c':'#175383'
   c.fillRect(0,0,1024,256)
   c.lineWidth=i===13?11:6;c.strokeStyle=c.fillStyle=i===13?'#efd9a0':'#f7fbef'
   c.strokeRect(12,12,1000,232);c.textAlign='center';c.textBaseline='middle'
   if(i===13){
    c.font='bold 207px KaiTi, STKaiti, SimSun, serif'
    c.fillText('門　天　朝',512,134,908)
   }else{
    c.font='bold 130px Microsoft YaHei, sans-serif'
    c.fillText(cn,arrow?432:512,101,arrow?748:916)
    c.font='500 43px Arial, sans-serif'
    c.fillText(en,arrow?432:512,196,arrow?739:920)
    if(arrow){
     c.font='bold 164px Arial, sans-serif'
     c.fillText(arrow,900,119,163)
    }
   }
   c.restore()
   const patch=new T.PlaneGeometry(),uv=patch.getAttribute('uv')
   for(let j=0;j<uv.count;j++)uv.setXY(j,(ox+3+1018*uv.getX(j))/2048,1-(oy+3+250*(1-uv.getY(j)))/1792)
   patches.push(patch)
  }
 }
 p.primitive(patches[index],x,y,z,w,h,1,0xffffff,0,yaw,0,labels)
}
export function streetBoard(p:Pen,walls:Bounds,x:number,z:number,a:number,width:number,id:number){
 p.at(x,z,a)
 const edge=width+.85,w=id===6?6.52:id===7?5.57:4.8,center=width-w*.51-.26
 const [u,v]=p.point(0,edge)
 if(walls.obstructed(u,v,0,.35))return
 walls.add(u,v,.267,.267,0,7.15)
 p.cyl(0,3.75,edge,.095,.142,7.5,steel,9)
 p.cyl(0,.321,edge,.21,.228,.57,metal,8)
 for(const dy of [5.94,6.73])p.box(0,dy,(center-w*.5+edge)/2,.114,.105,edge-center+w*.5,metal)
 p.line([0,4.83,edge],[0,5.92,edge-1.75],.075,metal)
 p.box(-.124,6.32,center,.126,1.386,w,steel)
 board(p,id,-.192,6.32,center,w-.04,1.35)
}
export function signpost(p:Pen,walls:Bounds,x:number,z:number,a:number,width:number,id:number){
 p.at(x,z,a)
 const edge=width+.788,[u,v]=p.point(0,edge)
 if(walls.obstructed(u,v,0,.3))return
 walls.add(u,v,.18,.18,0,3.1)
 p.cyl(0,1.71,edge,.052,.064,3.42,metal,7)
 p.box(0,2.93,edge,.126,.704,2.66,0xd2d4c6)
 board(p,id+8,-.066,2.93,edge,2.62,.678)
 board(p,id+8,.066,2.93,edge,2.62,.678,PI/2)
}
export function traffic(p:Pen,walls:Bounds,x:number,z:number,a:number,width:number,green:boolean){
 p.at(x,z,a)
 const edge=width+.78,[u,v]=p.point(0,edge)
 if(walls.obstructed(u,v,0,.32))return
 walls.add(u,v,.29,.29,0,7.1)
 p.cyl(0,3.548,edge,.102,.16,7.09,0x737f78,8)
 p.cyl(0,.49,edge,.218,.257,.87,black,8)
 p.box(0,6.71,edge*.49,.15,.172,edge*1.029,0x707c73)
 p.line([0,5.722,edge],[0,6.71,edge-2.07],.085,metal)
 const col=green?0x38eff1:0xff4d37
 for(const offset of [edge*.29,edge*.743]){
  p.box(-.09,6.003,offset,.258,1.59,.58,black)
  for(let j=0;j<3;j++){
   const y=6.48-j*.48,on=j===(green?2:0)
   p.cyl(-.236,y,offset,.183,.183,.05,on?col:0x414641,12,PI/2,-PI/2,on?lit:undefined)
   p.box(-.337,y+.209,offset,.226,.056,.457,black)
  }
 }
 p.box(0,2.47,edge-.225,.252,.805,.392,black)
 for(const i of [-1,1])p.cyl(-.143,2.467+i*.181,edge-.225,.129,.129,.045,i===(green?1:-1)?(green?0xf14e39:0x4acd87):0x3c4542,10,PI/2,-PI/2,lit)
}
export function lamp(p:Pen,side:number,classic:boolean,near:boolean){
 const h=classic?6.06:8.7
 p.cyl(0,h*.5,0,.074,.126,h,classic?0x444b44:0x767f7b,near?8:5)
 if(near){
  p.cyl(0,.375,0,.145,.209,.67,metal,7)
  p.cyl(0,.68,0,.154,.163,.106,classic?0xd3a75e:steel,7)
 }
 if(classic){
  for(const sign of [-1,1]){
   p.line([0,h-.41,0],[sign*.56,h-.062,0],.055,metal,5)
   p.cyl(sign*.56,h+.162,0,.202,.148,.452,warm,6,0,0,lit)
   p.cyl(sign*.56,h+.453,0,.042,.324,.176,metal,6)
  }
  if(near){
   p.box(0,h-1.68,side*.42,.099,.098,1,metal)
   p.ball(0,h-2.196,side*.752,.285,.397,.283,0xb03923,1)
   p.cyl(0,h-2.632,side*.752,.072,.048,.271,0xe3b553,6)
  }
 }else{
  p.line([0,h-.394,0],[0,h+.468,-side*2.41],.084,steel,6,.76)
  p.box(0,h+.5,-side*2.75,.397,.172,1.11,metal)
  p.box(0,h+.408,-side*2.75,.31,.026,.998,warm,0,0,0,lit)
 }
}
export function shadeTree(p:Pen,k:number,seed:number,near:boolean){
 const r=random(seed),height=k*(5.42+1.23*r()),width=k*(1.83+.64*r())
 const bark=0x705d48
 p.cyl(0,height*.354,0,.103*k,.192*k,height*.71,bark,near?7:5)
 if(near){
  p.cyl(0,.646,0,.168*k,.201*k,1.14,0xe1ded1,7)
  p.box(0,.121,0,1.29,.036,1.21,0x80664c)
  for(const sign of [-1,1]){
   p.box(sign*.638,.15,0,.089,.09,1.31,sand)
   p.box(0,.15,sign*.621,1.32,.09,.082,sand)
  }
  p.shade(0,0,2.53,2.39,.132)
 }
 const greens=[0x4a7240,0x75994c,0x688e4a,0x588046,0x486e43,0x67944f]
 const n=near?6:3
 for(let i=0;i<n;i++){
  const a=i*2.4+seed%3.71,u=i===0?0:cos(a)*width*.629,v=i===0?0:sin(a)*width*.573
  const y=i===0?height:height*(.733+r()*.219),s=width*(i===0?.844:.575+r()*.253)
  if(near&&i>0&&i<5)p.line([0,height*.353,0],[u,y-.18,v],.1*k,bark,5,.56)
  p.ball(u,y,v,s*1.14,s*.828,s,greens[Math.floor(r()*greens.length)],0,undefined,a)
 }
}

/** 朝天门重建城楼，参考 OSM 481741960 和鲤城区政府“朝天门”所载
 * 总高 22.3m，五开间二层歇山式。券洞、墙垛、楼层与斗栱作近似。
 * https://qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080405_1279132.htm
 */
export function gate(p:Pen,walls:Bounds){
 const x=89.42,z=-1076.69,a=.084
 p.at(x,z,a)
 const radius=2.87,shoulder=3.38
 const shape=new T.Shape()
 shape.moveTo(-13,0);shape.lineTo(-13,8.43);shape.lineTo(13,8.43);shape.lineTo(13,0)
 shape.lineTo(radius,0);shape.lineTo(radius,shoulder)
 shape.absarc(0,shoulder,radius,0,PI,false);shape.lineTo(-radius,0);shape.closePath()
 const wall=new T.ExtrudeGeometry(shape,{depth:13.2,bevelEnabled:false,curveSegments:14})
 p.primitive(wall,0,.19,-6.6,1,1,1,0x7f807a)
 wall.dispose()
 const r=random(20010804)
 const block=[0xa09d90,0x99978e,0x8e8e87,0xa6a399,0x929389]
 const face=new T.PlaneGeometry()
 for(const side of [-1,1]){
  walls.add(...p.point(side*7.94,0),10.12,13.26,a,8.72)
  for(let row=0;row<16;row++){
   const y=.502+row*.498
   for(let i=-10;i<=10;i++){
    const xx=(i+(row%2?.5:0))*1.34
    if(abs(xx)>12.48||abs(xx)<3.6&&y<shoulder+.39||hypot(max(0,abs(xx)-.66),y-shoulder-.48)<radius+.39)continue
    p.primitive(face,xx,y,side*6.611,1.309,.479,1,block[Math.floor(r()*block.length)],0,side>0?0:PI)
   }
  }
  for(let k=0;k<19;k++){
   const t=PI*(k+.5)/19
   p.box(3.103*cos(t),shoulder+.19+3.103*sin(t),side*6.647,.515,.483,.22,k%2?0xbcb6a7:0xb1aca2,0,0,t)
  }
  for(let j=0;j<7;j++)for(const t of [-1,1])p.box(t*3.106,.422+j*.488,side*6.643,.515,.472,.213,0xb7b0a4)
  p.box(0,7.765,side*6.675,4.283,1.219,.345,0xb5afa1)
  board(p,13,0,7.77,side*6.855,3.95,1.073,side===1?0:PI)
  p.box(0,8.497,side*6.596,26.44,.256,.47,sand)
  for(let j=-8;j<=8;j++)p.box(j*1.563,8.936,side*6.48,1.014,.756,.452,0x99978c)
  p.box(side*12.89,8.512,0,.33,.309,13.21,0xbdb19e)
  for(let k=-3;k<=3;k++)p.box(side*12.865,8.934,k*1.59,.482,.741,1.069,0x99978c)
  for(let j=0;j<9;j++)p.box(side*12.99,.67+.88*j,0,.12,.82,13.16,block[j%5])
 }
 p.box(0,.294,0,5.77,.045,33.27,0xbab19f)
 p.box(0,8.668,0,24.18,.219,12.39,0xb5aca0)
 for(const tier of [0,1]){
  const base=tier?13.326:8.749,w=tier?17.96:21.3,d=tier?8.06:10.06,h=tier?4.04:3.94
  p.box(0,base+h*.5,0,w-.298,h,d-.486,brick)
  for(const s of [-1,1]){
   for(let j=0;j<5;j++){
    const u=(j-2)*w/5
    p.box(u,base+h*.52,s*(d/2-.183),w/5-.4,h*.702,.165,0x462c20)
    for(let k=-4;k<=4;k++){
     p.box(u+k*(w/5-.496)/9,base+h*.537,s*(d/2-.068),.057,h*.658,.088,0xb15b36)
    }
    for(const dy of [.22,.57,.786])p.box(u,base+h*dy,s*(d/2-.036),w/5-.39,.078,.115,red)
    if(j===1||j===3){
     p.ball(u,base+h-.96,s*(d/2+.625),.318,.472,.318,0xc83821,1)
     p.cyl(u,base+h-1.489,s*(d/2+.625),.078,.065,.312,0xd99a46,6)
    }
   }
   for(let j=0;j<=5;j++){
    const u=(j-2.5)*w/5
    p.cyl(u,base+h*.5,s*d*.5,.179,.227,h,red,9)
    p.box(u,base+.166,s*d*.5,.513,.334,.52,sand)
    for(let k=0;k<3;k++)p.box(u,base+h-.669+k*.202,s*(d/2+.086*k),.538+k*.354,.186,.568+.263*k,k===1?0xbc7447:0x85402d)
   }
   for(let i=-1;i<=1;i++)p.cyl(s*(w/2-.032),base+h*.5,i*d*.264,.18,.208,h,red,8)
   p.box(0,base+h-.067,s*(d/2+.189),w+.81,.346,.443,0x77301e)
   p.box(0,base+h-.34,s*(d/2+.218),w+.66,.095,.419,0xd29c50)
   p.box(s*(w/2-.04),base+h*.639,0,.11,.136,d,0xb75a3a)
   if(tier){
    p.box(0,base+.776,s*(d/2+.393),w+.94,.114,.169,red)
    for(let k=-24;k<=24;k++)p.box(k*.385,base+.392,s*(d/2+.393),.069,.775,.096,red)
   }
  }
 }
 roof(p,false);roof(p,true)
 p.at()
}
function roof(p:Pen,upper:boolean){
 const w=upper?11.3:12.418,d=upper?5.9:6.66,y=upper?17.518:12.795
 const height=upper?3.855:1.66,steps=20,rows=upper?8:4
 const pts:number[]=[],indices:number[]=[]
 const shade=0x46514e,trim=0x737a71
 // A flared lower skirt and an upper half-hip with a continuous raised ridge.
 const surface=(u:number,t:number,s:number,off=0):V=>{
  const half=w-(upper?3.677:2.09)*min(1,t*(upper?2.17:1))
  const bend=u**4*(.91*(1-t)**2+(upper?.341:.09)*t**3)
  return [u*half,y+height*(.382*t+.618*t*t)+bend+off,s*d*(1-t*(upper?1:.414))]
 }
 for(const s of [-1,1]){
  const offset=pts.length/3
  for(let j=0;j<=rows;j++)for(let k=0;k<=steps;k++){
   pts.push(...surface(k*2/steps-1,j/rows,s))
   if(j===rows||k===steps)continue
   const m=offset+j*(steps+1)+k,n=m+steps+1
   if(s>0)indices.push(m,m+1,n,m+1,n+1,n)
   else indices.push(m,n,m+1,m+1,n,n+1)
  }
  for(let k=0;k<steps;k++){
   const l=k*2/steps-1,r=l+2/steps
   p.line(surface(l,0,s),surface(r,0,s),.16,trim,5)
   if(upper&&s===1)p.line(surface(l,1,s,.089),surface(r,1,s,.089),.245,0x777c73,6)
  }
  for(let i=-29;i<=29;i++)for(let j=0;j<rows;j+=2){
   p.line(surface(i/30,j/rows,s,.024),surface(i/30,(j+2)/rows,s,.024),.052,0x606963,4)
  }
  for(let j=0;j<rows;j++){
   p.line(surface(s,j/rows,1,.074),surface(s,(j+1)/rows,1,.074),.148,trim,6)
   p.line(surface(s,j/rows,-1,.074),surface(s,(j+1)/rows,-1,.074),.148,trim,6)
   const a=surface(s,j/rows,1),b=surface(s,j/rows,-1),c=surface(s,(j+1)/rows,1),e=surface(s,(j+1)/rows,-1)
   const k=pts.length/3
   pts.push(...a,...b,...c,...e)
   if(s===1)indices.push(k,k+1,k+2,k+1,k+3,k+2)
   else indices.push(k,k+2,k+1,k+1,k+2,k+3)
  }
  if(upper){
   p.line(surface(s,1,1,.126),[s*7.825,22.18,0],.285,trim,7,.5)
   p.line([s*7.825,22.18,0],[s*7.289,22.27,0],.137,trim,6,.19)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setIndex(indices);g.computeVertexNormals()
 p.primitive(g,0,0,0,1,1,1,shade)
 g.setIndex(indices.slice().reverse());g.computeVertexNormals()
 p.primitive(g,0,-.126,0,1,1,1,0x542d24)
 g.dispose()
}
