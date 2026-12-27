import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Pen,PI,lit,random,sin,cos} from '../geometry'
import type {RideInk,RideOptions} from './ride'
import {souvenirs} from './rideSouvenirs'

export const doorX=-1.99
const face=new T.PlaneGeometry()
const seam=0x212d31,ivory=0xf0e6d6
function round(p:Pen,x:number,y:number,z:number,w:number,h:number,d:number,r:number,col:number,tilt=0){
 p.primitive(new RoundedBoxGeometry(w,h,d,2,r),x,y,z,1,1,1,col,0,0,tilt)
}

function display(ink:RideInk,o:RideOptions,phase:'start'|'ride'|'arrived'){
 return ink.art(1280,144,c=>{
  c.fillStyle='#101e20';c.fillRect(0,0,1280,144)
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 76px Microsoft YaHei, sans-serif'
  c.fillStyle='#b0ffbb';c.shadowColor='#5ce395';c.shadowBlur=12
  c.fillText(o.line,149,72,260)
  c.fillStyle=phase==='ride'?'#fff1c7':'#ffdb70';c.shadowColor='#ff9d41'
  const label=phase==='ride'?'下车站  ':'本站  '
  c.fillText(label+(phase==='start'?o.from:o.to),780,72,904)
  c.shadowBlur=0;c.fillStyle='#131d1e59'
  for(let i=0;i<1280;i+=5)c.fillRect(i,0,1,144)
  for(let j=0;j<144;j+=5)c.fillRect(0,j,1280,1)
 },true)
}

// A lightly silvered pane, with irregular beads of water on the outside only.
function windowFilm(ink:RideInk,o:RideOptions){
 const mat=ink.art(1024,512,c=>{
  const rng=random(152),sheen=c.createLinearGradient(0,0,90,500)
  sheen.addColorStop(0,'#80d1e574');sheen.addColorStop(.29,'#a9e1ea0c')
  sheen.addColorStop(.84,'#8bddfd05');sheen.addColorStop(1,'#b0e3f529')
  c.fillStyle=sheen;c.fillRect(0,0,1024,512)
  for(const x of [22,295,568,841]){
   c.fillStyle=o.night?'#fff6d745':'#fff9d929'
   c.fillRect(x,31,223,5);c.fillRect(x,39,223,2)
  }
  for(const x of [186,272,775]){
   c.fillStyle=o.night?'#fff1d210':'#ffffff0b'
   c.beginPath();c.moveTo(x,0);c.lineTo(x+23,0);c.lineTo(x-101,512);c.lineTo(x-124,512);c.fill()
  }
  if(!o.rain)return
  for(let i=0;i<1120;i++){
   const x=rng()*1024,y=rng()*512,r=.37+Math.pow(rng(),3)*3.3
   c.fillStyle='#26576a48';c.beginPath();c.ellipse(x,y,r,r*1.36,.22,0,PI*2);c.fill()
   c.fillStyle='#f0ffffaf';c.beginPath();c.arc(x+.24*r,y-.65*r,r*.46,0,PI*2);c.fill()
   c.strokeStyle='#d8efff9b';c.lineWidth=.56
   c.beginPath();c.arc(x,y+.29*r,r,.49,2.47);c.stroke()
   if(r>3.18){
    c.strokeStyle='#e0ffff51';c.lineWidth=2
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+1,y-13,x-5,y-28-rng()*60);c.stroke()
   }
  }
 },true)
 mat.transparent=true;mat.depthWrite=false
 return mat
}

