// Verify the saved geometry independently of the generator's clipping code.
// Clip both in physical metres and by 20 cm probes, never treating a stroke
// rendered on the large map as evidence of a paved segment.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const file=name=>new URL('../../'+name,import.meta.url)
const read=async name=>JSON.parse(await readFile(file(name),'utf8'))
const {roads}=await read('expansion/world/sceneGeometry.json')
const links=await read('src/roadRouterLinks.json'),streams=await read('tests/geo/crossings.json')
const rows=[],gaps=[],cells=new Map(),size=64
function indices([x,z],[u,v],pad,visit){
  for(let a=Math.floor((Math.min(x,u)-pad)/size);a<=Math.floor((Math.max(x,u)+pad)/size);a++)
    for(let b=Math.floor((Math.min(z,v)-pad)/size);b<=Math.floor((Math.max(z,v)+pad)/size);b++)visit(a*65536+b)
}
for(const {points,width,id} of roads){
  const cap=/^(region|base|approach):/.test(id)?Math.min(.475,width*.26):0
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],L=Math.hypot(u-x,v-z)
    if(L<.001)continue
    const slab={x,z,c:(u-x)/L,s:(v-z)/L,L,r:width/2,cap}
    indices(points[i-1],points[i],slab.r+cap,k=>{
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(slab)
    })
  }
}
for(const {id,points} of [...links,...streams]){
  const row={id,samples:0,miss:0,gaps:0}
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,length=Math.hypot(dx,dz)
    if(length<.001)continue
    const nearby=new Set(),spans=[]
    indices(points[i-1],points[i],0,k=>{for(const r of cells.get(k)??[])nearby.add(r)})
    for(const slab of nearby){
      const {c,s,L,r,cap}=slab,X=x-slab.x,Z=z-slab.z
      let left=0,right=1
      const limit=(p,d,low,high)=>{
        if(Math.abs(d)<1e-12)return p>=low&&p<=high
        const t=(low-p)/d,w=(high-p)/d
        left=Math.max(left,Math.min(t,w));right=Math.min(right,Math.max(t,w))
        return left<=right
      }
      if(limit(X*c+Z*s,dx*c+dz*s,-cap,L+cap)&&limit(Z*c-X*s,dz*c-dx*s,-r,r))spans.push([left,right])
    }
    let end=0
    for(const [lo,hi] of [...spans.sort((a,b)=>a[0]-b[0]),[1,1]]){
      if((lo-end)*length>1e-8){
        gaps.push({id,i,from:[x+dx*end,z+dz*end],to:[x+dx*lo,z+dz*lo],metres:(lo-end)*length})
        row.gaps++
      }
      end=Math.max(end,hi)
    }
    const count=Math.ceil(length/.2)
    for(let j=i===1?0:1;j<=count;j++){
      const a=x+dx*j/count,b=z+dz*j/count
      row.samples++
      if(!(cells.get(Math.floor(a/size)*65536+Math.floor(b/size))??[]).some(({x,z,c,s,L,r,cap})=>{
        const p=(a-x)*c+(b-z)*s
        return p>=-cap-.001&&p<=L+cap+.001&&Math.abs((b-z)*c-(a-x)*s)<=r+.001
      }))row.miss++
    }
  }
  rows.push(row)
}
const summary={lines:rows.length,samples:rows.reduce((n,r)=>n+r.samples,0),miss:rows.reduce((n,r)=>n+r.miss,0),
  gaps:gaps.length,above1mm:gaps.filter(g=>g.metres>.001).length,longest:Math.max(0,...gaps.map(g=>g.metres))}
console.log(summary,rows.filter(r=>r.gaps||r.miss).slice(0,10))
await writeFile(file('tests/flight/routerCoverage.json'),JSON.stringify({summary,gaps,rows},null,1)+'\n')
assert.equal(summary.above1mm,0)
assert.equal(summary.miss,0)
