import * as T from 'three'
import {PI,cos,sin,clamp,lit,labels,solid,glow} from './geometry'

export function sky(scene:T.Scene,camera:T.PerspectiveCamera){
 const haze=new T.Fog(0xffedd8,46,208)
 scene.fog=haze
 const ambient=new T.HemisphereLight(0xfffaff,0xffd5c1,1.82)
 const sun=new T.DirectionalLight(0xffedc9,2.24)
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:3,far:205})
 sun.shadow.normalBias=.036;sun.shadow.bias=-.00018
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(ambient,sun,sun.target)
 const uniforms={horizon:{value:new T.Color()},top:{value:new T.Color()},day:{value:1},cloud:{value:new T.Color()},time:{value:0}}
 const dome=new T.Mesh(new T.SphereGeometry(440,32,18),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms,vertexShader:`
 varying vec3 point;
 void main(){
  point=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 uniform vec3 horizon,top,cloud;
 uniform float day,time;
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
  vec3 sky=mix(horizon,top,pow(smoothstep(-.018,.68,h),.38));
  if(h>.02){
   vec2 uv=d.xz/(h+.09)*2.15+vec2(time*.006,0.);
   float v=.55*noise(uv)+.25*noise(uv*2.2)+.13*noise(uv*4.4)+.07*noise(uv*9.);
   float edge=smoothstep(.54,.72,v)*smoothstep(.02,.28,h);
   sky=mix(sky,cloud*(.88+.12*smoothstep(.59,.72,v)),edge*.92);
   sky+=vec3(1.,.95,.76)*step(.9988,hash(floor(350.*d.xz/(h+.13))))*(1.-day)*smoothstep(.1,.6,h);
  }
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
 }`}))
 dome.renderOrder=-100;scene.add(dome)
 const color=new T.Color()
 const rim=new T.PointLight(0xffba75,0,11,1.55);scene.add(rim)
 return (hour:number,elapsed:number)=>{
  const sunHeight=sin((hour-6)*PI/12),day=clamp((sunHeight+.16)*3.6,0,1)
  const dusk=clamp(1-Math.abs(sunHeight)*3.6,0,1)
  const mix=(target:T.Color,night:number,noon:number,evening:number)=>target.set(night).lerp(color.set(noon),day).lerp(color.set(evening),dusk*.89)
  mix(haze.color,0x2a375a,0xfff1d8,0xf6aa76)
  mix(uniforms.top.value,0x07132f,0x4cafe2,0x836ca4)
  mix(uniforms.cloud.value,0x35466a,0xfffdf0,0xffbb83)
  uniforms.horizon.value.copy(haze.color)
  uniforms.day.value=day;uniforms.time.value=elapsed;dome.position.copy(camera.position)
  const x=Math.round(camera.position.x/2)*2,z=Math.round(camera.position.z/2)*2
  sun.target.position.set(x,0,z)
  sun.position.set(x+72,64+sunHeight*44,z-43)
  sun.intensity=.26+day*2.12
  ambient.intensity=1.18+.67*day
  mix(ambient.color,0x849dde,0xfffbf9,0xffe5df)
  mix(ambient.groundColor,0x534d73,0xffd5b5,0xffaf7c)
  mix(sun.color,0x899ce2,0xffefd4,0xffbe87)
  rim.position.copy(camera.position);rim.position.y=3.8;rim.intensity=(1-day)*21
  glow.opacity=(1-day)*.34+dusk*.085
  glow.visible=glow.opacity>.002
  labels.emissive.set(0xffcf86);labels.emissiveMap=labels.map;labels.emissiveIntensity=.13+(1-day)*.67
  solid.emissive.set(0x170e06);solid.emissiveIntensity=.2
  lit.color.setScalar(1+(.6*(1-day)))
 }
}
