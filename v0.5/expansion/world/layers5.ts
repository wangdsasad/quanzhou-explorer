import type {Pair} from '../../src/geometry'
import raw from './layers5.json?raw'

export type Passage5={
 id:string, structureId?:string, kind:'underAqueduct'|'overpass'|'footbridge', width:number,
 points:Pair[], start:number, end:number, rise:number, ramp:number,
 deck:Pair[], heights:number[], source:string, streetIds?:string[],
 aqueduct?:{points:Pair[],width:number,baseY:number,waterY:number,wayId:number}
}
export const layers5:Passage5[]=JSON.parse(raw)
type Edge={x:number,z:number,c:number,s:number,len:number,r:number,y:number,dy:number,water:boolean}
const cells=new Map<number,Edge[]>()
const bin=(v:number)=>Math.floor(v/64)
const key=(a:number,b:number)=>a*65536+b
for(const layer of layers5){
 const {deck,heights,width}=layer
 if(deck.length!==heights.length||deck.length<2||!(width>1&&width<=10))throw Error('Invalid passage '+layer.id)
 for(let i=1;i<deck.length;i++){
  const [x,z]=deck[i-1],[u,v]=deck[i],len=Math.hypot(u-x,v-z),r=width/2-.08,dy=heights[i]-heights[i-1]
  if(!(len>0)||Math.abs(dy/len)>.351||!Number.isFinite(dy))throw Error('Invalid passage grade '+layer.id)
  const edge={x,z,c:(u-x)/len,s:(v-z)/len,len,r,y:heights[i-1],dy,water:layer.kind!=='overpass'}
  for(let a=bin(Math.min(x,u)-r);a<=bin(Math.max(x,u)+r);a++)
   for(let b=bin(Math.min(z,v)-r);b<=bin(Math.max(z,v)+r);b++){
    const k=key(a,b),row=cells.get(k)??[]
    row.push(edge);cells.set(k,row)
   }
 }
}
// Project only onto the actual finite mesh panels. End caps do not extend
// beyond a landing. At a corner use the nearest centreline, not load order.
function sample(x:number,z:number,previousY:number|undefined,waterOnly:boolean){
 const rows=cells.get(key(bin(x),bin(z)))
 if(!rows)return
 let height:number|undefined,best=Infinity
 for(const e of rows){
  if(waterOnly&&!e.water)continue
  const u=x-e.x,v=z-e.z,d=u*e.c+v*e.s
  if(d<-.000001||d>e.len+.000001)continue
  const side=Math.abs(v*e.c-u*e.s)
  if(side>e.r)continue
  const y=e.y+e.dy*Math.max(0,Math.min(1,d/e.len))
  const diff=previousY===undefined?0:Math.abs(y-previousY)
  if(diff>.54)continue
  const cost=side+diff*.1
  if(cost<best){best=cost;height=y}
 }
 return height
}
/** Current-level motion. A walker on a lower road cannot step up to a high deck. */
export const layerFloor=(x:number,z:number,previousY?:number)=>sample(x,z,previousY,false)
/** Stateless floor probes keep the original ground below road overpasses. */
export const waterLayerFloor=(x:number,z:number)=>sample(x,z,undefined,true)
