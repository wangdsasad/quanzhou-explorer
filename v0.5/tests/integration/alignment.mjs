import {checkCrossings} from '../../tools/check-crossings.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const baseline='../v0.4/验收/通行返工/基线/'
const json=async file=>JSON.parse(await readFile(file,'utf8'))
const sha=text=>createHash('sha256').update(text).digest('hex')
export async function checkAlignment(page,{release=false}={}){
 const crossingData=await checkCrossings()
 const network=await json('src/roadRouterLinks.json')
 const old=await json(baseline+'修后-全街一米.json')
 const rows=(await readFile(baseline+'未验证通行楼栋.csv','utf8')).trim().split(/\r?\n/).slice(1)
 const buildings=rows.map(row=>row.split(',')[1])
 assert.equal(buildings.length,556);assert.equal(new Set(buildings).size,556)
 assert.equal(old.details.length,90);assert.equal(old.faults,1193)
 const original=await json('public/region.json'),base=await json('expansion/geo/base.json')
 const patch=await json('expansion/world/surfaceWater.json')
 const water=new Map()
 for(const item of patch.changes){
  const [length,start]=item.signature
  assert.equal(base.water[item.index][0].length,length)
  assert.deepEqual(base.water[item.index][0][0],start)
  assert.ok(item.culverts.length)
  water.set(item.index,item.water)
 }
 const corrected=base.water.flatMap((row,i)=>water.get(i)??[row])
 const region=await json('expansion/region5/base.json').catch(error=>{if(error.code!=='ENOENT'||release)throw error;return {water:[]}})
 for(const polygon of region.water)corrected.push(polygon)
 const estuary=await json('expansion/world/estuary5.json')
 const correctedOriginal=original.water.slice()
 if(region.water.length){
  assert.deepEqual(estuary.sourceRing,original.water[0][0])
  assert.equal(estuary.regionWaterCount,region.water.length)
  correctedOriginal[0]=estuary.newRing
 }
 const detourFiles=['siteDetours.json','waterDetours.json','cornerDetours.json']
 const detours=(await Promise.all(detourFiles.map(async source=>(await json('expansion/world/'+source)).map(row=>({...row,source}))))).flat()
 const traces=detours.map(({id,points,reason,source})=>({id,points,reason,source})).sort((a,b)=>a.id.localeCompare(b.id))
 const museum='fz-r2-d632f7368420bf'
 assert.ok(traces.some(t=>t.id===museum&&t.source==='cornerDetours.json'),'museum corner detour absent from sources')
 assert.ok(!old.details.some(row=>row.id===museum),'keep the museum corner separate from the original 90')
 const inventory=await page.evaluate(async()=>{
  const q=window.quanzhou,m=window.quanzhouMap
  async function hash(obj){
   const bytes=new TextEncoder().encode(JSON.stringify(obj))
   const digest=await crypto.subtle.digest('SHA-256',bytes)
   return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')
  }
  const {x,z}=q.state
  const hits=q.inspectGround(x,z),first=q.getStreetChange(q.streetIds[0])
  const saved=first.points[0][0]
  first.points[0][0]=NaN
  const increment=await fetch(document.querySelector('#incrementLink').href).then(r=>r.json())
  const combined=await fetch(document.querySelector('#regionLink').href).then(r=>r.json())
  const avoided=['01','02'].map(suffix=>{
   const id='lc-inferred-osm-road-lc-2c0352f6f0647b4d-'+suffix,source=q.getStreetModel(id)
   return {id,surveyed:q.getOriginalStreet(source.streetId).buildings.some(b=>b.id===id),
    retained:q.getStreetModels(source.streetId).find(b=>b.id===id)?.retained,scene:q.getSceneBuildings(id).length,map:m.building(id).rings.length}
  })
  const roads=await hash(Array.from({length:q.worldSummary.roads},(_,i)=>q.getAreaRoad(i)))
  const digest=rows=>hash(rows.map(({id,points,reason,source})=>({id,points,reason,source})).sort((a,b)=>a.id.localeCompare(b.id)))
  return {terrain:!!q.terrain?.enabled,avoided,roads,exportWater0:await hash(combined.surfaceCorrections.water0),water:await hash(q.surfaceWater),increment:await hash(increment.water),scene:q.sceneLinksInstalled,files:q.alignmentFiles,problems:q.alignmentProblems,
   map:m.summary(),ids:m.reviewIDs(),ray:hits,surface:q.probeSurface(x,z),
   links:await hash(q.buildingLinks),geometry:await hash(q.sceneGeometry),
   network:await hash(q.roadLinks),crossings:await hash(q.waterCrossings),cuts:await hash(q.waterCuts),cuts5:await hash(q.waterCuts5),
   detours:await digest(q.streetChanges),downloadDetours:await digest(combined.streetChanges),
   isolated:q.getStreet(first.id).points[0][0]===saved&&q.getStreetChange(first.id).points[0][0]===saved}
 })
 assert.ok(inventory.avoided.every(row=>row.surveyed&&row.retained===false&&!row.scene&&!row.map),'arcade avoidance must preserve both original IDs without drawing duplicate houses')
 assert.equal(inventory.roads,sha(JSON.stringify([...original.roads,...base.roads,...(region.roads??[])])),'area must retain exact road order')
 assert.equal(inventory.exportWater0,sha(JSON.stringify(correctedOriginal[0])))
 assert.equal(inventory.water,sha(JSON.stringify([...correctedOriginal,...corrected])),'explorer area must use the corrected above-ground water polygons')
 assert.equal(inventory.increment,sha(JSON.stringify(corrected)),'downloaded expansion must match the same above-ground polygons')
 assert.ok(inventory.isolated)
 assert.equal(inventory.network,sha(JSON.stringify(network)),'routing connectors must match the release')
 for(const file of detourFiles)assert.ok(inventory.files.includes(file),'missing detour source '+file)
 assert.equal(inventory.detours,sha(JSON.stringify(traces)),'runtime detours must match all three source files')
 assert.equal(inventory.downloadDetours,inventory.detours,'download detours must match runtime')
 assert.equal(inventory.map.detourCount,traces.length,'map must keep all corrections, including those outside the baseline')
 assert.ok(inventory.ray.some(hit=>Math.abs(hit.y-inventory.surface.floor)<.2),'no vertical ray hit at start')
 assert.deepEqual(inventory.ids.buildings.sort(),buildings.slice().sort())
 assert.deepEqual(inventory.ids.streets.sort(),old.details.map(row=>row.id).sort())
 // In 3D only, independently reconstruct the one approved terrain overlay
 // before hashing the full inventory. The flat export remains authoritative.
 const campus=inventory.terrain?(await json('src/terrain/height.json')).campus:null
 if(campus){
  const {school}=await json('tools/terrain-survey.json')
  assert.equal(campus.source,school.source)
  assert.deepEqual(campus.ring,school.ring)
  assert.deepEqual(campus.former,school.former)
  assert.deepEqual(campus.path.slice(1),school.road.path)
 }
 for(const [file,digest] of [['buildingLinks.json',inventory.links],['sceneGeometry.json',inventory.geometry],['waterCrossings.json',inventory.crossings],['waterCuts.json',inventory.cuts],['waterCuts5.json',inventory.cuts5]]){
  if(!release&&!inventory.files.includes(file))continue
  let expected=await json('expansion/world/'+file)
  if(file==='buildingLinks.json'){
   assert.equal(expected.length,554)
   const additions=await json('src/sceneLinks5.json')
   if(release)assert.ok(additions.length>0,'no new model approaches in release')
   if(campus){
    const link=expected.find(r=>r.id===campus.id)
    assert.deepEqual(link.path,campus.path.slice(1))
    link.path=campus.path
    link.inferred=true
    link.source='据 OSM '+campus.source+' 建筑外轮廓，将原道路接点经庭院连到墙前。入口为游戏推定。'
   }
   expected=expected.concat(additions)
  }
  if(campus&&file==='sceneGeometry.json'){
   const plots=expected.buildings.filter(r=>r.id===campus.id)
   assert.equal(plots.length,1)
   assert.deepEqual(plots[0].ring,campus.former)
   plots[0].ring=campus.ring
  }
  assert.equal(digest,sha(JSON.stringify(expected)),file+' mismatched with runtime')
 }
 const strips=await json('src/sceneLinksData.json')
 if(strips.length&&inventory.scene){
  const selected=new Map()
  for(const strip of strips){
   const group=strip[0].startsWith('q5-')?'region5-'+strip[6]:strip[6],rows=selected.get(group)??[]
   if(rows.length<2&&!rows.some(row=>row[0]===strip[0]))rows.push(strip)
   selected.set(group,rows)
  }
  if(campus){
   const [x,z]=campus.sill??campus.path[0],[u,v]=campus.path[1]
   selected.set('courtyard',[[campus.id,x,z,u,v,1.5,'building']])
  }
  const from=await page.evaluate(data=>{
   const q=window.quanzhou
   return data.map(([id,x,z,u,v,width,kind,height=-.009])=>{
    const hits=q.inspectGround((x+u)/2,(z+v)/2)
    const worldY=height+(q.terrain?.at((x+u)/2,(z+v)/2)??0)
    const road=hits.find(hit=>hit.link&&hit.tileLinkIds?.includes(id)&&Math.abs(hit.y-worldY)<.001)
    return {id,kind,width,height,detected:!!road,name:road?.name,y:road?.y}
   })
  },[...selected.values()].flat())
  inventory.approachHits=from
  assert.ok(from.every(row=>row.detected),'every sampled strip needs a real ray intersection: '+JSON.stringify(from))
 }
 const report=await page.evaluate(({streetIDs,buildings})=>{
  const q=window.quanzhou,m=window.quanzhouMap
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  const byID=new Map(buildings.map(id=>[id,q.getBuildingLink(id)]))
  // A valid free-standing path must also reach the stated rendered road.
  function roadMargin({roadId,path}){
   const [x,z]=path.at(-1)
   let best=-Infinity
   for(const {points,width} of q.getSceneRoads(roadId)){
    for(let i=1;i<points.length;i++){
     const [a,b]=points[i-1],u=points[i][0]-a,v=points[i][1]-b
     const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
     best=Math.max(best,width/2-Math.hypot(x-a-u*t,z-b-v*t))
    }
   }
   return Number.isFinite(best)?best:null
  }
  function scan(line,spacing=1){
   let samples=0,blocked=0,noFloor=0,faults=0,firstFault
   for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],[u,v]=line[i],steps=Math.ceil(Math.hypot(u-x,v-z)/spacing)
    for(let j=i===1?0:1;j<=steps;j++){
     const t=steps?j/steps:0,p=q.probePoint(x+(u-x)*t,z+(v-z)*t)
     if(!firstFault&&(p.blocked||p.floor===null))firstFault={x:x+(u-x)*t,z:z+(v-z)*t,...p}
     samples++;blocked+=+p.blocked;noFloor+=+(p.floor===null);faults+=+(p.blocked||p.floor===null)
    }
   }
   return {samples,blocked,noFloor,faults,firstFault}
  }
  const streets=[...new Set([...streetIDs,...q.streetChanges.map(row=>row.id)])].map(id=>{
   const change=q.getStreetChange(id),map=m.street(id),street=q.getStreet(id)
   if(!street||!change)return {id,missing:true}
   const original=scan(change.originalPoints)
   const physical=change.changed?q.inspectPath(change.points):undefined
   return {id,baseline:streetIDs.includes(id),changed:change.changed,source:change.source,reason:change.reason,
    matches:same(change.originalPoints,q.getOriginalStreet(id).points)&&same(change.points,street.points)&&same(street.points,map.points),
    original,physical,runtime:change.changed?scan(change.points):original}
  })
  const houses=buildings.map(id=>{
   const link=byID.get(id),b=m.building(id)
   const row={id,parts:b.rings.length,matches:same(link??null,b.link)}
   if(!link)return {...row,status:'pending'}
   const check=q.inspectPath(link.path)
   const clearance=scan(link.path,.25)
   const margin=roadMargin(link)
   return {...row,roadId:link.roadId,roadMargin:margin,status:check.ok&&!clearance.faults&&margin!==null&&margin>=0?'clear':'blocked',check,clearance}
  })
  const crossings=q.waterCrossings.map((span,i)=>{
   const {id,roadId,points,streets,basis}=span,record=q.getWaterCrossing(id)
   const matches=same(record,span)&&same(q.getWaterCrossing(i),span)&&[roadId,...streets].every(key=>q.getWaterCrossings(key).some(c=>c.id===id))
   record.points[0][0]=NaN
   return {id,roadId,streets,basis,matches:matches&&same(q.getWaterCrossing(id),span),check:q.inspectPath(points),clearance:scan(points,.25)}
  })
  return {streets,houses,crossings}
 },{streetIDs:old.details.map(s=>s.id),buildings})
 const summary={changed:report.streets.filter(row=>row.changed).length,
  baseline:report.streets.filter(r=>r.baseline).length,baselineChanged:report.streets.filter(r=>r.baseline&&r.changed).length,
  additionalChanged:report.streets.filter(r=>!r.baseline&&r.changed).map(r=>r.id),
  network:network.length,legacyCrossings:crossingData.legacy,addedCrossings:crossingData.added,crossings:report.crossings.length,crossingBlocked:report.crossings.filter(c=>!c.check.ok||c.clearance.faults).length,
  detourBlocked:report.streets.filter(r=>r.physical&&!r.physical.ok).length,
  originalBlocked:report.streets.filter(r=>r.original?.faults).length,
  currentBlocked:report.streets.filter(r=>r.runtime?.faults).length,
  missing:report.houses.filter(r=>!r.parts).length,pending:report.houses.filter(r=>r.status==='pending').length,
  clear:report.houses.filter(r=>r.status==='clear').length,blocked:report.houses.filter(r=>r.status==='blocked').length}
 console.log('Alignment',summary,'mesh',inventory.scene,'ray',inventory.ray.map(hit=>[hit.name,hit.y]).slice(0,8))
 await writeFile('tests/integration/'+(release?'offline-':'')+'alignment.json',JSON.stringify({summary,inventory,...report},null,2))
 assert.equal(summary.changed,traces.length)
 assert.equal(summary.baseline,90)
 assert.equal(summary.crossings,crossingData.total)
 assert.equal(summary.legacyCrossings,32)
 assert.ok(summary.additionalChanged.includes(museum))
 assert.ok(report.streets.every(r=>r.matches&&!r.missing),'map and runtime streets must agree with the source and detours')
 assert.ok(report.crossings.every(c=>c.matches),'water crossings must be independently queryable by ID, index, street and road')
 assert.ok(report.houses.every(r=>r.matches),'map and QA building links must agree')
 assert.deepEqual(inventory.problems,[])
 if(release){
  assert.ok(inventory.scene,'sceneLinks installer missing')
  assert.equal(summary.missing,0,'all 556 original IDs must be retained')
  assert.ok(inventory.map.roadParts>0&&inventory.map.linkCount>0)
  assert.equal(inventory.map.invalidLinks,0)
  assert.equal(summary.clear,556,'all original approaches including both courtyard entrances must physically reach a road')
  assert.equal(summary.pending,0,'both courtyard doors need independent physical paths')
  for(const id of ['base-lot:1542','base-lot:1543']){
   const item=report.houses.find(t=>t.id===id)
   assert.ok(item?.matches&&item.parts&&item.status==='clear'&&item.roadId==='base:571'&&item.check.ok&&!item.clearance.faults,id+' failed approach')
  }
  assert.equal(summary.blocked,0,'blocked approaches cannot be offered as verified')
  assert.equal(summary.crossingBlocked,0,'crossing records must be walkable on their stated pavement')
  assert.equal(summary.detourBlocked,0,'detours require a physically walkable path')
 }
 return summary
}

