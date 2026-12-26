import {browser,read,table,opt} from './浏览器.mjs'
const links=await read('../../src/roadRouterLinks.json'),streams=await read('../../tests/geo/crossings.json')
const list=[...links.map((r,i)=>({id:r.id,points:r.points,kind:i<19?'保留步道':'推估步道',source:r.source})),...streams.map(r=>({id:r.id,kind:'连续道路过水',points:r.points,source:'OSM '+r.road+' / '+r.water}))]
await browser('联络路面',5266,async({p,rep,check})=>{
 const rows=await p.evaluate(list=>{
  const q=quanzhou,g=q.sceneGeometry
  const data=new Map(),key=(i,j)=>i*65536+j
  for(const {id,points,width} of g.roads){
   const pad=/^(base|region|approach):/.test(id)?Math.min(.475,.26*width):0
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,n=Math.hypot(dx,dz)
    if(n<.001)continue
    const e=[x,z,dx/n,dz/n,n,width/2,pad],p=width/2+1
    for(let a=Math.floor((Math.min(x,u)-p)/64);a<=Math.floor((Math.max(x,u)+p)/64);a++)
     for(let b=Math.floor((Math.min(z,v)-p)/64);b<=Math.floor((Math.max(z,v)+p)/64);b++){
       const k=key(a,b)
       if(!data.has(k))data.set(k,[])
       data.get(k).push(e)
     }
   }
  }
  const paved=(x,z)=>(data.get(key(Math.floor(x/64),Math.floor(z/64)))??[]).some(([a,b,u,v,l,w,p])=>{
   const h=(x-a)*u+(z-b)*v
   return h>=-p-.001&&h<=l+p+.001&&Math.abs((z-b)*u-(x-a)*v)<=w+.001
  })
  return list.map(({id,kind,points,source})=>{
   const forward=q.inspectPath(points,.2),back=q.inspectPath([...points].reverse(),.2)
   let n=0,miss=0,len=0,first
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],l=Math.hypot(u-x,v-z),count=Math.max(1,Math.ceil(l/.2))
    for(let j=i===1?0:1;j<=count;j++){
     const a=x+(u-x)*j/count,b=z+(v-z)*j/count
     n++
     if(!paved(a,b)){miss++;first??=[a,b]}
    }
    len+=l
   }
   return {id,kind,source,len,n,miss,first,ground:forward.ok&&back.ok,problem:forward.ok?(back.ok?'':back):forward,ok:forward.ok&&back.ok&&!miss}
  })
 },list)
 const bad=rows.filter(r=>!r.ok)
 rep.rows=rows;rep.info={total:rows.length,stream:streams.length,links:links.length,samples:rows.reduce((s,r)=>s+r.n,0),failed:bad.length,ground:bad.filter(b=>!b.ground).length,painting:bad.filter(b=>b.miss).length}
 check(!bad.length,'联络段未通过 '+bad.slice(0,5).map(t=>t.id))
 await table('联络路面',[['编号','类型','来源说明','长度米','测点','双向通行','缺铺点','首缺铺点','结果'],...rows.map(t=>[t.id,t.kind,t.source,t.len.toFixed(3),t.n,t.ground,t.miss,t.first,t.ok])])
})
