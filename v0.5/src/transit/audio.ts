import spoken from './voice.json?raw'
import type {RideOptions} from './ride'

type Atmosphere=Pick<RideOptions,'area'|'rain'|'night'|'retro'|'variant'>
type Curve=[number,number][]

// Keep announcements in the offline file. Decode just the chosen clip, so a
// browser without a Mandarin speech engine sounds the same as a desktop PC.
let clips:Record<string,string>|undefined
export function busAudio(ctx:BaseAudioContext,stop:string,offset:number,scene?:Atmosphere){
 const nodes:AudioScheduledSourceNode[]=[]
 const master=ctx.createGain(),bed=ctx.createGain()
 bed.connect(master)
 master.connect(ctx.destination)
 const start=ctx.currentTime
 master.gain.setValueAtTime(offset>0?0:.8,start).linearRampToValueAtTime(.8,start+.012)
 // On resume, start partway through the ramp instead of replaying the
 // previous keyframe. Use one clock for the road, weather and voice.
 function curve(param:AudioParam,keys:Curve){
  let [last,value]=keys[0]
  for(const [time,next] of keys.slice(1)){
   if(time>offset){
    if(last<=offset)param.setValueAtTime(value+(next-value)*(offset-last)/(time-last),start)
    param.linearRampToValueAtTime(next,start+time-offset)
   }
   last=time;value=next
  }
  if(last<=offset)param.setValueAtTime(value,start)
 }
 function play(node:AudioScheduledSourceNode,at:number,length:number){
  if(at+length<=offset)return
  nodes.push(node)
  const t=start+Math.max(0,at-offset)
  if(node instanceof AudioBufferSourceNode)node.start(t,Math.max(0,offset-at))
  else node.start(t)
  node.stop(start+at+length-offset)
 }
 function tone(at:number,hz:number,level:number,length:number,end=hz,out:AudioNode=master){
  if(at<offset)return
  const osc=ctx.createOscillator(),gain=ctx.createGain()
  const t=start+at-offset
  gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(level,t+.012)
   .exponentialRampToValueAtTime(.0001,t+length)
  osc.frequency.setValueAtTime(hz,t).exponentialRampToValueAtTime(end,t+length)
  osc.connect(gain).connect(out)
  play(osc,at,length)
 }
 // A repeatable, non-looping noise bed keeps rain and passing vehicles
 // in the same place when the player opens the stop picker.
 const variant=scene?.variant??0
 let seed=5321+variant*71
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const noise=ctx.createBuffer(1,7*16000,16000)
 const pcm=noise.getChannelData(0)
 for(let i=0;i<pcm.length;i++)pcm[i]=rand()*2-1
 function wash(hz:number,q:number,levels:Curve,buffer=noise){
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  source.buffer=buffer;filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
  curve(gain.gain,levels)
  source.connect(filter).connect(gain).connect(bed)
  play(source,0,7)
 }
 function hiss(at:number){
  if(at<offset)return
  const source=ctx.createBufferSource(),band=ctx.createBiquadFilter(),gain=ctx.createGain()
  source.buffer=noise;band.type='bandpass';band.frequency.value=1640;band.Q.value=.78
  const t=start+at-offset
  gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(.16,t+.075)
   .exponentialRampToValueAtTime(.0003,t+.62)
  source.connect(band).connect(gain).connect(master)
  play(source,at,.65)
  tone(at+.49,112,.13,.23,54)
 }
 if(scene?.retro){
  // Short, inharmonic metal strike on the heritage bus.
  tone(.34,814,.073,.76,810);tone(.34,1737,.033,.39);tone(.34,2892,.014,.14)
 }else tone(.34,1290,.085,.25)
 hiss(.52);hiss(5.86)
 const motor=ctx.createOscillator(),road=ctx.createBufferSource(),bass=ctx.createBiquadFilter(),vol=ctx.createGain()
 road.buffer=noise;bass.type='lowpass';bass.frequency.value=300
 motor.connect(vol);road.connect(bass).connect(vol);vol.connect(bed)
 curve(motor.frequency,[[0,43],[1.25,48],[2.85,96],[4.33,90],[5.8,43]])
 curve(vol.gain,[[0,0],[1.25,.016],[2.85,.045],[4.33,.028],[5.8,.016],[6.6,0]])
 play(motor,0,6.7);play(road,0,6.7)
 if(scene){
  const water=scene.area==='coast'||scene.area==='lake'||scene.area==='river'
  const pass=2.2+variant*.39
  if(water){
   const wind=scene.area==='coast'?.087:scene.area==='river'?.068:.041
   wash(370,.66,[[0,0],[.25,wind],[1,.018],[pass,wind],[pass+.7,.023],[4.6,wind],[5.8,.014],[6.42,wind],[7,0]])
   wash(1360,.77,[[0,0],[.29,.021],[1,.004],[pass+.2,.026],[4.8,.007],[6.6,.024],[7,0]])
  }else{
   // Tire swoosh and low body resonance as a vehicle passes the window.
   const peak=scene.night?.044:scene.area==='city'?.083:.062
   wash(620,.78,[[0,0],[pass-.65,0],[pass-.14,peak*.41],[pass,peak],[pass+.2,peak*.56],[pass+.93,0]])
   wash(156,1.55,[[0,0],[pass-.74,0],[pass+.08,peak*1.9],[pass+.81,0]])
  }
  // Two soft axle impacts as the bus crosses a bridge joint or a raised seam.
  const joint=1.85+variant*.26
  for(const time of [joint,joint+.34])tone(time,128,.034,.125,53,bed)
  if(scene.rain){
   wash(1510,.7,[[0,0],[.13,.052],[1.1,.025],[3.5,.035],[5.9,.025],[6.51,.052],[7,0]])
   const drops=ctx.createBuffer(1,pcm.length,noise.sampleRate),taps=drops.getChannelData(0)
   let amp=0
   for(let i=0;i<taps.length;i++){
    if(rand()<.002)amp=.27+.73*rand()
    taps[i]=pcm[i]*(amp*=.994)
   }
   wash(910,2.4,[[0,0],[.13,.21],[6.65,.21],[7,0]],drops)
  }
 }
 clips??=JSON.parse(spoken) as Record<string,string>
 const bytes=atob(clips[stop]),buf=ctx.createBuffer(1,bytes.length/2,16000)
 const data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++){
  const word=bytes.charCodeAt(i*2)+256*bytes.charCodeAt(i*2+1)
  data[i]=(word>32767?word-65536:word)/32768
 }
 const call=ctx.createBufferSource(),gain=ctx.createGain()
 call.buffer=buf;gain.gain.value=.96
 call.connect(gain).connect(master)
 const at=6.36-buf.duration
 curve(bed.gain,[[0,1],[at-.45,1],[at-.15,.37],[6.27,.37],[6.52,1]])
 tone(at-.31,880,.065,.32);tone(at-.14,660,.052,.35)
 play(call,at,buf.duration)
 let stopped=false
 return ()=>{
  if(stopped)return
  stopped=true
  const t=ctx.currentTime
  master.gain.cancelScheduledValues(t)
  master.gain.setTargetAtTime(0,t,.008)
  for(const node of nodes)node.stop(t+.04)
  window.setTimeout(()=>master.disconnect(),90)
 }
}
