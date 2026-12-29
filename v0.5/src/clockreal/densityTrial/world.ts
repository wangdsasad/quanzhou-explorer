import type {Plot} from '../neighborhoodMap'
import {sector} from '../neighborhoodMap'
import type {House} from './art'
import type {Cell} from './index'

type Block={plots:Plot[],cells:Map<number,Cell>}
type Index={v:number,cells:Record<number,string>}

// A sector includes its four 96 m building tiles and the paths painted
// into the shared ground mask. Avoid unpacking a city of JS objects on boot.
// Active tiles are kept alive independently of the decode cache.
export function worldBlocks(source:string,local:Map<number,Plot[]>,samples:Map<number,Cell>){
 const index=JSON.parse(source) as Index
 if(index.v!==1)throw Error('楼后补密索引版本不匹配')
 const cache=new Map<number,Block>()
 function decode(k:number){
  const cached=cache.get(k)
  if(cached)return cached
  const packed=index.cells[k]
  if(!packed)return
  const i=Math.round(k/65536),j=k-i*65536
  const raw=atob(packed),bytes=new Uint8Array(raw.length)
  for(let n=0;n<bytes.length;n++)bytes[n]=raw.charCodeAt(n)
  const view=new DataView(bytes.buffer)
  const plots=local.get(k)?.slice()??[],cells=new Map<number,Cell>()
  for(let n=0;n<bytes.length;n+=14){
   const type=bytes[n]&15,zone=bytes[n+1]&15
   const x=i*192+view.getUint16(n+2,true)/10,z=j*192+view.getUint16(n+4,true)/10
   const entry:House={type,zone,x,z,w:view.getUint16(n+6,true)/100,d:view.getUint16(n+8,true)/100,
     a:view.getInt16(n+10,true)/10000,seed:view.getUint16(n+12,true),floors:bytes[n]>>4,row:bytes[n+1]>>4}
   plots.push(entry)
   if(type!==1)continue
   const u=Math.floor(x/96),v=Math.floor(z/96),id=sector(u,v)
   let tile=cells.get(id)
   if(!tile){
    const sample=samples.get(id)
    tile={x:u*96+48,z:v*96+48,build:sample?.build.slice()??[],old:sample?.old??[],survey:sample?.survey}
    cells.set(id,tile)
   }
   tile.build.push(entry)
  }
  if(cache.size>=96)cache.delete(cache.keys().next().value!)
  const block={plots,cells}
  cache.set(k,block)
  return block
 }
 return {
  get(k:number){return decode(k)?.plots??local.get(k)},
  tile(i:number,j:number){
   const id=sector(i,j)
   return decode(sector(Math.floor(i/2),Math.floor(j/2)))?.cells.get(id)??samples.get(id)
  }
 }
}
