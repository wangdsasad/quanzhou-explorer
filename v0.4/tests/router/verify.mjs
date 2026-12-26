import {readFile,writeFile} from 'node:fs/promises'
import {withScene} from './scene.mjs'
import assert from 'node:assert/strict'
const json=async file=>JSON.parse((await readFile(new URL('../../'+file,import.meta.url),'utf8')).replace(/^\uFEFF/,''))
const prior=async name=>json('验收/通行返工/基线/'+name+'.json')
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const groups=process.argv.slice(2).filter(x=>!x.startsWith('--'))
await withScene(async({src,pass,region,doors,load,walls})=>{
 const {createRoadRouter}=await load('roadRouter')
 const {project}=await load('roadRouterGraph')
 const {streetChange,buildingLinks}=await load('streets')
 const {buildPOIs}=await load('poiCatalog')
 const byId=new Map(src.corridors.map(c=>[c.id,c]))
 const skipped=new Set(region.streetStats().byCorridor.flatMap(c=>c.skippedItems.map(item=>item.id)))
 const accepted=new Set(src.corridors.flatMap(c=>c.buildings.map(b=>b.id)).filter(id=>!skipped.has(id)))
 const origin=doors[0][1]
 // Fixed preloaded cells only. Hashes choose slots; all three original doubles
 // must match exactly to reuse a probe. A collision always recomputes.
 const size=1<<22,cache=new Float64Array(size*3),status=new Int8Array(size)
 const probe=(x,z,r=.31)=>{
  const k=(Math.imul(x*997,73856093)^Math.imul(z*997,19349663)^Math.imul(r*1000,83492791))&(size-1)
  if(status[k]&&cache[k*3]===x&&cache[k*3+1]===z&&cache[k*3+2]===r)return status[k]>0
  const ok=pass(x,z,r)
  cache[k*3]=x;cache[k*3+1]=z;cache[k*3+2]=r;status[k]=ok?1:-1
  return ok
 }
 const router=createRoadRouter(src,process.argv.includes('--preload')?probe:pass)
 function landing(c){
  const p=c.entry
  const safe=q=>pass(...q,.65)&&c.points.some((b,i)=>{
   if(!i)return false
   const a=c.points[i-1]
   return distance(q,mix(a,b,project(q,a,b)))<=Math.max(6,.75*c.width+3)
  })
  if(safe(p))return p
  for(let r=.25;r<=18;r+=.25)for(let k=0;k<32;k++){
   const q=[p[0]+Math.sin(k*Math.PI/16)*r,p[1]+Math.cos(k*Math.PI/16)*r]
   if(safe(q))return q
  }
 }
 // Independent checks. Reuse only identical directed segments in this fully
 // materialised, static SSR scene, never an adjacent or rounded coordinate.
 const inspected=new Map()
 function walk(path){
  let total=0,n=0
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],d=distance(a,b),steps=Math.max(1,Math.ceil(d/.31))
   const key=[...a,...b].join(',')
   if(!inspected.has(key)){
    let prev
    for(let k=0;k<=steps;k++){
     const p=k===0?a:k===steps?b:mix(a,b,k/steps),h=region.floor(...p)
     if(!pass(...p)||h===null||prev!==undefined&&Math.abs(h-prev)>.54)
      return {ok:false,at:p,edge:[a,b],before:prev,height:h,metres:total+d*k/steps}
     prev=h
    }
    inspected.set(key,true)
   }
   total+=d;n+=steps
  }
  return {ok:true,metres:total,steps:n}
 }
 function trace(points){
  let blocked=0,samples=0
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],steps=Math.max(1,Math.ceil(distance(a,b)))
   for(let j=i===1?0:1;j<=steps;j++){
    const p=mix(a,b,j/steps)
    samples++
    if(walls.obstructed(...p,0,.65)||region.floor(...p)===null)blocked++
   }
  }
  return {samples,blocked}
 }
 const outside=(await prior('connectivity')).outside
 const faults=(await prior('逐街通行')).streets.filter(c=>c.faults)
 const csv=await readFile(new URL('../../验收/通行返工/基线/未验证通行楼栋.csv',import.meta.url),'utf8')
 const byDoor=new Map(buildingLinks.map(r=>[r.id,r]))
 const buildings=csv.trim().split(/\r?\n/).slice(1).map(line=>{
  const [kind,id]=line.split(',')
  return {kind,id,...byDoor.get(id)}
 })
 assert.equal(buildings.length,556)
 assert.equal(new Set(buildings.map(r=>r.id)).size,556)
 const {roadLinks}=await load('roadRouterData')
 if(process.argv.includes('--arcade-preview')){
  assert.deepEqual(groups,['preview'])
  console.log('TEST GEOMETRY ONLY. Excluded from production reports.')
 }
 const runs={outside,faults,poi:buildPOIs(src,accepted),buildings,
  links:roadLinks.map(r=>({...r,door:r.points[0]}))}
 if(process.argv.includes('--arcade-preview'))runs.preview=(await json('tests/poi/arcade/buildingLinks.json'))
  .filter(r=>['base-lot:1542','base-lot:1543'].includes(r.id))
 assert.equal(outside.length,38);assert.equal(faults.length,90)
 for(const name of groups){
  const rows=[],start=performance.now(),file=new URL('./'+name+'.json',import.meta.url)
  for(const item of runs[name]){
   const {id}=item
   if(process.env.IDS&&!process.env.IDS.split(',').some(v=>id.endsWith(v)))continue
   const c=byId.get(id),change=c&&streetChange(id),target=c?landing(c):item.door??item.path?.[0]
   const t=performance.now(),roadTarget=item.path?.at(-1)??target
   const result=roadTarget?router.route(origin,roadTarget):undefined
   const roadMetres=result?.distance
   if(result?.ok&&item.path){
    assert.deepEqual(result.path.at(-1),roadTarget)
    result.path=[...result.path,...item.path.slice(0,-1).reverse()]
    result.distance+=item.path.slice(1).reduce((n,p,i)=>n+distance(item.path[i],p),0)
   }
   const routeMs=Math.round(performance.now()-t)
   const path=result?.path
   const check=result?.ok?walk(path):{ok:false,reason:result?.reason??(name==='buildings'?'缺少楼前接线，待核':'未找到可走入口')}
   if(result?.ok){
    assert.deepEqual(path[0],origin)
    assert.deepEqual(path.at(-1),target)
    if(check.ok)assert(Math.abs(result.distance-check.metres)<1e-5)
   }
   const row={id,kind:item.kind,name:c?.name??item.name,town:c?.town,entry:c?.entry,target,routeMs,
    baselineFaults:item.faults,changed:change?.changed,reason:change?.reason,
    original:c&&trace(change.originalPoints),current:c&&trace(c.points),walk:check}
   if(item.path){
    row.access=walk(item.path);row.roadId=item.roadId;row.roadTarget=roadTarget;row.roadMetres=roadMetres
    if(check.ok)assert.deepEqual(path.slice(-item.path.length),[...item.path].reverse())
   }
   if(name==='links'){
    row.source=item.source
    row.link=walk(item.points)
    row.reverseTarget=item.points.at(-1)
    const reverse=router.route(origin,row.reverseTarget)
    row.reverse=reverse.ok?walk(reverse.path):{ok:false,reason:reverse.reason}
    assert(row.link.ok)
    for(let j=1;j<item.points.length;j++){
     const a=item.points[j-1],b=item.points[j],n=Math.max(1,Math.ceil(distance(a,b)/.2))
     for(let i=0;i<=n;i++){
      const p=mix(a,b,i/n)
      assert(!region.terrain.inspect.waterAt(...p)&&pass(...p,.65),item.id+' at '+p)
     }
    }
    if(!row.reverse.ok)console.log('Unreachable far end',id,row.reverse)
   }
   rows.push(row)
   if(!check.ok||!row.access?.ok&&item.path)console.log(name,id,JSON.stringify(check),JSON.stringify(row.access))
   if(rows.length%10===0){
    console.log(name,rows.length,rows.filter(r=>r.walk.ok).length,'passed',Math.round((performance.now()-start)/1000),'s')
    if(!process.env.IDS)await writeFile(file,JSON.stringify(rows,null,1))
   }
   if(process.env.IDS)console.log(JSON.stringify(row),path?.slice(-6))
  }
  if(!process.env.IDS)await writeFile(file,JSON.stringify(rows,null,1)+'\n')
  console.log(name,rows.length,'passed',rows.filter(r=>r.walk.ok).length,'original',rows.reduce((n,r)=>n+(r.original?.blocked??0),0),'current',rows.reduce((n,r)=>n+(r.current?.blocked??0),0))
  if(rows.some(r=>!r.walk.ok||r.access&&!r.access.ok||r.reverse&&!r.reverse.ok))process.exitCode=1
 }
})
