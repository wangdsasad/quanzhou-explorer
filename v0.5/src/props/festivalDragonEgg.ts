import * as T from 'three'
import {Pen,random,cos,sin,PI} from '../geometry'
import {Burn} from './festivalBurn'
import type {FestivalToy} from './festivalTypes'

const foil=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,specular:0xffcbad,shininess:17,emissive:0x230101})
const spentFoil=new T.MeshPhongMaterial({color:0x592626,specular:0x251411,flatShading:true})

// Wrinkles gather into the little twist at the top. Vary the normals as
// well as the red foil so the highlights move as the player rotates it.
function wrapper(){
 const rng=random(3307),xyz:number[]=[],colors:number[]=[],indices:number[]=[],n=31
 const levels=[
  [0,.048],[.009,.065],[.025,.077],[.046,.082],[.066,.081],[.087,.075],
  [.109,.061],[.122,.044],[.131,.024],[.144,.016],[.168,.014],[.181,.02]
 ]
 const ink=new T.Color()
 for(const [i,[h,r]] of levels.entries()){
  for(let j=0;j<n;j++){
   const a=j*2*PI/n+h*3+rng()*.067
   const fold=.054*sin(9*a-18*h)+.03*cos(14*a+16*h)
   const radius=r*(.96+fold+.083*rng())
   xyz.push(radius*cos(a)+.016*(h/.18)**3,h+(i?.008*(rng()-.5):0),radius*sin(a))
   ink.setHex(j%5===0?0x9e0016:0xe60723).multiplyScalar(.62+.46*rng())
   colors.push(ink.r,ink.g,ink.b)
   if(!i)continue
   const k=i*n+j,l=i*n+(j+1)%n
   indices.push(k-n,k,l,l,l-n,k-n)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 return new T.Mesh(geo,foil)
}

export function makeDragonEgg():FestivalToy{
 const p=new Pen(),rng=random(33253),shell=wrapper()
 p.cyl(0,.004,0,.052,.049,.008,0x650913,21)
 p.cyl(.015,.18,0,.017,.018,.004,0xb69c77,11)
 const model=p.finish()
 p.line([.015,.181,0],[.034,.208,.003],.005,0x497535)
 p.line([.034,.208,.003],[.037,.236,-.01],.0046,0x759557)
 const tip=p.finish(),fuse=new T.Vector3(.037,.236,-.01)
 model.add(shell,tip)
 // The first few grains go straight up. The rest pop separately, near
 // the ground, in an irregular sequence of short, broader volleys.
 const beats=[.97,1.36,1.79,1.96,2.37,2.62,2.74,3.12,3.23,3.5,3.68,3.79]
 return {model,fuse,animate(t,dt,fx){
  const x=.015,y=.182
  tip.visible=t<.08
  const finished=t>3.86
  shell.material=finished?spentFoil:foil
  const heat=T.MathUtils.smoothstep(t,0,.22)*(1-T.MathUtils.smoothstep(t,3.71,4.11))
  if(!heat)return
  const flare=heat*(.7+.3*sin(36*t))
  fx.dot(x,y,0,0xff8411,.27,.62*flare)
  fx.dot(x,y,0,0xfff2bb,.062,heat)
  fx.nozzle?.(x,y,0,65*flare,0xff8320)
  const hiss=heat*(1-T.MathUtils.smoothstep(t,.88,1.84))
  if(hiss>0){
   fx.line(x,y,0,x+.015*sin(t*11),y+.145*flare,0,0xffc786,.021,hiss)
   const n=Math.floor(154*dt*hiss+rng())
   for(let i=0;i<n;i++){
    const a=2*PI*rng(),v=rng()*.71
    fx.spark(x,y,0,v*cos(a),1.75+2.5*rng(),v*sin(a),0xff9f37,.027+.031*rng(),
     .15+.32*rng(),9.8,.84,1.7,rng()<.052?Burn.Split:Burn.Hot,dt*(i+rng())/n)
   }
  }
  for(let k=0;k<beats.length;k++){
   const lag=t-beats[k]
   if(lag<0||lag>Math.max(dt,.15))continue
   const pulse=Math.max(0,1-lag/.15)**3
   fx.dot(x,y,0,0xffdb94,.62,pulse)
   fx.nozzle?.(x,y,0,320*pulse,0xffc870)
   if(lag>=dt)continue
   fx.sound('crackle')
   const n=k<2?4:8+Math.floor(rng()*6)
   for(let j=0;j<n;j++){
    const a=j*2.4+rng(),v=(.45+2.8*rng())*(k<2?.46:1)
    fx.spark(x,y,0,v*cos(a),.56+3.32*rng(),v*sin(a),rng()<.35?0xfff1ca:0xffaf47,
     .069+.036*rng(),.104+.32*rng(),9.8,1.04,2.6,Burn.Split,lag)
   }
   for(let j=0;j<4;j++)fx.spark(x,y,0,rng()-.5,.58+rng(),rng()-.5,0xffdaab,
    .36+.32*rng(),.74+.79*rng(),-.79,2.67,0,Burn.Smoke,lag)
  }
 }}
}
