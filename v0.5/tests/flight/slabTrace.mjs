import assert from 'node:assert/strict'
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

// Only join adjacent emitted slabs from the same surface and the same road.
// Retain every vertex on inferred spans, including short interior bends.
export function traceSlabs(list,emit){
  let path=[],width,mode
  const flush=()=>{if(path.length)emit(path,width,mode);path=[]}
  for(const [x,z,a,n,w,,surface] of list.sort((a,b)=>a.station-b.station)){
    const dx=Math.cos(a)*n/2,dz=Math.sin(a)*n/2,p=[x-dx,z-dz],q=[x+dx,z+dz]
    if(path.length&&(width!==w||mode!==surface||dist(path.at(-1),p)>.0001))flush()
    width=w;mode=surface
    if(!path.length)path.push(p)
    if(path.length>=2&&mode<2){
      const a=path.at(-2),b=path.at(-1)
      if(Math.abs(dist(a,b)+dist(b,q)-dist(a,q))<1e-10)path.pop()
    }
    path.push(q)
  }
  flush()
}

export function checkSpans(roads,spans){
  const result=[]
  for(const s of spans){
    const matches=roads.filter(r=>r.id===s.roadId&&r.width===s.width&&r.points.length===s.points.length&&
      r.points.every((p,i)=>dist(p,s.points[i])<.002))
    assert.equal(matches.length,1,'Missing, duplicated or straightened inferred surface '+s.id)
    const [row]=matches
    result.push({id:s.id,roadId:s.roadId,width:row.width,basis:s.basis,points:row.points,
      maxError:Math.max(...row.points.map((p,i)=>dist(p,s.points[i])))})
  }
  assert.equal(roads.length,spans.length,'Unattributed inferred road surface')
  return result
}