export async function walkApproach(p){
 const strips=(await json('src/sceneLinksData.json')).filter(row=>row[6]==='building')
 const sample=await p.evaluate(ids=>{
  const paved=new Set(ids)
  const q=window.quanzhou
  const len=({path:[a,b]})=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const links=q.buildingLinks.filter(row=>paved.has(row.id)&&row.path.length===2&&len(row)>5&&len(row)<9&&q.inspectPath(row.path).ok)
  return links.sort((a,b)=>Math.hypot(...a.path[0])-Math.hypot(...b.path[0]))[0]
 },strips.map(row=>row[0]))
 assert.ok(sample,'expected at least one straight walk to verify player movement')
 const {id,path:[door,road]}=sample
 const locate=async()=>{
  await p.keyboard.press('m')
  await p.locator('#explorer input[type="search"]').fill(id)
  await p.locator('#explorer .ex-list button[data-id="'+id+'"]').click()
  const selected=await p.evaluate(()=>window.quanzhouMap.visible().selected)
  assert.equal(selected.id,'building:'+id)
  assert.deepEqual(selected.door,door)
 }
 const tracks=[]
 const walk=async(target)=>{
  const from=await p.evaluate(()=>{const {x,z,yaw}=window.quanzhou.state;return {x,z,yaw}})
  const angle=Math.atan2(target[0]-from.x,target[1]-from.z)-from.yaw
  const pixels=Math.round(-Math.atan2(Math.sin(angle),Math.cos(angle))/.0041)
  const start=pixels>=0?210:1110
  await p.mouse.move(start,380);await p.mouse.down()
  await p.mouse.move(start+pixels,380,{steps:5});await p.mouse.up()
  const turned=await p.evaluate(()=>window.quanzhou.state.yaw)
  const error=from.yaw+angle-turned
  assert.ok(Math.abs(Math.atan2(Math.sin(error),Math.cos(error)))<.01,'camera did not turn to the target')
  await p.keyboard.down('w')
  try{
   const track=await p.evaluate(([u,v])=>new Promise(resolve=>{
    const track=[],start=performance.now()
    function frame(){
     const {x,z}=window.quanzhou.state
     const elapsed=performance.now()-start
     const gap=Math.hypot(u-x,v-z)
     track.push({x,z,elapsed,gap})
     if(gap<.32||elapsed>45000||gap>track[0].gap+.3)resolve(track)
     else requestAnimationFrame(frame)
    }
    frame()
   }),target)
   tracks.push(track)
   const last=track.at(-1)
   assert.ok(last.gap<.32,JSON.stringify({id,from,target,frames:track.length,last}))
   for(let i=1;i<track.length;i++){
    const a=track[i-1],b=track[i]
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.24,'walk exceeded maximum frame stride')
   }
  }finally{await p.keyboard.up('w')}
  return p.evaluate(()=>{const {x,z}=window.quanzhou.state;return [x,z]})
 }
 await locate()
 await p.locator('#explorer [data-action="walk"]').click()
 const start=await p.evaluate(()=>{const {x,z}=window.quanzhou.state;return [x,z]})
 assert.deepEqual(start,door)
 const strip=strips.find(row=>row[0]===id)
 assert.ok(strip)
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const ground=await p.evaluate(({road,strip,id})=>{
  const q=window.quanzhou
  const [,x,z,u,v]=strip
  const {ring}=q.getSceneBuilding(id)
  const center=ring.reduce(([a,b],[x,z])=>[a+x/ring.length,b+z/ring.length],[0,0])
  return {road:q.inspectGround(...road),paving:q.inspectGround((x+u)*.5,(z+v)*.5),
   base:q.terrain?.at((x+u)*.5,(z+v)*.5)??0,
   center,overBuilding:q.inspectGround(...center),wall:q.wallAt(...center)}
 },{road,strip,id})
 assert.ok(ground.paving.some(hit=>hit.link&&hit.tileLinkIds.includes(id)&&Math.abs(hit.y-ground.base-(strip[7]??-.009))<.001),'missing loaded approach paving')
 assert.ok(ground.road.some(h=>h.kind==='road'||h.kind==='sidewalk'||h.kind==='oldPaving'||h.link),'missing loaded road geometry')
 assert.ok(ground.overBuilding.some(h=>h.roofCandidate&&h.footprintIds.includes(id)),'no elevated mesh above loaded building footprint')
 const atRoad=await walk(road)
 await locate()
 await p.locator('#explorer [data-action="route"]').click()
 const nav=await p.evaluate(()=>{const {path,navOk,navDistance}=window.quanzhou.state;return {path,navOk,navDistance}})
 assert.ok(nav.navOk&&nav.navDistance>4)
 assert.deepEqual(nav.path.at(-1),door)
 await p.screenshot({path:'tests/integration/approach-map.jpg',quality:92})
 await p.keyboard.press('Escape')
 const returned=await walk(door)
 await p.waitForFunction(()=>window.quanzhou.state.waypoint===null)
 await p.screenshot({path:'tests/integration/approach-walk.jpg',quality:92})
 const record={sample,start,atRoad,returned,nav,ground,tracks}
 await writeFile('tests/integration/approach.json',JSON.stringify(record,null,2))
 console.log('Physical round trip',id,{door,atRoad,returned,distance:nav.navDistance})
}

