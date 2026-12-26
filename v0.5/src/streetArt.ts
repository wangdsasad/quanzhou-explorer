import {random,PI} from './geometry'

// Free cells of the shared atlas. Lettering is typeset here, never sampled from photos.
export function streetArt(c:CanvasRenderingContext2D){
 const r=random(13549)
 function start(i:number,w=512,h=128){
  c.save()
  c.setTransform(512/w,0,0,256/h,512*(i%8),256*Math.floor(i/8))
  c.beginPath();c.rect(0,0,w,h);c.clip();c.clearRect(0,0,w,h)
 }
 function rect(x:number,y:number,w:number,h:number,col:string){
  c.fillStyle=col;c.fillRect(x,y,w,h)
 }
 function stroke(points:number[][],col:string,width:number){
  c.strokeStyle=col;c.lineWidth=width;c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.stroke()
 }

 // Temple gate. Read the horizontal tablet from right to left.
 start(32,288,120)
 rect(0,0,288,120,'#ead2ab')
 c.font='bold 84px KaiTi,serif';c.fillStyle='#241c1b'
 c.textAlign='center';c.textBaseline='middle';c.fillText('雲  紫',144,64,245)
 c.restore()
 start(43,176,232)
 rect(0,0,176,232,'#55211d')
 c.font='bold 45px KaiTi,serif';c.fillStyle='#edc067';c.textAlign='center';c.textBaseline='middle'
 for(const [i,title] of ['萬壽禪寺','大開元'].entries()){
  for(const [j,ch] of Array.from(title).entries())c.fillText(ch,56+i*64,42+j*49)
 }
 c.restore()
 start(42,512,252)
 rect(0,0,512,252,'#792d20')
 for(const [cx,w] of [[256,184],[105,65],[407,65],[27,37],[485,37]]){
  c.save();c.beginPath()
  if(w===184)for(let i=0;i<8;i++)c.lineTo(cx+Math.cos((i+.5)*PI/4)*99,126+Math.sin((i+.5)*PI/4)*99)
  else c.rect(cx-w*.5,28,w,196)
  c.closePath();c.lineWidth=8;c.strokeStyle='#49251f';c.stroke();c.clip()
  rect(0,0,512,252,'#382e26')
  for(let j=-15;j<32;j++)for(const d of [-1,1])stroke([[j*15,0],[j*15+252*d,252]],'#d0bf99',2.15)
  for(let j=0;j<12;j++)for(let k=-6;k<=6;k++){
   c.beginPath();c.arc(cx+k*30,6+j*22,7,0,PI*2);c.strokeStyle='#c4af81';c.lineWidth=1.76;c.stroke()
  }
  c.restore()
 }
 c.restore()
 // Street furniture and the long carved spandrel over the south walkway.
 start(39,220,220)
 for(const [radius,color] of [[108,'#dad6ca'],[103,'#ad3025'],[84,'#eee9dc']] as const){
  c.fillStyle=color;c.beginPath();c.arc(110,110,radius,0,PI*2);c.fill()
 }
 c.fillStyle='#182123';c.textAlign='center';c.textBaseline='middle'
 c.font='bold 106px Arial';c.fillText('30',110,116);c.restore()
 start(40,440,270)
 rect(0,0,440,270,'#852925')
 for(let j=0;j<31;j++)rect(0,r()*270,440,1.5,'#dfa98924')
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffebbe'
 c.font='bold 84px KaiTi,serif';c.fillText('泉 州',220,103)
 c.font='bold 27px Microsoft YaHei';c.fillText('海 丝 起 点   ·   闽 南 古 韵',220,199)
 stroke([[46,158],[394,158]],'#f9da92',2);c.restore()
 start(41,460,112)
 rect(0,0,460,112,'#baa98e')
 for(let j=0;j<2;j++)for(let i=0;i<11;i++)for(const k of [-1,1]){
  const x=i*46,y=26+j*46
  stroke([[x,y-18],[x+k*23,y],[x,y+18]],'#d4c7b4',6)
  stroke([[x,y-14],[x+k*17,y],[x,y+14]],'#99826c',2)
 }
 for(const y of [5,101])rect(3,y,454,4,'#9c8b76')
 c.restore()
 start(44,360,260)
 rect(0,0,360,260,'#3f402f')
 const g=c.createLinearGradient(0,0,0,260)
 g.addColorStop(0,'#292923');g.addColorStop(.35,'#545e5a');g.addColorStop(.9,'#322f29');g.addColorStop(1,'#706252')
 c.fillStyle=g;c.fillRect(0,0,360,260)
 for(let j=0;j<16;j++){
  const x=r()*355
  rect(x,0,2+r()*16,258,'#a5a08012')
  rect(x,181+r()*46,8+r()*16,18,'#201f1d52')
 }
 for(const x of [0,90,180,270,355]){
  rect(x,0,6,260,'#302f2a');rect(x+5,0,2,260,'#b1a793')
  rect(x+19,31,55,3,'#ffe7ab')
 }
 rect(0,67,360,5,'#38322b');rect(0,226,360,9,'#2d2a25')
 rect(168,131,4,34,'#cfb693');rect(191,131,4,34,'#cfb693')
 c.restore()
 const boards=[
  ['古 茗','#161719','#fff9dd'],['旺 巴 蜀','#5b251b','#ffdd75'],['串 串 香','#702f19','#ffd366'],
  ['便 利 店','#f1e8cc','#24705e'],['咖 啡','#173657','#f7e8c9'],['85°C   Bakery Café','#decfbd','#632229'],
  ['茶 饮','#282324','#f0cf7b'],['绝味鸭脖','#931e19','#ffe485'],['安香炸鸡腿','#f0ebe2','#762524'],
  ['D   COFFEE','#393533','#f4eada'],['公  安     POLICE','#e6e6e1','#233b58'],['乐 桐 家 茶 空 间','#872f21','#ffe39a'],
  ['糖 業 煙 酒 公 司 鐘 樓 商 店','#827360','#fff2d9'],['七 栩   K A I P U U','#ffffff00','#2f3031'],
  ['肯 德 基','#a1291a','#fff2db']
 ]
 boards.forEach(([label,bg,fg],j)=>{
  start(104+j)
  rect(0,0,512,128,bg)
  if(j!==13){
   for(let k=0;k<80;k++)rect(0,r()*128,512,1,'#42110a0b')
   rect(0,1,512,7,'#211a1950');rect(0,118,512,3,'#ffe7aa67')
  }
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold '+(j===12?72:68)+'px '+(j===12?'KaiTi':'Microsoft YaHei')+', sans-serif'
  c.fillStyle='#28190e88';c.fillText(label,258,70,470)
  c.fillStyle=fg;c.fillText(label,256,66,470);c.restore()
 })
 for(const [id,title] of [[119,'晋江县长张斯麐建'],[120,'南'],[121,'西'],[122,'北'],[123,'东'],[102,'泉州鐘樓百貨大樓']] as const){
  // Use the whole atlas cell for the tall lettering on the department store.
  // Four columns of two rows give each glyph 128 x 128 texels.
  const cols=id===102?4:1
  start(id,96*cols,96*title.length/cols)
  c.font='bold 76px KaiTi,serif';c.textAlign='center';c.textBaseline='middle'
  Array.from(title).forEach((q,i)=>{
   c.fillStyle=id===102?'#8b2b21':id===119?'#8f8676':'#282e31'
   c.fillText(q,48+96*(i%cols),96*Math.floor(i/cols)+52)
  })
  c.restore()
 }
 // Paired Quanzhou windows with a ceramic relief in an ogee head or a segmental arch.
 for(let type=0;type<2;type++){
  start(124+type,164,298)
  const shape=[[4,91],[7,67],[23,52],[51,42],[68,24],[82,5],[96,24],[113,42],[141,52],[157,67],[160,91]]
  function cap(col:string,width:number){
   if(type){stroke(shape,col,width);return}
   c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(82,90,75,PI,PI*2);c.stroke()
  }
  cap('#5f362b',12);c.lineTo(157,296);c.lineTo(7,296);c.fillStyle='#e2d5bd';c.fill()
  cap('#ad9678',6);cap('#f8edd4',2.4)
  if(type){
   for(const s of [-1,1])for(let j=0;j<3;j++){
    c.strokeStyle='#ac987e';c.lineWidth=1.8;c.beginPath()
    c.ellipse(82+s*(10+j*14),53+j*8,5,12,s*.72,0,PI*2);c.stroke()
   }
  }else{
   c.fillStyle='#393a37';c.beginPath();c.arc(82,90,59,PI,2*PI);c.fill()
   for(let i=0;i<5;i++)stroke([[82,90],[82+58*Math.cos(i*.785),90-58*Math.sin(i*.785)]],'#938370',3)
  }
  rect(3,89,158,204,'#c5b69e');rect(12,98,140,186,'#483529')
  for(const x of [19,85]){
   const g=c.createLinearGradient(x,98,x+44,284)
   g.addColorStop(0,'#252925');g.addColorStop(.6,type?'#4b514f':'#495451');g.addColorStop(1,'#777566')
   c.fillStyle=g;c.fillRect(x,105,61,171)
   rect(x+3,105,2,171,'#e1d2bf63')
   for(let i=0;i<5;i++)rect(x+r()*55,106,3,170,'#dddec910')
   rect(x,147,60,5,'#524334')
  }
  rect(0,286,164,9,'#e8dac3');c.restore()
 }
 start(126,512,128)
 for(let j=0;j<12;j++){
  const x=22+j*42.5
  for(let y=0;y<109;y++){
   const w=6+Math.sin(y*.044)**2*7+Math.cos(y*.114)*2.75
   rect(x-w,y+10,2*w,1.4,'#c6b49e');rect(x-w*.75,y+10,w*.71,1.4,'#f4e9d8')
  }
  for(const y of [15,26,98,108])rect(x-13,y,26,6,'#e4d3b8')
 }
 rect(0,0,512,13,'#efe4cc');rect(0,115,512,13,'#d8c6b1');c.restore()
 start(127,512,112)
 rect(0,0,512,112,'#cbbba3')
 for(let j=0;j<4;j++){
  const x=j*122+73
  for(let s=-1;s<=1;s+=2)for(let i=0;i<6;i++){
   c.fillStyle=i%2?'#996650':'#85533c';c.beginPath()
   c.ellipse(x+s*(9+i*6),68-i*6,5,16,s*.16*(i+2),0,PI*2);c.fill()
  }
  c.fillStyle='#a45a44';c.beginPath();c.arc(x,46,12,0,PI*2);c.fill()
 }
 for(let i=0;i<2500;i++)rect(r()*512,r()*112,1+r()*5,r()*6,'#e4d8bc2b')
 for(const y of [3,105])rect(4,y,504,4,'#897262')
 c.restore()
}

