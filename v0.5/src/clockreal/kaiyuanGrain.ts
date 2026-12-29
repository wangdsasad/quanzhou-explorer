import * as T from 'three'
import {random} from '../geometry'

// One packed, mipmapped texture for the strip. Red is stone grit, green is
// fracture depth and blue is dry leaf litter. World UVs stop it swimming.
let shared:T.CanvasTexture|undefined
export function grainAtlas(){
 if(shared)return shared
 const size=768,r=random(173492)
 const el=document.createElement('canvas')
 el.width=el.height=size
 const ctx=el.getContext('2d')!,image=ctx.createImageData(size,size)
 for(let i=0;i<image.data.length;i+=4){
  const q=r()
  image.data[i]=q<.062?46:q>.92?218:86+80*r()
  image.data[i+1]=255;image.data[i+2]=0;image.data[i+3]=255
 }
 ctx.putImageData(image,0,0)
 ctx.lineCap='round'
 function fissure(x:number,y:number,a:number,steps:number,major:boolean){
  const p=new Path2D()
  p.moveTo(x,y)
  for(let j=0;j<steps;j++){
   a+=(r()-.49)*1.24
   const len=1.3+r()*5.7
   x+=Math.cos(a)*len;y+=Math.sin(a)*len
   p.lineTo(x,y)
   if(major&&r()<.12)fissure(x,y,a+(r()<.5?1:-1),3+Math.floor(r()*10),false)
  }
  ctx.strokeStyle='rgba(81,93,0,.39)';ctx.lineWidth=major?2.9:1.4;ctx.stroke(p)
  ctx.strokeStyle='rgba(74,12,0,.87)';ctx.lineWidth=major?1.04:.63;ctx.stroke(p)
 }
 for(let i=0;i<15;i++)fissure(40+r()*680,40+r()*680,r()*6.28,14+Math.floor(r()*49),true)
 for(let i=0;i<245;i++){
  const x=r()*size,y=r()*size,a=r()*6.28
  ctx.fillStyle='rgb(158,249,'+Math.round(93+r()*162)+')'
  ctx.beginPath();ctx.ellipse(x,y,1+r()*1.75,2.7+r()*4.3,a,0,2*Math.PI);ctx.fill()
 }
 shared=new T.CanvasTexture(el)
 shared.wrapS=shared.wrapT=T.RepeatWrapping;shared.anisotropy=4
 return shared
}

export const stoneCourses=/* glsl */`
 vec3 kyStone(vec2 station,float dist,vec3 grit,float weather){
  vec2 pos=station/vec2(.705,.426);
  pos.x+=.5*mod(floor(pos.y),2.);
  float chip=grit.r-.5;
  vec2 p=fract(pos)-.5;
  float id=kyHash(floor(pos));
  vec2 edge=(.5-abs(p))*vec2(.705,.426);
  // Integrate the seam over each pixel before repeating the pattern.
  // Differentiating the folded distance makes joints flicker at low angles.
  vec2 width=clamp(.5*fwidth(station),vec2(.0008),vec2(.092));
  edge+=chip*.004;
  vec2 bands=clamp((width+.0038-edge)/(2.*width),0.,1.)-clamp((width-.0038-edge)/(2.*width),0.,1.);
  float grout=max(bands.x,bands.y);
  float spread=edge.x<edge.y?width.x:width.y;
  float gap=min(edge.x,edge.y);
  float bevel=1.-smoothstep(.005,.015+spread,gap);
  float lit=edge.x<edge.y?-sign(p.x):sign(p.y);
  float reach=1.-smoothstep(10.,31.,dist);
  vec3 base=mix(vec3(.196,.188,.178),vec3(.314,.283,.254),id);
  base*=clamp(.97+chip*.66+weather*.78,.49,1.36);
  base*=1.+bevel*(.21*lit-.092)*reach*(1.-smoothstep(.012,.048,spread));
  base=mix(base,vec3(.049,.047,.04),grout*reach*.89);
  base*=1.-.52*(1.-grit.g)*reach;
  return base;
 }
`
