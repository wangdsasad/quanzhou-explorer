import assert from 'node:assert/strict'
import {json} from './sceneSource.mjs'
import {Vector3} from 'three'

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
const round=x=>Math.round(x*1000)/1000
const pt=p=>p.map(round)
const optional=async file=>json(file).catch(e=>{if(e.code==='ENOENT')return [];throw e})
function grid(size){
  const bins=new Map(),cell=x=>Math.floor(x/size)
  function add(points,pad,obj){
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
    for(let i=cell(Math.min(...xs)-pad);i<=cell(Math.max(...xs)+pad);i++)
      for(let j=cell(Math.min(...zs)-pad);j<=cell(Math.max(...zs)+pad);j++){
        const k=i*65536+j
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push(obj)
      }
  }
  return {add,at:(x,z)=>bins.get(cell(x)*65536+cell(z))??[]}
}

// Old streets are baked as triangles. Clip linework to actual pavement, including
// gaps introduced by the survey boundary and round-off at the road ends.
export function oldSurfaces(data){
  const triangles=grid(16)
  for(const layer of data.surface)for(let i=0;i<layer.length;i+=6){
    const [a,b,c,d,e,f]=layer.slice(i,i+6)
    if(Math.abs((c-a)*(f-b)-(e-a)*(d-b))<1e-9)continue
    triangles.add([[a,b],[c,d],[e,f]],0,[a,b,c,d,e,f])
  }
  function has(x,z){
    for(const [a,b,c,d,e,f] of triangles.at(x,z)){
      const s=(c-a)*(z-b)-(d-b)*(x-a),t=(e-c)*(z-d)-(f-d)*(x-c),u=(a-e)*(z-f)-(b-f)*(x-e)
      if(Math.min(s,t,u)>=-1e-7||Math.max(s,t,u)<=1e-7)return true
    }
    return false
  }
  function clip(points){
    const out=[]
    let path=[]
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(dist(a,b)/.12))
      for(let k=0;k<n;k++){
        if(has(...mix(a,b,(k+.5)/n))){
          if(!path.length)path.push(mix(a,b,k/n))
          if(k===n-1)path.push(b)
        }else if(path.length){
          if(k)path.push(mix(a,b,k/n))
          out.push(path);path=[]
        }
      }
    }
    if(path.length)out.push(path)
    return out
  }
  return {has,clip}
}

export function coverage(roads,old){
  const surfaces=grid(32)
  function add({id,points,width}){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],n=dist(a,b)
      if(n<.001)continue
      const cap=/^(region|base|approach):/.test(id)?Math.min(.26*width,.475):0
      surfaces.add([a,b],width/2+cap,{id,x:a[0],z:a[1],n,c:(b[0]-a[0])/n,s:(b[1]-a[1])/n,r:width/2,cap})
    }
  }
  for(const r of roads)if(!old||!r.id.startsWith('west:')||r.id.includes('-extension-'))add(r)
  function hit(x,z){
    if(old?.has(x,z))return 'west'
    for(const r of surfaces.at(x,z)){
      const u=x-r.x,v=z-r.z,d=u*r.c+v*r.s
      if(d>=-r.cap&&d<=r.n+r.cap&&Math.abs(v*r.c-u*r.s)<=r.r)return r.id
    }
  }
  return {add,hit}
}

export function unpainted(corridors,roads){
  const map=coverage(roads),missing=[]
  for(const c of corridors){
    const gaps=[]
    for(let i=1;i<c.points.length;i++){
      const a=c.points[i-1],b=c.points[i],n=Math.max(1,Math.ceil(dist(a,b)))
      for(let j=i===1?0:1;j<=n;j++){
        const p=mix(a,b,j/n)
        if(!map.hit(...p))gaps.push({p,a,b})
      }
    }
    if(gaps.length)missing.push({id:c.id,gaps})
  }
  return missing
}

// Project the near-LOD top faces into an XZ index. The models include paving,
// lawns and raised steps; a non-null floor by itself does not prove paving.
function museumGround({sites,area}){
  const meshGrid=grid(8)
  for(const i of [0,1]){
    const model=sites[i].build(0),[x,z,a]=area.sites[i]
    model.position.set(x,0,z);model.rotation.y=a;model.updateMatrixWorld(true)
    model.traverse(obj=>{
      if(!obj.isMesh||obj.material.transparent||/tree|pond|反射/.test(obj.name))return
      const {position:p,color}=obj.geometry.attributes,idx=obj.geometry.index
      const at=i=>idx?idx.getX(i):i
      const vertices=new Map()
      function point(k){
        if(!vertices.has(k))vertices.set(k,new Vector3().fromBufferAttribute(p,k).applyMatrix4(obj.matrixWorld))
        return vertices.get(k)
      }
      for(let j=0;j<(idx?.count??p.count);j+=3){
        const k=at(j),a=point(k)
        if(a.y<.001||a.y>.35)continue
        const b=point(at(j+1)),c=point(at(j+2))
        if(Math.abs(a.y-b.y)>.002||Math.abs(a.y-c.y)>.002)continue
        const det=(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
        if(det>=-.003)continue
        const grass=obj.name.endsWith('/ lawn')||color&&color.getY(k)>color.getX(k)*1.07&&color.getY(k)>color.getZ(k)*1.1
        meshGrid.add([a,b,c].map(p=>[p.x,p.z]),0,{a,b,c,det,grass})
      }
    })
  }
  return (x,z,y)=>{
    let top
    for(const t of meshGrid.at(x,z)){
      const {a,b,c,det}=t
      if(Math.abs(a.y-y)>.085||top&&top.a.y>=a.y)continue
      const u=((x-a.x)*(c.z-a.z)-(z-a.z)*(c.x-a.x))/det
      const v=((b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x))/det
      if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)top=t
    }
    return top
  }
}

