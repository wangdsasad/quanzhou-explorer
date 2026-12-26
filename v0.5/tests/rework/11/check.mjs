import {withRework} from '../14/shared.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const get=async key=>JSON.parse(await readFile(new URL(key+'.json',import.meta.url),'utf8'))
const save=async(key,v)=>writeFile(new URL(key+'.json',import.meta.url),JSON.stringify(v))
const name=process.argv[2]??'current',rows=Object.values(await get(name)),go=process.argv.includes('--route')
const fixed=(await get('../../../验收/主路返工/基线/remaining')).filter(r=>r.reason==='最近候选穿越受限道路')
await withRework(async({region,pass,walk,origin,byId,router,load})=>{
 const data=[],rejected=[],accepted=[],reports=[]
 for(const link of rows){
  const hits=[]
  for(let j=1;j<link.points.length;j++){
   const [x,z]=link.points[j-1],[u,v]=link.points[j]
   const n=Math.ceil(Math.hypot(x-u,z-v)/.2)
   for(let k=0;k<=n;k++){
    const p=[x+(u-x)*k/n,z+(v-z)*k/n],h=region.floor(...p)
    if(region.terrain.inspect.waterAt(...p)||!pass(...p,.65)||h===null||Math.abs(h)>.08){
     if(!hits.length||Math.hypot(p[0]-hits.at(-1)[0],p[1]-hits.at(-1)[1])>1)hits.push([...p,h])
    }
   }
  }
  const result=walk(link.points,.65,.2)
  data.push({id:link.id,hits,...result})
  if(!result.ok||hits.length){rejected.push(link.id);console.log('reject',link.id,hits.length,hits[0],result.reason)}
  else accepted.push(link)
 }
 await save(name+'Physical',data)
 await save(name+'Pass',accepted)
 console.log('passes',accepted.length,accepted.flatMap(r=>r.streetIds).length,'rejected',rejected.length)
 if(!go)return
 const ids=new Set(accepted.flatMap(r=>r.streetIds))
 const seen=new Set()
 for(const row of fixed.filter(r=>ids.has(r.id))){
  if(process.argv.includes('--one')&&seen.has(row.branch))continue
  seen.add(row.branch)
  const entry=byId.get(row.id).entry
  if(JSON.stringify(entry)!==JSON.stringify(row.entry))throw Error(row.id+' moved')
  let route=router.route([16.7,8.06],row.entry)
  const r=route.ok?walk(route.path,.31,.4):{ok:false,reason:route.reason}
  reports.push({id:row.id,branch:row.branch,entry,planned:route.ok,...r})
  if(!r.ok)console.log('route fail',row.branch,row.id,r)
  if(reports.length%10===0)await save(name+'Walk',reports)
 }
 await save(name+'Walk',reports);console.log('routes',reports.length,'failed',reports.filter(r=>!r.ok).length)
},{links:rows,port:5191,router:go,graph:go})
