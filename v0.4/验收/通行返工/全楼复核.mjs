import {run,read,label,baseline as base} from './实机环境.mjs'
const list=await read(label+'/全量通行清单.json')
await run('全楼复核',async({p,rep,check,table,json})=>{
 const keys=new Set(list.map(r=>(r.poi?'poi:':'building:')+r.id)),original=[...base.allBuildings.map(id=>'building:'+id),...base.allPoi.map(r=>'poi:'+r.id)],target=new Set(base.buildings.map(b=>b.id))
 rep.missing=original.filter(id=>!keys.has(id))
 const rows=rep.rows=[]
 check(!rep.missing.length&&keys.size===list.length,'原始记录丢失或重复')
 for(let i=0;i<list.length;i+=350){
  const results=await p.evaluate(items=>{
   const q=window.quanzhou
   const d=([a,b],[x,z])=>Math.hypot(x-a,z-b)
   return items.map(({id,entry,road,path,type,poi})=>{
    const r={id,type,route:!!road&&path.length>=2,poi,ground:0,wall:0,body:0,height:0,probes:0,length:0}
    let last=null
    if(!r.route)return r
    r.delta=d(path[0],entry)
    for(let k=1;k<path.length;k++){
     const [x,z]=path[k-1],[u,v]=path[k],len=d(path[k-1],path[k]),n=Math.max(1,Math.ceil(len/.2))
     r.length+=len
     for(let j=k===1?0:1;j<=n;j++){
      const a=x+(u-x)*j/n,b=z+(v-z)*j/n
      const {floor:h,blocked}=q.probePoint(a,b),body=!q.isWalkable(a,b),height=Number.isFinite(h)&&Number.isFinite(last)&&Math.abs(last-h)>.54
      r.probes++;last=h
      if(blocked)r.wall++
      if(!Number.isFinite(h))r.ground++
      if(body)r.body++
      if(height)r.height++
      if(blocked||body||height||!Number.isFinite(h))r.at??=[a,b]
     }
    }
    return r
   })
  },list.slice(i,i+350))
  for(const r of results){r.target=target.has(r.id);r.ok=!!r.route&&!r.body&&!r.ground&&!r.height&&!r.wall&&r.delta<=.025;rows.push(r)}
  if(i%2100===0)await json('全楼复核进度',{count:rows.length,bad:rows.filter(r=>!r.ok).length})
 }
 const bad=rows.filter(r=>!r.ok)
 const count=f=>rows.filter(f).length
 rep.info={buildings:count(r=>!r.poi),pois:count(r=>r.poi),probes:rows.reduce((s,r)=>s+r.probes,0),pending:bad.length,failedTargets:bad.filter(r=>r.target).length,routeAbsent:count(r=>!r.route),player:count(r=>r.body),ground:count(r=>r.ground),wall:count(r=>r.wall),jump:count(r=>r.height),off:count(r=>r.delta>.025)}
 check(!bad.length,'全量复查未通过 '+bad.length+' '+bad.slice(0,5).map(r=>r.id))
 const csv=[['编号','分类','属返工清单','有接线','长度米','入口误差','检测点数','步行受阻','墙体余量不足','无地面','高度跳变','首次异常坐标','通过'],...rows.map(r=>[r.id,r.type,r.target,r.route,r.length.toFixed(2),r.delta?.toFixed(4),r.probes,r.body,r.wall,r.ground,r.height,r.at,r.ok])]
 await table('全楼复核',csv)
 await table('全楼复核异常',csv.filter((a,i)=>!i||!a.at(-1)))
},5223)