// Two tiling layers of moving rivulets slide past the static condensation.
// Scroll textures instead of uploading fresh canvases on each frame.
function rainTrails(p:Pen,ink:RideInk,o:RideOptions){
 const rng=random(602+o.variant)
 const maps=[0,1].map(i=>{
  const rain=ink.art(1024,512,c=>{
   for(let j=0;j<(i?18:40);j++){
    const x=16+992*rng(),y=512*rng(),r=1.5+rng()*2+i*.73
    const len=(9+24*rng())*r,lean=rng()*6-9
    for(const top of [y,y+512]){
     const tail=c.createLinearGradient(0,top,0,top-len)
     tail.addColorStop(0,'#e1f9ff73');tail.addColorStop(1,'#d6f8ff00')
     c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(x+1,top-len*.6,x+lean,top-len)
     c.lineWidth=r*.9;c.strokeStyle=tail;c.stroke()
     c.fillStyle='#24496578';c.beginPath();c.ellipse(x,top,r,r*1.8,.08,0,PI*2);c.fill()
     c.fillStyle='#f1ffffdd';c.beginPath();c.arc(x-r*.22,top-r,r*.5,0,PI*2);c.fill()
     c.lineWidth=.8;c.strokeStyle='#e6ffffbf'
     c.beginPath();c.ellipse(x,top,r*.78,r*1.5,.08,.36,2.7);c.stroke()
    }
   }
  },true)
  const map=rain.map!
  map.wrapT=map.wrapS=T.RepeatWrapping
  rain.transparent=true;rain.depthWrite=false
  for(const x of [-4.3,-.01,2.605])p.primitive(face,x,1.31,.033+i*.001,x< -2?3.18:2.58,1.35,1,0xffffff,0,0,0,rain)
  return map
 })
 return (t:number)=>{
  const drift=1-cos(PI*T.MathUtils.clamp((t-1.25)/4.35,0,1))
  maps[0].offset.set(-.013*drift,.067*t+.014*sin(3.1*t))
  maps[1].offset.set(-.043*drift,.18*t+.028*sin(4.6*t))
 }
}

function seats(p:Pen,retro:boolean,rail:number){
 const trim=retro?0x5e241e:0x174a54,back=retro?0xb64e2e:0x287888
 for(const s of [-1,1]){
  p.at(s*1.11,.406)
  // Facing pair of padded seats on the wheel arches.
  round(p,-s*.217,.19,0,.598,.4,.642,.05,trim)
  round(p,-s*.23,.413,0,.567,.104,.51,.046,back)
  round(p,-s*.207,.47,0,.487,.058,.454,.028,retro?0xbd5939:0x358c97)
  round(p,0,.754,0,.122,.763,.506,.059,trim,-s*.104)
  round(p,-s*.056,.77,0,.119,.717,.475,.056,back,-s*.104)
  round(p,-s*.066,1.024,0,.126,.16,.452,.058,retro?0x963923:0x276471,-s*.104)
  for(let j=-2;j<=2;j++){
   p.line([-s*.15,.527,j*.079],[-s*.1,.936,j*.079],.0037,trim)
  }
  for(const side of [-1,1]){
   const a=.243*side
   p.line([s*.012,.887,a*.78],[s*.055,1.126,a*.92],.021,rail,12)
   p.line([s*.055,1.126,a*.92],[s*.058,1.192,a*.66],.021,rail,12)
   p.ball(s*.055,1.126,a*.92,.021,.021,.021,rail,1)
   p.ball(s*.058,1.192,a*.66,.021,.021,.021,rail,1)
  }
  p.line([s*.058,1.192,-.16],[s*.058,1.192,.16],.021,rail,16)
  p.line([-s*.303,.27,.27],[-s*.303,.65,.27],.017,seam,12)
  round(p,-s*.219,.653,.269,.43,.049,.062,.021,trim)
 }
 p.at()
}

