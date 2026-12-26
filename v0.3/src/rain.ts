import * as T from 'three'
import {Region,random} from './geometry'

// Shared roof mask for streaks and reflected highlights. This also shelters
// the strip under awnings, where the city collision boxes intentionally end.
export function rain(scene:T.Scene,data:Region){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2048
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#fff';ctx.fillRect(0,0,2048,2048)
 ctx.scale(2,2);ctx.translate(837,552);ctx.fillStyle='#000'
 for(const [x,z,w,d,a,k] of data.houses){
  ctx.save();ctx.translate(x,z);ctx.rotate(a)
  ctx.fillRect(-w/2-.12,-d/2-.2,w+.24,d+(k<=3?1.44:.46));ctx.restore()
 }
 for(const [x,z,w,d] of [[-562,-109,30,19],[-564,-207,45,36],[-564,-251,26,29],[0,0,3.4,3.4]])ctx.fillRect(x-w/2,z-d/2,w,d)
 const roof=new T.CanvasTexture(canvas);roof.flipY=false;roof.generateMipmaps=false;roof.minFilter=T.LinearFilter
 const uniforms={roof:{value:roof},rainTime:{value:0},amount:{value:0},skyShade:{value:new T.Color()}}
 const geo=new T.BufferGeometry(),r=random(451),points:number[]=[],tips:number[]=[]
 for(let i=0;i<3400;i++){
  const x=r()*32,z=r()*32,y=r()*16,tail=.095+r()*.129
  points.push(x,y,z,x,y,z);tips.push(0,tail)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('tip',new T.Float32BufferAttribute(tips,1))
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms,
  vertexShader:`
  uniform sampler2D roof;
  uniform float rainTime,amount;
  attribute float tip;
  varying float opacity;
  void main(){
   float height=mod(position.y-rainTime*(8.4+fract(position.x)*2.1),16.)+tip;
   vec2 world=mod(position.xz-cameraPosition.xz+16.,32.)+cameraPosition.xz-16.;
   world+=vec2(.16,.04)*(8.-height);
   vec4 view=modelViewMatrix*vec4(world.x,height+max(0.,cameraPosition.y-6.),world.y,1.);
   gl_Position=projectionMatrix*view;
   float openSky=texture2D(roof,(world+vec2(837.,552.))/1024.).r;
   opacity=amount*openSky*smoothstep(1.,4.,-view.z)*(1.-smoothstep(10.,16.,-view.z))*(tip>0.?.032:.25);
  }`,
  fragmentShader:`
  varying float opacity;
  void main(){gl_FragColor=vec4(.72,.81,.91,opacity);}
  `
 })
 const drops=new T.LineSegments(geo,mat)
 drops.frustumCulled=false;drops.visible=false
 scene.add(drops)
 function update(wet:boolean,dt:number){
  const a=uniforms.amount
  a.value=T.MathUtils.damp(a.value,Number(wet),3.6,dt)
  uniforms.rainTime.value+=dt
  drops.visible=a.value>.004
  return a.value
 }
 return {uniforms,update}
}

export const wetPaving=`
uniform mat4 cameraWorld;
uniform sampler2D roof;
uniform float rainTime,amount;
uniform vec3 skyShade;
float rnd(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float softNoise(vec2 p){
 vec2 cell=floor(p),q=fract(p);
 q=q*q*(3.-2.*q);
 return mix(mix(rnd(cell),rnd(cell+vec2(1.,0.)),q.x),mix(rnd(cell+vec2(0.,1.)),rnd(cell+1.),q.x),q.y);
}
vec3 wet(vec3 p,vec3 rgb){
 if(amount<.004||p.z< -65.)return rgb;
 vec3 world=(cameraWorld*vec4(p,1.)).xyz;
 if(abs(world.y)>.038)return rgb;
 vec2 xz=world.xz;
 float openSky=texture2D(roof,(xz+vec2(837.,552.))/1024.).r;
 float moisture=amount*openSky*(1.-smoothstep(34.,63.,-p.z));
 if(moisture<.01)return rgb;
 float wetness=softNoise(xz*.82)*.65+softNoise(xz*3.1)*.25+softNoise(xz*10.)*.1;
 float pool=smoothstep(.46,.61,wetness);
 float phase=fract(rainTime*1.76+rnd(floor(xz*1.6)));
 float ring=(1.-smoothstep(.006,.035,abs(length(fract(xz*1.6)-.5)-phase*.37)))*(1.-phase);
 vec3 ray=reflect(normalize(p),vec3(cameraWorld[0].y,cameraWorld[1].y,cameraWorld[2].y));
 ray.y+=.016*(softNoise(xz*24.)-.5)+ring*.042;
 vec3 reflection=skyShade*.61;
 float prior=.06;
 for(int i=0;i<16;i++){
  float t=.24*exp2(float(i)*.48);
  vec3 hit=p+ray*t;
  vec2 uv=hit.xy*focal/(-hit.z)*.5+.5;
  if(uv.x<0.||uv.x>1.||uv.y>1.||uv.y<0.)break;
  float dz=vp(uv).z-hit.z;
  if(dz>0.&&dz<t-prior+.25){
   float lo=prior,hi=t;
   for(int j=0;j<3;j++){
    vec3 q=p+ray*((hi+lo)*.5);
    uv=q.xy*focal/(-q.z)*.5+.5;
    if(vp(uv).z>q.z)hi=(hi+lo)*.5;else lo=(hi+lo)*.5;
   }
   vec2 blur=vec2(0.,.0025+.003*(1.-pool));
   reflection=texture2D(pic,uv).rgb*.5+.25*(texture2D(pic,uv-blur).rgb+texture2D(pic,uv+blur).rgb);
   break;
  }
  prior=t;
 }
 float f=.12+.32*pool;
 vec3 stone=rgb*(.72-.28*pool);
 return mix(rgb,mix(stone,reflection,f)+ring*.055*pool,moisture);
}
`
