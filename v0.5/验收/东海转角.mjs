import {browser,read} from './浏览器.mjs'
const routes=await read('../src/roadRouterLinks.json')
const link=routes.find(r=>r.id==='network:q5-path-d0a1927b6e842540')
const {buildings}=await read('../expansion/world/sceneGeometry.json')
const ring=buildings.find(r=>r.id==='base-lot:23').ring
await browser('东海转角',5267,async({p,rep,check})=>{
 rep.info=await p.evaluate(({link,ring})=>{
  const q=quanzhou,points=link.points
  const forward=q.inspectPath(points,.05),back=q.inspectPath([...points].reverse(),.05)
  const stats={n:0,body:0,wide:0,edge:0,wall:1e5,halfWidth:link.width/2,forward:forward.ok,back:back.ok}
  const pointGap=(x,z,[a,b],[u,v])=>{
    const dx=u-a,dz=v-b,p=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    return Math.hypot(x-a-dx*p,z-b-dz*p)
  }
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-z),n=Math.ceil(len/.01)
    for(let j=i>1?1:0;j<=n;j++){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n
      stats.n++
      stats.body+=!q.isWalkable(a,b)
      stats.wide+=q.probePoint(a,b).blocked
      const off=link.width/2-.31
      for(const s of [-1,1]){
       const X=a-s*off*(v-z)/len,Z=b+s*off*(u-x)/len
       if(!q.isWalkable(X,Z))stats.edge++
      }
      for(let k=0;k<ring.length;k++)stats.wall=Math.min(stats.wall,pointGap(a,b,ring[k],ring[(k+1)%ring.length]))
    }
  }
  return stats
 },{link,ring})
 const t=rep.info
 check(!t.body&&!t.edge&&t.wall>t.halfWidth&&t.forward&&t.back,'东海步道穿墙或人物通行失败')
})
