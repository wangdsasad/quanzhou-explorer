import * as T from 'three'
import type {FX} from './festivalTypes'
import {Burn} from './festivalBurn'

// A single point stream and a strip stream are shared by every live toy.
// Shape, apparent width and the hot core are evaluated per fragment.
const blend={
 transparent:true,depthWrite:false,blending:T.CustomBlending,
 blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,
 blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
} as const
const sparkShader=new T.ShaderMaterial({
 ...blend,uniforms:{focal:{value:1}},
 vertexShader:`
 attribute vec3 ink;
 attribute vec3 info;
 uniform float focal;
 varying vec3 hue;
 varying float power,mode;
 void main(){
   vec4 v=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*v;
   float s=info.x*focal/max(.05,-v.z);
   gl_PointSize=clamp(s,2.6,384.);
   hue=ink; power=info.y*clamp(s*.6,.35,1.); mode=info.z;
 }`,
 fragmentShader:`
 varying vec3 hue;
 varying float power,mode;
 void main(){
   vec2 uv=2.*gl_PointCoord-1.;
   vec2 p=abs(uv);
   float r=length(p);
   vec3 col=hue;
   float a;
   if(mode>4.5){
     if(r>1.)discard;
     float center=exp(-13.*r*r);
     col=hue+vec3(.44,.19,.046)*center*power;
     a=(center+.32*exp(-3.*r))*(1.-smoothstep(.72,1.,r));
   }else if(mode>2.5&&mode<3.5){
     if(r>1.)discard;
     float edge=1.-smoothstep(.02,.115,abs(r-.91));
     float gloss=1.-smoothstep(.00,.15,length((uv+vec2(.38,.58))*vec2(.68,1.3)));
     col=.42*hue+(.5+.48*cos(vec3(.3,2.45,4.57)+uv.y*6.+uv.x*2.))+.85*gloss;
     a=(.046+.22*pow(r,3.)+.69*edge+gloss)*(1.-smoothstep(.95,1.,r));
   }else{
     if(r>1.)discard;
     float core=1.-smoothstep(.045,.33,r);
     float star=mode>.5?.17*exp(-32.*min(p.x,p.y))*(1.-r):0.;
     a=(core+.51*exp(-3.65*r)+star*.93)*(1.-smoothstep(.78,1.,r));
     col=hue*(1.+core*1.18)+vec3(1.,.84,.6)*(.44*core*core+star*.38);
   }
   gl_FragColor=vec4(max(vec3(0.),col),clamp(a*power,0.,1.));
   #include <colorspace_fragment>
 }`
})
const lineShader=new T.ShaderMaterial({
 ...blend,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`
 attribute vec3 startPt,endPt,ink;
 attribute vec2 info;
 varying vec3 hue;
 varying float power,dist;
 void main(){
   vec4 a=modelViewMatrix*vec4(startPt,1.),b=modelViewMatrix*vec4(endPt,1.);
   vec2 dir=b.xy*abs(a.z)-a.xy*abs(b.z);
   vec2 side=vec2(-dir.y,dir.x)/max(length(dir),.00001);
   vec4 pos=mix(a,b,position.x+.5);
   pos.xy+=side*position.y*info.x*1.55;
   gl_Position=projectionMatrix*pos;
   if(max(a.z,b.z)>-.055) gl_Position=vec4(2.,2.,2.,1.);
   power=info.y; hue=ink;dist=position.y*2.;
 }`,
 fragmentShader:`
 varying vec3 hue;
 varying float power,dist;
 void main(){
   float d=abs(dist);
   float hot=1.-smoothstep(.075,.44,d);
   gl_FragColor=vec4(hue*(1.+hot*.31)+vec3(.23,.07,.015)*hot,power*(.71*hot+.48*exp(-3.5*d))*(1.-d*d));
   #include <colorspace_fragment>
 }`
})
// Smoke is alpha blended independently of the additive sparks. The plumes
// expand and cool, with a different rolling noise field for each emission.
function smokeLayer(scene:T.Scene){
 const b=new T.InterleavedBuffer(new Float32Array(1024*9),9).setUsage(T.DynamicDrawUsage)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.InterleavedBufferAttribute(b,3,0))
 g.setAttribute('puff',new T.InterleavedBufferAttribute(b,3,3))
 g.setAttribute('tint',new T.InterleavedBufferAttribute(b,3,6))
 const mat=new T.ShaderMaterial({
  uniforms:{focal:{value:1}},transparent:true,depthWrite:false,
  vertexShader:`
   uniform float focal;
   attribute vec3 puff;
   attribute vec3 tint;
   varying vec4 cloud;
   varying vec2 shift;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    float u=puff.y;
    gl_PointSize=clamp(puff.x*(.23+1.32*sqrt(u))*focal/max(.2,-p.z),2.,410.);
    bool pearl=tint.r>=0.;
    vec3 glow=pearl?mix(tint,vec3(1.),.16):vec3(1.,.42+.52*tint.g,.15+.74*tint.b);
    vec3 cool=pearl?vec3(.25,.27,.31):vec3(.22,.244,.28);
    cloud=vec4(mix(cool,glow,exp(-(pearl?6.:4.7)*u)),(pearl?.32:.21)*(1.-u)*(1.-u)*smoothstep(.45,1.7,-p.z));
    shift=vec2(puff.z+u*.64,u*1.47);
   }`,
  fragmentShader:`
   varying vec4 cloud;
   varying vec2 shift;
   float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
   }
   float noise(vec2 p){
    vec2 t=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(t),hash(t+vec2(1,0)),f.x),
               mix(hash(t+vec2(0,1)),hash(t+vec2(1,1)),f.x),f.y);
   }
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float r=dot(p,p);
    if(r>1.)discard;
    float n=.55*noise(2.3*p+shift)+.3*noise(5.7*p-shift)+.15*noise(14.*p+shift);
    gl_FragColor=vec4(cloud.rgb,cloud.a*smoothstep(.1,.83,n)*(1.-smoothstep(.03,.94,r)));
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Points(g,mat)
 mesh.name='烟花 · 余烟';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=8;scene.add(mesh)
 let n=0
 return {
  add(s:Particle,u:number){
   if(n===b.count)return
   const i=n++*9,a=b.array
   a[i]=s.x;a[i+1]=s.y;a[i+2]=s.z;a[i+3]=s.size;a[i+4]=u;a[i+5]=s.seed*80
   a[i+6]=s.style===Burn.PearlSmoke?(s.color>>16&255)/255:-1
   a[i+7]=(s.color>>8&255)/255;a[i+8]=(s.color&255)/255
  },
  flush(focal:number){
   mesh.visible=n>0;g.setDrawRange(0,n);mat.uniforms.focal.value=focal
   if(n){b.clearUpdateRanges();b.addUpdateRange(0,n*9);b.needsUpdate=true}
   const num=n;n=0;return num
  }
 }
}
const particle=()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,gravity:0,drag:0,age:0,life:0,color:0,size:0,trail:0,style:0,floor:0,seed:0})
type Particle=ReturnType<typeof particle>
const rgb=new T.Color()
export function festivalFX(scene:T.Scene,canvas:HTMLCanvasElement,camera:T.PerspectiveCamera,sound:FX['sound'],preview=false,
 blocked?:(x:number,y:number,z:number)=>boolean){
 const maxDots=preview?12000:30000,maxLines=preview?6500:17000
 const mist=smokeLayer(scene)
 const points=new T.BufferGeometry(),ribbons=new T.InstancedBufferGeometry()
 const dots=new T.InterleavedBuffer(new Float32Array(maxDots*9),9).setUsage(T.DynamicDrawUsage)
 const lines=new T.InstancedInterleavedBuffer(new Float32Array(maxLines*11),11).setUsage(T.DynamicDrawUsage)
 for(const [name,offset] of [['position',0],['ink',3],['info',6]] as const)
  points.setAttribute(name,new T.InterleavedBufferAttribute(dots,3,offset))
 ribbons.setIndex([0,1,2,2,1,3])
 ribbons.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,-.5,.5,0,.5,.5,0],3))
 for(const [name,offset] of [['startPt',0],['endPt',3],['ink',6],['info',9]] as const)
  ribbons.setAttribute(name,new T.InterleavedBufferAttribute(lines,offset===9?2:3,offset))
 const stars=new T.Points(points,sparkShader.clone()),strokes=new T.Mesh(ribbons,lineShader)
 for(const item of [stars,strokes]){
  item.name='烟花 · 星火与光带';item.frustumCulled=false;item.visible=false;item.renderOrder=9;scene.add(item)
 }
 let nd=0,nl=0,count=0,ground=0,smoke=0,flux=0,best=0,hiss=0,crackle=0,pearls=0
 const hotSpot=new T.Vector3(),lightColor=new T.Color()
 const live=Array.from({length:preview?5000:14600},particle)
 const matrix=new T.Matrix4(),p=new T.Vector3(),q=new T.Vector3(),orientation=new T.Quaternion()
 function dot(x:number,y:number,z:number,c:number,s:number,alpha:number,style:number){
  if(nd>=maxDots||alpha<=.002||s<=0)return
  const k=9*nd++,arr=dots.array
  arr[k]=x;arr[k+1]=y;arr[k+2]=z
  rgb.setHex(c).toArray(arr,k+3)
  arr[k+6]=s;arr[k+7]=alpha;arr[k+8]=style
 }
 function stroke(x:number,y:number,z:number,X:number,Y:number,Z:number,c:number,w:number,alpha:number){
  if(nl>=maxLines||alpha<=.002||w<=0)return
  const k=11*nl++,arr=lines.array
  arr[k]=x;arr[k+1]=y;arr[k+2]=z
  arr[k+3]=X;arr[k+4]=Y;arr[k+5]=Z
  rgb.setHex(c).toArray(arr,k+6)
  arr[k+9]=w;arr[k+10]=alpha
 }
 const fx:FX={
  sound,
  nozzle(x,y,z,power,color){
   p.set(x,y,z).applyMatrix4(matrix)
   const weight=power/(1+camera.position.distanceToSquared(p)*.028)
   flux+=weight
   if(weight<=best)return
   best=weight;hotSpot.copy(p);lightColor.setHex(color)
  },
  dot(x,y,z,c,s,a=1,style=0){
   p.set(x,y,z).applyMatrix4(matrix);dot(p.x,p.y,p.z,c,s,a,style)
  },
  line(x,y,z,X,Y,Z,c,w,a=1){
   p.set(x,y,z).applyMatrix4(matrix);q.set(X,Y,Z).applyMatrix4(matrix)
   stroke(p.x,p.y,p.z,q.x,q.y,q.z,c,w,a)
  },
  spark(x,y,z,vx,vy,vz,color,size,life,gravity=9.8,drag=.9,trail=0,style=0,lag=0){
   if(count===live.length||life<=0)return
   p.set(x,y,z).applyMatrix4(matrix);q.set(vx,vy,vz).applyQuaternion(orientation)
   const s=live[count++]
   s.x=p.x;s.y=p.y;s.z=p.z;s.vx=q.x;s.vy=q.y;s.vz=q.z
   s.gravity=gravity;s.drag=drag;s.color=color;s.size=size;s.age=lag;s.life=life;s.style=style;s.trail=trail;s.floor=ground
   s.seed=Math.random()
   if(lag>0){
    if(isPearl(s))shed(s,lag)
    advance(s,lag)
   }
  }
 }
 function use(model:T.Object3D,floor:number){
  model.updateWorldMatrix(true,false)
  matrix.copy(model.matrixWorld);model.getWorldQuaternion(orientation);ground=floor
  return fx
 }
 function advance(s:Particle,dt:number){
  const d=Math.exp(-s.drag*dt),travel=s.drag>.0001?(1-d)/s.drag:dt
  s.x+=s.vx*travel;s.z+=s.vz*travel
  s.y+=s.vy*travel-s.gravity*(s.drag>.0001?(dt-travel)/s.drag:dt*dt*.5)
  s.vx*=d;s.vz*=d;s.vy=s.vy*d-s.gravity*travel
  if(s.style===Burn.Smoke||s.style===Burn.PearlSmoke){
   s.x+=dt*(.36+.16*Math.sin(3*s.age+s.seed*24));s.z+=dt*.07
  }
  if(s.y<s.floor&&s.vy<0){
   s.y=s.floor+.01;s.vy*=-.21;s.vx*=.59;s.vz*=.59;s.age=Math.max(s.age,s.life-.16)
  }
 }
 // Sample the outgoing pearl in world coordinates, even when the avatar has
 // turned, walked away, or stowed the tube since the last simulation step.
 function isPearl(s:Particle){return s.style===Burn.Pearl||s.style===Burn.PearlBreak}
 function shed(s:Particle,dt:number){
  const start=s.age-dt,rate=96
  for(let i=Math.floor(start*rate)+1;i<=s.age*rate&&count<live.length;i++){
   const at=i/rate-start,d=Math.exp(-s.drag*at),l=(1-d)/s.drag
   const b=live[count++]
   b.x=s.x+l*s.vx;b.z=s.z+l*s.vz;b.y=s.y+l*s.vy-s.gravity*(at-l)/s.drag
   const haze=i%9===0,drift=haze?.033:.115
   b.vx=s.vx*d*drift+Math.random()-.5;b.vy=(s.vy*d-s.gravity*l)*drift+Math.random()-.5
   b.vz=s.vz*d*drift+Math.random()-.5
   b.seed=Math.random();b.age=dt-at;b.floor=s.floor
   if(haze){
    b.life=1.09+.74*b.seed;b.gravity=-1.26;b.drag=1.45
    b.color=s.color;b.size=1.36+.83*b.seed;b.style=Burn.PearlSmoke;b.trail=0
   }else{
    b.life=.17+.39*b.seed;b.gravity=8.7;b.drag=1.54
    b.color=b.seed<.22?0xffbd6c:0xfff9ed;b.size=.071+.104*b.seed;b.style=Burn.Silver;b.trail=1.63
   }
   advance(b,b.age)
  }
 }
 // Rewind the same drag curve to render a short, tapering luminous track.
 // Each segment follows the moving star, never the current wrist position.
 function comet(s:Particle,width:number,a:number){
  const span=Math.min(.12+.075*s.seed,s.age)
  let x=s.x,y=s.y,z=s.z
  for(let k=1;k<=5;k++){
   const t=k*.2*span,l=Math.expm1(s.drag*t)/s.drag,fall=s.gravity*(l-t)/s.drag
   const X=s.x-l*s.vx,Y=s.y-l*s.vy-fall,Z=s.z-l*s.vz
   const f=1-(k-1)*.2
   stroke(x,y,z,X,Y,Z,0xfff5e8,.019+width*.132*f,a*f*1.45)
   stroke(x,y,z,X,Y,Z,s.color,width*.77*f,a*f*.31)
   x=X;y=Y;z=Z
  }
  dot(s.x,s.y,s.z,0xfffbf2,width*.54,1.32*a,0)
  const glow=s.color===0xfff9ea?.54*a:a
  dot(s.x,s.y,s.z,s.color,width*4.65,.62*glow,Burn.Pearl)
  dot(s.x,s.y,s.z,s.color,width*8.5,.14*glow,Burn.Pearl)
 }
 function spit(s:Particle,flower=false){
  if(crackle<=0&&!preview&&camera.position.distanceToSquared(s)<500){
   sound('crackle');crackle=.044+Math.random()*.08
  }
  for(let j=0,n=flower?46:7+Math.floor(7*s.seed);j<n&&count<live.length;j++){
   const b=live[count++],a=j*2.39996+s.seed*6.28,z=1-2*(j+.5)/n
   const v=flower?1.45+Math.random()*5:1.8+Math.random()*1.91,r=v*Math.sqrt(1-z*z)
   b.x=s.x;b.y=s.y;b.z=s.z
   b.vx=Math.cos(a)*r+s.vx*.18;b.vy=z*v+s.vy*.19;b.vz=Math.sin(a)*r+s.vz*.18
   b.age=.009;b.life=flower?.25+Math.random()*.52:.12+Math.random()*.16;b.gravity=8;b.drag=flower?2.67:3.3;b.seed=Math.random()
   b.trail=flower?1.85:2.6;b.color=flower?0xfff8ed:b.seed<.32?0xffefcc:s.color
   b.size=flower?.095+.155*b.seed:.072;b.style=flower?Burn.Silver:Burn.Hot;b.floor=s.floor
  }
  dot(s.x,s.y,s.z,0xffecc5,flower?.81:.24,.88,0)
 }
 function begin(dt:number){
  nd=nl=best=flux=0
  hiss-=dt;crackle-=dt
  for(let i=count-1;i>=0;i--){
   const s=live[i]
   const pearl=isPearl(s)
   if(pearl){
    const step=Math.min(dt,s.life-s.age)
    s.age=Math.min(s.life,s.age+dt)
    shed(s,step);advance(s,step)
    if(blocked?.(s.x,s.y,s.z)){live[i]=live[--count];live[count]=s;continue}
   }else s.age+=dt
   if(s.age>=s.life||s.y<s.floor-.05){
    if(s.style===Burn.Split)spit(s)
    if(s.style===Burn.PearlBreak)spit(s,true)
    live[i]=live[--count];live[count]=s;continue
   }
   if(!pearl)advance(s,dt)
  }
 }
 // Pin-sized starbursts flare on travelling grains of the wire sparkler.
 // Centre each flash on the world-space particle, independent of the wrist.
 function glitter(s:Particle,u:number){
  const flash=(u-.37-.25*s.seed)*2.65
  if(flash<=0||flash>=1)return
  const a=1-flash*flash,n=5+Math.floor(s.seed*4)
  const span=(.024+.046*s.seed)*Math.sqrt(flash)
  dot(s.x,s.y,s.z,0xffedbc,.081,a,1)
  for(let k=0;k<n;k++){
   const angle=k*(6.283/n)+s.seed*44
   const r=span*(.84+.31*Math.sin(4*k+s.seed*17))
   stroke(s.x,s.y,s.z,s.x+r*Math.cos(angle),s.y+r*Math.sin(angle),s.z+r*Math.sin(2*angle),
    0xffdf9f,.009,a)
  }
 }
 function end(){
  if(!preview&&flux>22&&hiss<=0){
   sound('sizzle');hiss=.177+Math.random()*.07
  }
  pearls=0
  for(let i=0;i<count;i++){
   const s=live[i],u=s.age/s.life
   if(s.style===Burn.Smoke||s.style===Burn.PearlSmoke){mist.add(s,u);continue}
   const hot=s.style>=Burn.Hot,pearl=isPearl(s)
   const a=(s.style===Burn.PearlBreak?1:1-u*u*u)*(.79+.21*Math.sin(s.seed*53+s.age*(47+51*s.seed)))
   const width=s.size*(1-u*.3)
   const c=hot&&!pearl&&s.style!==Burn.Silver&&u>.51+.28*s.seed?0xff5b09:s.color
   dot(s.x,s.y,s.z,c,width,a,s.style)
   if(s.style===Burn.Glitter)glitter(s,u)
   if(pearl){pearls++;comet(s,width,a)}
   else if(s.style===Burn.Bead)dot(s.x,s.y,s.z,c,width*3.7,.24*a,0)
   else if(hot&&s.seed<.31)dot(s.x,s.y,s.z,c,width*3,.21*a,0)
   if(s.trail){
    const d=Math.min(s.trail*.012,s.age)
    const w=hot?Math.max(.016,width*(s.style===Burn.Bead||pearl?.22:.38)):width*.28
    stroke(s.x,s.y,s.z,s.x-d*s.vx,s.y-d*s.vy-.5*s.gravity*d*d,s.z-d*s.vz,c,w,(hot?1.21:.66)*a)
   }
  }
  stars.material.uniforms.focal.value=canvas.height*.5*camera.projectionMatrix.elements[5]
  smoke=mist.flush(stars.material.uniforms.focal.value)
  points.setDrawRange(0,nd);ribbons.instanceCount=nl
  stars.visible=nd>0;strokes.visible=nl>0
  function commit(b:T.InterleavedBuffer,n:number){
   if(!n)return
   b.clearUpdateRanges();b.addUpdateRange(0,b.stride*n);b.needsUpdate=true
  }
  commit(dots,nd);commit(lines,nl)
 }
 function clear(){nd=nl=count=smoke=flux=pearls=0;mist.flush(1);stars.visible=strokes.visible=false}
 return {use,begin,end,clear,hotSpot,lightColor,get flux(){return flux},
  get active(){return count>0},get stats(){return {points:nd,lines:nl,alive:count,smoke,pearls}}}
}
