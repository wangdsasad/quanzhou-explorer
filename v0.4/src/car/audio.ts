import type {makeFootsteps} from '../footsteps'
import {boostKmh} from './motion'

type DriveSound={
 speed:number,accel:number,throttle:number,brake:boolean,reverse:boolean,
 wet:boolean,driving:boolean,blocked:boolean,gap:number,impact:boolean
}
const {abs,max,min,sin,exp,PI}=Math
const unit=(x:number)=>min(1,max(0,x))

// Four cylinders, two firings per revolution. Make a whole number of cycles
// at 1,500 rpm. Each short exhaust pulse has its own air noise and timing.
function samples(ctx:AudioContext){
 const rate=ctx.sampleRate,count=Math.round(rate*2.4)
 const engine=ctx.createBuffer(1,count,rate),road=ctx.createBuffer(1,count,rate)
 const pcm=engine.getChannelData(0),air=road.getChannelData(0)
 let seed=9483,low=0,mid=0
 const noise=()=>((seed=Math.imul(1664525,seed)+1013904223|0) / 2147483648)
 const warm=1-exp(-2*PI*280/rate),bright=1-exp(-2*PI*1360/rate)
 for(let j=0;j<120;j++){
  const start=Math.round(count*j/120),end=Math.round(count*(j+1)/120)
  const strength=[1,.86,.94,.83][j%4]+.09*noise(),tune=1+.047*noise()
  for(let i=start;i<end;i++){
   const f=(i-start)/(end-start),a=2*PI*f*tune
   air[i]=noise()
   const r=noise()
   low+=(r-low)*warm;mid+=(r-mid)*bright
   const pulse=exp(-5.9*f)*strength*(sin(1.65*a)+.49*sin(3.85*a)+.18*sin(6.3*a))
   pcm[i]=.63*pulse+(.62*low+.27*mid)*(.53+.47*exp(-4*f))
  }
 }
 return {engine,road}
}

function mixer(ctx:AudioContext,clips:ReturnType<typeof samples>,ignition:boolean){
 const master=ctx.createGain(),start=ctx.currentTime
 master.gain.value=0;master.gain.setTargetAtTime(1,start,.028)
 master.connect(ctx.destination)
 function loop(clip:AudioBuffer,type:BiquadFilterType,hz:number,q:number){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
  src.buffer=clip;src.loop=true;filter.type=type;filter.frequency.value=hz;filter.Q.value=q
  amp.gain.value=0
  src.connect(filter).connect(amp).connect(master)
  src.start(start)
  return {src,volume:amp.gain,hz:filter.frequency,rate:src.playbackRate}
 }
 const motor=loop(clips.engine,'highpass',48,.63)
 const tyres=loop(clips.road,'bandpass',280,.61)
 const spray=loop(clips.road,'bandpass',1870,.91)
 motor.rate.value=ignition?.24:.55
 spray.rate.value=.827
 // Short cues share the master so muting or visiting a menu fades everything.
 function cue(hz:number,end:number,level:number,length:number){
  const tone=ctx.createOscillator(),amp=ctx.createGain(),t=ctx.currentTime
  tone.frequency.setValueAtTime(hz,t).exponentialRampToValueAtTime(end,t+length)
  amp.gain.setValueAtTime(0,t).linearRampToValueAtTime(level,t+.011)
   .exponentialRampToValueAtTime(.0001,t+length)
  tone.connect(amp).connect(master);tone.start(t);tone.stop(t+length)
 }
 if(ignition)cue(156,63,.033,.17)
 let blocked=false,lastHit=-1,lastSpeed=0,nextPing=0
 function update(s:DriveSound,dt:number){
  const t=ctx.currentTime,km=abs(s.speed)*3.6,u=unit(km/boostKmh)
  const target=(param:AudioParam,value:number,tau=.075)=>param.setTargetAtTime(value,t,tau)
  if(s.impact){cue(132,51,.075,.16);cue(205,540,.035,.27)}
  if(s.reverse&&!s.blocked&&s.gap<2.1&&km>.15&&t>nextPing){
   cue(980,980,.023,.115);nextPing=t+.15+.29*s.gap
  }
  if(s.blocked&&!blocked&&t-lastHit>.72){
   lastHit=t
   if(s.reverse)cue(1024,1024,.026,.21)
   if(lastSpeed>.2)cue(135,46,.034+.058*unit(lastSpeed/24),.19)
  }
  lastSpeed=km;blocked=s.blocked
  const load=s.brake||blocked?0:unit(s.throttle)*(.16+.84*unit(abs(s.accel)/2))
  const idle=815+11*sin(6*t)+7*sin(13*t)
  const flare=ignition?735*exp(-8*abs(t-start-.23)):0
  const rpm=idle+km*31+340*load+flare
  target(motor.rate,rpm/1500,.055)
  target(motor.volume,.058+.048*load+.015*u+.00005*flare,.05)
  const rolling=Math.sqrt(u),braking=s.brake?unit(km/11):0
  target(tyres.hz,200+335*u)
  target(tyres.volume,.099*rolling+.024*braking)
  target(spray.hz,braking?1230:2150)
  target(spray.volume,(s.wet?.052:.01)*rolling+.03*braking)
 }
 function stop(){
  const t=ctx.currentTime
  master.gain.setTargetAtTime(0,t,.009)
  for(const layer of [motor,tyres,spray])layer.src.stop(t+.07)
  motor.src.onended=()=>master.disconnect()
 }
 return {update,stop}
}

export function createEngineAudio(steps:ReturnType<typeof makeFootsteps>){
 let clips:ReturnType<typeof samples>|undefined,voice:ReturnType<typeof mixer>|undefined
 let started=false
 function pause(){voice?.stop();voice=undefined}
 function update(s:DriveSound,dt:number){
  if(!s.driving){started=false;pause();return}
  const ctx=steps.context
  if(!ctx){pause();return}
  voice??=mixer(ctx,clips??=samples(ctx),!started&&abs(s.speed)<.4)
  started=true
  voice.update(s,dt)
 }
 return {update,pause}
}
