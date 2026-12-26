import {baseline as base,run,label,read} from './实机环境.mjs'
const prev=await read('基线/修后-全街一米.json'),before=new Map(prev.details.map(r=>[r.id,r]))
const partial=process.argv.includes('--priority')
const ids=partial?[...new Set([...base.blocked,...base.outside])]:base.all
await run(partial?'重点街段':'逐街通行',async({p,rep,check,table,json})=>{
 const summary=rep.info,lines=rep.lines=[],detail={}
 for(let i=0;i<ids.length;i+=140){
  const results=await p.evaluate(inp=>{
   const q=window.quanzhou
   const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
   function probe(line,step,full=false){
    let samples=0,faults=0,blocked=0,noFloor=0,walkFaults=0,jumps=0,length=0,prev=null,first=null,runs=[],run=null
    for(let j=1;j<line.length;j++){
     const [x,z]=line[j-1],dx=line[j][0]-x,dz=line[j][1]-z,d=Math.hypot(dx,dz),n=Math.ceil(d/step)
     if(d<.000001)continue
     for(let k=samples?1:0;k<=n;k++){
      const a=x+dx*k/n,b=z+dz*k/n,r=q.probePoint(a,b),missing=!Number.isFinite(r.floor),jump=!missing&&Number.isFinite(prev)&&Math.abs(prev-r.floor)>.54
      const stuck=full&&!q.isWalkable(a,b)
      samples++;prev=r.floor
      if(r.blocked)blocked++
      if(missing)noFloor++
      if(stuck)walkFaults++
      if(jump)jumps++
      if(missing||r.blocked)faults++
      if(missing||r.blocked||jump||stuck){
       first??=[a,b];if(!run){run={x:a,z:b,from:length+k*d/n,n:0,why:missing?'无地面':r.blocked?'墙体':jump?'高差':'步行受阻'};runs.push(run)}
       run.to=length+k*d/n;run.n++
      }else run=null
     }
     length+=d
    }
    return {length,samples,faults,noFloor,blocked,walkFaults,jumps,first,runs}
   }
   return inp.map(({id,points,focus})=>{
    const c=q.getStreet(id),newLine=c.points,same=JSON.stringify(points)===JSON.stringify(newLine)
    const old=probe(points,1),now=same?old:probe(newLine,1)
    const dense=focus||!same||now.faults||now.jumps?probe(newLine,.2,true):null
    const spawn=q.streetLanding(id),pos=spawn&&q.probePoint(spawn.x,spawn.z)
    const landing=!!pos&&Number.isFinite(pos.floor)&&!pos.blocked
    const gap=spawn?distance(c.entry,[spawn.x,spawn.z]):null
    return {id,old,now,dense,landing,gap,entry:c.entry,changed:!same,
      ends:[distance(points[0],newLine[0]),distance(points.at(-1),newLine.at(-1))],actual:focus||!same?newLine:null}
   })
  },ids.slice(i,i+140).map(id=>({id,points:base.streets[id].points,focus:base.blocked.includes(id)||base.outside.includes(id)})))
  for(const r of results){
   if(r.actual){detail[r.id]=r.actual;delete r.actual}
   r.previous=before.get(r.id)?.faults??0
   r.clear=!!r.now.samples&&!r.now.faults&&!r.now.jumps&&(!r.dense||!r.dense.faults&&!r.dense.jumps&&!r.dense.walkFaults)
   r.result=!r.clear?'待核':r.changed?'改线通行':'原线通行'
   lines.push(r)
  }
 }
 const sum=f=>lines.reduce((a,r)=>a+Number(f(r)),0)
 const key=lines.filter(r=>r.previous),bad=lines.filter(r=>!r.clear)
 Object.assign(summary,{streets:lines.length,baseline:key.length,originalSamples:sum(r=>r.old.samples),originalFaults:sum(r=>r.old.faults),originalSegments:sum(r=>r.old.faults>0),activeSamples:sum(r=>r.now.samples),activeFaults:sum(r=>r.now.faults),activeSegments:sum(r=>r.now.faults>0),denseSamples:sum(r=>r.dense?.samples||0),lost:sum(r=>!r.landing),shifted:sum(r=>r.gap>.6),changed:sum(r=>r.changed),originalPass:key.filter(r=>r.clear&&!r.changed).length,reroutedPass:key.filter(r=>r.clear&&r.changed).length,pending:bad.length,newFaults:bad.filter(r=>!r.previous).length})
 check(partial||summary.originalSamples===prev.samples,'基线点位数变化')
 check(!summary.lost,'入口不可落地')
 if(label==='原包')check(!lines.some(r=>r.old.faults!==r.previous),'基线受阻不一致')
 else check(!bad.length,'未通过 '+bad.map(r=>r.id.slice(-6)).join(','))
 await table('街道逐一对照'+(partial?'预查':''),[['编号','镇街','街道','原包受阻点','本版原线受阻点','现行路线受阻点','每20厘米加测受阻点','加测步行受阻','加测高差异常','原长米','本版长米','起点调整米','终点调整米','可落地','结果','问题坐标'],...lines.filter(r=>r.previous||r.changed||!r.clear||!r.landing||base.outside.includes(r.id)).map(r=>[r.id,base.streets[r.id].town,base.streets[r.id].name,r.previous,r.old.faults,r.now.faults,r.dense?.faults,r.dense?.walkFaults,r.dense?.jumps,r.old.length.toFixed(2),r.now.length.toFixed(2),...r.ends.map(t=>t.toFixed(2)),r.landing?'是':'否',r.result,r.dense?.first?.join(' ')])])
 await json(partial?'重点线路':'实走线路',detail)
},5186)
