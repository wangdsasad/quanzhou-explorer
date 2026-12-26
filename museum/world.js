import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {Batch,PI,TAU,rng,tint,cos,sin,mix,clamp} from './geometry.js'

const random=rng(4325)
const hash=(x,z)=>{
  let a=(Math.imul(x,1298983)+Math.imul(z,28657))|0
  a=Math.imul(a^(a>>>16),0x85ebca6b)
  a=Math.imul(a^(a>>>13),0xc2b2ae35)
  return ((a^(a>>>16))>>>0)/4294967296
}
function noise(x,z){
  const ix=Math.floor(x),iz=Math.floor(z)
  let u=x-ix,v=z-iz
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  return mix(mix(hash(ix,iz),hash(ix+1,iz),u),mix(hash(ix,iz+1),hash(ix+1,iz+1),u),v)
}
const glslNoise = [
  'float rand2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
  'float valueNoise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);',
  'return mix(mix(rand2(i),rand2(i+vec2(1.,0.)),u.x),mix(rand2(i+vec2(0.,1.)),rand2(i+1.),u.x),u.y);}',
  'float clouds(vec2 p){float f=0.;float a=.51;mat2 rt=mat2(1.63,1.17,-1.17,1.63);for(int i=0;i<6;i++){f+=valueNoise(p)*a;p=rt*p+28.76;a*=.5;}return f;}'
].join('\n')

export function atmosphere(scene,shadowSize=4096){
  scene.background=new T.Color(0xc2dadd)
  scene.fog=new T.FogExp2(0xc4dce5,.00191)
  const hemi=new T.HemisphereLight(0xc6e2ff,0xf4d5c7,1.85)
  scene.add(hemi)
  const sun=new T.DirectionalLight(0xffefd9,3.29)
  sun.target.position.set(0,0,41)
  sun.position.set(-148,183,190)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-164,right:164,top:153,bottom:-153,near:36,far:546})
  sun.shadow.mapSize.set(shadowSize,shadowSize)
  sun.shadow.bias=-.00013
  sun.shadow.normalBias=.092
  sun.shadow.radius=2
  scene.add(sun,sun.target)
  const sky=new T.Mesh(new T.SphereGeometry(1800,36,24),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    vertexShader:[
      'varying vec3 ray;',
      'void main(){ray=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);gl_Position=p.xyww;}'
    ].join('\n'),
    fragmentShader:[
      'varying vec3 ray;',glslNoise,
      'void main(){',
      'vec3 v=normalize(ray);float h=max(.0,v.y);',
      'float sun=clamp(dot(v,normalize(vec3(-.71,.36,-.66))),.0,1.);',
      'vec3 base=mix(vec3(.88,.94,.96), vec3(.116,.438,.728),1.-exp(-h*10.5));',
      'base=mix(base, vec3(.038,.213,.494),smoothstep(.12,.86,h));',
      'vec2 p=v.xz/(h+.115)*1.48; p.x*=.82;',
      'float n=clouds(p+vec2(3.42,104.7))*.89+clouds(p*2.95)*.11;',
      'float f=smoothstep(.458,.68,n)*smoothstep(.01,.115,h);',
      'base=mix(base,mix(vec3(.75,.83,.86),vec3(1.06,1.03,.97),smoothstep(.45,.78,n)),f*.89);',
      'base+=vec3(1.,.7,.48)*(.22*pow(sun,9.)+.36*pow(sun,74.)+1.3*pow(sun,820.));',
      'gl_FragColor=vec4(base,1.);',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  }))
  sky.name='泉州晴空'
  sky.frustumCulled=false
  sky.renderOrder=-200
  scene.add(sky)
  hills(scene)
}

