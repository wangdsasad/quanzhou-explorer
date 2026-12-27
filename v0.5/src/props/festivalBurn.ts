import type {FX} from './festivalTypes'

export const enum Burn {Hot=5,Bead,Split,Long,Smoke,Pearl,PearlBreak,PearlSmoke,Silver,Glitter}
type Spray='fine'|'crackle'|'willow'|'pearl'

// A spread of 0.3 describes a cone with a 30 cm radius one metre from its mouth.
// Stagger births within a frame, so a hot jet doesn't turn into a row of clumps.
export function jet(f:FX,t:number,dt:number,rng:()=>number,x:number,y:number,z:number,
 vx:number,vy:number,vz:number,spread:number,rate:number,life:number,color:number,kind:Spray='fine'){
 if(rate<=0||dt<=0||life<=0)return
 const v=Math.hypot(vx,vy,vz)
 if(v<.001)return
 const u=vx/v,w=vy/v,k=vz/v
 const planar=Math.hypot(u,k)
 const ax=planar>.0001?k/planar:1,az=planar>.0001?-u/planar:0
 const bx=w*az,by=k*ax-u*az,bz=-w*ax
 const bead=kind==='pearl',fall=kind==='willow',split=kind==='crackle'
 const flux=Math.min(1,Math.sqrt(rate*(bead?3.5:1)/375))
 const flicker=.91+.064*Math.sin(t*69+4*x)+.075*(2*rng()-1)
 const length=Math.min(.32,.024*v)*(.41+flux)*flicker*(bead?.45:1)
 const heat=(.055+.081*flux)*flicker
 const light=bead?color:0xffe5a6
 f.nozzle?.(x,y,z,rate*(bead?2:1),color)
 // Short luminous core. Everything beyond it moves in world space.
 f.dot(x,y,z,color,heat*4.1,.38*flux)
 f.dot(x,y,z,0xfff5d5,heat*1.46,.91)
 f.line(x,y,z,x+u*length,y+w*length,z+k*length,light,heat*.48,.93)
 for(let i=1;i<4;i++){
  const d=length*i*.33
  f.dot(x+u*d,y+w*d,z+k*d,color,heat*(3-i*.32),(.55-.07*i)*flux)
 }
 const n=Math.floor(rate*dt*flicker*(bead||fall?1:1.27)+rng())
 for(let i=0;i<n;i++){
  const a=rng()*6.283185,r=spread*Math.sqrt(rng())*(.44+.65*rng())
  const A=r*Math.cos(a),B=r*Math.sin(a)
  const gain=v*(.46+.68*Math.sqrt(rng()))/Math.sqrt(1+r*r)
  const X=gain*(u+A*ax+B*bx),Y=gain*(w+B*by),Z=gain*(k+A*az+B*bz)
  const c=rng(),grain=bead?color:c<.75?color:c<.92?0xff8117:0xffe5a3
  const hot=rng(),s=bead?.12+hot*.095:(.051+.084*hot**2)*(fall?1.1:1)
  const style=bead?Burn.Bead:split&&rng()<.12?Burn.Split:fall?Burn.Long:Burn.Hot
  const drag=fall?.29:.37+.42*rng()
  const trail=bead?1.1:fall?5.4+2*rng():.91+1.62*rng()
  const age=(i+rng())*dt/n
  f.spark(x,y,z,X,Y,Z,grain,s,life*(.59+.66*rng()),9.8,drag,trail,style,age)
 }
 // A separate cooler, buoyant plume shares the jet's initial direction.
 const smokeRate=rate*(bead?.014:fall?.012:.033)
 for(let i=Math.floor(smokeRate*dt+rng());i>0;i--){
  const speed=.25+.33*rng()
  f.spark(x,y,z,vx*speed+rng()*.44-.22,vy*speed+.31,vz*speed+rng()*.48-.24,
   color,.52+.62*rng(),1.35+1.18*rng(),-1.18,2.9,0,Burn.Smoke,dt*rng())
 }
}
