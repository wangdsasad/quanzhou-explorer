import * as T from 'three'
import {PI,sin,cos,random} from '../geometry'

// Each star and its wake share initial conditions. Only newly emitted rows
// cross to the GPU. The shader evaluates drag, gravity, cooling and scintillation.
const capacity=16384,stride=15
const gold=0xffbe4c,white=0xfff2be
export function makeSparks(scene:T.Scene,canvas:HTMLCanvasElement,cam:T.PerspectiveCamera){
 const data=new Float32Array(capacity*stride)
 const stream=new T.InterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry()
 for(const [key,n,offset] of [['position',3,0],['speed',3,3],['tint',3,6],['life',4,9],['force',2,13]] as const)
  geo.setAttribute(key,new T.InterleavedBufferAttribute(stream,n,offset))
 const uniforms={now:{value:0},pixels:{value:1}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:`
  attribute vec3 speed,tint;
  attribute vec4 life;
  attribute vec2 force;
  uniform float now,pixels;
  varying vec3 hue;
  varying float weight,flare;
  void main(){
   float t=now-life.x-life.w, age=t/life.y;
   if(t<0.||age>1.){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
   float travel=(1.-exp(-force.x*t))/force.x;
   vec3 p=position+speed*travel;
   p.y-=force.y*(t-travel)/force.x;
   vec4 view=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*view;
   float twinkle=.80+.2*sin(54.*t+speed.x*18.);
   float fade=(1.-smoothstep(.35,1.,age))*exp(-life.w*6.5);
   gl_PointSize=clamp(abs(life.z)*pixels/max(.1,-view.z)*(.42+.58*fade),1.4,285.);
   flare=life.z<0.?1.:0.;
   weight=fade*twinkle;
   hue=mix(tint,vec3(1.,.51,.10),.52*age);
  }`,
  fragmentShader:`
  varying vec3 hue;
  varying float weight,flare;
  void main(){
   vec2 p=abs(gl_PointCoord*2.-1.);
   float d=length(p);
   if(d>1.)discard;
   float core=1.-smoothstep(.066,.32,d);
   float glow=exp(-4.9*d)*(1.-d);
   float rays=flare*exp(-41.*min(p.x,p.y))*pow(1.-d,2.);
   float a=weight*(core*1.28+glow*.85+rays);
   vec3 rgb=hue*(1.12+core*.83)+vec3(.96,.76,.43)*(pow(core,5.)*.75+rays*.68);
   gl_FragColor=vec4(rgb,clamp(a,0.,1.));
  }`
 })
 const points=new T.Points(geo,mat)
 points.name='火星与焰尾';points.frustumCulled=false;points.visible=false;points.renderOrder=8
 scene.add(points)
 const rgb=new T.Color(),rng=random(84217)
 let cursor=0,count=0,dirty=0,until=0,clock=0
 function emit(p:T.Vector3,x:number,y:number,z:number,c:number,size:number,life:number,drag:number,g:number,trail=0,delay=0){
  rgb.setHex(c)
  const birth=clock+delay
  until=Math.max(until,birth+life+trail*.014)
  for(let j=0;j<=trail;j++){
   const i=cursor*stride
   data[i]=p.x;data[i+1]=p.y;data[i+2]=p.z
   data[i+3]=x;data[i+4]=y;data[i+5]=z
   data[i+6]=rgb.r;data[i+7]=rgb.g;data[i+8]=rgb.b
   data[i+9]=birth;data[i+10]=life;data[i+11]=j?Math.abs(size)*(.77-.42*j/trail):size
   data[i+12]=j*.014;data[i+13]=drag;data[i+14]=g
   cursor=(cursor+1)%capacity;dirty++;count=Math.min(count+1,capacity)
  }
 }
 function flush(){
  if(until<=clock){clear();return}
  if(dirty){
   const first=(cursor-dirty+capacity)%capacity
   if(dirty>=capacity)stream.addUpdateRange(0,data.length)
   else{
    const end=Math.min(first+dirty,capacity)
    stream.addUpdateRange(first*stride,(end-first)*stride)
    if(first+dirty>capacity)stream.addUpdateRange(0,cursor*stride)
   }
   stream.needsUpdate=true;dirty=0
  }
  uniforms.now.value=clock
  uniforms.pixels.value=canvas.height*.5*cam.projectionMatrix.elements[5]
  geo.setDrawRange(0,count);points.visible=true
 }
 function clear(){
  points.visible=false;count=cursor=dirty=until=0
  stream.clearUpdateRanges()
 }
 function flash(p:T.Vector3,size:number,c=white){
  emit(p,0,0,0,c,-size,.12,.5,0)
 }
 function flare(p:T.Vector3,strength=1){
  const a=rng()*2*PI,h=2*rng()-1,r=Math.sqrt(1-h*h),s=(1.5+rng()*3.5)*strength
  emit(p,s*r*cos(a),s*h+.45,s*r*sin(a),rng()>.63?white:gold,-(.05+.06*rng())*strength,
   .09+rng()*.29,2.25,8.6,4)
 }
 function trail(p:T.Vector3){
  emit(p,(rng()-.5)*.9,-1-rng(),(rng()-.5)*.9,rng()<.42?white:gold,.16+rng()*.25,.25+rng()*.52,1.86,4.6)
 }
 function burst(p:T.Vector3,kind:number,yaw:number){
  const r=rng()*PI
  // Outer willow, five broad petals of a coral tree flower, or a tilted
  // turquoise ring with a second, counter-tilted gold ring.
  const n=kind===0?158:172
  flash(p,8.5)
  for(let i=0;i<n;i++){
   const a=2*PI*i/n+r
   let side:number,up:number,depth:number,c:number,life:number
   if(kind===0){
    const y=1-2*(i+.5)/n,rad=Math.sqrt(1-y*y),q=i*2.39996+r
    const speed=7.4+3.1*rng()
    side=rad*cos(q)*speed;depth=rad*sin(q)*speed;up=y*speed+2.3
    c=i%5?gold:white;life=1.64+.73*rng()
   }else if(kind===1){
    const ray=4.3+6.6*Math.pow(.5+.5*cos(5*a-PI*.5),.5)
    const speed=ray*(.82+.21*rng())
    side=cos(a)*speed;up=sin(a)*speed+1.85;depth=(rng()-.5)*3.7
    c=i%3?0xff3149:0xff7781;life=1.55+.46*rng()
   }else{
    const q=a*2,back=i<n/2
    const speed=(back?10.7:8.1)*(.95+.06*rng())
    side=cos(q)*speed;up=(.59*sin(q)+(back?.36:-.42)*cos(q))*speed+1.7
    depth=.78*sin(q)*speed;c=back?0x32e5ff:0xffbc4f;life=1.55+.42*rng()
   }
   emit(p,1.38*(-cos(yaw)*side+sin(yaw)*depth),1.38*up,1.38*(sin(yaw)*side+cos(yaw)*depth),
    c,-(.61+rng()*.38),life,1.12,kind===0?6.7:4.4,kind===0?18:11,rng()*.068)
  }
  for(let i=0;i<58;i++){
   const a=rng()*2*PI,s=1+rng()*3
   emit(p,s*sin(a),1.45+(rng()-.5)*7,s*cos(a),kind===2?0x9aeaff:i%2?white:gold,
    -.51,.88+rng()*.68,1.32,4.22,6,.045+rng()*.22)
  }
 }
 return {setTime(t:number){clock=t},flush,clear,flash,flare,trail,burst,get active(){return until>clock}}
}
