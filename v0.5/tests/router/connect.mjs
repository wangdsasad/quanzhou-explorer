import {readFile,writeFile} from 'node:fs/promises'
import {withScene} from './scene.mjs'
import {extensions} from './extensions.mjs'
const read=async file=>JSON.parse((await readFile(new URL(file,import.meta.url),'utf8')).replace(/^\uFEFF/,''))
await withScene(async({src,pass,region,load})=>{
 const {distance,project,mix,makeGraph}=await load('roadRouterGraph')
 const geo=await read('../../expansion/geo/streets.json')
 const attrs=new Map((await read('../../expansion/geo/street_attributes.json')).map(r=>[r.roadId,r]))
 const groups=await read('gaps-existing.json')
 const more=await read('building-gaps.json')
 for(const g of more)groups.push(g)
 const extra=process.argv.includes('--extension')
 const graph=extra||process.argv.includes('--chendai')?null:makeGraph(src,[])
 const rows=[],water=region.terrain.inspect.waterAt
 const mapped=suffix=>geo.find(r=>r.roadId.endsWith(suffix))
 const keepOut=[]
 for(const r of geo){
  const a=attrs.get(r.roadId)
  if(!['private','no'].includes(a.access)&&a.walkRole!=='expressway-or-ramp'&&!['motorway','motorway_link','trunk','trunk_link'].includes(a.highway))continue
  if(a.bridge||a.tunnel)continue
  for(let i=1;i<r.points.length;i++)keepOut.push({a:r.points[i-1],b:r.points[i],radius:r.width/2+.65})
 }
 const ground=p=>!water(...p)&&pass(...p,.65)&&Math.abs(region.floor(...p))<.01
 function check(points){
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j],n=Math.max(1,Math.ceil(distance(a,b)/.2))
   for(let i=0;i<=n;i++){
    const p=mix(a,b,i/n)
    if(!ground(p))return p
   }
  }
 }
 function join(points){
  const [start,end]=points,d=distance(start,end)
  const nearby=keepOut.filter(({a,b,radius})=>distance(start,mix(a,b,project(start,a,b)))<=d+radius+100)
  function legal(p){
   return !nearby.some(({a,b,radius})=>distance(p,mix(a,b,project(p,a,b)))<radius)&&ground(p)
  }
  if(!legal(start)||!legal(end))return
  const step=d<60?1:2
  const key=([x,z])=>x+z*4096
  const q=[],seen=new Set()
  const enqueue=(ij,g,prev)=>{
   const p=[start[0]+ij[0]*step,start[1]+ij[1]*step],h=distance(p,end)
   if(g+h<d+150)q.push({ij,p,g,f:g+1.12*h,prev})
  }
  const safe=(a,b)=>{
   const n=Math.ceil(distance(a,b)/.35)
   for(let j=1;j<=n;j++)if(!legal(mix(a,b,j/n)))return false
   return true
  }
  enqueue([0,0],0)
  while(q.length&&seen.size<9000){
   let best=0
   for(let i=1;i<q.length;i++)if(q[i].f<q[best].f)best=i
   const row=q[best];q[best]=q[q.length-1];q.pop()
   const {p,ij:[i,j],g,prev}=row,k=key(row.ij)
   if(seen.has(k))continue
   seen.add(k)
   if(prev&&!safe(prev.p,p))continue
   if(distance(p,end)<step*3&&safe(p,end)){
    const raw=[end]
    for(let cur=row;cur;cur=cur.prev)raw.unshift(cur.p)
    const path=[start]
    for(let s=0;s<raw.length-1;){
     let t=Math.min(s+Math.floor(16/step),raw.length-1)
     while(t>s+1&&!safe(raw[s],raw[t]))t--
     if(distance(raw[s],raw[t])>.01)path.push(raw[t])
     s=t
    }
    if(!check(path))return path
   }
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    const ij=[i+u,j+v]
    if(!seen.has(key(ij)))enqueue(ij,g+Math.hypot(u,v)*step,row)
   }
  }
 }
 function save(g,points,source,width=1.2){
  const bad=check(points)
  if(bad){console.log('rejected',source,bad);return false}
  const row={id:'network:'+g.ids[0],points,width,source,streetIds:g.ids}
  rows.push(row);console.log(row.id,points.length,Math.round(points.slice(1).reduce((n,p,i)=>n+distance(points[i],p),0)),source)
  return true
 }
 if(process.argv.includes('--chendai')){
  const r=src.corridors.find(c=>c.id==='q5-c-4425e12f1d38b631')
  const [{a,b}]=(await read('shortCandidates.json')).filter(r=>r.g===375)
  console.log(r.id,r.wayId,r.points,ground(a),ground(b))
  let last=true
  for(let i=-40;i<=130;i++){
   const p=mix(a,b,i/distance(a,b))
   if(ground(p)!==last){last=!last;console.log('position',i,p,'ground',last,'raw water',water(...p),'floor',region.floor(...p))}
  }
  for(const step of [0,1,3,6,10,14,18]){
   const p=mix(a,b,-step/distance(a,b)),q=mix(a,b,1+step/distance(a,b))
   const path=join([p,q])
   if(!path)continue
   console.log('detour',path)
   const link={id:'network:q5-path-4425e12f1d38b631',points:path,width:1.2,streetIds:[r.id],
     source:'陈埭镇 · 沿 OSM 1164304928 的受阻路段同岸绕行，游戏接路步道为推估，现实通行待核。'}
   await writeFile(new URL('chendai.json',import.meta.url),JSON.stringify([link],null,1)+'\n')
   break
  }
  return
 }
 if(extra)await extensions({rows,src,check,join,distance})
 else for(const g of groups){
  const suffix=g.ids[0].slice(-6)
  if(g.ids[0]==='fz-quanxiu'){
   const a=g.candidates[0].a
   g.candidates=graph.nearby(a,170).filter(m=>!m.edge.deck&&m.p[1]<a[1]).map(m=>({a,b:m.p}))
  }
  if(suffix==='ad6e93'){
   const r=mapped('499ad2')
   if(save(g,r.points,'OSM 414261787 · 已记录住宅街，沿地面接通西北端'))continue
  }
  if(suffix==='77bae6'||suffix==='622f83'){
   const r=mapped('a8ee78')
   if(save(g,suffix==='77bae6'?r.points.slice(0,3):r.points.slice(2,4),'OSM 538394080 · 已记录骑行道，接入丰海路东侧'))continue
  }
  const candidates=[...g.candidates]
  if(g.ids[0]==='base-lot:1830'){
   // The closest remaining fragment of 1416 is blocked at the next junction.
   // Continue along the 1411 side of the block, now connected to 624.
   const links=(await load('streets')).buildingLinks
   const a=links.find(r=>r.id===g.ids[0]).path.at(-1)
   const b=rows.find(r=>r.id==='network:base-lot:624').points[0]
   candidates.splice(0,candidates.length,{a,b})
  }
  if(suffix==='02029d')candidates.splice(0,candidates.length,
    {a:mapped('f7b6a9').points.at(-1),b:mix([6706.8,756.4],[6709,518.4],.09)})
  if(suffix==='f8c9aa'){
   // Never route down to the road directly underneath this footbridge.
   // Only try a dry approach beyond one of the two actual landings.
   const a=[568.45,3940.16],u=[503.03,3914.73],v=[677.96,4013.26]
   candidates.splice(0,candidates.length,{a:[654.57,3728.23],b:[657.76,3735.85]},
     {a,b:mix(u,v,project(a,u,v))})
  }
  if(suffix==='ba48c3')candidates.unshift(g.candidates[2])
  let found=false
  for(const {a,b} of candidates){
   if(more.includes(g))console.log('testing',g.ids[0],a,b,check([a,b]),ground(a),ground(b))
   const points=join([a,b])
   if(points&&save(g,points,'场景步行接线 · 依现有无障碍地面寻路，现实通行待核')){found=true;break}
  }
  if(!found)console.log('unresolved',g.ids)
 }
 if(process.argv.includes('--save')){
  const previous=await read('../../src/roadRouterLinks.json')
  if(!previous.every(r=>rows.some(s=>s.id===r.id)))throw new Error('A previous link still needs review')
  await writeFile(new URL('../../src/roadRouterLinks.json',import.meta.url),JSON.stringify(rows,null,1)+'\n')
 }
})
