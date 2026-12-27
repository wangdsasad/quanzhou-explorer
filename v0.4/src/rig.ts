import {cast,type Avatar} from './avatar'

// Metres in player space. Scale only the articulated segments, keeping the
// ground, scooter saddle, handlebar and prop origins in world metres.
export const standard={thigh:.421,shin:.402,arm:.293,forearm:.254,hip:.094,collar:.444}
export function skeleton(a:Avatar){
 const torso=a.torso/100,width=a.width/100,legs=a.legs/100,arms=a.arms/100
 const thigh=standard.thigh*legs,shin=standard.shin*legs
 const arm=standard.arm*arms,forearm=standard.forearm*arms
 return {torso,width,legs,arms,thigh,shin,arm,forearm,
  reach:arm+forearm,step:thigh+shin,hip:standard.hip*width,
  collar:standard.collar*torso,shoulder:cast[a.jacket].shoulder*width}
}
