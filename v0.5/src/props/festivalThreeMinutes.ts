import * as T from 'three'
import {Pen,PI,sin,cos,random} from '../geometry'
import {Burn,jet} from './festivalBurn'
import type {FestivalToy} from './festivalTypes'

let label:T.MeshLambertMaterial|undefined
function print(){
 if(label||typeof document==='undefined')return label
 const c=document.createElement('canvas')
 c.width=512;c.height=432
 const g=c.getContext('2d')
 if(!g)return
 const red=g.createLinearGradient(0,0,60,432)
 red.addColorStop(0,'#930f18');red.addColorStop(.57,'#d82319');red.addColorStop(1,'#7c1218')
 g.fillStyle=red;g.fillRect(0,0,512,432)
 const yellow='#ffe49a'
 g.strokeStyle=yellow;g.lineWidth=4;g.strokeRect(13,13,486,406)
 g.lineWidth=1.5;g.strokeRect(21,21,470,390)
 // Fine, deliberately uneven foil rays behind the lettering.
 const rng=random(3401)
 for(const [x,y,r] of [[79,102,76],[369,91,124],[147,297,90],[444,347,63]]){
  for(let i=0;i<47;i++){
   const a=2*PI*i/47,d=r*(.54+.42*rng())
   g.globalAlpha=.23+.43*rng()
   g.beginPath();g.moveTo(x+cos(a)*d*.2,y+sin(a)*d*.2)
   g.lineTo(x+cos(a)*d,y+sin(a)*d);g.stroke()
   g.fillStyle=yellow;g.beginPath();g.arc(x+cos(a)*d,y+sin(a)*d,2.5,0,2*PI);g.fill()
  }
 }
 g.globalAlpha=1;g.textAlign='center';g.lineJoin='round'
 g.font='900 143px "KaiTi","Microsoft YaHei",sans-serif'
 g.save();g.translate(254,255);g.rotate(-.102)
 g.strokeStyle='#650924';g.lineWidth=19;g.strokeText('三分钟',0,5)
 g.strokeStyle='#ffae25';g.lineWidth=5;g.strokeText('三分钟',0,0)
 g.fillStyle='#fff3b9';g.fillText('三分钟',0,0);g.restore()
 g.fillStyle='#921523';g.fillRect(141,320,230,54)
 g.strokeStyle=yellow;g.lineWidth=2;g.strokeRect(141,320,230,54)
 g.font='bold 33px "Microsoft YaHei",sans-serif';g.fillStyle=yellow;g.fillText('经 典 喷 花',256,359)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 label=new T.MeshLambertMaterial({map,emissive:0x170602})
 return label
}

export function makeThreeMinutes():FestivalToy{
 const p=new Pen(),rng=random(3407),paper=print()
 // Square wrap, folded lid, paper join and slightly raised lower rim.
 p.box(0,.18,0,.426,.35,.426,0xb11213)
 p.box(0,.014,0,.431,.028,.431,0x831512)
 p.box(0,.354,0,.433,.018,.433,0xde3020)
 p.box(0,.364,0,.414,.004,.414,0xb31519)
 for(const h of [.03,.341])p.box(0,h,0,.435,.008,.435,0xe8b643)
 p.box(0,.367,0,.411,.003,.006,0x861417)
 p.cyl(0,.368,0,.029,.03,.006,0xc99959,20)
 p.cyl(0,.372,0,.02,.02,.004,0x371b18,17)
 const model=p.finish()
 if(paper){
  const panel=new T.PlaneGeometry(.42,.304)
  for(let i=0;i<4;i++){
   const face=new T.Mesh(panel,paper),a=i*PI/2
   face.position.set(.214*sin(a),.185,.214*cos(a));face.rotation.y=a
   model.add(face)
  }
 }
 p.line([0,.373,0],[.036,.401,-.03],.006,0x738153)
 p.line([.036,.401,-.03],[.115,.373,-.07],.006,0x556844)
 const fuse=new T.Vector3(.115,.373,-.07),wick=p.finish()
 model.add(wick)
 const smooth=T.MathUtils.smoothstep
 // Compress the long-running box into distinct passages with dips between
 // them. The coloured beads rise clear of the low, almost continuous spray.
 return {model,fuse,animate(t,dt,fx){
  wick.visible=t<.05
  const y=.374,lit=smooth(t,0,.45)*(1-smooth(t,14.48,15.32))
  if(lit===0)return
  const silver=1-smooth(t,2.03,2.81)
  const stars=smooth(t,2.35,2.97)*(1-smooth(t,8.1,8.94))
  const snap=smooth(t,10.64,11.69)
  const pulse=.94+.067*sin(6.51*t)+.048*sin(13.2*t+1)
  const power=lit*pulse*(1-.39*Math.exp(-12*(t-2.43)**2)-.51*Math.exp(-9*(t-8.6)**2))
  const speed=(5.47+1.13*silver-1.18*stars+.39*snap)*power
  const sway=.14*sin(3*t)
  jet(fx,t,dt,rng,0,y,0,sway,speed,.084*sin(5*t),.255+.12*stars,
   (310+261*silver-81*stars)*power,.64+.105*silver,silver>.47?0xfff9ed:0xff9129)
  if(stars>0){
   const n=Math.floor((21+7*sin(9*t))*stars*dt+rng())
   for(let j=0;j<n;j++){
    const a=rng()*PI*2,v=.49+1.64*rng()
    const color=rng()<.53?0xff1008:0x0fff64
    fx.spark(0,y,0,v*cos(a),(5.14+2.21*rng())*power,v*sin(a),color,
     .172+.061*rng(),.77+.38*rng(),9.8,.45,.69,Burn.Bead,dt*(j+rng())/n)
   }
  }
  if(t>8.58){
   const n=Math.floor((94-53*snap)*dt*power+rng())
   for(let j=0;j<n;j++){
    const a=rng()*PI*2,v=.19+rng()*1.87,crack=rng()<.78*snap
    fx.spark(0,y,0,v*cos(a),speed*(.76+.42*rng()),v*sin(a),crack?0xffcf74:0xffac26,
     .077+.043*rng(),crack?.24+.49*rng():.93+.41*rng(),9.8,.44,crack?2.2:4.7,
     crack?Burn.Split:Burn.Long,dt*(j+rng())/n)
   }
  }
 }}
}
