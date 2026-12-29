import {lanes,section,shoulder,type Tags} from '../roads/section'

export type Band={kind:'car'|'edge'|'foot',sign:number,offset:number,speed:number,
 slot:number,count:number,room:number,alley?:boolean,shared?:boolean}

// Offsets are measured in the original way's frame, never in camera space.
// The pedestrian router's forbidden bit is not a general motor vehicle ban.
export function travelBands(w:number,k:number,flags:number,t?:Tags,one=t?.direction??0,verified=false){
 const out:Band[]=[],hw=t?.highway??''
 const {family,side}=section(w,k,t)
 if(w<1.05||flags&2||t?.restricted||t?.separated||hw==='busway')return out
 // Trunks need verified connectors first. A walk prohibition alone neither
 // creates nor authorises a through road for motor traffic.
 const fast=family==='express'||/^(trunk|motorway)(_link)?$/.test(hw)
 if(fast&&(!verified||!one||one!==t?.direction||t.noMotor))return out
 const path=/^(pedestrian|footway|path|steps|cycleway|track|bridleway)$/.test(hw)
 const known=/^(residential|living_street|service|unclassified|primary|secondary|tertiary)(_link)?$/.test(hw)
 const motor=w>=(fast?3.2:5)&&!path&&family!=='trail'&&!t?.noMotor&&(!(flags&1)||known||fast)
 const rider=!fast&&!t?.noBike&&(!(flags&1)||known||hw==='cycleway')&&w>=3.5&&(!path||hw==='cycleway')
 const foot=!fast&&!(flags&1)&&!t?.noFoot&&hw!=='cycleway'
 const half=w*.5,line=lanes(w,one)
 const count=w<6?1:line.count
 for(const sign of [1,-1]){
  if(one&&sign!==one)continue
  let outside=0
  if(motor&&(w>=6||one||sign===1)){
   for(let slot=0;slot<count;slot++){
    const centre=w<6?0:(one?-line.edge:line.inside)+(slot+.5)*line.pitch
    out.push({kind:'car',offset:centre*sign,sign,speed:fast?(hw.endsWith('_link')?8.8:13.8):w>=9?8.2:w>=6?6.5:5.6,slot,count,room:0})
    outside=centre
   }
  }
  if(rider){
   const edge=half-.48
   // Where a rider cannot pass abreast of a car, both follow the same
   // outer track. Never borrow a narrow pavement to meet the spawn quota.
   const shared=!!motor&&edge-outside<1.63
   out.push({kind:'edge',offset:sign*(shared?outside:edge),sign,speed:w>=6?4.35:3.25,
    slot:0,count:1,room:0,shared})
  }
 }
 if(foot){
  const alley=!motor&&!rider||w<5
  if(alley){
   const room=Math.min(.98,Math.max(.1,w-.82))
   out.push({kind:'foot',offset:-room/2,sign:1,speed:1,slot:0,count:1,alley:true,room})
  }else{
   const limit=Math.min(shoulder.footMax,shoulder.lamp-.61,
    side==='garden'?shoulder.garden-.94:Infinity)
   for(const sign of [1,-1])out.push({kind:'foot',offset:sign*(half+shoulder.footMin),
    sign,speed:1,slot:0,count:1,room:limit-shoulder.footMin})
  }
 }
 return out
}
