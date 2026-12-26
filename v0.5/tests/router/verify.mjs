import {readFile,writeFile} from 'node:fs/promises'
import {withScene} from './scene.mjs'
import {townSample} from './towns.mjs'
import assert from 'node:assert/strict'
const json=async file=>JSON.parse((await readFile(new URL('../../'+file,import.meta.url),'utf8')).replace(/^\uFEFF/,''))
const legacy=await json('tests/router/legacy.json')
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
 const startIndex=performance.now()
 const fixed=process.argv.includes('--preload')&&!process.argv.includes('--actual')
 const router=createRoadRouter(src,fixed?probe:pass,{staticTerrain:fixed})
 console.log('Index',Math.round(performance.now()-startIndex),'ms',src.area.roads.length,'roads',src.corridors.length,'streets')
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
 const {outside,faults}=legacy
 const byDoor=new Map(buildingLinks.map(r=>[r.id,r]))
 const buildings=legacy.buildings.map(({kind,id})=>{
  return {kind,id,...byDoor.get(id)}
 })
 assert.equal(buildings.length,556)
 assert.equal(new Set(buildings.map(r=>r.id)).size,556)
 const {roadLinks}=await load('roadRouterData')
 if(process.argv.includes('--arcade-preview')){
  assert.deepEqual(groups,['preview'])
  console.log('TEST GEOMETRY ONLY. Excluded from production reports.')
 }
 const catalog=new Map(buildPOIs(src,accepted).map(item=>[item.id,item]))
 const runs={outside,faults,poi:legacy.poi.map(({id,target})=>{
   const item=catalog.get(id)
   assert(item,id)
   if(groups.includes('poi'))assert.deepEqual(item.door,target,id+' changed landing')
   return item
  }),buildings,
  links:roadLinks.map(r=>({...r,door:r.points[0]}))}
 if(process.argv.includes('--arcade-preview'))runs.preview=(await json('tests/poi/arcade/buildingLinks.json'))
  .filter(r=>['base-lot:1542','base-lot:1543'].includes(r.id))
 assert.equal(outside.length,38);assert.equal(faults.length,90)
 if(groups.includes('towns'))runs.towns=await townSample(src)
 if(groups.includes('extra'))runs.extra=(await townSample(src,false,4)).filter(r=>r.pick===4)
 if(groups.includes('survey'))runs.survey=await townSample(src,true)
 if(groups.includes('water')){
  const affected=await json('tests/router/affectedWater.json')
  const spans=await json('expansion/world/waterCrossings.json')
  const expected=await json('tests/geo/crossings.json')
  const cuts=await json('expansion/world/waterCuts5.json')
  const policy=await json('src/roadRouterAccess.json')
  runs.water=expected.map(r=>{
   const record=spans.find(p=>p.id===r.id)
   assert(record,'Missing inferred road surface '+r.id)
   assert.deepEqual(record.points,r.points)
   assert.deepEqual(record.parts,r.parts)
   const i=Number(r.roadId.slice(5))+policy.start
   for(const part of record.parts){
    assert.deepEqual(src.area.roads[i][3][part.index],part.a)
    assert.deepEqual(src.area.roads[i][3][part.index+1],part.b)
    for(const cut of cuts.filter(c=>c.roadId===r.roadId))for(const old of cut.parts)
     assert(old.index!==part.index||old.end<=part.start||old.start>=part.end,'active cut '+r.id)
   }
   const group=affected.find(g=>g.roadId===r.roadId)
   return {...record,door:record.points[0],town:group?.towns.join('、')}
  })
  assert.equal(runs.water.length,17)
 }
 if(groups.includes('fit')){
  const rows=await json('tests/router/fit.json')
  const ids=new Set(rows.map(r=>r.id))
  runs.links=runs.links.filter(r=>ids.has(r.id))
  runs.fit=rows.flatMap(r=>r.streetIds).map(id=>{
   const c=byId.get(id)
   return {id,door:c.entry,district:c.district,town:c.town,wayId:c.wayId,roadId:c.roadId,buildingCount:c.buildings.length}
  })
 }
 if(groups.includes('residual')||groups.includes('retest')){
  const {gaps}=await json('tests/router/connectivity.json')
  const candidates=gaps.map(g=>({...g,door:g.entry,roadId:byId.get(g.id).roadId,buildingCount:byId.get(g.id).buildings.length}))
  runs.residual=candidates.filter(g=>!g.detached)
  if(groups.includes('retest')){
   const fixes=await json(process.argv.includes('--supp')?'tests/router/supplement.json':'tests/router/staged.json')
   const changed=new Set(fixes.flatMap(f=>f.streetIds))
   runs.retest=candidates.filter(g=>changed.has(g.id))
  }
 }
 if(groups.includes('detached')||groups.includes('attached')){
  const {gaps,missing,streets}=await json('tests/router/topology-all.json')
  const outside=new Set([...gaps.flatMap(g=>g.targets),...missing].map(r=>r.id))
  const rows=src.corridors.filter(r=>r.id.startsWith('q5-')).map(c=>({
   id:c.id,town:c.town,district:c.district,wayId:c.wayId,roadId:c.roadId,door:c.entry,buildingCount:c.buildings.length
  }))
  assert.equal(rows.length,streets)
  const left=new Set((await json('tests/router/connectivity.json')).gaps.filter(r=>r.detached).map(r=>r.id))
  runs.detached=rows.filter(r=>outside.has(r.id)&&left.has(r.id))
  runs.attached=rows.filter(r=>!outside.has(r.id))
  assert.equal(runs.detached.length,left.size)
 }
 if(groups.includes('ui')||groups.includes('cold')){
  const {placesByTown}=await load('explorerTowns')
  const {rows}=placesByTown(src.corridors)
  runs.ui=rows.map(t=>{
   const c=byId.get(t.entryId)
   assert(c&&c.district===t.district&&c.town===t.town,'unrecognized map street '+t.entryId)
   assert.deepEqual([t.x,t.z],c.entry)
   return {id:c.id,wayId:c.wayId,roadId:c.roadId,door:c.entry,town:t.town,district:t.district,
    count:t.streets,stage:t.stage,buildingCount:c.buildings.length}
  })
  console.log('Map entry IDs',runs.ui.length)
  runs.cold=runs.ui.filter(t=>['清源街道','蓬华镇','水头镇','石井镇','峰尾镇','后龙镇','涂岭镇','南埔镇','洛阳镇'].includes(t.town))
 }
 for(const name of groups){
  const output=process.argv.includes('--fit')?'fit-'+name:process.argv.includes('--supp')?'supp-'+name:process.argv.includes('--staged')?'stage-'+name:process.argv.includes('--ready')?'ready-'+name:name
  const rows=[],start=performance.now(),file=new URL('./'+output+'.json',import.meta.url)
  for(const item of runs[name]){
   const {id}=item
   if(process.argv.includes('--supp')&&name==='links'&&!(await json('tests/router/supplement.json')).some(r=>r.id===id))continue
   if(process.env.TOWN&&!(item.district+item.town).includes(process.env.TOWN))continue
   if(process.env.IDS&&!process.env.IDS.split(',').some(v=>id.endsWith(v)))continue
   const picked=['towns','survey','ui','extra','cold','detached','attached','residual','retest','fit'].includes(name)
   const c=byId.get(id),change=c&&streetChange(id),target=picked?item.door:c?landing(c):item.door??item.path?.[0]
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
   if(picked){
    Object.assign(row,{district:item.district,town:item.town,stage:item.stage,pick:item.pick,streetCount:item.count,
     wayId:item.wayId,roadId:item.roadId,buildingCount:item.buildingCount,clearEntry:!!target&&pass(...target,.65),
     pathVertices:path?.length})
    if(!row.clearEntry)console.log('Unsafe landing',item.town,id)
    if(process.argv.includes('--paths')&&path)row.path=path
   }
   if(item.path){
    row.access=walk(item.path);row.roadId=item.roadId;row.roadTarget=roadTarget;row.roadMetres=roadMetres
    if(check.ok)assert.deepEqual(path.slice(-item.path.length),[...item.path].reverse())
   }
   if(name==='links'||name==='water'){
    row.source=item.source??item.basis
    if(name==='water')Object.assign(row,{roadId:item.roadId,town:item.town,road:item.road,water:item.water,points:item.points})
    row.link=walk(item.points)
    row.reverseTarget=item.points.at(-1)
    const reverse=router.route(origin,row.reverseTarget)
    row.reverse=reverse.ok?walk(reverse.path):{ok:false,reason:reverse.reason}
    assert(row.link.ok)
    for(let j=1;j<item.points.length;j++){
     const a=item.points[j-1],b=item.points[j],n=Math.max(1,Math.ceil(distance(a,b)/.2))
     for(let i=0;i<=n;i++){
      const p=mix(a,b,i/n)
      assert((name==='water'||!region.terrain.inspect.waterAt(...p))&&pass(...p,.65),item.id+' at '+p)
     }
    }
    if(!row.reverse.ok)console.log('Unreachable far end',id,row.reverse)
   }
   rows.push(row)
   if(!check.ok||!row.access?.ok&&item.path)console.log(name,id,JSON.stringify(check),JSON.stringify(row.access))
   if(rows.length%(name==='attached'?200:10)===0){
    console.log(name,rows.length,rows.filter(r=>r.walk.ok).length,'passed',Math.round((performance.now()-start)/1000),'s')
    if(!process.env.IDS&&!process.env.TOWN)await writeFile(new URL('./'+output+'.partial.json',import.meta.url),JSON.stringify(rows))
   }
   if(process.env.IDS)console.log(JSON.stringify(row),path?.slice(-6))
  }
  if(!process.env.IDS&&!process.env.TOWN)await writeFile(file,JSON.stringify(rows,null,1)+'\n')
  if(rows.some(r=>r.clearEntry===false))process.exitCode=1
  console.log(name,rows.length,'passed',rows.filter(r=>r.walk.ok).length,'original',rows.reduce((n,r)=>n+(r.original?.blocked??0),0),'current',rows.reduce((n,r)=>n+(r.current?.blocked??0),0))
  if(rows.some(r=>!r.walk.ok&&!(name==='buildings'&&!r.access&&['base-lot:1542','base-lot:1543'].includes(r.id))||r.access&&!r.access.ok||r.reverse&&!r.reverse.ok||r.current?.blocked))process.exitCode=1
 }
})
