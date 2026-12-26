import {run,baseline as base} from './实机环境.mjs'
await run('全街细查',async({p,rep,json,table,check})=>{
 const rows=rep.rows=[]
 for(let i=0;i<base.all.length;i+=80){
  const part=await p.evaluate(ids=>{
   const q=window.quanzhou
   return ids.map(id=>{
    const {points}=q.getStreet(id)
    const r={id,n:0,blocked:0,water:0,step:0}
    let prev=null
    for(let j=1;j<points.length;j++){
     const [x,z]=points[j-1],[u,v]=points[j],n=Math.ceil(Math.hypot(u-x,v-z)/.25)
     for(let k=j===1?0:1;k<=n;k++){
      const a=x+(u-x)*k/n,b=z+(v-z)*k/n
      const {floor:h,blocked}=q.probePoint(a,b),water=!Number.isFinite(h),step=!water&&Number.isFinite(prev)&&Math.abs(prev-h)>.54
      if(water||blocked||step){r.first??=[a,b];r.last=[a,b];if(blocked)r.blocked++;if(water)r.water++;if(step)r.step++}
      r.n++;prev=h
     }
    }
    return r
   })
  },base.all.slice(i,i+80))
  rows.push(...part)
  if(i%800===0)await json('全街细查进度',{n:rows.length,bad:rows.filter(r=>r.first)})
 }
 const bad=rows.filter(t=>t.first)
 rep.info={count:rows.length,probes:rows.reduce((s,t)=>s+t.n,0),bad:bad.length,bad90:bad.filter(r=>base.blocked.includes(r.id)).length}
 check(!bad.length,'加密25厘米有异常 '+bad.map(r=>r.id.slice(-6)))
 await table('25厘米加测异常',[['编号','镇街','名称','上轮受阻','墙','无地面','高度','第一处','最后一处'],...bad.map(r=>[r.id,base.streets[r.id].town,base.streets[r.id].name,base.blocked.includes(r.id),r.blocked,r.water,r.step,r.first,r.last])])
},5226)
