import * as T from 'three'
import {Bounds,Pen,Pair,PI,sin,cos,hypot} from './geometry'
import {Alignment} from './ridePath'
import {zhongshan,beimen,beimenBack,puming,pumingBack,beiqing,beiqingBack} from './rideSurvey'
// Public transport nodes from the same OSM snapshot. Platform artwork is illustrative.
const stations:[string,number,number,Pair[],number][]=[
 ['医大二院鲤城院区',111.45,-278.8,zhongshan,7.48],
 ['医大二院鲤城院区',96.63,-295.99,[...zhongshan].reverse(),7.48],
 ['华侨新村',140.57,-500.19,zhongshan,7.48],
 ['华侨新村',123.46,-509.18,[...zhongshan].reverse(),7.48],
 ['北门街',119.06,-879.13,beimen,4.48],
 ['北门街',110.56,-819.95,beimenBack,4.48],
 ['普明村',168.14,-1411.43,puming,6.73],
 ['普明村',141.55,-1423.87,pumingBack,6.73],
 ['清源街道办事处',143.24,-2000.55,beiqing,6.73],
 ['清源街道办事处',116.45,-1985.39,beiqingBack,6.73]
]
function board(name:string){
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=512
 const c=canvas.getContext('2d')!
 c.fillStyle='#f8f2df';c.fillRect(0,0,384,512)
 c.fillStyle='#125349';c.fillRect(0,0,384,160)
 c.textAlign='center';c.fillStyle='#e9f4e6';c.font='bold 28px Microsoft YaHei';c.fillText('泉 州 公 交',192,48)
 c.font='bold 51px Microsoft YaHei';c.fillText(name,192,121,347)
 for(let j=0;j<3;j++){
  const y=205+j*101
  c.fillStyle=['#137463','#337e9e','#ba6836'][j];c.fillRect(25,y+13,332,6)
  for(let k=0;k<9;k++){
   const x=28+k*40.6
   c.beginPath();c.arc(x,y+15,7,0,2*PI);c.fill()
   c.fillRect(x-7,y+33,14,3);c.fillRect(x-5,y+40,10,3)
  }
 }
 c.fillStyle='#165f4d';c.fillRect(0,482,384,30)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return new T.MeshLambertMaterial({map:tex,side:T.DoubleSide})
}
export function busStops(scene:T.Scene,walls:Bounds){
 const p=new Pen(),plate=new T.PlaneGeometry(),signs=new Map<string,T.Material>()
 for(const [name,x,z,line,width] of stations){
  const axis=new Alignment(line)
  const t=axis.nearest(x,z).at,a=axis.angle(t)
  for(const shift of [0,-2,2,-4,4,-6,6]){
   const [u,v]=axis.sample(t+shift),cx=u-width*cos(a),cz=v+width*sin(a)
   if(walls.obstructed(cx,cz,.25,1.13))continue
   p.at(cx,cz,PI/2-a,.12)
   const color=0x265f53
   p.box(0,1.21,0,.137,2.38,.126,color)
   p.box(0,.12,0,.42,.24,.35,0x8c9589)
   p.box(0,1.89,0,1.26,1.67,.156,color)
   if(!signs.has(name))signs.set(name,board(name))
   for(const q of [-1,1])p.primitive(plate,0,1.89,.083*q,1.184,1.565,1,0xffffff,0,q<0?PI:0,0,signs.get(name)!)
   p.box(0,2.78,0,1.55,.107,.62,color)
   p.box(0,2.866,0,1.48,.072,.55,0xa95a38)
   p.box(0,2.92,0,1.37,.042,.38,0xcf7951)
   walls.add(cx,cz,1.21,.23,PI/2-a,2.91)
   break
  }
 }
 const root=p.finish();root.name='北行沿线 · 公交站牌';scene.add(root)
 return (x:number,z:number)=>{root.visible=hypot(x-91,z+1100)<1700}
}
