import {gunzipSync} from 'node:zlib'
import {withScene} from './scene.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const read=async n=>JSON.parse(await readFile(new URL(n+'.json',import.meta.url),'utf8'))
await withScene(async({pass,region,load})=>{
 const {distance,mix,project}=await load('roadRouterGraph')
 const I=region.terrain.inspect,solutions=[]
 const bans=(JSON.parse(gunzipSync(await readFile(new URL('first/surfaces.json.gz',import.meta.url))))).denied.flatMap(([w,,,p])=>p.slice(1).map((b,i)=>[p[i],b,w/2+.65]))
 for(const {row,candidates} of await read('fitCandidates')){
  if(row.id.endsWith('439c42d70d31691a'))continue
  const near=bans.filter(([a,b,r])=>distance(row.points[0],mix(a,b,project(row.points[0],a,b)))<=380+r)
  const fine=row.id.endsWith('5c21e770b3febeda')
  const ground=([x,z])=>pass(x,z,.72)&&region.floor(x,z)===0&&
   !I.featureIntersects(I.waterIndex,{x,z,w:1.32,d:1.32,a:0})&&!I.waterAt(x,z)&&
   !near.some(([a,b,r])=>distance([x,z],mix(a,b,project([x,z],a,b)))<=r+.02)
  const clear=(a,b,spacing=.14)=>{
   const n=Math.ceil(distance(a,b)/spacing)
   for(let j=0;j<=n;j++)if(!ground(mix(a,b,j/(n||1))))return false
   return true
  }
  function join(a,b,step){
   if(!ground(a)||!ground(b))return
   if(clear(a,b))return [a,b]
   const seed={p:a,f:0,g:0},queue=[seed],done=new Set(),d=distance(a,b)
   while(queue.length&&done.size<6500){
    let k=0
    for(let j=1;j<queue.length;j++)if(queue[j].f<queue[k].f)k=j
    const item=queue[k];queue[k]=queue.at(-1);queue.pop()
    const {p,g,prev}=item,key=Math.round(p[0]*20)*4000000+Math.round(p[1]*20)
    if(done.has(key))continue
    done.add(key)
    if(prev&&!clear(prev.p,p))continue
    if(distance(p,b)<step*3&&clear(p,b)){
     const points=[b]
     for(let t=item;t;t=t.prev)points.unshift(t.p)
     const out=[a]
     for(let i=0;i<points.length-1;){
      let j=points.length-1
      while(j>i+1&&!clear(points[i],points[j]))j--
      out.push(points[j]);i=j
     }
     if(out.slice(1).every((p,i)=>clear(out[i],p,.04)))return out
    }
    for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
     if(!x&&!z)continue
     const q=[p[0]+x*step,p[1]+z*step],cost=g+Math.hypot(x,z)*step,h=distance(q,b)
     if(cost+h<Math.min(135,d+45))queue.push({p:q,g:cost,f:cost+1.2*h,prev:item})
    }
   }
  }
  // Connect to the next original bend on the same river bank. The nearest
  // vertices on the opposite bank cannot support the whole path width.
  if(row.id.endsWith('b01d3abcf165d853'))candidates.unshift({a:candidates[0].a,b:[11207.8705,-16585.8536]})
  for(const {a,b} of candidates){
   const p=join(a,b,fine?.35:1)
   if(!p)continue
   console.log(row.id,p)
   solutions.push({...row,points:p})
   break
  }
  if(!solutions.some(r=>r.id===row.id))console.log('unresolved',row.id)
 }
 await writeFile(new URL('fit.json',import.meta.url),JSON.stringify(solutions,null,1)+'\n')
})
