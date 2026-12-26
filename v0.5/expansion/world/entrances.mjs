import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {buildingAudit,oldPavement} from './entranceAudit.mjs'

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const round=n=>Math.round(n*1000)/1000
const rounded=p=>p.map(round)
const csv=(name,header,rows)=>writeFile(new URL(name,import.meta.url),'\ufeff'+[header,...rows].map(r=>r.map(s=>{
 const t=String(s??'')
 return /[",\r\n]/.test(t)?'"'+t.replaceAll('"','""')+'"':t
}).join(',')).join('\r\n')+'\r\n')

export async function entrances({region,walls,I,buildings,footprints,world,area,data,merged,load,obstacles,all},options={}){
 // The street-only audit may omit the mailbox, parked scooters and recipient.
 // Add an independent mask without mutating that audit's shared world.
 let actors
 if(!walls.around(-560.1,-97).some(b=>b.x===-560.1&&b.z===-97)){
  const {Scene}=await import('three'),{Bounds}=await load('src/geometry')
  const {streetLife,scooter,letterBox}=await load('src/actors')
  actors=new Bounds()
  const scene=new Scene()
  letterBox(scene,actors);streetLife(scene,data,actors,scooter(0x68a89e))
  actors.add(-560.1,-97,.43,.38,-.48,1.73)
 }
 const blocked=(x,z,r)=>walls.obstructed(x,z,0,r)||actors?.obstructed(x,z,0,r)
 const grid=new Map(),cell=64
 const key=(i,j)=>i*65536+j
 function road(id,points,name='',bridge=false,width=0,slices){
  for(let n=1;n<points.length;n++){
   const a=points[n-1],b=points[n],len=dist(a,b)
   if(len<.1)continue
   const parts=slices?.get(n-1)
   if(parts){
    let cursor=0
    for(const {start,end,mode} of parts){
     if(start>cursor)road(id,[lerp(a,b,cursor/len),lerp(a,b,start/len)],name,bridge,width)
     if(mode>0)road(id,[lerp(a,b,start/len),lerp(a,b,end/len)],name,true,width)
     cursor=end
    }
    if(cursor<len)road(id,[lerp(a,b,cursor/len),b],name,bridge,width)
    continue
   }
   const line={id,name,a,b,len,dx:b[0]-a[0],dz:b[1]-a[1],bridge,width}
   for(let i=Math.floor(Math.min(a[0],b[0])/cell);i<=Math.floor(Math.max(a[0],b[0])/cell);i++)
    for(let j=Math.floor(Math.min(a[1],b[1])/cell);j<=Math.floor(Math.max(a[1],b[1])/cell);j++){
     const k=key(i,j),rows=grid.get(k)??[];rows.push(line);grid.set(k,rows)
    }
  }
 }
 for(const r of data.roads)road('west:'+r.id,r.p,r.n,false,r.w)
 // Only include added street portions actually submitted to the mesh builder.
 // A map polyline alone cannot ground a connection.
 for(const {rd} of all)for(const [x,z,a,n,w,k] of rd)if(k===-1){
  const u=Math.cos(a)*n/2,v=Math.sin(a)*n/2
  road('pavement:'+round(x)+','+round(z),[[x-u,z-v],[x+u,z+v]],'新增实绘路面',false,w)
 }
 const {roadSlices}=await load('expansion/world/crossings')
 const slices=roadSlices(I.roads,area.roads.length)
 I.roads.slice(0,merged.roads.length).forEach((r,i)=>road((i<area.roads.length?'region:'+i:'base:'+(i-area.roads.length)),r[3],'',!!r[2],r[0],slices.get(i)))
 const visible=oldPavement(data)
 function nearby(p,r){
  const seen=new Set()
  for(let i=Math.floor((p[0]-r)/cell);i<=Math.floor((p[0]+r)/cell);i++)
   for(let j=Math.floor((p[1]-r)/cell);j<=Math.floor((p[1]+r)/cell);j++)
    for(const line of grid.get(key(i,j))??[])if(line.width>0)seen.add(line)
  return seen
 }
 // Modelled paths follow the rendered hand-built surfaces, including the curved bridge.
 const {worldPoint}=await load('src/county')
 const siteRoad=(index,id,name,points)=>road('walk:'+id,points.map(([x,z])=>{
  const p=worldPoint(area.sites[index],x,0,z);return [p.x,p.z]
 }),name)
 for(const side of [-1,1]){
  siteRoad(0,'mintai-'+side,'闽台缘博物馆前庭铺装',[[0,98.5],[24*side,98.5],[24*side,196]])
  siteRoad(1,'quanzhou-'+side,'泉博前庭车道',[[side*36.99,71.06],...Array.from({length:13},(_,i)=>{
   const t=i/12;return [side*(36.99-18*t*t-3.99*t*t*t),136+42*t-21*t*t]
  }),[0,157]])
 }
 siteRoad(1,'quanzhou-gate','泉博南门路面',[[-72.75,170.6],[72.75,170.6]])
 road('walk:kaiyuan-ns',[[-562,-90],[-562,-190]],'开元寺院路',false,17)
 road('walk:kaiyuan-ew',[[-666.5,-148],[-471.5,-148]],'开元寺院路',false,10)
 road('walk:luoyang',[[0,-365.77],[-8.53,-222.41],[-8.98,-214.31],[-12.98,-133.83],[-16.03,98.41],[-15.29,145.2],[-8.97,159.89],[-5.87,197.15],[0,365.77]].map(([x,z])=>{
  const p=worldPoint(area.sites[3],x,0,z);return [p.x,p.z]
 }),'洛阳桥桥面')
 function nearest(p){
  const seen=new Set(),list=[]
  for(const r of [32,96,320,1000]){
   for(let i=Math.floor((p[0]-r)/cell);i<=Math.floor((p[0]+r)/cell);i++)
    for(let j=Math.floor((p[1]-r)/cell);j<=Math.floor((p[1]+r)/cell);j++)
     for(const line of grid.get(key(i,j))??[]){
      if(seen.has(line))continue
      seen.add(line)
      const {a,b,len}=line,dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len**2))
      const q=lerp(a,b,t),d=dist(p,q)
      list.push({line,q,d,t})
     }
   list.sort((a,b)=>a.d-b.d)
   if(list.length&&list[0].d+10<r)break
  }
  return list.filter((v,i)=>v.d<=1000&&i<12)
 }
 const ring=Array.from({length:8},(_,i)=>[.31*Math.cos(i*Math.PI/4),.31*Math.sin(i*Math.PI/4)])
 // On-demand loading in the browser can retain this mapped building before
 // its neighbours. Reserve its actual outline in either load order.
 const extra=I.footprintById.get('osm-way-1561752408-p01-fz')?.ring
 function reserved(x,z,r){
  if(!extra||x<615||x>736||z<2425||z>2555)return false
  let inside=false
  for(let i=0,j=extra.length-1;i<extra.length;j=i++){
   const [ax,az]=extra[j],[bx,bz]=extra[i],u=bx-ax,v=bz-az
   if((az>z)!==(bz>z)&&x<ax+u*(z-az)/v)inside=!inside
   const t=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v||1)))
   if((x-ax-t*u)**2+(z-az-t*v)**2<=r*r)return true
  }
  return inside
 }
 function height([x,z],radius=.65){
  const y=region.floor(x,z)
  if(!Number.isFinite(y)||blocked(x,z,radius)||reserved(x,z,radius))return null
  // Check the avatar's footprint against water and model-specific railings.
  const special=y!==0||x>8050&&x<9990&&z< -3500||x<190&&x> -850&&z< -1500&&z> -3000||
   [...I.nearbyPlaces(x,z,5)].some(p=>Math.hypot(p.x-x,p.z-z)<p.radius+5)
  for(const [u,v] of ring){
   if(!special&&!I.waterAt(x+u,z+v))continue
   if(region.floor(x+u,z+v)===null)return null
  }
  return y
 }
 function path(points,interval=.25,radius=.65){
  let y=height(points[0],radius)
  if(y===null)return {reason:'入口受阻',at:points[0]}
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j],n=Math.max(1,Math.ceil(dist(a,b)/interval))
   for(let k=1;k<=n;k++){
    const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],h=height(p,radius)
    if(h===null)return {reason:'途中受阻',at:p}
    if(Math.abs(h-y)>.54)return {reason:'高差超限',at:p}
    y=h
   }
  }
  return null
 }
 // If the closest projections are occluded, look for a short, fully
 // re-probed dogleg from the configured visit point to a nearby road.
 function detour(start,closest){
  const targets=[]
  for(const row of nearest(start)){
   const {line,t}=row
   for(const along of [0,3,-3,8,-8,16,-16,32,-32,54,-54]){
    const f=t+along/line.len
    if(f<0||f>1)continue
    const q=lerp(line.a,line.b,f)
    if(targets.some(b=>dist(q,b.q)<1)||height(q)===null)continue
    targets.push({line,q})
   }
  }
  if(!targets.length)return
  targets.sort((a,b)=>dist(a.q,start)-dist(b.q,start))
  const step=1.5,visited=new Set(),open=[{p:start,i:0,j:0,g:0,start:true}],key=(i,j)=>i*2048+j
  visited.add(0)
  const heuristic=p=>Math.min(...targets.slice(0,18).map(t=>dist(p,t.q)))
  for(let k=0;k<2200&&open.length;k++){
   let at=0
   for(let i=1;i<open.length;i++)if(open[i].rank<open[at].rank)at=i
   const node=open[at];open[at]=open.at(-1);open.pop()
   const {i,j,p}=node
   if(k%6===0||heuristic(p)<4)for(const t of targets.slice(0,18)){
    if(dist(p,t.q)>12||path([p,t.q]))continue
    const raw=[t.q]
    for(let v=node;v;v=v.prev)raw.push(v.p)
    const route=[start]
    for(let j=raw.length-1;j>0;){
     let to=0
     while(to<j-1&&path([raw[j],raw[to]]))to++
     route.push(raw[to]);j=to
    }
    if(!path(route))return {hit:t,route}
   }
   for(const [u,v] of [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
    const a=i+u,b=j+v,id=key(a,b)
    if(visited.has(id))continue
    const next=[start[0]+step*a,start[1]+step*b],g=node.g+dist(p,next),h=heuristic(next)
    if(g+h>closest.d+125||path([p,next]))continue
    visited.add(id);open.push({p:next,i:a,j:b,g,rank:g+1.35*h,prev:node})
   }
  }
 }
 function test(p,alternate=true,search=false){
  const list=nearest(p),closest=list[0]
  if(!closest)return {p,reason:'千米内无接点',at:p}
  const fail=path([p,closest.q])
  if(!fail)return {p,closest,hit:closest,route:[p,closest.q]}
  if(alternate&&fail.reason!=='入口受阻'){
   for(const row of list){
    if(row.d>closest.d+16)break
    for(const along of [0,-2,2,-5,5,-10,10]){
     const {line,t}=row,f=t+along/line.len
     if(f<0||f>1)continue
     const q=lerp(line.a,line.b,f)
     if(!path([p,q]))return {p,closest,hit:{line,q},route:[p,q],...fail}
    }
   }
   const q=closest.q,d=dist(p,q)||1
   for(const t of [.5,.25,.75])for(const v of [2,-2,5,-5,10,-10,18,-18]){
    const mid=lerp(p,q,t)
    mid[0]-=(q[1]-p[1])*v/d;mid[1]+=(q[0]-p[0])*v/d
    if(!path([p,mid,q]))return {p,closest,hit:closest,route:[p,mid,q],...fail}
   }
  }
  if(search&&fail.reason!=='入口受阻'){
   const via=detour(p,closest)
   if(via)return {p,closest,...via,...fail}
  }
  return {p,closest,...fail}
 }
 function walkCheck(points,reverse=false){
  const [left,top,right,bottom]=region.bounds
  const steps=reverse?points.toReversed():points
  let prev,probes=0
  for(let i=1;i<steps.length;i++){
   const a=steps[i-1],b=steps[i]
   const interval=reverse?(Math.abs(a[0]+530)<155&&Math.abs(a[1]+2520)<160?.09:.18):.31
   const n=Math.max(1,Math.ceil(dist(a,b)/interval))
   for(let k=i===1?0:1;k<=n;k++){
    const p=k===0?a:k===n?b:lerp(a,b,k/n),[x,z]=p
    probes++
    const r=reverse&&k>0&&k<n?.32+interval/2:.31
    const h=region.floor(x,z)
    if(x<left||x>right||z<top||z>bottom||!Number.isFinite(h)||blocked(x,z,r))
     return {at:p,reason:'行走边界、地面或墙体受阻'}
    if(prev!==undefined&&Math.abs(h-prev)>.54)return {at:p,reason:'高差超限'}
    if(h!==0||world.placeSurface(x,z)!==undefined){
     for(let j=0;j<8;j++){
      const angle=j*Math.PI/4
      if(world.placeSurface(x+r*Math.cos(angle),z+r*Math.sin(angle))===null)return {at:p,reason:'模型地面边缘受阻'}
     }
    }
    prev=h
   }
  }
  return {probes}
 }
 const audit=await buildingAudit({I,area,merged,buildings,footprints,all,height,path,walkCheck,nearby,visible,obstacles,options})
 if(options.frozen&&!options.full)return audit
 const header=['类型','ID','名称或街段','入口依据','候选入口X','候选入口Z','最近道路ID','最近道路名','最近接点X','最近接点Z','直线米','最近接点直达','局部连续可走','可达道路ID','可达接点X','可达接点Z','可走折线XZ','最近直线问题','阻点X','阻点Z','阻挡来源','影像关联']
 const rows=[],landmarks=[],base=[]
 function record(target,kind,id,name,basis,result,media=''){
  let {p,closest,hit,route,reason,at}=result
  if(route&&dist(p,route.at(-1))<.3){
   // A configured visit point can already be on the road centreline.
   // Demonstrate actual movement onto an adjacent part of that same surface.
   outer: for(const item of nearest(p))for(const offset of [1.5,-1.5,3,-3,.75,-.75]){
    const {line,t}=item,f=t+offset/line.len
    if(f<0||f>1)continue
    const q=lerp(line.a,line.b,f)
    if(dist(p,q)<.3||path([p,q],.16)||path([p,q],.2)||path([p,q]))continue
    hit={line,q};route=[p,q];break outer
   }
  }
  // Check the exported coordinates themselves. Rounding a tight turn after
  // searching can change the outcome of a near-tangent clearance probe.
  if(route&&!audit.solved.has(id)){
   const points=route.map(rounded)
   const failure=path(points,.2)||path(points,.25)||path(points,.16)||walkCheck(points).reason
   if(failure||dist(points[0],points.at(-1))<.3){
    const model=audit.actual.get(id)
    const other=model?audit.connect(model.parts):undefined
    if(other?.route){
     const [replacement,check]=resolved(other)
     basis=replacement
     ;({p,closest,hit,route,reason,at}=check)
     console.log('Replanned',id,other.meters)
    }else if(path(route,.2)||path(route,.25)||path(route,.16)||walkCheck(route).reason||dist(route[0],route.at(-1))<.3){
     hit=route=undefined;reason=other?.reason??'折线复核失败';at=p
     console.log('Review',id,reason)
    }
   }else route=points
  }
  const causes=at?obstacles(...at):[]
  target.push([kind,id,name,basis,...(route?.[0]??rounded(p)),closest?.line.id,closest?.line.name,...(closest?rounded(closest.q):['','']),closest?round(closest.d):'',!reason?'是':'否',hit?'是':'不可判定',hit?.line.id,...(route?.at(-1)??['','']),route?JSON.stringify(route):'',reason,...(at?rounded(at):['','']),at?(causes.length?JSON.stringify(causes):'边缘净空或高差'):'',media])
 }
 const {buildPOIs}=await load('src/poiCatalog')
 const pois=buildPOIs({area:merged,old:data,corridors:world.corridors},new Set(buildings.map(b=>b.id)))
 const byId=new Map(pois.map(p=>[p.id,p]))
 for(const poi of pois)record(landmarks,poi.kind,poi.id,poi.name,'场景配置的到访点，非实测门址',test(poi.door,true,true))
 function resolved(r){
  const {door,hit,route}=r
  return ['推测 · 实体'+(door.part+1)+'外墙'+(door.edge+1)+'的'+round(100*door.t)+'%处外'+door.gap+'米',
   {...test(door.p,false),hit,route}]
 }
 function facade(b,f,id=b.id){
  if(audit.solved.has(id))return resolved(audit.solved.get(id))
  if(audit.requested.has(id)){
   const row=audit.details.find(v=>v.id===id)
   const p=row.start??row.parts?.[0][0]??[b.x,b.z]
   return ['未验证 · '+row.reason,{p,reason:row.reason,at:row.at??p,closest:nearest(p)[0]}]
  }
  const poi=byId.get(b.id)
  if(poi)return ['地图立面到访点，非实测门址',test(poi.door)]
  const ring=f?.ring??I.boxCorners({x:b.x,z:b.z,w:b.w,d:b.d,a:-b.yaw})
  const edges=I.footprintEdges({ring}).filter(e=>e.length>=1.3)
  if(!edges.length)return ['轮廓边过短',{p:[b.x,b.z],reason:'无候选门面'}]
  const probes=edges.map(e=>{
   const p=[e.x+e.nx*1.2,e.z+e.nz*1.2]
   const nearestRoad=nearest(p)[0]
   return {p,e,d:nearestRoad?.d??Infinity}
  }).sort((a,b)=>a.d-b.d)
  const best=test(probes[0].p,!b.base)
  if(best.hit)return ['推测 · 临路外墙中点外1.2米',best]
  for(const probe of probes.slice(1,8)){
   if(probe.d>probes[0].d+25)break
   const t=test(probe.p,!b.base)
   if(t.hit)return ['推测 · 替代外墙中点外1.2米',t]
  }
  if(!b.base)for(const {e} of probes.slice(0,8))for(const shift of [-.3,.3]){
   const p=[e.x+e.nx*1.2+shift*e.length*e.tx,e.z+e.nz*1.2+shift*e.length*e.tz]
   if(height(p)===null)continue
   const t=test(p)
   if(t.hit)return ['推测 · 外墙20%或80%处外1.2米',t]
  }
  const other=audit.connect(audit.actual.get(id).parts)
  if(other.route)return resolved(other)
  return ['推测 · 临路外墙中点外1.2米',best]
 }
 console.log('POI checks finished',landmarks.length)
 for(const b of buildings){
  const [basis,result]=facade(b,I.footprintById.get(b.footprintId))
  record(rows,'街景楼',b.id,b.corridorId,basis,result,b.sourceIds.join('|'))
 }
 for(const f of footprints){
  const [basis,result]=facade(f,f,f.buildingId)
  record(rows,'独立轮廓',f.buildingId,f.town,basis,result)
 }
 const ids=audit.lotIds
 for(const cell of all)for(const l of cell.lots){
  const [x,z,w,d,a]=l,parts=I.trimmedLots.get(l)
  const [basis,result]=facade({x,z,w,d,yaw:-a,base:true},parts?{ring:parts.toSorted((a,b)=>b.length-a.length)[0]}:null,ids.get(l))
  record(base,'底图楼',ids.get(l),'',basis,result)
 }
 for(const [name,arr] of [['逐栋通行',rows],['专用地标通行',landmarks],['底图楼通行',base]]){
  if(!arr.length)continue
  assert.equal(arr.length,new Set(arr.map(x=>x[1])).size)
  console.log(name,arr.length,'direct',arr.filter(x=>x[11]==='是').length,'connected',arr.filter(x=>x[12]==='是').length)
  await csv(new URL(name+'.csv',options.target??import.meta.url),header,arr)
 }
 const summarize=arr=>({count:arr.length,direct:arr.filter(r=>r[11]==='是').length,reachable:arr.filter(r=>r[12]==='是').length,unknown:arr.filter(r=>r[12]!=='是').length})
 await writeFile(new URL('入口汇总.json',options.target??import.meta.url),JSON.stringify({street:summarize(rows.filter(r=>r[0]==='街景楼')),footprints:summarize(rows.filter(r=>r[0]==='独立轮廓')),newBuildings:summarize(rows),mapPois:summarize(landmarks),baseLots:summarize(base),evidence:summarize(rows.filter(r=>r.at(-1)))},null,1)+'\n')
 const failures=[...rows,...landmarks,...base].filter(r=>r[12]!=='是')
 audit.regressions=[...rows,...base].filter(r=>!audit.requested.has(r[1])&&r[12]!=='是').map(r=>r[1])
 audit.regressions.push(...landmarks.filter(r=>r[12]!=='是').map(r=>r[1]))
 await csv(new URL('未验证通行楼栋.csv',options.target??import.meta.url),header,failures)
 console.log('POI pending',landmarks.filter(x=>x[12]!=='是').map(x=>[x[1],x[2],x[17]]))
 assert.equal(rows.filter(r=>r.at(-1)).length,5)
 assert.ok(landmarks.some(r=>r[1]==='old:0'&&r[12]==='是'))
 return audit
}
