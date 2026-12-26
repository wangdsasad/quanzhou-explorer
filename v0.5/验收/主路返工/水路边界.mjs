import {browser,read,save,table,opt} from './浏览器.mjs'
const lines=await read('../../src/roadRouterFerries.json')
await browser('水路边界',5274,async({p,rep,check})=>{
 const rows=await p.evaluate(lines=>lines.map(({id,water,main,island})=>{
   const q=quanzhou
   const r={id,n:0,dry:0,solid:0,start:main,end:island,piers:[main,island].map(([x,z])=>q.probeSurface(x,z)),sections:[],len:0}
   let box
   for(let j=1;j<water.length;j++){
    const [x,z]=water[j-1],[u,v]=water[j],d=Math.hypot(u-x,v-z),n=Math.max(1,Math.ceil(d/.5))
    for(let k=j==1?0:1;k<=n;k++){
     const a=x+(u-x)*k/n,b=z+(v-z)*k/n,free=q.isWalkable(a,b),floor=q.floorAt(a,b)
     r.n++
     if(free)r.dry++
     if(floor!==null)r.solid++
     if(free||floor!==null){
      if(!box){box={begin:[a,b],first:r.len+d*k/n,walkable:free,floor};r.sections.push(box)}
      box.end=[a,b];box.last=r.len+d*k/n
     }else box=null
    }
    r.len+=d
   }
   r.ok=r.n>100&&r.dry===0&&r.solid===0&&r.piers.every(p=>p.walkable&&p.inBounds&&!p.clearanceWall)
   return r
 }),lines)
 rep.rows=rows
 rep.info=rows.map(r=>[r.id,r.n,r.dry,r.solid,r.sections.length,r.ok])
 check(rows.length===2&&rows.every(r=>r.ok),'水路有地面或码头不可通行')
})
