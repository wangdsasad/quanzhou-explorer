import {baseline as base,run,read} from './实机环境.mjs'
import {createHash} from 'node:crypto'
const digest=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
await run('楼前接路',async({p,rep,check,json,table})=>{
 const results=await p.evaluate(async({input,ids,streets})=>{
  const q=window.quanzhou,g=q.sceneGeometry,links=q.buildingLinks
  const sums=async data=>{
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data))))
    return [...bytes].map(v=>v.toString(16).padStart(2,'0')).join('')
  }
  const geometryHash=await sums(g),linksHash=await sums(links)
  const ringIndex=new Map(),pathIndex=new Map(links.map(l=>[l.id,l])),net=new Map()
  for(const f of g.buildings){if(!ringIndex.has(f.id))ringIndex.set(f.id,[]);ringIndex.get(f.id).push(f.ring)}
  const bin=(x,z)=>Math.floor(x/32)*1048576+Math.floor(z/32)
  for(const r of g.roads){
   const half=r.width/2
   for(let i=1;i<r.points.length;i++){
    const [x,z]=r.points[i-1],[u,v]=r.points[i]
    for(let a=Math.floor((Math.min(x,u)-half-2)/32);a<=Math.floor((Math.max(x,u)+half+2)/32);a++)for(let b=Math.floor((Math.min(z,v)-half-2)/32);b<=Math.floor((Math.max(z,v)+half+2)/32);b++){
     const key=a*1048576+b
     if(!net.has(key))net.set(key,[])
     net.get(key).push({id:r.id,x,z,u,v,half})
    }
   }
  }
  function gap([x,z],[a,b],[u,v]){
   const dx=u-a,dz=v-b,k=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
   return Math.hypot(a+k*dx-x,b+k*dz-z)
  }
  function atRoad(pt){
   let nearest=1e6,road=null,center=1e6
   for(const a of net.get(bin(...pt))??[]){
    const d=gap(pt,[a.x,a.z],[a.u,a.v])
    if(d-a.half<nearest){nearest=d-a.half;road=a.id}
    center=Math.min(center,d)
   }
   return {nearest,road,center}
  }
  function atBuilding(pt,rings){
   let best=1e6
   for(const r of rings??[])for(let i=0,j=r.length-1;i<r.length;j=i++)best=Math.min(best,gap(pt,r[i],r[j]))
   return best
  }
  const targets=input.map(({id})=>id),extras=links.map(s=>s.id).filter(id=>!targets.includes(id))
  const rows=[]
  for(const id of [...targets,...extras]){
   const link=pathIndex.get(id),parts=ringIndex.get(id)
   const row={id,building:!!parts,link:!!link,clear:false,points:0,reason:[],steps:0,length:0,wide:0,blocked:0,jump:0,voids:0}
   rows.push(row)
   if(!parts)row.reason.push('未找到楼体')
   if(!link?.path||link.path.length<2){row.reason.push('未提供路径');continue}
   const {path,roadId}=link,start=path[0],end=path.at(-1)
   Object.assign(row,{roadId,start,end,points:path.length,wallGap:atBuilding(start,parts),...atRoad(end)})
   if(row.wallGap>2.5)row.reason.push('起点距楼超过2.5米')
   if(row.nearest>.18)row.reason.push('未接三维路线图层')
   let prev=null
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z),n=Math.max(1,Math.ceil(d/.16))
    row.length+=d
    for(let j=i===1?0:1;j<=n;j++){
     const px=x+(u-x)*j/n,pz=z+(v-z)*j/n,r=q.probePoint(px,pz),ok=q.isWalkable(px,pz)
     const rise=Number.isFinite(prev)&&Number.isFinite(r.floor)&&Math.abs(prev-r.floor)>.54
     row.steps++;prev=r.floor
     if(!Number.isFinite(r.floor))row.voids++
     if(!ok)row.blocked++
     if(r.blocked)row.wide++
     if(rise)row.jump++
     if(!ok||r.blocked||!Number.isFinite(r.floor)||rise)row.first??=[px,pz]
    }
   }
   if(row.voids)row.reason.push('无地面')
   if(row.blocked)row.reason.push('步行碰撞')
   if(row.jump)row.reason.push('高差')
   if(row.wide)row.reason.push('0.65米余量不足')
   row.clear=!row.reason.length
  }
  const changes=q.streetChanges
  const mismatched=changes.filter(c=>JSON.stringify(c.originalPoints)!==JSON.stringify(streets[c.id]?.points)||!c.reason)
  const missing=ids.filter(id=>!ringIndex.has(id))
  return {geometryHash,linksHash,sceneInstalled:q.sceneLinksInstalled,missing,mismatched,changes,issues:q.alignmentProblems,
    rings:g.buildings.length,buildingIds:ringIndex.size,segments:g.roads.length,duplicateIds:links.length-pathIndex.size,rows}
 },{input:base.buildings,ids:base.allBuildings,streets:base.streets})
 const {rows,changes,...stats}=results
 const rawGeom=await read('../../expansion/world/sceneGeometry.json'),rawLinks=await read('../../expansion/world/buildingLinks.json')
 check(results.geometryHash===digest(rawGeom),'网页与三维导出版本不符')
 check(results.linksHash===digest(rawLinks),'网页与接路版本不符')
 check(results.sceneInstalled,'楼前接路图层未安装')
 check(results.missing.length===0,'上版实体楼体ID缺失 '+results.missing.length)
 check(!results.issues.length&&!results.mismatched.length&&!results.duplicateIds,'原始线或地标ID问题')
 const old=new Map(base.buildings.map(r=>[r.id,r])),test=rows.filter(row=>old.has(row.id)),bad=test.filter(row=>!row.clear)
 const sum=k=>test.reduce((s,row)=>s+Number(row[k]||0),0)
 rep.info={parts:stats.rings,roads:stats.segments,missing:stats.missing.length,input:test.length,connected:test.length-bad.length,links:sum('link'),checked:sum('steps'),narrow:sum('wide'),physical:sum('blocked'),changes:changes.length,tooFar:test.filter(r=>r.wallGap>2.5).length,offRoad:test.filter(r=>r.nearest>.18).length}
 check(test.length===556,'检查总量不符')
 check(!bad.length,'未满足全部检查 '+bad.length)
 await table('楼前接路逐栋对照',[['楼栋ID','类别','原问题','楼体在图上','候选到访点','距外墙米','接路点','接入道路','距离米','探测点','步行受阻','宽裕量受阻','无地面','高差','核查结果','首处异常'],...test.map(r=>[r.id,old.get(r.id).type,old.get(r.id).why,r.building?'是':'否',r.start,r.wallGap?.toFixed(2),r.end,r.roadId,r.length.toFixed(2),r.steps,r.blocked,r.wide,r.voids,r.jump,r.clear?'通过':r.reason.join('、'),r.first])])
 rep.rows=test;rep.stats=stats
 await json('实际改线',changes)
},5187)
