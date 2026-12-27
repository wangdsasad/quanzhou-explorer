import {lines,direction,type BusLine} from './routes.ts'

export type Leg={line:BusLine;from:string;to:string;via:string[];towards:string}
export type Trip=Leg[]
export const stopNames=[...new Set(lines.flatMap(line=>line.stops))]
const services=new Map(stopNames.map(name=>[name,lines.filter(line=>line.stops.includes(name))]))
export const linesAt=(name:string)=>services.get(name)??[]

function leg(line:BusLine,from:string,to:string):Leg{
 const stops=line.stops,a=stops.indexOf(from),b=stops.indexOf(to)
 const via=a<b?stops.slice(a+1,b):line.loop?
  stops.slice(a+1).concat(stops.slice(0,b)):stops.slice(b+1,a).reverse()
 return {line,from,to,via,towards:direction(line,from,to)}
}

// A stop picked from an itinerary keeps the selected line and direction.
// Never shorten the cached trip in place, even when the rider switches plans.
export function alightAt(trip:Trip,index:number,stop:string):Trip{
 const segment=trip[index]
 if(!segment||!segment.via.includes(stop))return trip
 return [...trip.slice(0,index),leg(segment.line,segment.from,stop)]
}

export function afterNextStop(trip:Trip):Trip{
 const [first,...rest]=trip,next=first.via[0]
 return next?[leg(first.line,next,first.to),...rest]:rest
}

// Index every possible one-seat ride once, including travel past the origin
// of a one-way loop. Each leg costs one boarding plus its stop count.
const incoming=new Map<string,Leg[]>()
for(const name of stopNames){
 incoming.set(name,linesAt(name).flatMap(line=>line.stops.filter(s=>s!==name).map(s=>leg(line,s,name))))
}
const cache=new Map<string,Map<string,Trip[]>>()
const length=(trip:Trip)=>trip.reduce((sum,l)=>sum+1+l.via.length,0)
function toStation(target:string){
 // Work backwards one boarding at a time. Finish a whole layer before
 // expanding it so all suffixes already have their shortest stop count.
 const options=new Map<string,Trip[]>([[target,[[]]]])
 let layer=[target]
 while(layer.length){
  const next=new Map<string,Map<BusLine,Trip>>()
  for(const dest of layer){
   const suffix=options.get(dest)![0]
   for(const ride of incoming.get(dest)!){
    if(options.has(ride.from))continue
    let starts=next.get(ride.from)
    if(!starts){starts=new Map();next.set(ride.from,starts)}
    const prior=starts.get(ride.line),trip=[ride,...suffix]
    if(!prior||length(trip)<length(prior))starts.set(ride.line,trip)
   }
  }
  for(const [stop,starts] of next)options.set(stop,[...starts.values()].sort((a,b)=>length(a)-length(b)))
  layer=[...next.keys()]
 }
 cache.set(target,options)
 return options
}
export function trips(from:string,to:string):Trip[]{
 if(from===to||!services.has(from)||!services.has(to))return []
 return (cache.get(to)??toStation(to)).get(from)??[]
}
