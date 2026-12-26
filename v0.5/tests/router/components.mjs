import {withScene} from './scene.mjs'
import {writeFile} from 'node:fs/promises'
await withScene(async({src,load,pass,region})=>{
 const {makeGraph,distance,mix}=await load('roadRouterGraph')
 const {buildingLinks}=await load('streets')
 const {points,nearby}=makeGraph(src,[])
 const wet=region.terrain.inspect.waterAt
 const targets=[]
 for(const id of ['base-lot:624','base-lot:1395','base-lot:1821','base-lot:1830','fz-quanxiu']){
  const to=buildingLinks.find(r=>r.id===id)?.path.at(-1)??[833.384694000754,3375.1573380001296]
  const parts=[],vertices=[],links=new Map()
  const node=p=>{const i=vertices.length;vertices.push({p,adj:[],group:-1});return i}
  const get=i=>{if(!links.has(i))links.set(i,node(points[i]));return links.get(i)}
  const step=2
  for(const {edge:{a,b,deck}} of nearby(to,920)){
   const u=points[a],v=points[b],n=Math.ceil(distance(u,v)/step)
   let prev
   for(let j=0;j<=n;j++){
    const p=mix(u,v,j/n)
    if(!pass(...p,.5)){prev=undefined;continue}
    const k=j===0?get(a):j===n?get(b):node(p)
    if(prev!==undefined){vertices[k].adj.push(prev);vertices[prev].adj.push(k)}
    if(!deck&&!wet(...p))vertices[k].ground=true
    prev=k
   }
  }
  for(let i=0;i<vertices.length;i++){
   if(vertices[i].group!==-1)continue
   const q=[i],g=parts.length
   vertices[i].group=g
   for(const k of q)for(const j of vertices[k].adj)if(vertices[j].group<0){q.push(j);vertices[j].group=g}
   const land=q.map(j=>vertices[j]).filter(v=>v.ground)
   const dist=land.map(v=>distance(to,v.p))
   parts.push({g,land,size:land.length,near:Math.min(...dist),far:Math.max(...dist)})
  }
  parts.sort((a,b)=>a.near-b.near)
  console.log(id,to,parts.filter(p=>p.size>8).slice(0,10).map(p=>[p.g,p.size,Math.round(p.near),Math.round(p.far)].join('/')))
  const local=parts[0],candidates=[]
  const origins=id==='fz-quanxiu'?[{p:to}]:local.land
  for(const target of parts.filter(p=>p.far>600&&p.size>120&&p.g!==local.g||id==='fz-quanxiu'&&p.size>15)){
   let pair
   for(const {p:a} of origins)for(const {p:b} of target.land){
    const d=distance(a,b)
    if(pair&&d>=pair.d||d>420)continue
    pair={a,b,d,g:target.g}
   }
   if(pair)candidates.push(pair)
  }
  candidates.sort((a,b)=>a.d-b.d)
  console.log(candidates.slice(0,6).map(c=>[c.g,Math.round(c.d),c.a.map(Math.round),c.b.map(Math.round)]))
  targets.push({ids:[id],candidates})
 }
 if(process.argv.includes('--save'))await writeFile(new URL('building-gaps.json',import.meta.url),JSON.stringify(targets,null,1))
})