export async function inspectCrossing(p){
 const record=await p.evaluate(async()=>{
  const q=window.quanzhou
  const candidates=q.waterCrossings.flatMap(({id,points,streets,basis})=>{
   const [[x,z],[u,v]]=points,mid=[(x+u)/2,(z+v)/2]
   return streets.map(street=>{
    const landing=q.streetLanding(street)
    const distance=landing?Math.hypot(landing.x-mid[0],landing.z-mid[1]):Infinity
    return {id,street,basis,mid,distance}
   })
  }).sort((a,b)=>a.distance-b.distance)
  // A real street visit streams this tile. inspectGround never does so.
  const example=candidates[0]
  if(!example)return null
  q.walkStreet(example.street)
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
  const {x,z}=q.state
  return {...example,x,z,ground:q.inspectGround(...example.mid),surface:q.probeSurface(...example.mid)}
 })
 assert.ok(record?.surface.walkable,'crossing has no valid floor')
 assert.ok(record.ground.some(hit=>hit.kind==='road'&&hit.flags.inferredCrossing),'loaded crossing surface mesh not detected')
 await writeFile('tests/integration/crossing.json',JSON.stringify(record,null,2))
 console.log('Crossing pavement',record.id,record.mid)
}

// A custom pin has no streetId. Every HUD element must refer to the new
// district before the click event returns, including on a cold first frame.
export async function crossDistrict(p,offline=false){
 const id='jn-r2-road-8a69216a4a204286'
 const oldViewport=p.viewportSize()
 await p.setViewportSize({width:1200,height:750})
 await p.evaluate(()=>window.quanzhou.spawn())
 await p.waitForFunction(()=>document.querySelector('#location-name').innerText.includes('钟楼'))
 const before=await p.evaluate(()=>document.querySelector('#radar').toDataURL())
 await p.keyboard.press('m')
 const [x,y]=await p.evaluate(id=>{
  const map=window.quanzhouMap
  if(!map.focus(id))throw Error('missing street')
  return map.toScreen(-3790.35,7372.28)
 },id)
 await p.mouse.click(x,y,{button:'right'})
 const selected=await p.evaluate(()=>window.quanzhouMap.visible().selected)
 assert.ok(selected?.id.startsWith('pin:')&&Math.hypot(selected.x+3790.35,selected.z-7372.28)<2)
 const result=await p.locator('#explorer [data-action="walk"]').evaluate((button,before)=>{
  button.click()
  const {x,z,street,tracking,explorer}=window.quanzhou.state
  const text=id=>document.getElementById(id).innerText
  return {x,z,street,tracking,explorer,location:text('location'),task:text('task'),prompt:text('prompt'),caption:text('mapCaption'),
   clock:!document.getElementById('fromClock').hidden,updated:document.querySelector('#radar').toDataURL()!==before}
 },before)
 assert.ok(result.updated&&!result.clock&&!result.explorer&&!result.tracking)
 assert.ok(Math.hypot(result.x+3790.35,result.z-7372.28)<2)
 assert.match(result.location,/晋江.*池店[\s\S]*九十九溪/)
 assert.doesNotMatch([result.location,result.task,result.prompt,result.caption].join(' '),/钟楼|西街|茶铺|送信|取信|巡航/)
 const ground=await p.evaluate(async()=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
  const q=window.quanzhou,{x,z}=q.state
  return q.inspectGround(x,z)
 })
 assert.ok(ground.some(h=>h.flags.inferredCrossing&&h.kind==='road'),'missing actual paved surface at the pin')
 const prefix='tests/integration/'+(offline?'offline-':'')+'cross-district'
 await p.screenshot({path:prefix+'.jpg',quality:92})
 await writeFile(prefix+'.json',JSON.stringify({id,selected,result,ground},null,2))
 console.log('Cross district HUD',result)
 await p.setViewportSize(oldViewport)
}