function sampleLine(points,spacing,probe){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(dist(a,b)/spacing))
    for(let j=i===1?0:1;j<=n;j++)probe(mix(a,b,j/n))
  }
}

export async function bakeLinks(scene,roads,buildings,old,road){
  const {world,region,I,walls,all}=scene
  const surfaces=coverage(roads,old)
  const museum=museumGround(scene)
  const audit=await json('验收/通行返工/基线/逐街通行.json')
  const wanted=audit.streets.filter(s=>s.faults)
  assert.equal(wanted.length,90)
  const links=await optional('expansion/world/buildingLinks.json')
  const repairs=await optional('src/roadRouterLinks.json')
  const ids=new Set(buildings.map(b=>b.id))
  const groups={building:[],router:[],street:[]},patches=[]
  const checks=[],allFaults=[]
  const axes=new Map(world.corridors.map(c=>[c.id,c]))
  const reason=([x,z],floor=region.floor(x,z))=>{
    if(floor===null)return I.waterAt(x,z)?'water':'floor'
    return walls.obstructed(x,z,0,.65)?'wall':null
  }
  function inspect(points,step){
    let samples=0,blocked=0,uncovered=0,previous
    const examples=[]
    sampleLine(points,step,p=>{
      const floor=region.floor(...p)
      const cause=reason(p,floor)??(previous!=null&&Math.abs(floor-previous)>.54?'step':null)
      previous=floor
      if(cause){blocked++;if(examples.length<4)examples.push({p:pt(p),cause})}
      if(!surfaces.hit(...p))uncovered++
      samples++
    })
    return {samples,blocked,uncovered,examples}
  }
  // Preserve exact provenance and probe positions of all 1193 failed samples,
  // including the original trace if a runtime correction has replaced it.
  for(const s of wanted){
    const c=axes.get(s.id),original=c.originalPoints??c.points
    const initial=inspect(original,1),current=c.originalPoints?inspect(c.points,1):initial
    let station=0
    const runs=s.runs.map(r=>({...r,count:0}))
    for(let i=1;i<original.length;i++){
      const a=original[i-1],b=original[i],length=dist(a,b),n=Math.ceil(length)
      for(let j=i===1?0:1;j<=n;j++){
        const t=station+length*j/n,run=runs.find(r=>t>=r.from-.00051&&t<=r.to+.00051)
        if(!run)continue
        const p=mix(a,b,j/n)
        run.count++
        allFaults.push({id:s.id,station:round(t),p:pt(p),was:run.causes,now:reason(p),surface:surfaces.hit(...p)??null,detour:!!c.originalPoints})
      }
      station+=length
    }
    checks.push({id:s.id,name:s.name,oldFaults:s.faults,initial,current,detour:c.detourReason})
  }
  // The mesh sits just below existing street and deck tops. Do not use it
  // to turn a null floor, a river, or a run through a model into a passage.
  function connect(kind,id,points,width,roadId){
    assert.ok(id&&points.length>=2&&points.every(p=>p.length===2&&p.every(Number.isFinite)),id)
    const test=inspect(points,.25)
    const entry={id,roadId,...test,length:0,painted:0,parts:0,covered:0,excluded:0,authored:0}
    groups[kind].push(entry)
    if(test.blocked||kind==='building'&&!ids.has(id)){
      entry.rejected=true
      // An interrupted site path can still cross real paving on either side.
      // Report the interruption and never continue the mesh through it.
      if(kind!=='street')return
    }
    const w=Math.min(1.2,width),r=w/2
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],n=dist(a,b)
      if(n<.001)continue
      entry.length+=n
      const dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n,steps=Math.ceil(n/.18)
      let begin=-1,level=-.009,modelSurface=false,span=w
      const flush=j=>{
        if(begin<0)return
        const p=pt(mix(a,b,begin/steps)),q=pt(mix(a,b,j/steps))
        begin=-1
        if(dist(p,q)<.005)return
        const patch={id,points:[p,q],width:round(span)}
        if(modelSurface)entry.authored+=dist(p,q)
        else{
          patches.push([id,...p,...q,patch.width,kind,level])
          entry.painted+=dist(p,q);entry.parts++
        }
        surfaces.add(patch)
        if(kind!=='building')road(modelSurface?'authored':'link',id,patch.points,patch.width)
      }
      for(let j=0;j<steps;j++){
        const [x,z]=mix(a,b,(j+.5)/steps)
        if(surfaces.hit(x,z)){entry.covered+=n/steps;flush(j);continue}
        const h=region.floor(x,z),sheet=museum(x,z,h)
        if(h===null||walls.obstructed(x,z,0,.65)){
          entry.excluded+=n/steps;flush(j);continue
        }
        const isPaved=!!sheet&&!sheet.grass
        const top=sheet?.grass?round(sheet.a.y+.006):-.009
        if(modelSurface!==isPaved||top!==level){flush(j);modelSurface=isPaved;level=top}
        if(isPaved){if(begin<0)begin=j;continue}
        const canPaint=half=>(h===0||sheet?.grass)&&!I.waterAt(x,z)&&
          !I.featureIntersects(I.waterIndex,{x,z,w:n/steps+.004,d:half*2+.004,a:Math.atan2(dz,dx)})&&
          [-half,0,half].every(side=>{
            const u=x-dz*side,v=z+dx*side
            return region.floor(u,v)!==null&&!walls.obstructed(u,v,0,.025)
          })
        // At the Luoyang abutment the last stone meets a diagonal deck.
        // Taper the stone on valid land only. The centre clearance remains .65.
        const fit=canPaint(r)?w:r>.31&&canPaint(.31)?.62:
          kind==='building'&&canPaint(.26)?.52:0
        if(!fit){
          entry.excluded+=n/steps;flush(j)
          const why=I.waterAt(x,z)?'water':h!==0?'raised':I.featureIntersects(I.waterIndex,{x,z,w:n/steps+.004,d:w+.004,a:Math.atan2(dz,dx)})?'bank':'edge'
          entry.gaps??=[]
          if(entry.gaps.at(-1)?.why!==why)entry.gaps.push({at:pt([x,z]),why,h})
          continue
        }
        if(span!==fit){flush(j);span=fit}
        if(begin<0)begin=j
      }
      flush(steps)
    }
    for(const key of ['length','painted','covered','excluded','authored'])entry[key]=round(entry[key])
  }
  // Both museum forecourts have internal walkways outside the county road
  // generator. Preserve only the walked path through the actual paving.
  for(const c of world.corridors)if(c.originalPoints||c.town==='北峰街道'&&c.points.some(([x,z])=>
    x>-640&&x<140&&z>-2690&&z< -2330)&&!c.bridge&&!c.tunnel&&!Number(c.layer)){
    connect('street',c.id,c.points,1.12,c.roadId)
  }
  for(const r of repairs)connect('router',r.id,r.points,r.width,r.source)
  // Old road triangles have junction aprons beyond the end of a finite
  // centreline rectangle. Recover the cross section only within those triangles.
  const joins=[]
  for(const {id,gaps} of unpainted(world.corridors,roads))for(const {p,a,b} of gaps){
    if(!old.has(...p))continue
    const n=dist(a,b),c=(b[0]-a[0])/n,s=(b[1]-a[1])/n
    const at=(t,l=0)=>[p[0]+t*c-l*s,p[1]+t*s+l*c]
    const edge=sign=>{
      let t=0
      while(t<1.25&&old.has(...at((t+.025)*sign)))t+=.025
      return sign*t
    }
    const l=edge(-1),h=edge(1)
    if(h-l<.05)continue
    let r=0
    for(let w=.05;w<=axes.get(id).width/2;w+=.05){
      let inside=true
      for(let t=l;t<=h+.0001;t+=.025)if(!old.has(...at(t,w))||!old.has(...at(t,-w))){inside=false;break}
      if(!inside)break
      r=w
    }
    if(r<.05)continue
    const line=[at(l),at(h)]
    road('junction',id,line,r*2)
    joins.push({id,at:p,points:line,width:round(r*2)})
  }
  for(const c of all)for(const [x,z,a,n] of [...c.streetWalks,...c.infillWalks]){
    const u=Math.cos(a)*n/2,v=Math.sin(a)*n/2
    surfaces.add({id:'sidewalk',points:[[x-u,z-v],[x+u,z+v]],width:1.35})
  }
  for(const link of links)connect('building',link.id,link.path,.98,link.roadId)
  for(const f of allFaults)f.finalSurface=surfaces.hit(...f.p)??null
  for(const c of checks)c.final=inspect(axes.get(c.id).points,1)
  const summary=Object.fromEntries(Object.entries(groups).map(([k,rows])=>[k,{
    count:rows.length,painted:rows.filter(r=>r.parts).length,meters:round(rows.reduce((n,r)=>n+r.painted,0)),
    rejected:rows.filter(r=>r.rejected).map(r=>r.id),excluded:round(rows.reduce((n,r)=>n+r.excluded,0))
  }]))
  summary.originalFaults=allFaults.length
  summary.originalStillBlocked=allFaults.filter(f=>f.now).length
  summary.runtimeBlocked=checks.filter(c=>c.current.blocked).length
  summary.pieces=patches.length
  const missing=unpainted(world.corridors,roads)
  summary.mapGaps=missing.length
  assert.equal(allFaults.length,1193,'original one-metre sampling changed')
  return {patches,report:{summary,groups,checks,allFaults,joins,missing}}
}
