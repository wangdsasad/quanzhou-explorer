import * as T from 'three'
import {random} from '../geometry'

// The projection shader traces a little box behind each window. These are
// its back walls only. They are independent of the lower storey shop atlas.
let shared:T.CanvasTexture|undefined
export function interiors(){
 if(shared)return shared
 const el=document.createElement('canvas'),r=random(97541)
 el.width=1024;el.height=768
 const p=el.getContext('2d')!
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{
  p.fillStyle=c;p.fillRect(x,y,w,h)
 }
 const glow=(x:number,y:number,size:number)=>{
  const g=p.createRadialGradient(x,y,2,x,y,size)
  g.addColorStop(0,'#ffeac1b0');g.addColorStop(1,'#e4bf8800')
  p.fillStyle=g;p.fillRect(x-size,y-size,size*2,size*2)
 }
 for(let i=0;i<16;i++){
  p.save()
  p.translate(i%4*256,Math.floor(i/4)*192)
  p.beginPath();p.rect(0,0,256,192);p.clip()
  const office=i>=8,wood=['#68523e','#514336','#937358','#514a3f'][i%4]
  const walls=['#d6cdbf','#b7b0a4','#e0d6c2','#bfbbb1','#bcc4c3','#d2c3ac','#c1b6a6','#d5d0c5']
  rect(0,0,256,192,walls[i%8])
  const vignette=p.createLinearGradient(0,0,0,192)
  vignette.addColorStop(0,'#1f212559');vignette.addColorStop(.25,'#ffffff0c');vignette.addColorStop(1,'#231b1463')
  p.fillStyle=vignette;p.fillRect(0,0,256,192)
  rect(0,167,256,25,wood);rect(0,164,256,4,'#493c34')
  rect(0,0,256,8,'#918b84');rect(0,9,256,2,'#e7e2d8')
  const reverse=i%3===0
  if(reverse){p.translate(256,0);p.scale(-1,1)}
  if(office){
   const column=52+(i%3)*25
   for(let x=8;x<256;x+=column){
    rect(x,22,column-5,95,i%2?'#798b90':'#a6b4b2')
    for(let j=0;j<9;j++)rect(x,22+j*5,column-5,2,'#d7d8d1')
   }
   for(let j=0;j<3;j++){
    const x=4+j*82+r()*9
    rect(x,118,78,8,wood);rect(x+2,126,7,49,wood);rect(x+70,126,6,49,wood)
    rect(x+34,108,6,11,'#343537');rect(x+13,82,50,30,'#252a2e')
    rect(x+16,85,44,24,r()<.5?'#607883':'#37474e')
    rect(x+32,128,39,38,'#292d31')
   }
   for(let j=0;j<2;j++)rect(28+j*134,9,70,5,'#fff5d2')
  }else{
   rect(18,49,49,116,wood);rect(23,54,39,108,'#403834')
   for(let j=0;j<4;j++){
    rect(21,77+j*25,44,3,'#806349')
    for(let k=0;k<5;k++){
     const h=8+Math.floor(r()*14)
     rect(24+k*7,77+j*25-h,5,h,['#84604e','#b4aa91','#6d8177','#a38254'][Math.floor(r()*4)])
    }
   }
   rect(102,44,78,46,wood);rect(106,48,70,38,'#e7dfcd')
   rect(111,52,60,29,['#637775','#a48367','#849295'][i%3])
   rect(84,121,112,41,'#54483f');rect(76,135,126,23,'#7a6553')
   rect(88,117,44,23,i%2?'#a09179':'#67716b');rect(134,117,53,23,'#968573')
   rect(217,84,4,80,wood);rect(203,77,32,23,'#f1d9a0');glow(219,89,50)
   rect(128,0,2,21,wood);rect(112,21,34,9,'#e8dcc4');glow(127,29,39)
  }
  p.restore()
 }
 const texture=new T.CanvasTexture(el)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2
 shared=texture
 return texture
}
export const roomProjection=`
 float qzBox(vec2 p,vec2 halfSize,float aa){
  vec2 d=abs(p)-halfSize;
  return 1.-smoothstep(-aa,aa,max(d.x,d.y));
 }
 // A view ray goes through the aperture into a room with a back, a ceiling,
 // a floor and two side walls. Only the closest pane pixels trace the room.
 vec3 qzRoom(vec2 uv,vec3 eye,vec2 aperture,float id,float rng,bool business){
  vec2 ray=-eye.xy/max(.13,eye.z)*(business?2.65:2.04)/max(aperture,vec2(.54));
  vec2 nearWall=mix(uv,1.-uv,step(vec2(0.),ray))/max(abs(ray),vec2(.0001));
  float exitTime=min(1.,min(nearWall.x,nearWall.y));
  vec2 hit=clamp(uv+ray*exitTime,vec2(.0),vec2(1.));
  vec2 tile=vec2(mod(id,4.),floor(id*.25));
  vec3 room=texture2D(qzRooms,(tile+.038+.924*hit)*.25).rgb;
  if(exitTime<.999){
   bool lateral=nearWall.x<nearWall.y;
   vec3 wall=lateral?vec3(.39,.369,.32):ray.y>0.?vec3(.52,.506,.46):vec3(.125,.101,.082);
   float seam=lateral?min(hit.y,1.-hit.y):min(hit.x,1.-hit.x);
   room=wall*(.54+.27*exitTime)*(.63+.37*smoothstep(.0,.14,seam));
   if(!lateral&&ray.y>.0)room+=vec3(.87,.79,.61)*qzBox(vec2(hit.x-.5,exitTime-.48),vec2(.18,.085),.025);
  }
  if(business){
   float blind=step(uv.y,.97)*step(1.-rng*rng*.91,uv.y);
   room=mix(room,vec3(.43,.465,.47)*(.78+.17*cos(uv.y*107.)),blind*.89);
  }else{
   // Two independent fabric edges on a plane slightly behind the glass.
   // The ray offset reveals the side of the sill while flying past it.
   vec2 sheet=uv+ray*.034;
   float family=fract(rng*23.13),dye=fract(rng*89.2);
   if(family<.19){
    float drop=.26+.73*fract(rng*71.);
    float hem=smoothstep(1.-drop-.008,1.-drop+.008,sheet.y);
    vec3 shade=mix(vec3(.255,.302,.29),vec3(.78,.7,.55),dye);
    room=mix(room,shade*(.89+.071*cos(97.*sheet.y)),hem*.91);
   }else{
    float gap=family<.45?.007:.15+.79*fract(rng*29.1);
    float split=.235+.53*fract(rng*17.93);
    float seam=mix((1.-gap)*split,1.-(1.-gap)*(1.-split),step(split,sheet.x));
    float bow=.024*sin(sheet.y*4.8+family*4.);
    float u=sheet.x+bow;
    float coverage=1.-smoothstep(-.009,.009,(u-seam)*sign(split-sheet.x));
    float pleat=.83+.139*sin(109.*u+family*7.)+.066*cos(47.*u+2.);
    vec3 fabric=dye<.24?vec3(.337,.424,.443):dye<.45?vec3(.58,.308,.211):
     dye<.76?vec3(.824,.712,.525):vec3(.811,.815,.754);
    room=mix(room,fabric*pleat,coverage*mix(.69,.985,step(.26,family)));
   }
  }
  return room;
 }
`
