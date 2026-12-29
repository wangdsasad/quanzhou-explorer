// Dimensions in game metres. Keep one cross-section per source polyline,
// independent of the number of terrain cuts, drawing cells and LODs.
export type Tags={highway:string,direction:number,urban:boolean,surface:string,separated:boolean,unlit:boolean,
 restricted?:boolean,noMotor?:boolean,noBike?:boolean,noFoot?:boolean}
export type Family='trail'|'alley'|'local'|'country'|'collector'|'avenue'|'express'
export type Section={
 family:Family,kind:number,tint:number,urban:boolean,walk:boolean,direction:number,
 separated:boolean,lamps:number,side:'rail'|'garden'|'none',median:'rail'|'garden'|'none'
}
const palettes:Record<Family,number>={
 trail:0xb7a383,alley:0xd4c7ae,local:0xaaa79c,country:0x968e80,
 collector:0x828889,avenue:0x676f75,express:0x596269
}
export function section(width:number,k:number,t?:Tags):Section{
 const highway=t?.highway??'',finish=t?.surface??'',direction=t?.direction??0
 const dirt=/^(ground|sand|dirt|gravel|unpaved|earth|fine_gravel)$/.test(finish)
 const foot=/^(steps|footway|pedestrian|cycleway|bridleway|path|track)$/.test(highway)||width<3.5
 const alley=width<5||highway==='service'||highway==='living_street'
 const express=/^(motorway|trunk)(_link)?$/.test(highway)
 const urban=!!t?.urban||/^(residential|living_street|pedestrian)$/.test(highway)||!highway&&width>=5
 const family:Family=dirt?'trail':foot||alley?'alley':express?'express':
  width>=9||/^primary/.test(highway)?'avenue':width>=7?'collector':urban?'local':'country'
 const separated=t?.separated??false,walk=foot||dirt||separated
 const kind=dirt?0:finish==='asphalt'?1:foot||alley||/^(concrete|sett|paving_stones|wood)$/.test(finish)||
  k===0&&family==='local'?2:1
 const main=family==='avenue'||family==='express'
 const lamps=walk||t?.unlit||family==='alley'||family==='country'||express&&!urban?0:
  main?30:family==='collector'?36:44
 const side=walk?'none':express?'rail':main||family==='collector'&&urban?'garden':'none'
 // A separately mapped carriageway never receives a divider inside its lanes.
 const median=walk||direction||!main||highway.endsWith('_link')?'none':
  width>=12.5&&!express?'garden':width>=9.5?'rail':'none'
 return {family,kind,tint:kind===2&&family==='alley'?palettes.alley:palettes[family],
  urban,walk,direction,separated,lamps,side,median}
}

// A one-way axis describes the whole carriageway, including reversed ways.
export function lanes(width:number,direction:number){
 const count=direction?Math.max(1,Math.min(5,Math.round((width-.6)/3.3))):
  width>=19?3:width>=12.5?2:1
 const inside=direction?0:width>=12.5?.68:width>=9.5?.23:0
 const edge=width*.5-(width>=8?.39:.21)
 const pitch=(direction?edge*2:edge-inside)/count
 return {count,inside,edge,pitch}
}

// Shared physical envelopes in metres beyond the road edge. These exist
// without a scenery tile, so switching quality cannot move any path.
export const shoulder={garden:2.19,rail:.55,lamp:1.87,gardenLamp:2.16,railLamp:1.67,
 footMin:.48,footMax:1.19}
export const crossingSetback=3.5
