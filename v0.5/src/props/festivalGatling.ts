import {PI,sin,cos,random} from '../geometry'
import {Burn} from './festivalBurn'
import {gatlingModel,mouth,ports} from './gatlingModel'
import type {FestivalToy} from './festivalTypes'

const red=0xff1432, jade=0x15ff9a, silver=0xfff9ea

// Only the decorative tube bundle turns. Sample its angle at the actual
// shot time so a long frame never merges multiple origins into a single one.
function angle(t:number){
 const u=Math.min(1,Math.max(0,(t-.48)/9.45))
 return 10*PI*(u-sin(2*PI*u)/(2*PI))
}

// Uneven groups, not a metronome. Share speed and bearing within a group,
// with a few individual stars racing ahead of the rest.
function sequence(){
 const rng=random(21765),shots=[]
 for(let k=0;k<48;k++){
  const n=[3,5,4,6,4,5][k%6]
  const at=.48+9.01*(k/47)+.089*sin(k*.49)+.032*sin(k*2.39)
  const tint=[red,red,jade,red,jade,jade,red,silver][k%8]
  const vx=2.6*(rng()-.5),vz=2.1*(rng()-.5),v=23+rng()*3.5
  const t=.8+.23*rng()
  for(let j=0;j<n;j++){
   const a=rng()*PI*2,r=.55+1.85*rng()
   const when=at+j*(.012+.009*rng()),port=ports[(k-j+6)%ports.length],turn=angle(when)
   shots.push({at:when,port,x:port.x*cos(turn)+port.z*sin(turn),z:port.z*cos(turn)-port.x*sin(turn),
    vx:vx+r*sin(a),vy:v+3.3*(rng()-.5),vz:vz+r*cos(a),
    color:j===1?silver:j===3&&k%3===0?jade:tint,
    split:j===0||j===2&&k%3!==0||k>=46,life:t+.15*(rng()-.5)})
  }
 }
 return shots.sort((a,b)=>a.at-b.at)
}
const shots=sequence()
export function makeGatling():FestivalToy{
 const {model,bundle,grip,support}=gatlingModel()
 const rng=random(8321)
 let cursor=0,lastSound=-1
 return {
  model,grip,support,
  animate(t,dt,f){
   if(t<=dt+.00001){cursor=0;lastSound=-1}
   const turn=bundle.rotation.y=angle(t)
   if(t<shots[0].at){
    const heat=t/shots[0].at,{x,z}=shots[0]
    f.dot(x,mouth,z,0xff9a27,.08+.15*heat,.9)
    for(let j=Math.floor(dt*46+rng());j>0;j--){
     f.spark(x,mouth,z,rng()-.5,1.7*rng(),rng()-.5,0xffbf5d,.051,.21,8,.9,.95,Burn.Hot,dt*rng())
     if(rng()<.32)f.spark(x,mouth,z,.21,.64,0,0xffc689,.38,.83,-.85,1.5,0,Burn.Smoke)
    }
    return
   }
   const before=cursor
   while(cursor<shots.length&&shots[cursor].at<=t){
    const {at,x,z,vx,vy,vz,life,color,split}=shots[cursor++],lag=t-at
    f.spark(x,mouth,z,vx,vy,vz,color,.44+.1*rng(),life,9.8,.282,0,split?Burn.PearlBreak:Burn.Pearl,lag)
    for(let k=0;k<11;k++){
     const a=2*PI*rng(),r=2.3*Math.sqrt(rng())
     f.spark(x,mouth,z,r*cos(a),3.4+rng()*9,r*sin(a),rng()<.48?silver:0xffb261,
      .048+.072*rng(),.13+.31*rng(),9.8,1.4,2.2,Burn.Hot,lag)
    }
    f.spark(x,mouth,z,rng()-.5,4.1+rng()*4,rng()-.5,color,1.35+rng()*.94,1.65+.82*rng(),-1.1,3,0,Burn.PearlSmoke,lag)
   }
   if(cursor>before&&t-lastSound>.058){f.sound('pulse');lastSound=t}
   const {at,color,port}=shots[cursor-1]
   const power=Math.max(0,1-(t-at)/.209)**1.7
   if(!power)return
   const x=port.x*cos(turn)+port.z*sin(turn),z=port.z*cos(turn)-port.x*sin(turn)
   f.nozzle?.(x,mouth,z,power*740,color)
   f.dot(x,mouth,z,0xffbc69,.63,power*.64)
   f.line(x,mouth,z,x,mouth+.42*power,z,0xffe6ad,.094,power)
   f.dot(x,mouth+.09,z,0xfff4dd,.24,power)
  }
 }
}
