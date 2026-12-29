import * as T from 'three'
import {relief,terrainY} from './terrain/height'
import {PI,cos,sin,clamp,lit,labels,solid,glow} from './geometry'
import {shopGlass} from './storefront'
import {windows} from './junction/materials'

export function sky(scene:T.Scene,camera:T.PerspectiveCamera,localLight?:(x:number,z:number)=>number){
 const haze=new T.Fog(0xe0e2df,44,231)
 scene.fog=haze
 const ambient=new T.HemisphereLight(0xfffaff,0xffd5c1,1.82)
 const sun=new T.DirectionalLight(0xffedc9,2.24)
 sun.castShadow=true
 sun.shadow.mapSize.set(3072,3072)
 Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,near:3,far:205})
 sun.shadow.normalBias=.036;sun.shadow.bias=-.00018
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(ambient,sun,sun.target)
 const uniforms={horizon:{value:new T.Color()},top:{value:new T.Color()},day:{value:1},wet:{value:0},cloud:{value:new T.Color()},time:{value:0},ridge:{value:0},height:{value:0}}
 const dome=new T.Mesh(new T.SphereGeometry(440,32,18),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms,vertexShader:`
 varying vec3 point;
 void main(){
  point=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 uniform vec3 horizon,top,cloud;
 uniform float day,time,wet,ridge,height;
 varying vec3 point;
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
  vec3 d=normalize(point);
  float h=max(d.y,0.);
  vec3 sky=mix(horizon,top,pow(smoothstep(.0,.62,h),.38));
  if(h>.02){
   vec2 uv=d.xz/(h+.09)*1.81+vec2(time*.006,0.);
   uv+=.175*vec2(noise(uv*3.),noise(uv*3.5+2.));
   float v=.42*noise(uv)+.24*noise(uv*2.2)+.15*noise(uv*4.4)+.09*noise(uv*9.)+.06*noise(uv*17.)+.04*noise(uv*35.);
   float edge=smoothstep(.54,.675,v)*smoothstep(.02,.28,h);
   sky=mix(sky,cloud*(.775+.225*smoothstep(.59,.72,v)),edge*.88);
   sky+=vec3(1.,.95,.76)*step(.9988,hash(floor(350.*d.xz/(h+.13))))*(1.-day)*(1.-wet)*smoothstep(.1,.6,h);
  }
  if(ridge>0.&&d.y<.34){
   // Three overlapping Qingyuan ridges. Their foot stays on the horizon at any
   // camera heading, including a reflected view from the entrance pool.
   vec2 q=normalize(d.xz+vec2(.0001));
   float north=smoothstep(-.27,1.,dot(q,vec2(.49,-.872)));
   float tree=noise(q*346.+h*410.)*.003;
   for(int layer=0;layer<3;layer++){
    float j=float(layer);
    vec2 p=q+vec2(j*37.46,-j*4.09);
    float crest=.53*noise(p*3.2)+.245*noise(p*9.)+.15*noise(p*21.)+.068*noise(p*64.);
    float topH=(.18+.82*north)*(.048+.14*crest)*(.98-.148*j)+tree-height/(3160.-j*896.);
    float density=mix(.32,.66,j*.5)*ridge*(1.-wet*.61);
    float edge=smoothstep(topH-.0025,topH,h);
    float wood=noise(vec2(q.x*.6+q.y*.4,h)*148.)*.08+noise(vec2(q.x+.1*q.y,h)*50.)*.12;
    vec3 distant=mix(vec3(.053,.134,.191),vec3(.038,.158,.14),j*.5)*(.21+.79*day);
    vec3 hills=mix(horizon,distant,density*(.64+.36*smoothstep(-.01,.054,h))*(.94+wood));
    sky=mix(sky,hills,(1.-edge)*smoothstep(0.,.054,d.y));
   }
  }
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
 }`}))
 dome.renderOrder=-100;scene.add(dome)
 const color=new T.Color()
 const rim=new T.PointLight(0xffba75,0,11,1.55);scene.add(rim)
 let lastRadius=35
 return (hour:number,elapsed:number,rain=0,wide=false,focus?:T.Vector3)=>{
  const sunHeight=sin((hour-6)*PI/12),day=clamp((sunHeight+.16)*3.6,0,1)
  const dusk=clamp(1-Math.abs(sunHeight)*3.6,0,1)
  const mix=(target:T.Color,night:number,noon:number,evening:number)=>target.set(night).lerp(color.set(noon),day).lerp(color.set(evening),dusk*.89)
  mix(haze.color,0x2a375a,0xe1e8ed,0xf6aa76)
  mix(uniforms.top.value,0x07132f,0x538aba,0x836ca4)
  mix(uniforms.cloud.value,0x35466a,0xfffefa,0xffbb83)
  const clear=!wide&&localLight?localLight(camera.position.x,camera.position.z)*day*(1-dusk)*(1-rain):0
  if(clear)uniforms.top.value.lerp(color.set(0x397fc4),clear*.86)
  haze.near=44-rain*25;haze.far=231-rain*97
  haze.near+=clear*28
  if(wide){
   const dist=focus?camera.position.distanceTo(focus):0
   haze.near=(focus?Math.max(148,dist*.77):75)*(1-rain*.54)
   haze.far=(relief?(focus?Math.max(4350,dist+2750):2950):focus?Math.max(1080,dist+635):770)*(1-rain*.44)
   mix(haze.color,0x2a375a,0xc5dfe7,0xf6aa76)
   mix(uniforms.top.value,0x07132f,0x247abe,0x836ca4)
  }
  dome.scale.setScalar(wide?4.54:1)
  uniforms.ridge.value=!relief&&wide?clamp(1-Math.abs(camera.position.x)/6000,.19,1):0
  uniforms.height.value=camera.position.y-terrainY(camera.position.x,camera.position.z)
  haze.color.lerp(color.set(0x9baeb7).multiplyScalar(.085+day*.93),rain*.86)
  uniforms.top.value.lerp(color.set(0x8096a3).multiplyScalar(.06+day*.94),rain*.92)
  uniforms.cloud.value.lerp(haze.color,rain*.72)
  uniforms.horizon.value.copy(haze.color)
  uniforms.wet.value=rain;uniforms.day.value=day;uniforms.time.value=elapsed;dome.position.copy(camera.position)
  const x=Math.round((focus||camera.position).x/2)*2,z=Math.round((focus||camera.position).z/2)*2
  const radius=focus?162:wide?86:35
  sun.userData.skyRadius=radius
  if(radius!==lastRadius){
   Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:3,far:wide?660:205})
   sun.shadow.camera.updateProjectionMatrix()
   sun.shadow.normalBias=wide?.085:.036
   sun.shadow.bias=wide?-.000116:-.00018
   lastRadius=radius
  }
  const base=terrainY(x,z)
  sun.target.position.set(x,base,z)
  sun.position.set(x+60,base+46+sunHeight*42,z+25)
  if(wide)sun.position.set(x-201,base+128+sunHeight*93,z+52)
  sun.intensity=(.26+day*2.8)*(1-.82*rain)+.28*clear
  ambient.intensity=.98+.56*day+.27*rain*day+.38*clear
  if(wide){ambient.intensity+=.24*day;sun.intensity+=.22*day}
  mix(ambient.color,0x849dde,0xd8e7ff,0xffe5df)
  mix(ambient.groundColor,0x534d73,0xe6ded1,0xffaf7c)
  mix(sun.color,0x899ce2,0xffefd5,0xffbe87)
  rim.position.set(0,0,-4).applyMatrix4(camera.matrixWorld);rim.position.y=base+3.7;rim.intensity=(1-day)*24
  glow.opacity=(1-day)*.39+dusk*.085+rain*.04
  glow.visible=glow.opacity>.002
  labels.emissive.set(0xffcf86);labels.emissiveMap=labels.map;labels.emissiveIntensity=.13+(1-day)*.67
  shopGlass.emissiveIntensity=.18+(1-day)*.53
  windows.emissiveIntensity=.105+(1-day)*.56
  solid.emissive.set(0x170e06);solid.emissiveIntensity=.2
  lit.color.setScalar(1+(.6*(1-day)))
 }
}
