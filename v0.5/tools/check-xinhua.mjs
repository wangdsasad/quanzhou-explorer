// Pure index regression. No renderer, generator, or scene writes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inXinhua,xinhuaPoint,roadsInCell} from '../src/infillRoads.ts'
const key=(i,j)=>i*65536+j
const example=new Map([[key(-3,-3),[1,2]],[key(-1,-1),[1,3]],[key(0,0),[4]]])
assert.deepEqual([...roadsInCell(example,key,-1,-1,192,64)],[1,2,3])
assert.deepEqual([...roadsInCell(example,key,0,0,192,64)],[4])
for(const [s,t,ok] of [[-2,13,false],[10,6,true],[150,28,true],[264,27,true],[299,2,true],[310,8,false],[163,-20,false],[152,81,false]]){
 const {x,z}=xinhuaPoint(s,t)
 assert.equal(inXinhua(x,z),ok)
}
const roads=['public/region.json','../v0.3/expansion/geo/base.json','expansion/region5/base.json']
 .flatMap(p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,'')).roads)
const grid=new Map(),all=new Map()
let before=0,total=0,pilot=0
for(const [i,[w,k,b,pts]] of roads.entries()){
 if(b||k>1||w>13)continue
 const step=44+(i*13)%17,phase=((i*7919)%1000)/1000*step,pad=w/2+1
 let route=0
 for(let j=1;j<pts.length;j++){
  const [x,z]=pts[j-1],[u,v]=pts[j],n=Math.hypot(u-x,v-z)
  if(n<.1)continue
  const pieces=Math.ceil(n/80)
  for(let q=0;q<pieces;q++){
   const lo=q/pieces,hi=(q+1)/pieces
   const a=x+(u-x)*lo,c=z+(v-z)*lo,e=x+(u-x)*hi,f=z+(v-z)*hi
   const from=route+n*lo,to=route+n*hi,line={i,j,q}
   for(let r=Math.floor((Math.min(a,e)-pad)/64);r<=Math.floor((Math.max(a,e)+pad)/64);r++)
    for(let t=Math.floor((Math.min(c,f)-pad)/64);t<=Math.floor((Math.max(c,f)+pad)/64);t++){
     const id=key(r,t)
     if(!grid.has(id))grid.set(id,[])
     grid.get(id).push(line)
    }
   for(let h=Math.ceil((from-phase)/step);h<Math.ceil((to-phase)/step);h++){
    const s=phase+h*step
    if(s<from-.001||s>=to-.001)continue
    const ratio=(s-from)/(to-from),cx=a+(e-a)*ratio,cz=c+(f-c)*ratio
    const r=Math.floor(cx/192),t=Math.floor(cz/192),id=key(r,t)
    if(!all.has(id))all.set(id,{r,t,lines:[]})
    all.get(id).lines.push(line)
    if(inXinhua(cx,cz))pilot++
    total++
   }
  }
  route+=n
 }
}
let recovered=0
for(const [id,{r,t,lines}] of all){
 const hits=roadsInCell(grid,key,r,t,192,64)
 for(const line of lines){
  if(grid.get(id)?.includes(line))before++
  if(hits.has(line))recovered++
 }
}
assert.equal(recovered,total)
assert.equal(pilot,0,'Review any new eligible minor road stations before expanding the pilot')
console.log({total,before,recovered,pilot,cells:all.size})