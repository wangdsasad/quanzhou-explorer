import {writeFile} from 'node:fs/promises'
const round=x=>Math.round(x*1000)/1000
const save=(name,value)=>writeFile(new URL(name,import.meta.url),JSON.stringify(value)+'\n')
export async function review({world,I,region,walls,obstacles,json,merged,area,buildings,footprints,all}){
 const status=world.validateWorldData(),streets=world.auditStreets()
 console.log('world',world.places.length,'streets',world.corridors.length,'changes',world.corridors.filter(c=>c.originalPoints).length,'errors',status.errors.slice(0,5),streets.errors.slice(0,5))
 const before=(await json('验收/通行返工/基线/逐街通行.json')).streets.filter(s=>s.faults)
 const ids=new Map(before.map(r=>[r.id,r]))
 const test=(x,z)=>region.floor(x,z)===null||walls.obstructed(x,z,0,.65)
 const scan=(points,step)=>{
  let length=0,faults=0,samples=0,run,previous,maxStep=0,min=Infinity,max=-Infinity
  const runs=[]
  for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],dx=points[i][0]-a,dz=points[i][1]-b,d=Math.hypot(dx,dz),n=Math.ceil(d/step)
   for(let j=i===1?0:1;j<=n;j++){
    const x=a+dx*j/n,z=b+dz*j/n,s=round(length+d*j/n)
    samples++
    const height=region.floor(x,z)
    if(height!==null){
     if(previous!=null)maxStep=Math.max(maxStep,Math.abs(height-previous))
     min=Math.min(min,height);max=Math.max(max,height)
    }
    previous=height
    if(height===null||walls.obstructed(x,z,0,.65)){
     if(!run){run={x:round(x),z:round(z),from:s,to:s,causes:obstacles(x,z),n:0};runs.push(run)}
     run.to=s;run.n++;faults++
    }else run=null
   }
   length+=d
  }
  return {meters:round(length),samples,faults,runs,min,max,maxStep}
 }
 const baseline=(await import('node:fs/promises')).readFile
 const prior=(await baseline(new URL('../../验收/通行返工/基线/逐栋通行.csv',import.meta.url),'utf8')).trim().split(/\r?\n/).slice(1).map(r=>r.split(',')[1])
 const lotSource=new Map(merged.lots.map((lot,i)=>[lot,i<area.lots.length?'region-lot:'+i:'base-lot:'+(i-area.lots.length)]))
 const lotRows=(await baseline(new URL('../../验收/通行返工/基线/底图楼通行.csv',import.meta.url),'utf8')).trim().split(/\r?\n/).slice(1).map(r=>r.split(',')[1])
 prior.push(...lotRows)
 const oldIds=new Set(prior)
 const registered=new Set([...buildings.map(b=>b.id),...footprints.map(f=>f.buildingId),...all.flatMap(c=>c.lots.map(lot=>lotSource.get(lot)))])
 const missing=prior.filter(id=>!registered.has(id)),added=[...registered].filter(id=>!oldIds.has(id))
 const links=await json('expansion/world/buildingLinks.json').catch(()=>[])
 const failures=[]
 for(const link of links){
  const r=scan(link.path,.2)
  if(r.faults)failures.push({id:link.id,...r})
 }
 console.log('footprints missing',missing.length,'added',added.length,added.slice(0,12),'link faults',failures.map(r=>r.id))
 const quanxiu=await json('tests/roof/quanxiuLinks.json').catch(()=>[])
 const linked=quanxiu.map(c=>({id:c.id,...scan(c.path,.16)}))
 const dryControls=[]
 for(const span of world.inferredCrossings){
  let outside=0,escaped=0,wet=0,centerBlocked=0,adjacent=0
  for(const part of span.parts){
   const [x,z]=part.a,dx=part.b[0]-x,dz=part.b[1]-z,n=Math.hypot(dx,dz)
   const steps=Math.ceil((part.end-part.start)/.2)
   for(let j=0;j<=steps;j++){
    const d=part.start+(part.end-part.start)*j/steps,u=x+d*dx/n,v=z+d*dz/n
    if(I.waterAt(u,v)){wet++;centerBlocked+=+test(u,v)}
    for(const side of [-1,1]){
     const w=side*(span.width/2+.35),a=u-dz*w/n,b=v+dx*w/n
     if(!I.waterAt(a,b))continue
     // Retain the raw outcome even when the control lands on the separate
     // carriageway of the divided Yingbin Road, or the next part of a bend.
     if(world.inferredCrossings.some(other=>other.parts.some(q=>{
      const c=q.b[0]-q.a[0],s=q.b[1]-q.a[1],m=Math.hypot(c,s),t=((a-q.a[0])*c+(b-q.a[1])*s)/m
      return t>=q.start-.001&&t<=q.end+.001&&Math.abs((a-q.a[0])*s-(b-q.a[1])*c)<other.width/2*m
     }))){adjacent++;continue}
     outside++;escaped+=+!I.waterBlocked(a,b)
    }
   }
  }
  dryControls.push({id:span.id,wet,centerBlocked,outside,escaped,adjacent})
 }
 console.log('crossings',dryControls.length,'bad controls',dryControls.filter(r=>!r.wet||r.escaped||r.centerBlocked))
 const rows=[]
 for(const c of world.corridors){
  if(!ids.has(c.id)&&!c.originalPoints)continue
  const original=scan(c.originalPoints??c.points,.2)
  const current=c.originalPoints?scan(c.points,.2):original
  const water=ids.get(c.id)?.runs.some(r=>r.causes.some(q=>q[0]==='water'))
  rows.push({id:c.id,name:c.name,water,baseline:ids.has(c.id),before:ids.get(c.id)?.faults??0,original,reason:c.detourReason,current,entry:c.entry,entryClear:!test(...c.entry)})
 }
 for(const key of ['original','current']){
  const bad=rows.filter(r=>r[key].faults)
  console.log(key,bad.length,'water',bad.filter(r=>r.water).length,'entry faults',rows.filter(r=>!r.entryClear).length)
 }
 await save('waterReview.json',{models:world.places.map(r=>r.id),corridors:world.corridors.length,rows,dryControls,registry:{total:registered.size,missing,added,links:links.length,failures,linked}})
 if(process.argv.includes('--sweep')){
  const summary={count:0,samples:0,faults:0,blocked:[],entry:[]}
  for(const c of world.corridors){
   const s=scan(c.points,1)
   summary.count++;summary.samples+=s.samples;summary.faults+=s.faults
   if(s.faults)summary.blocked.push({id:c.id,...s})
   if(test(...c.entry))summary.entry.push(c.id)
  }
  console.log('independent sweep',summary)
  await save('waterSweep.json',summary)
 }
 if(process.argv.includes('--export-water'))await save('hydroScene.tmp.json',{water:merged.water,roads:I.roads,approaches:I.approaches,actual:all.flatMap(c=>c.rd)})
 if(process.argv.includes('--candidates')){
  const candidates=await json('expansion/world/candidates.tmp.json')
  const result=candidates.map(c=>({id:c.id,...scan(c.points,.2)}))
  await save('probe.tmp.json',result)
  console.log('candidate issues',result.filter(r=>r.faults).length)
 }
}

