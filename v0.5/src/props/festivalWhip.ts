import * as T from 'three'
import {Pen,PI,clamp,cos,sin,random} from '../geometry'
import {Burn} from './festivalBurn'
import type {FX,FestivalToy} from './festivalTypes'

const cream=0xfff3ce,amber=0xffad3e,orange=0xff7922
const up=new T.Vector3(0,1,0)
const smooth=(v:number)=>{const u=clamp(v,0,1);return u*u*(3-2*u)}

// The paper ends are staggered in height and depth. All distances along
// a stick are measured from its flat bottom, just below the closed fist.
const sticks=[
 {name:'红',color:0xe43728,seam:0xa5241c,x:-.011,z:.008,lean:-.162,rake:.016,
  length:.483,stub:.152,start:.035,stop:8.73},
 {name:'绿',color:0x2ca263,seam:0x157249,x:0,z:-.012,lean:.012,rake:-.046,
  length:.534,stub:.172,start:.73,stop:11.42},
 {name:'青',color:0x159fbe,seam:0x126b99,x:.011,z:.008,lean:.178,rake:.054,
  length:.461,stub:.146,start:1.29,stop:10.05}
]

function makeStick(model:T.Group,s:typeof sticks[number],index:number){
 const base=new T.Vector3(s.x,-.061,s.z)
 const axis=new T.Vector3(s.lean,1,s.rake).normalize()
 const stick=new T.Group(),p=new Pen()
 stick.name=s.name+'纸鞭'
 stick.position.copy(base)
 stick.quaternion.setFromUnitVectors(up,axis)
 model.add(stick)
 // Only the straight wrapper shrinks. The overlap, lip and scorched edge
 // remain at the paper's actual thickness, even on the last centimetre.
 const r=.009
 p.cyl(0,.5,0,r,r,1,s.color,14)
 p.box(.003,.5,-.0084,.0017,1,.0006,s.seam,0,-.34)
 const paper=p.finish()
 paper.scale.y=s.length
 stick.add(paper)
 p.cyl(0,.0025,0,r+.0005,r+.0005,.005,s.seam,14)
 p.cyl(0,.0002,0,.0073,.0073,.001,0xe4be8f,12)
 for(const h of [.111,.117])p.cyl(0,h,0,r+.00025,r+.00025,.002,0xf2cb84,14)
 stick.add(p.finish())
 p.cyl(0,-.003,0,r+.0004,r+.0004,.005,0xc49a72,14)
 p.cyl(0,0,0,r,r,.002,0xe1be94,14)
 p.cyl(0,.001,0,.0061,.0061,.001,0x694739,10)
 const cap=p.finish()
 cap.position.y=s.length
 stick.add(cap)
 p.cyl(0,-.0042,0,r+.0004,r,.009,0x54392a,12)
 p.cyl(0,0,0,r*.84,r+.0003,.003,0x322722,10)
 for(let j=0;j<6;j++){
  const a=j*PI/3
  p.ball(.0069*sin(a),.0001,.0069*cos(a),.0023,.0015+.001*(j%3),.0025,j%2?0x7e7060:0x4d4339)
 }
 const char=p.finish()
 char.visible=false
 stick.add(char)

 // The same firing times drive both the small jumps of the burn front and
 // the particle births. Replaying needs no mutable cursor or accumulated dt.
 const seed=2717+index*937,rng=random(seed)
 const pops:{at:number,power:number,seed:number}[]=[]
 for(let at=s.start+.056;at<s.stop-.12;){
  const group=1+Math.floor(rng()*3)
  for(let j=0;j<group&&at<s.stop-.12;j++){
   pops.push({at,power:j===0?.77+.23*rng():.37+.41*rng(),seed:Math.floor(1e7*rng())})
   at+=.069+.126*rng()
  }
  at+=.218+.53*rng()
 }
 const tip=new T.Vector3()
 function point(t:number){
  let n=0
  for(const pop of pops){
   if(t<=pop.at)break
   n+=smooth((t-pop.at)/.052)
  }
  const u=clamp((t-s.start)/(s.stop-s.start),0,1)
  const left=s.length-(s.length-s.stub)*(.62*u+.38*n/pops.length)
  tip.copy(base).addScaledVector(axis,left)
  return left
 }

 function smoke(f:FX,rand:()=>number,age:number,size:number){
  f.spark(tip.x,tip.y,tip.z,rand()*.27-.15,.31+.32*rand(),rand()*.25-.11,
   0xffb252,size,1.21+.78*rand(),-.62,1.34,0,Burn.Smoke,age)
 }
 function fleck(f:FX,rand:()=>number,age:number,energy:number){
  const a=rand()*2*PI,u=rand()*2-1,r=Math.sqrt(1-u*u)
  const strength=energy*(.57+.43*smooth((tip.y-.082)/.171))
  const speed=(.8+2.16*rand())*strength
  const hot=rand()<.27&&energy>.52
  const color=hot?cream:rand()<.55?amber:orange
  const life=.095+(.056+.185*rand())*strength
  if(age>=life)return
  f.spark(tip.x,tip.y,tip.z,cos(a)*r*speed,u*speed+.18,sin(a)*r*speed,color,
   (hot?.042:.023)+.018*rand(),life,9.8,1.44+rand()*1.7,1.05+1.36*rand(),hot?Burn.Hot:0,age)
 }

 return (t:number,dt:number,f:FX)=>{
  const left=point(t),lit=t>=s.start
  paper.scale.y=left
  cap.position.y=char.position.y=left
  cap.visible=!lit;char.visible=lit
  const prev=t-dt
  if(!lit||prev>s.stop+.23)return false
  let flare=0,crack=false
  for(const pop of pops){
   if(pop.at>t)break
   const age=t-pop.at
   flare=Math.max(flare,pop.power*Math.exp(-age*31))
   if(pop.at<=prev)continue
   const rand=random(pop.seed)
   point(pop.at)
   const count=Math.floor((11+rand()*17)*pop.power*(.54+.46*smooth((tip.y-.089)/.12)))
   for(let j=0;j<count;j++)fleck(f,rand,age,pop.power)
   smoke(f,rand,age,.37+.24*rand())
   if(pop.power>.72)smoke(f,rand,age,.49+.24*rand())
   crack=true
  }
  // Between snaps only a few short embers and a steadily cooling puff.
  // Sampling on a clock keeps the same sparse emission at 8 and 120 fps.
  const rate=21+index*2
  const tick=(time:number)=>Math.floor((time-s.start)*rate+1e-8)
  const end=tick(Math.min(t,s.stop))
  for(let i=Math.max(0,tick(prev)+1);i<=end;i++){
   const at=s.start+i/rate,rand=random(seed+i*3571)
   point(at)
   const age=Math.max(0,t-at)
   if(i%3===0)smoke(f,rand,age,.32+.28*rand())
   if(rand()<.66)fleck(f,rand,age,.22+.23*rand())
  }
  point(t)
  const {x,y,z}=tip
  const heat=smooth((t-s.start)/.057)*smooth((s.stop+.04-t)/.19)
  const flicker=.88+.095*sin(74*t+index)+.061*cos(41*t-index*.7)
  const core=heat*flicker
  if(t<s.stop+.23){
   const glow=heat+.58*smooth((s.stop+.23-t)/.23)*(1-heat)
   f.dot(x,y,z,orange,.09+.099*core+.16*flare,.42*glow+.42*flare,Burn.Hot)
   f.dot(x,y,z,amber,.038+.017*core+.04*flare,glow)
   if(core>.01){
    f.nozzle?.(x,y,z,6*core+124*flare,amber)
    f.dot(x,y,z,cream,.043+.034*core+.049*flare,core+.49*flare)
    f.line(x,y,z,x+axis.x*.042,y+axis.y*.042,z+axis.z*.042,cream,.019+.014*flare,.91*core)
   }
  }
  return crack
 }
}

export function makeWhip():FestivalToy{
 const model=new T.Group()
 model.name='小神鞭'
 const play=sticks.map((stick,i)=>makeStick(model,stick,i))
 return {model,animate(t,dt,f){
  let crack=false
  for(const burn of play)if(burn(t,dt,f))crack=true
  if(crack)f.sound('crackle')
 }}
}
