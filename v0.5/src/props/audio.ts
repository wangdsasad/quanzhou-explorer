import {random} from '../geometry'

type Cue='pop'|'splash'|'light'|'lift'|'bloom'|'crackle'|'sizzle'|'pulse'
// Share the existing unlocked game context. Generate short one-shots once,
// so the offline build needs neither audio downloads nor a second mixer.
export function propSounds(context:()=>AudioContext|undefined){
 const buffers=new Map<Cue,AudioBuffer>()
 const rng=random(22878)
 const times={pop:.19,splash:.44,light:.22,lift:1.12,bloom:1.65,crackle:.09,sizzle:.46,pulse:.15}
 const gains={pop:.24,splash:.26,light:.15,lift:.13,bloom:.4,crackle:.079,sizzle:.106,pulse:.145}
 function create(ctx:AudioContext,cue:Cue){
  const duration=times[cue],rate=ctx.sampleRate
  const buffer=ctx.createBuffer(1,Math.floor(duration*rate),rate)
  const out=buffer.getChannelData(0)
  let low=0,mid=0,last=0,phase=0,crack=0
  const {sin,exp,PI,abs}=Math
  for(let i=0;i<out.length;i++){
   const t=i/rate,u=t/duration,r=rng()*2-1
   low+=(r-low)*.016;mid+=(r-mid)*.18
   if(rng()<.00054)crack=rng()
   crack*=.990
   let v=0
   if(cue==='sizzle'){
    v=(.68*r+.65*mid+2.2*low+crack*1.54*(r-mid))*sin(PI*u)**2
   }else if(cue==='pulse'){
    phase+=2*PI*(112+142*exp(-65*t))/rate
    const snaps=exp(-220*abs(t-.019))+.72*exp(-205*abs(t-.044))
    v=(.37*sin(phase)+4*low+mid)*exp(-29*t)+.49*r*exp(-120*t)
      +(.54*r+mid+2.1*low)*snaps+.25*(r+2*mid)*exp(-17*t)
   }else if(cue==='pop'){
    phase+=2*PI*(103+536*exp(-42*t))/rate
    v=(sin(phase)*.82+mid)*exp(-20*t)
   }else if(cue==='splash'){
    v=(mid*2+crack*(r-mid))*exp(-7*t)+sin(2*PI*(340*t+790*t*t))*.27*exp(-31*abs(t-.087))
   }else if(cue==='lift'){
    phase+=2*PI*(450+790*u+32*sin(16*t))/rate
    v=(mid*1.7+sin(phase)*.19)*Math.pow(1-u,.55)
   }else if(cue==='bloom'){
    const tail=exp(-3.6*t)+.37*exp(-11*abs(.173-t))+.24*exp(-8*abs(.395-t))
    v=low*7.4*tail+mid*2.4*exp(-24*t)+crack*(r-mid)*.4*exp(-1.95*t)
   }else v=(r-last)*exp(-18*t)*.5+r*crack*.71
   out[i]=Math.tanh(v)*Math.min(1,i/60,(out.length-i)/450)
   last=r
  }
  buffers.set(cue,buffer)
  return buffer
 }
 return (cue:Cue)=>{
  const ctx=context()
  if(!ctx)return
  const src=ctx.createBufferSource(),gain=ctx.createGain()
  src.buffer=buffers.get(cue)??create(ctx,cue)
  src.playbackRate.value=.94+.12*rng()
  gain.gain.value=gains[cue]
  src.connect(gain).connect(ctx.destination);src.start()
 }
}
