import type {Pair} from '../../src/geometry'
import raw from './waterCrossings.json?raw'
import dry from './waterCuts.json?raw'

type Part={index:number,a:Pair,b:Pair,start:number,end:number}
type RecordPart={roadId:string,road:number,width:number,parts:Part[]}
type Span=RecordPart&{id:string,water:number,kind:string,nodes:number[],streets:string[],wetMeters:number,points:Pair[],basis:string}
export const inferredCrossings:Span[]=JSON.parse(raw)
const cutPavement:RecordPart[]=JSON.parse(dry)
type Slice={start:number,end:number,mode:number}
type Road=[number,number,number,Pair[]]
const same=(a:Pair,b:Pair)=>a?.[0]===b[0]&&a?.[1]===b[1]
// Match the original road index *and* both survey vertices. A stale record
// must not turn some other stretch of water into a walkable surface.
export function roadSlices(roads:Road[],offset:number){
 const index=new Map<number,Map<number,Slice[]>>()
 const add=(record:RecordPart,mode:number)=>{
  const i=offset+Number(record.roadId.slice(5)),road=roads[i]
  if(!road||road[2]||road[0]!==record.width||!record.parts.every(p=>
   same(road[3][p.index],p.a)&&same(road[3][p.index+1],p.b)&&p.start>=0&&p.end>p.start&&
   p.end<Math.hypot(p.a[0]-p.b[0],p.a[1]-p.b[1])+.00001))
    throw new Error('Road surface trace mismatch '+record.roadId)
  const row=index.get(i)??new Map<number,Slice[]>()
  for(const {index:j,start,end} of record.parts){
   const pieces=row.get(j)??[]
   pieces.push({start,end,mode});row.set(j,pieces)
  }
  index.set(i,row)
 }
 for(const span of inferredCrossings)add(span,span.kind==='river'?3:2)
 for(const cut of cutPavement)add(cut,-1)
 return index
}
