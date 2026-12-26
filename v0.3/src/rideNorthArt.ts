/** One original, locally drawn atlas for all the northbound shop bays.
 * A name is only used for a place marked in the local OSM extract. */
import * as T from 'three'
import {Pen,random} from './geometry'

const trades=['面线糊','泉州肉粽','文具','香茶','理发','便利店','五金','水果',
 '修车','牛肉羹','眼镜','鞋服','茶具','花店','糕饼','药房','米粉','家电维修','日用杂货','沙茶面']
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
 // Interior shelves, timber and aluminium frames, sunlit stock and blinds.
 for(const i of [32,33,34,35,40,41,42,43,48,49,50,51,56,57,58,59]){
  slot(i)
  const cold=i>=48,windows=i>=48&&i<=51
  rect(0,0,512,256,cold?'#594b45':'#392820')
  const panes=windows?4:i%3===1?3:5,w=512/panes
  const frame=['#b4aa91','#715041','#bbab91','#59423a'][i%4]
  for(let j=0;j<panes;j++){
   const x=w*j
   const grad=c.createLinearGradient(0,0,0,256)
   const a=['#869d9d','#648181','#517178','#829296'][i%4],b=['#374545','#304449','#283e46','#46575c'][i%4]
   grad.addColorStop(0,cold?a:'#7b5d41')
   grad.addColorStop(.55,cold?b:'#38271f')
   grad.addColorStop(1,cold?'#293b3c':'#674c37')
   c.fillStyle=grad;c.fillRect(x,0,w,256)
   if(windows){
    if((j+i)%3===1){
     rect(x+4,6,w-8,236,'#baa88d')
     for(let y=9;y<243;y+=8)rect(x+4,y,w-8,3,'#776f63')
    }else if((j+i)%3===2){
     rect(x+3,2,w*.27,253,'#d6c5ac8c')
     rect(x+w*.76,2,w*.23,253,'#cebda68c')
    }
   }else if(!cold){
    const open=j===Math.floor((panes-1)/2)
    if(i===32||i===40){
     // Open food counters: hanging shades, a small menu and stacked bowls.
     rect(x+w*.5,4,3,55,'#49291b')
     c.fillStyle=i===32?'#d87f37':'#b34929'
     c.beginPath();c.ellipse(x+w*.5,60,18,10,0,Math.PI,Math.PI*2);c.fill()
     rect(x+w*.5-11,61,22,4,'#ffda8d')
     if(!open){
      rect(x+14,79,w-28,47,i===32?'#8c291b':'#384842')
      for(let n=0;n<4;n++)rect(x+21,86+n*9,w-46-n%2*7,3,'#e6bc79')
      rect(x+2,169,w-4,69,'#8d4c2b')
      rect(x+3,165,w-5,8,'#e2b889')
      for(let n=0;n<5;n++)rect(x+16+n*3,144+n*4,37-n*4,3,'#efe0bb')
      rect(x+w-46,148,32,16,'#bfa377')
     }
    }else if(i===35&&!open){
     rect(x+14,75,w-28,105,'#cab598')
     rect(x+21,81,w-42,93,'#849397')
     rect(x+12,180,w-24,13,'#937458')
     rect(x+w*.5-23,160,46,54,'#392521')
     rect(x+w*.5-5,213,10,27,'#b2a8a0')
    }else if(i===42&&j===0){
     for(let y=6;y<247;y+=9){
      rect(x+1,y,w,8,'#878075');rect(x+1,y,w,2,'#b4ae9f')
     }
    }else if(i===43&&!open){
     rect(x+7,178,w-15,64,'#896442')
     for(let n=0;n<48;n++){
      const yy=88+rng()*96
      c.fillStyle=yy>164?['#e99632','#bf452b','#cbaf4a'][n%3]:['#65834a','#436944','#8d9e43'][n%3]
      c.beginPath();c.arc(x+11+rng()*(w-22),yy,4+rng()*8,0,Math.PI*2);c.fill()
     }
    }else if(!open)for(let r=0;r<4;r++){
     const y=93+38*r
     for(let k=0;k<5;k++){
      const h=9+rng()*20,xx=x+6+k*(w-12)/5
      const hues=i===41?['#416652','#54724c','#76613a','#a68550','#917947','#9c6034']:
       i===34?['#326478','#a59a8e','#dbbea0','#8e493b','#6a9181','#4f536c']:
       ['#ba793c','#e89651','#d4af70','#9d4530','#d5c8a4','#6d863e']
      rect(xx,y-h,(w-12)/5-3,h,hues[Math.floor(rng()*6)])
      rect(xx,y-h*.65,(w-12)/5-3,4,'#f4e4ae')
     }
     rect(x+2,y,w-4,5,'#99714b')
    }
    rect(x+w*.25,26,w*.5,5,'#ffe4a3')
    if(open)rect(x+w-.16*w,128,4,50,'#d5bd91')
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

/** Stamp a sign (0–31), shop window (32–43), apartment (48–51) or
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
