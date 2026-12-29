import type {Movement} from './junctions'

// Simulation seconds, independent of rendering speed, time-of-day and LOD.
// Each axis receives 20 s green, 3 s amber, then 2 s all red.
export function signalState(axis:number,time:number){
 const t=(time+axis*25)%50
 return t<20?'green':t<23?'amber':'red'
}
export function crossingPace(g:Movement){
 return g.phase!==undefined&&g.leave-g.enter>16?1.38:1.03
}
export function pedestrianGreen(g:Movement,time:number){
 return g.phase===undefined||(time+g.phase*25)%50+(g.leave-g.enter)/crossingPace(g)+2<=20
}
export function motorGreen(g:Movement,time:number){
 return g.phase===undefined||signalState(g.phase,time)==='green'
}