function doors(scene:T.Scene,o:RideOptions,ink:RideInk,rail:number,film:T.Material){
 const edge=o.retro?0x712823:0x314649
 const warn=ink.art(512,76,c=>{
  c.fillStyle='#ffdc71';c.fillRect(0,0,512,76)
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#2f2417'
  c.font='bold 51px Microsoft YaHei, sans-serif';c.fillText('请 勿 靠 门',256,39)
 },true)
 return [-1,1].map(s=>{
  const p=new Pen()
  for(const a of [-1,1]){
   p.box(a*.281,1,0,.066,2,.069,edge)
   p.box(a*.25,1,.038,.019,1.91,.015,seam)
   p.box(a*.261,1,.04,.007,1.92,.012,rail)
  }
  p.box(-s*.315,1,0,.019,1.97,.081,seam)
  p.box(0,.116,0,.56,.232,.067,edge)
  p.box(0,.058,.039,.57,.072,.015,rail)
  p.box(0,1.95,0,.56,.1,.066,edge)
  p.box(0,.923,0,.56,.073,.067,seam)
  p.primitive(face,0,1.05,.003,.522,1.74,1,0xffffff,0,0,0,film)
  p.primitive(face,0,.924,.036,.425,.063,1,0xffffff,0,0,0,warn)
  for(const a of [-1,1]){
   p.line([a*.275,.824,.03],[a*.187,.824,.126],.016,rail,12)
   p.ball(a*.187,.824,.126,.016,.016,.016,rail,1)
  }
  p.line([-.19,.824,.126],[.19,.824,.126],.016,rail,12)
  const leaf=p.finish()
  scene.add(leaf)
  return (amount:number)=>leaf.position.set(doorX+s*(.32+amount*.56),0,-.005-.159*Math.min(1,amount*5))
 })
}

function straps(scene:T.Scene,rail:number,retro:boolean){
 const template=new Pen()
 const belt=retro?0x723a25:0x345860
 template.cyl(0,0,0,.025,.025,.048,seam,16,PI/2,PI/2)
 template.box(0,-.061,0,.034,.112,.009,belt)
 template.cyl(0,-.063,.005,.005,.005,.005,rail,12,PI/2)
 round(template,0,-.119,0,.086,.049,.033,.014,rail)
 for(const s of [-1,1]){
  template.line([s*.024,-.126,0],[s*.077,-.21,0],.012,rail,12)
  template.ball(s*.077,-.21,0,.012,.012,.012,rail,1)
  template.line([s*.077,-.21,0],[s*.066,-.229,0],.012,rail,12)
  template.ball(s*.066,-.229,0,.012,.012,.012,rail,1)
 }
 template.line([-.066,-.229,0],[.066,-.229,0],.012,rail,12)
 const grip=template.finish()
 const handles=[-3.42,-.83,-.31,.21,.73,1.62,2.22].map((x,i)=>{
  const g=i?grip.clone():grip
  scene.add(g);g.position.set(x,2.014,.434);g.rotation.y=.1*(i%3-1)
  return g
 })
 return (t:number,sway:number)=>handles.forEach((g,i)=>{
  g.rotation.z=sway*(.078*cos((t-1.25)*PI/4.35)+.061*sin(5*t+i*.42))
 })
}

