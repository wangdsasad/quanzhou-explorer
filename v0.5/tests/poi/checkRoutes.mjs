import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const here=file=>new URL(file,import.meta.url)
const json=async file=>JSON.parse(await readFile(here(file),'utf8'))
const special=['site:3','old:1','old:3','fz-donghu','js-anhai-anping-bridge','js-longhu-weaving','luoyang:moon','luoyang:island']
const wanted=['lc-inferred-osm-road-lc-32058d71fe471f69-02','fz-r2-i-be2e13dbc739ee35','lc-inferred-osm-road-lc-4608b465ee4dc3bf-06',
 'osm-way-1566539570-p01-lc','base-lot:1551','base-lot:1552','base-lot:1553']
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function csv(line){
 const cells=[]
 let cell='',quote=false
 for(let i=0;i<line.length;i++){
  const c=line[i]
  if(c==='"'){
   if(quote&&line[i+1]==='"'){cell+=c;i++}
   else quote=!quote
  }else if(c===','&&!quote){cells.push(cell);cell=''}
  else cell+=c
 }
 return [...cells,cell]
}
export function roadDistance(pt,roads){
 let gap=Infinity
 for(const {points,width} of roads)for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z
  const t=Math.min(1,Math.max(0,((pt[0]-x)*dx+(pt[1]-z)*dz)/(dx*dx+dz*dz||1)))
  gap=Math.min(gap,dist(pt,[x+t*dx,z+t*dz])-width/2)
 }
 return gap
}

export async function inspectExtra({walls,region,world}){
 const choices=await json('../roof/quanxiuLinks.json')
 const {roads}=await json('../../expansion/world/sceneGeometry.json')
 const ids=new Set([...wanted,...special,...choices.map(c=>c.id)])
 const seen=new Set(),checks=[]
 function replay({id,roadId,path},candidate=false){
  const matching=roads.filter(r=>r.id===roadId)
  const record={id,candidate,roadId,path,n:0,length:0,ok:true}
  checks.push(record)
  const fail=(reason,p)=>{record.ok=false;record.issue??={reason,p}}
  if(!path?.length)return fail('无路线')
  const gap=roadDistance(path.at(-1),matching)
  record.endGap=gap
  if(!(gap<=.003))fail('接点不在同编号路面',path.at(-1))
  if(special.includes(id)){
   record.startGap=roadDistance(path[0],matching)
   if(!(record.startGap<=.003))fail('原到访点未在接入道路上',path[0])
  }
  const [minX,minZ,maxX,maxZ]=region.bounds
  for(const interval of [.16,.2,.25,.31,.05]){
   let h
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],d=dist(path[i-1],path[i]),n=Math.max(1,Math.ceil(d/interval))
    if(interval===.16)record.length+=d
    for(let j=i===1?0:1;j<=n;j++){
     const a=x+(u-x)*j/n,b=z+(v-z)*j/n
     const floor=region.floor(a,b)
     record.n++
     if(a<minX||a>maxX||b<minZ||b>maxZ||!Number.isFinite(floor)||walls.obstructed(a,b,0,.65))fail('碰撞或无地面',[a,b])
     if(h!==undefined&&Math.abs(h-floor)>.54)fail('高差',[a,b])
     if(floor!==0||world.placeSurface(a,b)!==undefined)for(let k=0;k<8;k++)
      if(world.placeSurface(a+.31*Math.cos(k*Math.PI/4),b+.31*Math.sin(k*Math.PI/4))===null)fail('地面边缘',[a,b])
     h=floor
    }
   }
  }
 }
 for(const c of choices)replay(c,true)
 for(const name of ['逐栋通行','底图楼通行','专用地标通行']){
  const raw=await readFile(here(name+'.csv'),'utf8')
  for(const row of raw.trim().split(/\r?\n/).slice(1)){
   const id=row.split(',',2)[1]
   if(!ids.has(id))continue
   const arr=csv(row)
   seen.add(id)
   replay({id,roadId:arr[13],path:arr[16]?JSON.parse(arr[16]):[]})
  }
 }
 await writeFile(here('异常复测.json'),JSON.stringify(checks,null,1)+'\n')
 console.log('Extra inspections',seen.size,checks.filter(r=>!r.ok).map(r=>[r.id,r.candidate,r.issue]))
 assert.equal(seen.size,ids.size)
 assert(checks.every(r=>r.candidate||r.ok))
}
