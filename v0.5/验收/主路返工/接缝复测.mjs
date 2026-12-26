import {read,save,table,dir} from './浏览器.mjs'
import {mkdir} from 'node:fs/promises'
await mkdir(dir,{recursive:true})
const routes=await read('../../src/roadRouterLinks.json'),cross=await read('../../tests/geo/crossings.json')
const {roads}=await read('../../expansion/world/sceneGeometry.json')
const map=new Map(),eps=.001,key=(x,z)=>x*65536+z
for(const {id,points,width} of roads){
 const cap=/^(region|base|approach):/.test(id)?Math.min(.26*width,.475):0
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,n=Math.hypot(dx,dz)
  if(n<.001)continue
  const seg={x,z,ax:dx/n,az:dz/n,len:n,rad:width/2,cap,id},slack=width/2+1
  for(let a=Math.floor((Math.min(x,u)-slack)/64);a<=Math.floor((Math.max(x,u)+slack)/64);a++)
   for(let b=Math.floor((Math.min(z,v)-slack)/64);b<=Math.floor((Math.max(z,v)+slack)/64);b++){
    const k=key(a,b);if(!map.has(k))map.set(k,[]);map.get(k).push(seg)
   }
 }
}
const gaps=[]
for(const {id,points} of [...routes,...cross])for(let i=1;i<points.length;i++){
 const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,n=Math.hypot(dx,dz)
 if(n<eps)continue
 const spans=[],grid=new Set()
 for(let a=Math.floor(Math.min(x,u)/64);a<=Math.floor(Math.max(x,u)/64);a++)
  for(let b=Math.floor(Math.min(z,v)/64);b<=Math.floor(Math.max(z,v)/64);b++)
   for(const seg of map.get(key(a,b))??[])grid.add(seg)
 for(const seg of grid){
  const {ax,az,len,rad,cap}=seg
  const X=x-seg.x,Z=z-seg.z
  let lo=0,hi=n
  function clip(start,rate,min,max){
   if(Math.abs(rate)<1e-12)return start>=min&&start<=max
   const a=(min-start)/rate,b=(max-start)/rate
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
   return hi>=lo
  }
  if(!clip(X*ax+Z*az,(dx*ax+dz*az)/n,-cap-eps,len+cap+eps))continue
  if(!clip(-X*az+Z*ax,(-dx*az+dz*ax)/n,-rad-eps,rad+eps))continue
  spans.push({lo,hi,base:seg.id})
 }
 const at=t=>[x+dx*t/n,z+dz*t/n]
 let end=0,before=''
 const record=(a,b,after)=>{if(b-a>eps)gaps.push({id,index:i-1,start:a,end:b,size:b-a,a:at(a),b:at(b),before,after})}
 for(const s of spans.sort((a,b)=>a.lo-b.lo)){
  if(s.lo>end)record(end,s.lo,s.base)
  if(s.hi>end){end=s.hi;before=s.base}
 }
 record(end,n,'')
}
const summary={lines:routes.length+cross.length,miss:new Set(gaps.map(g=>g.id)).size,gaps:gaps.length,total:gaps.reduce((n,g)=>n+g.size,0),over10cm:gaps.filter(g=>g.size>.1).length,max:Math.max(0,...gaps.map(g=>g.size))}
await save('接缝复测',{summary,gaps})
await table('接缝复测',[['接路编号','线段序号','起点米','终点米','空缺米','起点坐标','终点坐标','前路面','后路面'],...gaps.map(q=>[q.id,q.index,q.start,q.end,q.size,q.a,q.b,q.before,q.after])])
console.log(summary)
