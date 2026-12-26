import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {writeFile,readFile} from 'node:fs/promises'
import {withScene} from './scene.mjs'
assert(process.argv.includes('--preload'))
const read=async n=>JSON.parse(await readFile(new URL(n+'.json',import.meta.url),'utf8'))
const save=async(n,data)=>writeFile(new URL(n+'.json',import.meta.url),JSON.stringify(data,null,1)+'\n')
const groups=new Map((await read('targetGroups')).map(g=>[g.g,g]))
const src=await read('shortCandidates')
const extra=await read('extra')
const candidates=[]
const byPair=new Map()
for(const r of src){
 const key=r.g+','+r.h
 if(!byPair.has(key))byPair.set(key,[])
 byPair.get(key).push(r)
}
await withScene(async({pass,region,load})=>{
 const {mix,distance,project}=await load('roadRouterGraph')
 const deny=[]
 for(const [w,,,p] of (JSON.parse(gunzipSync(await readFile(new URL('first/surfaces.json.gz',import.meta.url))))).denied)
  for(let i=1;i<p.length;i++)deny.push({a:p[i-1],b:p[i],r:w/2+.65})
 const ground=p=>!region.terrain.inspect.waterAt(...p)&&pass(...p,.65)&&region.floor(...p)===0
 function clear(a,b){
  const n=Math.max(1,Math.ceil(distance(a,b)/.2))
  for(let j=0;j<=n;j++)if(!ground(j===0?a:j===n?b:mix(a,b,j/n)))return false
  return true
 }
 function around(start,end){
  if(!ground(start)||!ground(end))return
  const d=distance(start,end),limit=Math.min(100,1.25*d+8)
  const nearby=deny.filter(({a,b,r})=>distance(start,mix(a,b,project(start,a,b)))<limit+r+1)
  function legal(a,b){
   const n=Math.max(1,Math.ceil(distance(a,b)/.2))
   for(let j=0;j<=n;j++){
    const p=mix(a,b,j/n)
    if(nearby.some(({a,b,r})=>distance(p,mix(a,b,project(p,a,b)))<=r+.1)||!ground(p))return false
   }
   return true
  }
  const q=[{p:start,cost:0,f:0}],seen=new Set(),step=d<40?.75:1.35
  while(q.length&&seen.size<800){
   let k=0
   for(let i=1;i<q.length;i++)if(q[i].f<q[k].f)k=i
   const row=q[k];q[k]=q[q.length-1];q.pop()
   const {p,cost,prev}=row,id=Math.round(p[0]*10)*2000000+Math.round(p[1]*10)
   if(seen.has(id))continue
   seen.add(id)
   if(prev&&!legal(prev.p,p))continue
   if(distance(p,end)<step*4&&legal(p,end)){
    const raw=[end]
    for(let j=row;j;j=j.prev)raw.unshift(j.p)
    const line=[start]
    for(let i=0;i<raw.length-1;){
     let j=raw.length-1
     while(j>i+1&&!legal(raw[i],raw[j]))j--
     line.push(raw[j]);i=j
    }
    return line
   }
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    if(!u&&!v)continue
    const next=[p[0]+step*u,p[1]+step*v],g=cost+Math.hypot(u,v)*step,h=distance(next,end)
    if(g+h<limit)q.push({p:next,cost:g,f:g+1.18*h,prev:row})
   }
  }
 }
 for(const list of byPair.values()){
  const r=list.find(r=>clear(r.a,r.b))
  if(r){candidates.push({...r,points:[r.a,r.b]});continue}
  for(const r of list.slice(0,4)){
   const points=around(r.a,r.b)
   if(!points)continue
   candidates.push({...r,points,d:points.slice(1).reduce((n,p,i)=>n+distance(points[i],p),0)})
   break
  }
 }
 candidates.sort((a,b)=>a.d-b.d)
 const reached=new Set([-1]),staged=[],detail=[]
 while(true){
  const r=candidates.find(r=>reached.has(r.g)!==reached.has(r.h))
  if(!r)break
  const rev=reached.has(r.g)
  const g=rev?r.h:r.g,h=rev?r.g:r.h
  const {targets,towns}=groups.get(g)
  const id='network:q5-path-'+targets[0].replace(/^q5-c-/,'')
  reached.add(g)
  staged.push({id,width:1.2,points:rev?[...r.points].reverse():r.points,
   source:towns.join('、')+' · 按两端道路与同层干地推估的游戏接路步道，现实通行待核。',streetIds:targets})
  detail.push({id,g,h,length:r.d,towns,count:targets.length})
 }
 console.log('dry pairs',candidates.length,'new links',staged.length,'accesses',detail.reduce((n,r)=>n+r.count,0),
  'length',Math.round(detail.reduce((n,r)=>n+r.length,0)),'max',Math.max(...detail.map(r=>r.length)))
 for(const r of extra.filter(r=>!r.walk.ok))console.log(r.town,r.id,staged.find(f=>f.streetIds.includes(r.id))?.id)
 await save('staged',staged)
 await save('staged-details',detail)
 await save('notLinked',[...groups.values()].filter(g=>!reached.has(g.g)))
})