export function cabin(scene:T.Scene,o:RideOptions,ink:RideInk,reduced=false){
 const p=new Pen()
 const frame=o.retro?0x813328:0x255e61,rail=o.retro?0xe2b35f:0xffb333
 const shell=o.retro?0xe9c189:0xb4cbcc,trim=o.retro?0x52291d:0x37494e
 const film=windowFilm(ink,o)
 const water=o.rain&&!reduced?rainTrails(p,ink,o):undefined
 // Side wall looking across the aisle. X decreases toward the front of the bus.
 p.box(0,2.39,1.06,12,.12,3,ivory)
 p.box(0,2.195,.021,12,.424,.158,shell)
 p.box(0,2.189,.123,12,.295,.138,frame)
 p.box(0,2.045,.139,12,.028,.172,rail)
 p.box(0,2.265,.257,12,.14,.358,ivory,-.3)
 p.box(0,2.32,.666,12,.03,.111,0xffefc0,0,0,0,lit)
 p.box(0,-.062,1.12,12,.12,2.3,trim)
 for(let i=0;i<20;i++)p.box(0,0,.07+i*.126,12,.009,.122,o.retro?[0x9d6644,0x966041,0xa56a45][i%3]:0x565e65)
 for(const x of [-4.3,-.01,2.605]){
  const w=x< -2?3.18:2.58
  p.box(x,.332,.026,w,.664,.167,shell)
  p.box(x,.617,.094,w,.115,.122,frame)
  p.box(x,.664,.096,w,.046,.173,trim)
  p.box(x,.69,.081,w,.016,.069,seam)
  p.box(x,1.968,.078,w,.042,.071,seam)
  p.box(x,1.994,.08,w,.024,.104,trim)
  p.primitive(face,x,1.31,.031,w,1.35,1,0xffffff,0,0,0,film)
  for(const s of [-1,1]){
   const u=x+s*(w/2-.046)
   p.box(u,1.221,.067,.092,1.573,.094,trim)
   p.box(u-s*.036,1.301,.115,.038,1.324,.024,seam)
   p.box(u,1.296,.124,.025,1.318,.03,frame)
  }
  if(o.retro){
   p.box(x,1.828,.078,w,.034,.055,frame)
   p.box(x,1.845,.076,w,.009,.061,rail)
   for(let i=-2;i<=2;i++)p.box(x+i*w/6,1.899,.075,.017,.112,.044,frame)
  }
 }
 // Ceiling lights, stop button and grab bars.
 for(const x of [-2.696,-1.285,1.293,3.51]){
  p.box(x,1.068,.089,.132,2.136,.173,frame)
  p.box(x,1.17,.182,.08,1.674,.035,trim)
  p.line([x,.02,.576],[x,2.308,.576],.019,rail,16)
  for(const y of [.108,.702,1.919,2.225]){
   p.cyl(x,y,.576,.026,.026,.056,trim,16)
   p.cyl(x,y+.027,.576,.027,.027,.009,rail,16)
  }
  p.line([x,.69,.143],[x,.69,.576],.018,rail,16)
  p.line([x,2.018,.157],[x,2.018,.576],.017,rail,16)
 }
 round(p,-1.285,1.168,.579,.091,.16,.068,.021,rail)
 p.cyl(-1.285,1.163,.612,.036,.036,.017,seam,24,PI/2)
 p.cyl(-1.285,1.163,.625,.031,.031,.015,0xd93c28,24,PI/2)
 // Matching pilot lamps on the stop button and above the exit door.
 const ring=ink.keep(new T.MeshBasicMaterial({color:0x8b281d}))
 p.primitive(new T.TorusGeometry(.027,.0038,6,24),-1.285,1.163,.634,1,1,1,0xffffff,0,0,0,ring)
 for(const sign of [-1,1]){
  p.box(doorX+sign*.5,2.006,.166,.28,.03,.02,seam)
  p.box(doorX+sign*.5,2.006,.178,.255,.016,.008,0xffffff,0,0,0,ring)
 }
 p.line([-5,2.014,.434],[-2.696,2.014,.434],.016,rail,16)
 p.line([-1.285,2.014,.434],[5,2.014,.434],.016,rail,16)
 for(let i=-7;i<8;i++){
  const x=i*.693
  if(Math.abs(x-doorX)<1.1)continue
  p.box(x,2.141,.198,.63,.122,.035,trim)
  for(let j=-2;j<=2;j++)p.box(x,2.141+j*.023,.22,.608,.007,.017,shell)
 }
 p.box(doorX,2.13,.205,1.39,.224,.098,seam)
 const screens=(['start','ride','arrived'] as const).map(phase=>display(ink,o,phase))
 const board=new T.Mesh(new T.PlaneGeometry(1.327,.166),screens[0])
 board.position.set(doorX,2.131,.259)
 scene.add(board)
 p.box(doorX,.008,.057,1.382,.018,.112,rail)
 for(let i=-11;i<=11;i++)p.box(doorX+.056*i,.018,.056,.028,.002,.099,seam,0,-.2)
 seats(p,o.retro,rail)
 const keepsake=souvenirs(scene,p,o,ink)
 scene.add(p.finish())
 const handles=straps(scene,rail,o.retro),leaves=doors(scene,o,ink,rail,film)
 return (t:number,opening:number,sway:number)=>{
  board.material=screens[t<1.1?0:t<5.58?1:2]
  ring.color.setHex(opening>.18?0x85ffb5:t>=4.1?0xffbc47:0x802e24)
  water?.(t)
  keepsake(t,sway)
  handles(t,sway)
  for(const slide of leaves)slide(opening)
 }
}
