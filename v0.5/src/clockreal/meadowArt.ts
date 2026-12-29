import * as T from 'three'
import {kaiyuan,kaiyuanGL} from './kaiyuanArea'
import {kaiyuanLand} from './kaiyuanPaving'
import {groundShade} from './kaiyuanShade'
import {grainAtlas,stoneCourses} from './kaiyuanGrain'
import {random} from '../geometry'
import type {meadowMask} from './meadowMask'

type Point=[number,number,number]
const tau=Math.PI*2
// Each patch uses a shared indexed prototype. Hues are linear and the
// lower vertices are darkened to suggest the shadow between stems.
class Leaves{
 xyz:number[]=[]
 rgb:number[]=[]
 indices:number[]=[]
 normals:number[]=[]
 uv:number[]=[]
 add([x,y,z]:Point,tint:number,light:number,u=0,v=0){
  const c=new T.Color(tint).multiplyScalar(light)
  this.rgb.push(c.r,c.g,c.b);this.xyz.push(x,y,z);this.uv.push(u,v)
  this.normals.push(x*.56,.98,z*.56)
  return this.xyz.length/3-1
 }
 leaf(base:Point,tip:Point,w:number,bow:number,a:number,tint:number,root=.39){
  const [x,y,z]=base,[u,h,v]=tip,c=Math.cos(a)*w,s=Math.sin(a)*w
  const i=this.add([x-c,y,z-s],tint,root)
  this.add([x+c,y,z+s],tint,root)
  const k=(x+u)*.5,m=(y+h)*.5+bow,n=(z+v)*.5
  this.add([k-c*.83,m,n-s*.83],tint,.95)
  this.add([k+c*.83,m,n+s*.83],tint,.89)
  this.add(tip,tint,1.28)
  this.indices.push(i,i+1,i+2,i+1,i+3,i+2,i+2,i+3,i+4)
 }
 finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.indices)
  return g
 }
}
// Real curved ribbons, each with an independent root, width and lean.
function blades(){
 const p=new Leaves(),r=random(271)
 for(let j=0;j<8;j++){
  const t=j*2.399,lean=.024+.092*r(),x=Math.cos(t),z=Math.sin(t),d=.014+.096*r()
  p.leaf([x*d,-.14,z*d],[x*(d+lean),.55+r()*.68,z*(d+lean)],.003+r()*.005,.091+r()*.117,t+1.02+r(),j%5?0xf0ffda:0xffedb6,.39)
 }
 // Shorter shoots around the bases have a single pointed face each.
 for(let i=0;i<14;i++){
  const a=i*2.399,radius=.065+r()*.086,x=radius*Math.cos(a),z=radius*Math.sin(a)
  const w=.0039+r()*.0032,c=w*Math.cos(a+1.71),s=w*Math.sin(a+1.71)
  const j=p.add([x-c,-.16,z-s],0xffffff,.29)
  p.add([x+c,-.16,z+s],0xffffff,.42)
  p.add([x*1.32,.33+r()*.48,z*1.32],i%5?0xf3ffdd:0xffe5ac,1.22)
  p.indices.push(j,j+1,j+2)
 }
 return p.finish()
}
function seedStalks(){
 const p=new Leaves(),r=random(713)
 for(let j=0;j<5;j++){
  const a=j*2.4,c=Math.cos(a),s=Math.sin(a),h=.73+r()*.37
  const x=.14*c,z=.14*s
  p.leaf([x*.37,-.12,z*.37],[x,h,z],.005,.035,a+1.1,0x9a964f)
  p.leaf([x*.66,.27,z*.66],[x*2,.49,z*2],.014,.154,a+1.55,0x91a046)
  for(let i=0;i<6;i++){
   const t=i*2.4+a,b=(i+2)*.008
   p.leaf([x+c*b,h-.09+i*.033,z+s*b],[x+c*(b+.014)+Math.cos(t)*.021,h+.012+i*.033,z+s*(b+.014)+Math.sin(t)*.021],
    .008,.024,t,0xe3c27d,.77)
  }
 }
 return p.finish()
}
function flowers(){
 const p=new Leaves(),r=random(5069)
 for(let j=0;j<4;j++){
  const a=j*2.4,c=Math.cos(a),s=Math.sin(a),h=.58+r()*.46
  const x=c*(.081+r()*.11),z=s*(.081+r()*.11)
  p.leaf([x*.31,-.18,z*.31],[x,h,z],.004,.03,a+1.45,0x80944e)
  for(let i=0;i<3;i++){
   const t=a+i*2.35
   p.leaf([x*.55,.13+i*.12,z*.55],[x*.7+.09*Math.cos(t),.26+i*.12,z*.7+.09*Math.sin(t)],.024,.02,t+1.57,0x82933e)
  }
  for(let i=0;i<7;i++){
   const t=i*tau/7+a,dx=Math.cos(t),dz=Math.sin(t)
   p.leaf([x,h,z],[x+dx*.037,h+.026+.027*r(),z+dz*.037],.009,-.007,t+1.57,j===1?0xffd35a:0xfff8d4,.95)
  }
  for(let i=0;i<6;i++){
   const t=i*tau/6
   p.leaf([x,h+.013,z],[x+.011*Math.cos(t),h+.036,z+.011*Math.sin(t)],.006,.004,t+1.57,0xf7ba25,.9)
  }
 }
 return p.finish()
}
function fern(){
 const p=new Leaves(),r=random(4036)
 for(let j=0;j<7;j++){
  const a=2.399*j,s=Math.sin(a),c=Math.cos(a),h=.58+r()*.39,d=.28+r()*.19
  const at=(t:number,k=0):Point=>[c*t*d-s*k,h*(1.96*t-1.29*t*t)-.06,s*t*d+c*k]
  for(let i=0;i<3;i++)p.leaf(at(i/3),at(i/3+.345),.007,.026,a+1.57,0x819049)
  for(let i=1;i<=8;i++)for(const sign of [-1,1]){
   const t=i*.105+.04,w=sign*(1-t*.8)*.116
   p.leaf(at(t),at(t+.127,w),.028*(1.22-t*.65),.026,a+sign*.27,i%2?0x629034:0x769843,.73)
  }
 }
 return p.finish()
}
// Denser sward between the individual leaves. The cutout is drawn once,
// with tapered curved blades, seed stems and a darker matted layer.
function tuftAtlas(){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=256
 const ctx=canvas.getContext('2d')!,rng=random(987)
 for(let cell=0;cell<2;cell++){
  ctx.save();ctx.translate(256*cell,0)
  ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip()
  for(let j=0;j<232;j++){
   const t=rng()*2-1,x=128+t*104,bend=t*15+(rng()-.5)*52
   const y=278-rng()*55,h=(j<120?97:50)+rng()*(j<120?131:74)
   const w=.73+rng()*1.51,k=h*(1-.28*Math.abs(t)),v=x+bend
   const light=.65+rng()*.35
   const color=ctx.createLinearGradient(x,y,x,y-k)
   color.addColorStop(0,'#879064');color.addColorStop(.42,'#cad39c')
   color.addColorStop(1,j%11===2?'#ffdb95':'#fbffdb')
   ctx.globalAlpha=1
   ctx.beginPath();ctx.moveTo(x-w,y)
   ctx.quadraticCurveTo(x-w+bend*.04,y-k*light,v,y-k)
   ctx.quadraticCurveTo(x+w+bend*.08,y-k*light,x+w,y)
   ctx.closePath();ctx.fillStyle=color;ctx.fill()
  }
  ctx.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 return map
}
// A shallow arc with two offset halves prevents the long dark crosses
// of planar cutouts when viewed from above or along the lawn edge.
function tuft(){
 const p=new Leaves()
 for(let k=0;k<2;k++){
  const a=.12+k*1.48,c=Math.cos(a),s=Math.sin(a)
  for(let col=0;col<3;col++){
   const u=k*.5+.002+col*.248,r=(col-1)*.292,d=col===1?.087:-.058
   const i=p.add([r*c-d*s,-.28,r*s+d*c],0xffffff,.85,u,0)
   p.add([r*c-(d+.087)*s,1.22,r*s+(d+.087)*c],0xffffff,1.13,u,1)
   if(col)p.indices.push(i-2,i-1,i,i,i-1,i+1)
  }
 }
 return p.finish()
}

// A tile of sub-centimetre litter, grass fibres and tiny earthen gaps
// gives the ground continuity where the geometry thins into the distance.
function turf(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')!,rng=random(54411)
 const image=ctx.createImageData(512,512)
 for(let i=0;i<image.data.length;i+=4){
  const r=rng()*125+68
  image.data[i]=r;image.data[i+1]=r;image.data[i+2]=r;image.data[i+3]=255
 }
 ctx.putImageData(image,0,0)
 ctx.lineCap='round'
 for(let i=0;i<15300;i++){
  const x=rng()*512,y=rng()*512,t=rng()*tau,l=4+rng()*15
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l*Math.cos(t),y+l*Math.sin(t))
  ctx.lineWidth=.87+rng()*1.36
  ctx.strokeStyle=['#111a08f0','#374526e1','#d4d388ec','#baa875ac','#cfe497c4'][i%5];ctx.stroke()
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 return map
}

export function grassSurface(scene:T.Scene,mask:ReturnType<typeof meadowMask>,state:T.Vector4){
 const texture={value:null as T.Texture|null}
 const ground=scene.userData.landSurface as T.MeshLambertMaterial|undefined
 function install(mat:T.MeshLambertMaterial,park:boolean){
  const original=mat.onBeforeCompile,oldKey=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>oldKey+'-natural-1'
  mat.onBeforeCompile=(s,r)=>{
   original.call(mat,s,r)
   Object.assign(s.uniforms,{grassControl:{value:state},grassOrigin:{value:mask.origin},
     grassMask:{value:mask.pixels},grassLitter:texture})
   const where=park?'coord':'land'
   if(kaiyuan&&!park){
    const shade=groundShade(scene)
    shade.cover.bind(s.uniforms)
    s.uniforms.kyCanopy={value:shade.texture}
    s.uniforms.kyWear={value:grainAtlas()}
   }
   s.fragmentShader=(kaiyuan&&!park?kaiyuanGL+stoneCourses+'uniform sampler2D kyCanopy,kyWear;\n':'')+'uniform vec4 grassControl; uniform vec2 grassOrigin; uniform sampler2D grassMask,grassLitter;\n'+s.fragmentShader
    .replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    vec2 gWorld=${where}.xz;
    float gDistance=length(cameraPosition-${where});
    // Keep a broad, sunlit grass colour beyond the last modelled tuft.
    // The existing land-use atlas separates open ground from paved lots.
    if(grassControl.y>.0&&gDistance<152.){
      float openLand=${park?'1.':'qzCoverOn * (1.-smoothstep(.31,.42,texture2D(qzCover,(gWorld-qzCoverStart)/384.).a))'};
      float grassBands=.5+.21*sin(gWorld.x*.55+1.8*sin(gWorld.y*.3))+.27*sin(.37*gWorld.y+.18*gWorld.x);
      float ribbons=sin(gWorld.x*.114+1.9*sin(gWorld.y*.094)) * sin(gWorld.y*.182);
      vec3 pasture=mix(vec3(.136,.206,.056),vec3(.264,.332,.105),grassBands);
      pasture*=(.96+.178*ribbons)*(1.-.17*grassControl.z);
      float distant=smoothstep(15.,34.,gDistance)*(1.-smoothstep(68.,150.,gDistance));
      diffuseColor.rgb=mix(diffuseColor.rgb,pasture,.86*distant*openLand);
    }
    if(grassControl.y>.0&&gDistance<51.){
      vec3 site=texture2D(grassMask,(gWorld-grassOrigin)/128.).rgb;
      if(site.g>.01){
        vec3 fibres=texture2D(grassLitter,gWorld*.322).rgb;
        float pools=.5+.24*sin(gWorld.x*.56+1.85*sin(gWorld.y*.32))+.23*sin(.371*gWorld.y+.19*gWorld.x);
        float shade=site.b;
        vec3 dry=mix(vec3(.134,.205,.047),vec3(.099,.181,.048),shade);
        vec3 sun=mix(vec3(.215,.283,.083),vec3(.089,.16,.051),shade);
        vec3 grassBase=mix(dry,sun,pools)*(.19+fibres*1.49);
        grassBase*=.85+.22*pools+.11*sin(gWorld.x*2.7+2.*sin(gWorld.y*1.32));
        grassBase*=1.-.18*grassControl.z;
        float amount=(1.-smoothstep(11.,32.,gDistance))*site.g;
        diffuseColor.rgb=mix(diffuseColor.rgb,grassBase,amount*.9);
      }
    }
    ${kaiyuan&&!park?kaiyuanLand:''}
    `)
  }
  mat.needsUpdate=true
 }
 if(ground)install(ground,false)
 for(const m of mask.surfaces)install(m,true)
 return ()=>{if(!texture.value)texture.value=turf()}
}

export function meadowArt(state:T.Vector4){
 const atlas=tuftAtlas()
 function layer(g:T.BufferGeometry,reach:number,card=false){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:card?atlas:null,alphaTest:card?.38:0})
  // Ferns, flowers, seeds and blades use identical code. A uniform lets
  // them share a linked program even when the first fern is behind a wall.
  m.customProgramCacheKey=()=>card?'meadow-card':'meadow-solid'
  m.onBeforeCompile=s=>{
   s.uniforms.grassControl={value:state}
   s.uniforms.grassReach={value:reach}
   s.vertexShader='uniform vec4 grassControl; uniform float grassReach;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 foot=instanceMatrix[3].xyz;
     float reach=grassReach*grassControl.w;
     float d=length(cameraPosition-foot);
     float variation=.5+.5*sin(dot(foot.xz,vec2(8.62,19.05)));
     float emerge=1.-smoothstep((.43+.22*variation)*reach,(.86+.14*variation)*reach,d);
     float t=grassControl.x;
     float gust=sin(dot(foot.xz,vec2(.91,.34))-t*1.47)+.49*sin(2.4*t+foot.z*1.21);
     float sway=(.037+.051*gust)*(1.+.79*grassControl.z);
     float tip=max(0.,position.y);
     transformed.xz+=tip*tip*sway*vec2(1.,.52)*length(instanceMatrix[1].xyz);
     transformed.y=(position.y+.12)*emerge-.12;
    `)
   // Translucent foliage receives light from either side of a blade.
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\n normal *= faceDirection;')
  }
  return {g,m,reach}
 }
 return {sward:layer(tuft(),37,true),blades:layer(blades(),7.4),
  seed:layer(seedStalks(),16),flower:layer(flowers(),13),fern:layer(fern(),15)}
}
