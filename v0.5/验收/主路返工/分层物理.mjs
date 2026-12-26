import {browser,read,table,save,next} from './浏览器.mjs'
const layers=await read('../../expansion/world/layers5.json'),doors=await read('../../expansion/world/arcade13.json')
await browser('分层物理',5294,async({p,rep,check,snap})=>{
 const details=await p.evaluate(({layers,doors})=>{
   const q=quanzhou,m=quanzhouMap,roads=q.sceneGeometry.roads,visual=m.transport().layers
   const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
   const rows=layers.map(l=>{
     const h=l.heights,points=l.deck
     const match=s=>s.id===l.id&&s.kind===l.kind&&eq(s.heights,h)&&eq(s.path??s.deck??s.points,points)
     const r={id:l.id,kind:l.kind,start:l.start,end:l.end,visual:visual.filter(match).length,scene:roads.filter(match).length,runtime:q.layers.filter(match).length,n:0,under:0,maxError:0,maxJump:0,ok:false}
     for(const reverse of [false,true]){
       let y=0
       const ps=reverse?[...points].reverse():points,hs=reverse?[...h].reverse():h
       for(let k=1;k<ps.length;k++){
         const [x,z]=ps[k-1],[a,b]=ps[k],len=Math.hypot(a-x,b-z),n=Math.max(1,Math.ceil(len/.1))
         for(let i=k===1?0:1;i<=n;i++){
           const u=x+(a-x)*i/n,v=z+(b-z)*i/n,expected=hs[k-1]+(hs[k]-hs[k-1])*i/n,now=q.layerFloorAt(u,v,y)
           const err=Math.abs(now-expected),jump=Math.abs(now-y)
           const ground=q.floorAt(u,v),clear=q.isWalkable(u,v)
           if(!Number.isFinite(now)||err>.01||jump>.54||!clear)r.bad??={u,v,y,now,expected,ground,clear,reverse}
           if(l.kind==='overpass'&&expected>1.5){
            if(q.layerFloorAt(u,v,0)!==undefined||Math.abs(ground||0)>.5)r.bad??={u,v,ground,expected,reverse,reason:'上下层串接'}
            r.under++
           }
           r.n++;r.maxError=Math.max(r.maxError,err);r.maxJump=Math.max(r.maxJump,jump);y=now
          }
       }
     }
     r.ok=r.visual===1&&r.scene===1&&r.runtime===1&&!r.bad
     return r
   })
   const contacts=doors.doorFaces.map(({id,door,anchor})=>{
     const r=q.getBuildingLink(id),link=m.building(id).link
     const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
     const away=dist(door,anchor),off=dist(door,r.path[0])
     const a=q.inspectPath(r.path,.05),b=q.inspectPath([...r.path].reverse(),.05)
     return {id,away,off,street:r.roadId,entrance:r.path[0],exit:r.path.at(-1),meters:a.distance,steps:a.samples+b.samples,ok:eq(r.path,link.path)&&r.roadId==='base:571'&&off<.005&&Math.abs(away-1.2)<.01&&a.ok&&b.ok}
   })
   return {rows,contacts}
 },{layers,doors})
 Object.assign(rep,details)
 const bad=rep.rows.filter(r=>!r.ok)
 rep.info={layers:rep.rows.length,bad:bad.length,footbridge:rep.rows.filter(r=>r.kind==='footbridge').length,overpass:rep.rows.filter(r=>r.kind==='overpass').length,underAqueduct:rep.rows.filter(r=>r.kind==='underAqueduct').length,probes:rep.rows.reduce((s,r)=>s+r.n,0),lower:rep.rows.reduce((s,r)=>s+r.under,0),doors:rep.contacts.filter(r=>r.ok).length}
 check(rep.rows.length===39&&!bad.length,'分层异常 '+JSON.stringify(bad.slice(0,2)))
 check(rep.info.doors===2,'门廊异常 '+JSON.stringify(rep.contacts))
 await table('分层物理',[['编号','方式','起点米','终点米','地图','场景','运行时','双向测点','下层测点','最大高度误差米','最大一步高差米','核验'],...rep.rows.map(r=>[r.id,r.kind,r.start,r.end,r.visual,r.scene,r.runtime,r.n,r.under,r.maxError,r.maxJump,r.ok])])
})
