// Clip the OSM centreline against the actual playable map. Keep doorways and
// lane widths open even when the city infill differs from the historic plan.
import {readFile,writeFile} from 'node:fs/promises'
const dir='tools/heritage/'
const chain=JSON.parse(await readFile(dir+'chongwu.json','utf8')).ways['837879529'].points
const world=JSON.parse(await readFile('expansion/world/sceneGeometry.json','utf8'))
const boxes=[],lanes=[]
const borders=ps=>{
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
 for(const [x,z] of ps){x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z)}
 return {x0,z0,x1,z1}
}
const near=b=>b.x0<35184&&b.x1>34160&&b.z0<4360&&b.z1>3660
for(const b of world.buildings){const bb=borders(b.ring);if(near(bb))boxes.push({...bb,id:b.id,ps:b.ring})}
for(const r of world.roads){
 for(let i=1;i<r.points.length;i++){
  const ps=[r.points[i-1],r.points[i]],bb=borders(ps)
  if(near(bb))lanes.push({...bb,id:r.id,ps,margin:r.width*.5+2.69})
 }
}
const gates=[[35142.767,3974.8265,9.24],[...chain[36],9.23],[...chain[47],9.99],[...chain[13],9.23]]
const overlap=(x,z,item,d)=>x>=item.x0-d&&x<=item.x1+d&&z>=item.z0-d&&z<=item.z1+d
function tooClose(x,z,[a,b],[c,d],r){
 const w=c-a,h=d-b,len=w*w+h*h
 const t=len?Math.min(1,Math.max(0,((x-a)*w+(z-b)*h)/len)):0
 return Math.hypot(a+t*w-x,b+t*h-z)<r
}
function obstruction(x,z){
 for(const [a,b,d] of gates)if(Math.hypot(x-a,z-b)<d)return 'gate'
 for(const r of lanes)if(overlap(x,z,r,r.margin)&&tooClose(x,z,...r.ps,r.margin))return r.id
 for(const b of boxes){
  if(!overlap(x,z,b,2.73))continue
  let within=false
  for(let i=0;i<b.ps.length;i++){
   const p=b.ps[i],q=b.ps[(i+1)%b.ps.length]
   if(tooClose(x,z,p,q,2.73))return b.id
   if((p[1]>z)!==(q[1]>z)&&x<(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0])within=!within
  }
  if(within)return b.id
 }
 return ''
}
const segments=[],gaps=[]
let total=0,covered=0
const round=x=>Number(x.toFixed(4))
for(let i=1;i<chain.length;i++){
 const [x,z]=chain[i-1],[u,v]=chain[i],len=Math.hypot(u-x,v-z),steps=Math.ceil(len*5)
 const point=t=>[x+(u-x)*t/steps,z+(v-z)*t/steps]
 total+=len
 for(let j=0;j<steps;){
  const cause=obstruction(...point(j+.5))
  const start=j++
  while(j<steps&&obstruction(...point(j+.5))===cause)j++
  const d=(j-start)*len/steps
  if(cause||d<1.2){
   if(cause!=='gate')gaps.push({at:point((start+j)/2).map(round),metres:round(d),reason:cause||'short'})
   continue
  }
  const n=Math.ceil(d/100)
  for(let t=0;t<n;t++){
   const [a,b]=point(start+(j-start)*(t+.5)/n)
   segments.push({x:a,z:b,a:Math.atan2(v-z,u-x),w:d/n})
  }
  covered+=d
 }
}
const blocks=[]
for(const seg of segments){
 const last=blocks.at(-1)
 if(!last||last.length+seg.w>196||Math.hypot(seg.x-last.end.x,seg.z-last.end.z)>111)blocks.push({length:0,segments:[]})
 const block=blocks.at(-1)
 block.length+=seg.w;block.end=seg;block.segments.push(seg)
}
const groups={}
for(const [i,group] of blocks.entries()){
 const x=round(group.segments.reduce((a,b)=>a+b.x*b.w,0)/group.length)
 const z=round(group.segments.reduce((a,b)=>a+b.z*b.w,0)/group.length)
 const id='wall'+String(i+1).padStart(2,'0')
 groups[id]={x,z,length:round(group.length),segments:group.segments.map(p=>[p.x-x,p.z-z,p.w,p.a].map(round))}
}
const data={source:'OpenStreetMap way 837879529, © OpenStreetMap contributors, ODbL 1.0',total:round(total),covered:round(covered),gaps,groups}
await writeFile(dir+'chongwu-plan.json',JSON.stringify(data,null,2)+'\n')
console.log({total,covered,gaps:gaps.length,blocks:blocks.length})
console.log(gaps.slice(0,6))
