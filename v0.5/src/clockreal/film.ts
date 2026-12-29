import * as T from 'three'
import {kaiyuan} from './kaiyuanArea'

// Horizon angles in view space. Two opposite rays per slice share the
// reconstructed normal. Accept the highest occluder in each half-slice
// only once, so a wall does not keep darkening as it fills more samples.
const horizons=`
uniform vec3 realLook;
uniform vec3 gradeState;
float qzPaving=0.;
`
const grade=`
float qzHorizon(vec3 p,vec3 n,vec2 axis,float pixels,float radius,float jitter){
 float horizon=0.;
 for(int k=0;k<3;k++){
  float t=(float(k)+.56+.39*jitter)/3.;
  vec2 uv=st+axis*(1.22+pixels*t*t)/res;
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
  vec3 d=vp(uv)-p;
  float len=max(.001,length(d));
  float weight=1.-smoothstep(.22*radius,1.18*radius,len);
  // Bias the tangent plane near grazing angles and ignore depth cliffs.
  float sine=max(0.,dot(n,d)/len-.085-.004/len);
  horizon=max(horizon,sine*weight);
 }
 return horizon;
}
float qzContact(vec3 p){
 if(p.z< -67.||p.z>-.14)return 1.;
 vec3 v=cross(delta(p,vec2(1./res.x,0.)),delta(p,vec2(0.,1./res.y)));
 vec3 n=v*inversesqrt(max(dot(v,v),1.e-17));
 float radius=clamp(-p.z*.058,.31,1.53);
 float pixels=clamp(res.y*.5*focal.y*radius/(-p.z),3.,54.);
 float j=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 bool reduced=gradeState.y>.53||p.z< -21.;
 float angle=(reduced?1.570796:1.047198)*j;
 vec2 dir=vec2(cos(angle),sin(angle));
 mat2 turn=reduced?mat2(0.,1.,-1.,0.):mat2(.5,.8660254,-.8660254,.5);
 float blocked=0.;
 for(int i=0;i<3;i++){
  if(i==2&&reduced)break;
  float a=qzHorizon(p,n,dir,pixels,radius,j);
  float b=qzHorizon(p,n,-dir,pixels,radius,1.-j);
  blocked+=a*(.69+.31*a)+b*(.69+.31*b);
  dir=turn*dir;
 }
 return 1.-min(.49,blocked*(reduced?.329:.219))*(1.-smoothstep(35.,67.,-p.z));
}
vec3 qzGlow(float night){
 if(night<.025||gradeState.y>.91)return vec3(0.);
 vec3 halo=vec3(0.);
 vec2 dir=vec2(.8944,.4472);
 for(int i=0;i<12;i++){
  float r=(float(i)+.4)/12.;
  vec3 s=texture2D(pic,st+dir*(1.3+11.*r*r)/res).rgb;
  halo+=clamp(s-.89,vec3(0.),vec3(2.6))*(1.-.71*r);
  dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 return halo*(.024*night*(1.-smoothstep(.63,.91,gradeState.y)));
}
vec3 qzFilm(vec3 p,vec3 rgb){
 float night=1.-realLook.y;
 float shade=qzContact(p);
 vec3 src=wet(p,rgb);
 // Cool indirect light remains in tree shade. Keep window and lamp
 // highlights in linear HDR until the final shoulder.
 float luma=dot(src,vec3(.2126,.7152,.0722));
 float shadeMix=(1.-smoothstep(.045,.42,luma))*realLook.y*(1.-realLook.z);
 src*=mix(vec3(1.),vec3(.946,.986,1.057),shadeMix);
 src*=mix(shade,1.,smoothstep(.55,1.2,luma)*.75);
 src=(src+qzGlow(min(1.,night+.39*gradeState.z)))*gradeState.x;
 src=max(src,vec3(0.));
 vec3 bright=max(src-.49,vec3(0.));
 src=min(src,vec3(.49))+.537*bright/(.537+bright);
 src=pow(src,vec3(1.055,1.048,1.043));
 src=mix(vec3(dot(src,vec3(.213,.715,.072))),src,.972-.055*realLook.z);
 vec2 v=st-.5;
 return src*(1.-.188*dot(v,v))+vec3(.0024,.0032,.0047);
}
`

export function film(pass:T.ShaderMaterial){
 const mode=new T.Vector3(),settings=new T.Vector3(1,0,0)
 const crisp={value:0}
 if(kaiyuan)pass.uniforms.kySharp=crisp
 pass.uniforms.realLook={value:mode}
 pass.uniforms.gradeState={value:settings}
 // The opaque road material marks rain-exposed pavement in the unused
 // alpha channel of the real-look pass. This also works on sloped roads.
 pass.fragmentShader=(kaiyuan?'uniform float kySharp;\n':'')+horizons+pass.fragmentShader
  .replace('if(abs(world.y)>.038)return rgb;',`
   if(realLook.x>.5){
    if(qzPaving<.5&&abs(world.y)>.038)return rgb;
   }else if(abs(world.y)>.038)return rgb;`)
  .replace('float moisture=amount*openSky',`
   if(realLook.x>.5&&qzPaving>.5){
    if(any(greaterThan(abs(xz+vec2(325.,40.)),vec2(511.))))openSky=1.;
    openSky*=mix(.24,.91,clamp((qzPaving-.51)*4.,0.,1.));
   }
   float moisture=amount*openSky`)
  .replace('void main(){',grade+'\nvoid main(){')
  .replace('rgb=wet(p,rgb)*contact(p);',`
   if(realLook.x>.5){
    qzPaving=sampleColor.a>=.505&&sampleColor.a<=.765?sampleColor.a:0.;
    ${kaiyuan?`
    if(kySharp>.001){
     vec2 d=vec2(1.)/res;
     vec3 low=(texture2D(pic,st+vec2(d.x,0.)).rgb+texture2D(pic,st-vec2(d.x,0.)).rgb+
       texture2D(pic,st+vec2(0.,d.y)).rgb+texture2D(pic,st-vec2(0.,d.y)).rgb)*.25;
     rgb+=clamp((rgb-low)*.42,vec3(-.027),vec3(.047))*kySharp;
    }`:''}
    rgb=qzFilm(p,rgb);
   }else{
    rgb=wet(p,rgb)*contact(p);`)
  .replace('gl_FragColor=vec4(rgb,1.);','}\n   gl_FragColor=vec4(rgb,1.);')
 pass.needsUpdate=true
 let last=-1,reduced=false
 return (active:boolean,day:number,rain:number,dusk:number,time:number,pressure:number,sample=0)=>{
  crisp.value=sample*day*(1-rain)*(1-pressure*.8)
  const target=.965+.248*(1-day)+.085*rain-.056*dusk
  const dt=time-last
  const exposure=last<0||dt<0||dt>1||!mode.x?target:T.MathUtils.damp(settings.x,target,target>settings.x?2.4:3.8,dt)
  last=time
  if(pressure>.65)reduced=true
  if(pressure<.37)reduced=false
  mode.set(active?1:0,day,rain)
  settings.set(exposure,reduced?Math.max(.56,pressure):Math.min(.5,pressure),dusk)
 }
}
