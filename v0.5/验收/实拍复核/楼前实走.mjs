import {browser,save,read,table,opt} from './浏览器.mjs'
const previous=await read('../旧版/原版清单.json')
await browser('逐栋接路',5256,async({p,rep,check,snap})=>{
 const data=JSON.parse(await p.evaluate(async({before})=>{
  const q=window.quanzhou,g=q.sceneGeometry
  const rings=new Map(),roads=new Map(),targets=new Map()
  function add(m,key,row){if(!m.has(key))m.set(key,[]);m.get(key).push(row)}
  for(const part of g.buildings)add(rings,part.id,part.ring)
  for(const r of g.roads)add(roads,r.id,r)
  for(const id of q.streetIds){
   if(!id.startsWith('q5-'))continue
   const c=q.getStreet(id),skip=new Set(q.getStreetRenderStatus(id)?.skippedItems?.map(r=>r.id))
   for(const house of c.buildings)if(!skip.has(house.id))targets.set(house.id,{street:id,town:c.town,door:house.door,roadPoint:house.roadPoint,point:[house.x,house.z],basis:house.basis})
  }
  const links=q.buildingLinks
  const index=new Map(links.map(s=>[s.id,s]))
  const dist=(a,b)=>!a||!b?1e7:Math.hypot(a[0]-b[0],a[1]-b[1])
  const gap=([x,z],[a,b],[u,v])=>{
   const dx=u-a,dz=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   return Math.hypot(a+t*dx-x,b+t*dz-z)
  }
  const wallDistance=(parts,p)=>{
   let min=1e6
   for(const line of parts??[])for(let i=0;i<line.length;i++)min=Math.min(min,gap(p,line[i],line[(i+1)%line.length]))
   return min
  }
  const wayDistance=(parts,p)=>{
   let min=1e6
   for(const {points,width} of parts??[])for(let i=1;i<points.length;i++)min=Math.min(min,gap(p,points[i-1],points[i])-width/2)
   return min
  }
  const ids=[...before,...targets.keys()],rows=[]
  const known=new Set(before)
  for(const id of ids){
   const t=targets.get(id),link=index.get(id),parts=rings.get(id)
   let r={id,old:known.has(id),street:t?.street,town:t?.town,basis:t?.basis,ok:false,n:0,meters:0,body:0,wide:0,jump:0,water:0,error:''}
   rows.push(r)
   if(!link||link.path?.length<2){r.error='未导出接线';continue}
   const {path,roadId:declared}=link,roadId=link.sceneRoadId||declared
   const door=path[0],end=path.at(-1)
   const away=wallDistance(parts,door),off=wayDistance(roads.get(roadId),end)
   const delta=t?Math.max(dist(door,t.door),dist(end,t.roadPoint)):0
   Object.assign(r,{door,end,roadId,away,off,delta})
   const reasons=[]
   const enter=q.inspectPath([...path].reverse(),.10),exit=q.inspectPath(path,.10)
   r.both=enter.ok&&exit.ok;r.directed=enter.samples+exit.samples
   if(!r.both){r.detail=[enter,exit];reasons.push('分层双向通行失败')}
   if(!parts||away>2.5)reasons.push('接线起点距建筑轮廓过远')
   if(off>.2)reasons.push('未接入指定三维道路')
   if(delta>.12)reasons.push('接线与楼栋参数不符')
   let prev=null
   for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[u,v]=path[j],meters=dist(path[j],path[j-1]),steps=Math.max(1,Math.ceil(meters/.16))
    r.meters+=meters
    for(let k=j===1?0:1;k<=steps;k++){
     const x=a+(u-a)*k/steps,z=b+(v-b)*k/steps
     const h=q.probePoint(x,z),stuck=!q.isWalkable(x,z),air=!Number.isFinite(h.floor),jump=Number.isFinite(prev)&&!air&&Math.abs(h.floor-prev)>.54
     if(stuck||air||jump||h.blocked)r.first??=[x,z]
     if(stuck)r.body++;if(h.blocked)r.wide++;if(jump)r.jump++;if(air)r.water++
     prev=h.floor;r.n++
    }
   }
   if(r.first)reasons.push('连续地面或碰撞异常')
   if(r.meters<.02)reasons.push('无有效路径')
   r.ok=!reasons.length;r.error=reasons.join('、')
  }
  return JSON.stringify({rows,links:links.length,duplicate:links.length-index.size,retained:targets.size,extra:links.filter(l=>!known.has(l.id)&&!targets.has(l.id)).map(l=>l.id)})
 },{before:[...previous.buildingLinks.map(l=>l.id),'base-lot:1542','base-lot:1543']}))
 const {rows,...meta}=data
 const bad=rows.filter(r=>!r.ok),newRows=rows.filter(r=>!r.old)
 rep.info={tested:rows.length,old:rows.length-newRows.length,added:newRows.length,pass:rows.length-bad.length,missing:bad.filter(r=>!r.n).length,fail:bad.length,off:bad.filter(r=>r.off>.2).length,away:bad.filter(r=>r.away>2.5).length,wall:bad.filter(r=>r.first).length,probes:rows.reduce((a,r)=>a+r.n,0),directed:rows.reduce((a,r)=>a+(r.directed||0),0),directions:rows.filter(r=>r.both).length*2,footprints:newRows.filter(s=>s.basis==='footprint').length}
 rep.meta=meta;rep.bad=bad.slice(0,100)
 check(!meta.duplicate&&!meta.extra.length,'额外或重复的楼前路径')
 check(newRows.length===36531&&rep.info.old===556,'旧或新楼数量不对')
 check(!bad.length,'逐栋未过 '+bad.length+' '+bad.slice(0,5).map(b=>[b.id,b.error]))
 const head=['编号','镇街','街段','依据','接入道路','门外坐标','路面坐标','距外墙米','距路边米，负值为路内','接线长度米','检测点','步行受阻','墙体余量不足','无地面','跳变','参数偏移','异常坐标','结果']
 const rec=r=>[r.id,r.town??'旧版',r.street,r.basis,r.roadId,r.door,r.end,r.away?.toFixed(3),r.off?.toFixed(3),r.meters.toFixed(3),r.n,r.body,r.wide,r.water,r.jump,r.delta?.toFixed(3),r.first,r.ok?'通过':r.error]
 await table('接路异常',[head,...bad.map(rec)]);await table('逐栋接路',[head,...rows.map(rec)])
})
