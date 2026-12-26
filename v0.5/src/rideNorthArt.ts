/** One original, locally drawn atlas for all the northbound shop bays.
 * A name is only used for a place marked in the local OSM extract. */
import * as T from 'three'
import {Pen,random} from './geometry'
import type {Panel} from './shopPlan'

export const northTrades:[string,Panel][]=[
 ['面线糊','noodle'],['泉州肉粽','zongzi'],['文具','stationery'],['香茶','tea'],['理发','barber'],
 ['便利店','mart'],['五金','hardware'],['水果','fruit'],['修车','repair'],['牛肉羹','kitchen'],
 ['眼镜','optics'],['鞋服','silk'],['茶具','teashop'],['花店','flower'],['糕饼','pastry'],
 ['药房','herb'],['米粉','diner'],['洗衣店','laundry'],['日用杂货','utensils'],['沙茶面','wok']
]
const trades=northTrades.map(([name])=>name)
const names=['清源街道社区卫生服务中心','交警鲤城大队一中队','永相逢','普明古地','清源街道办事处',
 '维也纳酒店','万鸿大酒楼','缘泉美食水疗酒店','西湖豪庭','西湖公园','普明社区','维也纳酒店  VIENNA HOTEL']
const palette=['#983d28','#9f4325','#28605b','#415648','#295368','#963e26','#744932','#3a755a',
 '#2a5556','#7b3a2e','#4c6871','#835834','#42665e','#9e4852','#b05c32','#307164','#913d32','#426273','#986538','#783529',
 '#20696b','#284778','#ab3525','#442e22','#f2ebdc','#913127','#812b24','#7a3926','#443833','#365e50','#e9e1cd','#7f3128']
const ink=['#fff0bd','#f5e6c7','#f6ecda','#ffe2ac']
let material:T.MeshLambertMaterial|undefined
const planes=new Map<number,T.PlaneGeometry>()

function paintAtlas(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2048
 const c=canvas.getContext('2d')!,rng=random(3512)
 function rect(x:number,y:number,w:number,h:number,col:string){
  c.fillStyle=col;c.fillRect(x,y,w,h)
 }
 function slot(id:number){
  c.setTransform(1,0,0,1,(id%4)*512,Math.floor(id/4)*128)
  c.beginPath();c.rect(0,0,512,id<32?128:256);c.save();c.clip()
 }
 for(const [i,name] of [...trades,...names].entries()){
  slot(i)
  rect(0,0,512,128,palette[i])
  for(let k=0;k<90;k++)rect(rng()*490,rng()*126,22,2,'#3115000a')
  const col=i===24||i===30?'#8d3321':i===28||i===23||i===26?'#f7c771':ink[i%4]
  if(i!==20&&i!==21&&i!==25&&i!==31){
   c.strokeStyle=col;c.lineWidth=2;c.strokeRect(7,7,498,114)
   if(i%3===1)c.strokeRect(12,12,488,104)
   for(const x of [11,487])for(const y of [11,103])c.strokeRect(x,y,13,13)
  }
  const text=Array.from(name)
  const calligraphy=[0,1,3,9,12,14,16,19,23,26,27,28,29].includes(i)
  const size=Math.min(84,442/text.length)
  c.font=(calligraphy?'bold ':'700 ')+size+'px '+(calligraphy?'KaiTi, STKaiti, serif':'"Microsoft YaHei", "PingFang SC", sans-serif')
  c.textAlign='center';c.textBaseline='middle'
  if(i===31){
   c.font='bold 65px "Microsoft YaHei", sans-serif';c.fillStyle='#ffe9c8'
   c.fillText('维也纳酒店',256,43)
   c.font='bold 28px Georgia, serif';c.fillStyle='#eed192';c.fillText('V I E N N A   H O T E L',256,101)
  }else{
   c.fillStyle=col
   c.shadowOffsetY=2;c.shadowBlur=2;c.shadowColor='#16070044'
   const pitch=Math.min(size*1.23,449/text.length)
   text.forEach((v,j)=>c.fillText(v,256+(j-(text.length-1)*.5)*pitch,68))
  }
  c.restore()
 }
 // Shop interiors are in the shared storefront atlas. Keep upper windows and glass walls.
 for(const i of [48,49,50,51,56,57,58,59]){
  slot(i)
  const windows=i<=51
  rect(0,0,512,256,'#594b45')
  const panes=windows?4:i%3===1?3:5,w=512/panes
  const frame=['#b4aa91','#715041','#bbab91','#59423a'][i%4]
  for(let j=0;j<panes;j++){
   const x=w*j
   const grad=c.createLinearGradient(0,0,0,256)
   const a=['#869d9d','#648181','#517178','#829296'][i%4],b=['#374545','#304449','#283e46','#46575c'][i%4]
   grad.addColorStop(0,a)
   grad.addColorStop(.55,b)
   grad.addColorStop(1,'#293b3c')
   c.fillStyle=grad;c.fillRect(x,0,w,256)
   if(windows){
    if((j+i)%3===1){
     rect(x+4,6,w-8,236,'#baa88d')
     for(let y=9;y<243;y+=8)rect(x+4,y,w-8,3,'#776f63')
    }else if((j+i)%3===2){
     rect(x+3,2,w*.27,253,'#d6c5ac8c')
     rect(x+w*.76,2,w*.23,253,'#cebda68c')
    }
   }
   c.fillStyle='#ebfcff17';c.beginPath();c.moveTo(x,70);c.lineTo(x+w,24);c.lineTo(x+w,48);c.lineTo(x,94);c.fill()
   rect(x,0,7,256,frame);rect(x,0,3,256,'#222729')
  }
  rect(0,0,512,9,frame);rect(0,245,512,11,frame)
  rect(503,0,9,256,frame)
  rect(0,windows?153:53,512,6,frame)
  if(windows)rect(252,0,10,256,frame)
  c.restore()
 }
 const atlas=new T.CanvasTexture(canvas)
 atlas.colorSpace=T.SRGBColorSpace
 atlas.anisotropy=4
 atlas.needsUpdate=true
 return new T.MeshLambertMaterial({map:atlas,vertexColors:true})
}

/** Stamp a sign (0–31), apartment window (48–51) or
 * curtain wall (56–59). All faces reuse the same material and are batched. */
export function decal(p:Pen,id:number,x:number,y:number,z:number,w:number,h:number,angle=0,tint=0xffffff){
 if(typeof document==='undefined'){
  p.box(x,y,z,w,h,.018,id<32?0x7f3d2d:0x43575b,0,angle)
  return
 }
 material??=paintAtlas()
 let plane=planes.get(id)
 if(!plane){
  plane=new T.PlaneGeometry()
  const uv=plane.attributes.uv,rows=id<32?1:2
  for(let j=0;j<uv.count;j++){
   const u=(id%4)*512+2+uv.getX(j)*508
   const v=Math.floor(id/4)*128+2+(1-uv.getY(j))*(128*rows-4)
   uv.setXY(j,u/2048,1-v/2048)
  }
  planes.set(id,plane)
 }
 p.primitive(plane,x,y,z,w,h,1,tint,0,angle,0,material)
}