function hills(scene){
  // Concentric ranges with a clear southern opening over West Lake.
  for(let j=0;j<3;j++){
    const n=560,rows=24,p=[],colors=[],indices=[]
    const low=['#e8ebdf','#d0e1e2','#afcdcf'][j], high=['#acccdc','#86afc0','#598991'][j]
    const shade=new T.Color(low),lit=new T.Color(high)
    for(let i=0;i<=n;i++){
      const a=TAU*i/n,dx=sin(a),dz=-cos(a)
      const r0=1490-j*372,offset=71*j
      const crest=noise(dx*4+offset+.23,dz*3.5+6.1)*.55+noise(dx*10+offset,dz*12)*.24+noise(dx*27,dz*24)*.12+noise(dx*74,dz*76)*.07+noise(dx*184,dz*177)*.035
      const elev=(.48+.52*Math.max(0,-dz))*(.57+crest*.9)
      const top=(158-35*j)*elev*(.97+.16*sin(4*a+.49*j)-.11*cos(7*a-j))
      for(let k=0;k<=rows;k++){
        const q=k/rows,r=r0-(rows-k)*12+61*noise(dx*7+offset,dz*8)
        const x=dx*r,z=dz*r
        const h= -25+(top+25)*Math.sin(q*PI*.53)+
          (noise(x*.012,z*.013)*22+noise(x*.033,z*.029)*10+random(-2,2))*Math.sin(q*PI)
        p.push(x,h,z)
        const f=clamp(.05+q*.91-noise(x*.017,z*.019)*.2+.2*noise(x*.04,z*.02),0,1)
        const c=shade.clone().lerp(lit,f).multiplyScalar((1-.1*j*noise(x*.006,z*.009))+random(-.034,.047))
        colors.push(c.r,c.g,c.b)
        if(i<n&&k<rows){
          const a=i*(rows+1)+k,b=a+rows+1
          indices.push(a,b,b+1,a,b+1,a+1)
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,
      vertexShader:[
        'varying vec3 pos; varying vec3 c;',
        'void main(){pos=position;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
      ].join('\n'),
      fragmentShader:[
        'varying vec3 pos; varying vec3 c;',glslNoise,
        'void main(){',
        'vec2 p=vec2(pos.x*.8+pos.z*.62,pos.y+pos.z*.29);',
        'float textureNoise=clouds(p*.033)-.5;',
        'float detail=valueNoise(p*.37)+.48*valueNoise(p*.73)-.72;',
        'float strength=smoothstep(10.,88.,pos.y);',
        'gl_FragColor=vec4(c*(1.+strength*(textureNoise*.48+detail*.126)),1.);',
        '#include <colorspace_fragment>',
        '}'
      ].join('\n')
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.name='清源山远景'
    scene.add(mesh)
  }
}
export function town(scene,mats){
  const g=new Batch(scene,mats,'远景街区',false,false)
  const r=rng(8365)
  const tones=[0xb5b9ad,0xc6a992,0xdac8bc,0xd5c4a2,0xd9d4be,0xe5d3bb]
  const roofs=[0x975044,0x986557,0x9b6152,0x606e70,0x998778,0xd6ccc0]
  const pick=a=>a[Math.floor(r(0,a.length))]
  g.floor(0,-1.9,0,3780,3780,0x86a089)
  g.floor(0,-.48,0,1570,1560,0x739061,'lawn')
  g.floor(0,-.37,419,700,318,0x558e93,'pond')
  for(let i=0;i<75;i++){
    const x=i*9.2-340,z=261+cos(i/8)*12+sin(i/4)*6
    g.annulus(x,-.31,z,.02,22,0x789357,'lawn',24,0,TAU,.82)
  }
  for(let gridX=-20;gridX<=20;gridX++)for(let gridZ=-21;gridZ<=19;gridZ++){
    const x=gridX*27+r(-6,6),z=gridZ*26+r(-5,5)
    if((Math.abs(x)<172&&z>-152&&z<245)||(Math.abs(x)<335&&z>246)||r()<.31)continue
    const w=r(10,24),d=r(10,21),h=Math.floor(r(2,5))*3.12+(r()<.03?9:0),a=r(-.23,.23)
    const wall=pick(tones)
    g.box(x,h/2-.35,z,w,h,d,wall,'plain',a)
    const roof=pick(roofs)
    if(r()<.53){
      const p=(u,v,y)=>[x+cos(a)*u+sin(a)*v,h+y-.35,z+cos(a)*v-sin(a)*u]
      for(const s of [-1,1]){
        const u=w/2+.6,b=d/2+.6
        g.quad(p(-u,s*b,0),p(u,s*b,0),p(.79*u,0,2.85),p(-.79*u,0,2.85),roof)
        g.quad(p(s*u,b,0),p(s*u,-b,0),p(s*u*.79,-.02,2.85),p(s*u*.79,.02,2.85),roof)
      }
    }else{
      g.box(x,h-.09,z,w+.72,.59,d+.67,roof,'plain',a)
      g.box(x,h+1,z,w*.46,2.04,d*.49,wall,'plain',a)
    }
    const side=z>10?-1:1
    for(let y=2.21;y<h-1.3;y+=3.17){
      const dist=side*(d/2+.046)
      g.face(x+sin(a)*dist,y,z+cos(a)*dist,w*.83,1.35,0x637177,'plain',a)
      if(z>-320&&Math.abs(x)<315)
        g.box(x+sin(a)*dist,y-.91,z+cos(a)*dist,w*.91,.21,.83,0xf7ded2,'plain',a)
      if(Math.abs(x)<250&&z>-280) {
        const t=x>0?-1:1
        g.face(x+cos(a)*t*(w/2+.04),y,z-sin(a)*t*(w/2+.04),d*.72,1.25,0x58666a,'plain',a+PI/2)
      }
    }
    if(w>15&&Math.abs(x)<280){
      for(const l of [-.31,-.15,0,.15,.31]){
        let u=w*l,v=side*(d/2+.07)
        g.face(x+u*cos(a)+v*sin(a),h/2,z+v*cos(a)-u*sin(a),1.38,h,wall,'plain',a)
      }
    }
  }
  g.flush()
}

export function reflectingPool(scene){
  const shader={
    name:'倒影池',
    uniforms:{...Reflector.ReflectorShader.uniforms},
    vertexShader:[
      'uniform mat4 textureMatrix; varying vec4 proj; varying vec3 world;',
      'void main(){world=(modelMatrix*vec4(position,1.)).xyz;proj=textureMatrix*vec4(position,1.);',
      'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
    ].join('\n'),
    fragmentShader:[
      'uniform sampler2D tDiffuse; varying vec4 proj; varying vec3 world;',
      glslNoise,
      'void main(){',
      'vec3 eye=normalize(cameraPosition-world);vec2 p=world.xz*vec2(2.3,9.);',
      'float n=valueNoise(p)*.7+valueNoise(p*2.11)*.3-.5;',
      'vec2 delta=vec2(valueNoise(p*.7)-.5,n)*vec2(.003,.012);',
      'vec3 reflection=texture2D(tDiffuse,proj.xy/proj.w+delta).rgb;',
      'float fres=pow(1.-clamp(eye.y,.0,1.),2.3);',
      'float stripe=1.-smoothstep(.032,.08,abs(fract(world.z*.5+.5+n*.044)-.5));',
      'vec3 bed=vec3(.029,.155,.175)+n*.065+stripe*.049;',
      'gl_FragColor=vec4(mix(bed,reflection*vec3(.84,.96,.99),.21+.70*fres)+n*.019,1.0);',
      '#include <colorspace_fragment>',
      '}'
    ].join('\n')
  }
  const plane=new Reflector(new T.PlaneGeometry(18,74),{textureWidth:1024,textureHeight:576,multisample:0,clipBias:.001,shader})
  plane.name='倒影池 · 反射平面'
  plane.rotation.x=-PI/2
  plane.position.set(0,.315,144)
  scene.add(plane)
  return plane
}
