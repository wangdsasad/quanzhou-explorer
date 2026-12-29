import {initialAvatar,type Avatar} from './avatar'

export const complexions=[0xffddbf,0xf6c8a6,0xf2b98d,0xde9c70,0xbd7950,0x925539,0x63392c]
export const strands=[0x211f27,0x30222a,0x55342d,0x874d30,0xae7952,0xd6a877,0xaca8a5]
export const irises=[0x302027,0x64432d,0x976434,0x73653f,0x3c6151,0x415d7e,0x59456f]
export const sections=['轮廓','五官','发型','神态','体型']
export const fields=[
 ['face','skin','faceWidth','jawWidth','chin'],
 ['eyeSize','eyeSpacing','eyeHeight','eyeTilt','eyeShape','irisColor','browShape','browTilt','noseSize','mouthWidth','mouthCurve','beard'],
 ['cut','hair','fringe','sidelocks','fringeLength','hairLayers','hairLength','hairVolume','hairSpread','curl','tailHeight','tipColor','tipMix','streakColor','streak'],
 ['expression','blush','blink'],
 ['width','waist','hips','torso','legs','arms','armWidth','legWidth','gait']
] as const
export function replaceSection(a:Avatar,from:Avatar,section:number){
 const next={...a}
 for(const key of fields[section])Reflect.set(next,key,from[key])
 return next
}
// Correlate limb widths and lengths. A random result remains a normal,
// fully editable set of parameters and never changes the player's name.
export function rollAppearance(a:Avatar,section?:number,random=Math.random):Avatar{
 const n=(min:number,max:number)=>min+Math.floor(random()*(max-min+1))
 const choose=<T,>(items:T[])=>items[n(0,items.length-1)]
 const frame=n(84,113),limb=n(90,111),eyes=n(91,132),length=n(45,86)
 const fresh:Avatar={...initialAvatar(),nickname:a.nickname,
  face:n(0,4),skin:choose(complexions),faceWidth:n(92,110),jawWidth:n(74,114),chin:n(-7,7),
  eyeSize:eyes,eyeHeight:eyes+n(-12,12),eyeTilt:n(-9,11),eyeSpacing:n(90,110),
  eyeShape:n(1,4),irisColor:choose(irises),browShape:n(1,4),browTilt:n(-12,10),
  noseSize:n(55,116),mouthWidth:n(83,124),mouthCurve:n(-12,38),beard:choose([1,1,1,1,1,2,3]),
  hair:choose(strands),cut:n(0,6),fringe:choose([1,2,2,3,4,5,6]),sidelocks:n(1,5),
  hairLength:length,hairVolume:n(82,118),hairLayers:n(2,4),hairSpread:n(77,115),
  fringeLength:n(82,111),curl:n(8,85),tailHeight:n(-15,25),
  tipColor:choose(strands),tipMix:n(0,32),streakColor:choose(strands),streak:choose([0,0,0,14,27]),
  expression:choose([0,0,1,1,2,3,5,6,7]),blush:n(0,50),blink:true,
  width:frame,waist:frame+n(-9,8),hips:frame+n(-4,10),torso:n(91,108),
  legs:limb,arms:limb+n(-6,6),legWidth:frame+n(-4,7),armWidth:frame+n(-6,9),gait:n(0,4)}
 return section===undefined?fresh:replaceSection(a,fresh,section)
}
