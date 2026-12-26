// Exercise the local scene loader and inspect the actual Three.js groups. No network or external service.
import {createServer,build} from 'vite'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,unlink} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import * as T from 'three'
const here=new URL('./',import.meta.url)
const root=fileURLToPath(new URL('../../',here)).replaceAll('\\','/')
const useServer=process.argv.includes('--dev')
const server=useServer?await createServer({root,configFile:false,appType:'custom',cacheDir:fileURLToPath(new URL('vite-cache',here)),server:{hmr:false,ws:false,middlewareMode:true,fs:{allow:[root]}},logLevel:'error'}):null
const tempModule=new URL('验收打包-'+process.pid+'.mjs',here)
async function useBuild(){
 const out=await build({root,configFile:false,publicDir:false,logLevel:'error',build:{ssr:fileURLToPath(new URL('场景测试入口.mjs',here)),target:'esnext',write:false,minify:false,rollupOptions:{output:{inlineDynamicImports:true}}}})
 const chunk=out.output.find(o=>o.type==='chunk'&&o.isEntry)
 await writeFile(tempModule,chunk.code)
 return await import(tempModule.href)
}
const quick=process.argv.includes('--quick')
const full=process.argv.includes('--full')
const inputs=['src/county.ts','expansion/world/index.ts','expansion/world/streets.ts',...['lc','fz','js','jn'].map(g=>'expansion/'+g+'/corridors.json')]
const signature=async()=>Object.fromEntries(await Promise.all(inputs.map(async p=>[p,createHash('sha256').update(await readFile(new URL('../'+p,here))).digest('hex')])))
const startedWith=await signature()
try {
 const w=server?await server.ssrLoadModule('/v0.4/expansion/world/index.ts'):await useBuild()
 const {corridors}=w
 const {Bounds}=server?await server.ssrLoadModule('/v0.4/src/geometry.ts'):w
 const a=JSON.parse(await readFile(new URL('../public/region.json',here),'utf8'))
 const grad={addColorStop(){}}
 const ctx=new Proxy({measureText:()=>({width:20}),getImageData:()=>({data:new Uint8ClampedArray(64)}),createLinearGradient:()=>grad,createRadialGradient:()=>grad,createConicGradient:()=>grad},{get:(o,k)=>k in o?o[k]:(()=>{})})
 globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>ctx,style:{},dataset:{},addEventListener(){},setAttribute(){}}),getElementById:()=>null}
 const scene=new T.Scene(),walls=new Bounds()
 const d=performance.now()
 const terrain=w.county(scene,walls,a)
 const first=terrain.streetStats()
 const initMs=Math.round(performance.now()-d)
 const declared=corridors.reduce((a,c)=>a+c.buildings.length,0)
 console.log('init',initMs,'ms, input',declared,'accepted',first.buildings,'skips',first.skippedCount)
 if(terrain.setInfillVisible)terrain.setInfillVisible(false)
 const towns=[...new Set(corridors.map(s=>s.town))]
 const score=c=>c.buildings.filter(b=>Math.hypot(b.x-c.entry[0],b.z-c.entry[1])<275).length+1000*Number(c.buildings.some(b=>b.basis==='observed'))+100*Number(c.sourceIds?.length>0)
 const todo=towns.map(town=>corridors.filter(c=>c.town===town&&c.buildings.length).sort((a,b)=>score(b)-score(a))[0]).filter(Boolean)
 const map=new Map(corridors.flatMap(c=>c.buildings.map(b=>[b.id,c])))
 let samples=[],seen=new Set(),fail=[]
 const visit=(x,z,r)=>{
   const t0=performance.now()
   terrain.stream(x,z,r)
   const present=new Set()
   scene.traverseVisible(o=>{
     if(o.userData?.streetBuildings?.length){
       for(const b of o.userData.streetBuildings){seen.add(b.id);present.add(b.id)}
     }
   })
   return {present,ms:Math.round(performance.now()-t0)}
 }
 if(!quick)for(const c of todo){
    const [x,z]=c.entry
    const blocked=terrain.blocked(x,z)||walls.obstructed(x,z,0,.65)
    const {present,ms}=visit(x,z,295)
    const near=c.buildings.filter(b=>Math.hypot(b.x-x,b.z-z)<275)
    const visible=near.filter(b=>present.has(b.id))
    samples.push({id:c.id,town:c.town,name:c.name,blocked,all:c.buildings.length,near:near.length,nearVisible:visible.length,visibleFromAllStreets:present.size,ms})
    if(blocked||(!visible.length&&near.length>=5))fail.push(c.id)
 }
 if(full){
    const cells=new Set()
    for(const c of corridors)for(const b of c.buildings){
      const i=Math.floor(b.x/192),j=Math.floor(b.z/192),key=i+' '+j
      if(cells.has(key))continue
      cells.add(key)
      const visible=visit(i*192+96,j*192+96,145)
    }
 }
 const cityStats=terrain.streetStats()
 const summary={input:declared,corridors:corridors.length,activeTownCount:towns.length,accepted:cityStats.buildings,skipped:cityStats.skippedCount,initMs,visitedStreetSamples:samples.length,seenIds:seen.size,full,quick,fail}
 const byId=new Map((cityStats.byCorridor||[]).map(x=>[x.corridorId,x]))
 const rejected=new Map((cityStats.byCorridor||[]).flatMap(x=>x.skippedItems.map(v=>[v.id,v.reason])))
 const causes={}, retained={observed:0,footprint:0,inferred:0}
 for(const reason of rejected.values())causes[reason]=(causes[reason]||0)+1
 for(const c of corridors)if(byId.has(c.id))for(const b of c.buildings)if(!rejected.has(b.id))retained[b.basis]++
 const perTown=towns.map(t=>{
   const cs=corridors.filter(c=>c.town===t),bs=cs.flatMap(c=>c.buildings)
   const accepted=cs.reduce((n,c)=>n+(byId.get(c.id)?.rendered||0),0)
   return {town:t,declared:bs.length,accepted,streetsWithAccepted:cs.filter(c=>byId.get(c.id)?.rendered).length,seen:bs.filter(b=>seen.has(b.id)).length,renderedByBasis:Object.fromEntries(Object.keys(retained).map(k=>[k,bs.filter(b=>b.basis===k&&!rejected.has(b.id)&&byId.has(map.get(b.id).id)).length]))}
 })
 const endWith=await signature()
 const changed=inputs.filter(i=>startedWith[i]!==endWith[i])
 Object.assign(summary,{causes,retained,byCorridor:byId.size,skippedBuildings:cityStats.skippedBuildings,streetsWithAccepted:perTown.reduce((n,t)=>n+t.streetsWithAccepted,0),timings:first.timings,changed})
 if(!quick&&byId.size){
    const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"'
    const lines=[['镇街','街名','街段编号','建筑编号','依据','底图轮廓编号','实拍编号','渲染筛选','避让原因','抽检中已载入']]
    for(const c of corridors)for(const b of c.buildings)lines.push([c.town,c.name,c.id,b.id,b.basis,b.footprintId,(b.sourceIds||[]).join(' | '),rejected.has(b.id)?'避让':byId.has(c.id)?'保留':'缺统计',rejected.get(b.id),seen.has(b.id)?'是':'未观察到'])
    await writeFile(new URL('按场景建筑对账.csv',here),'\uFEFF'+lines.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n')
 }
 const exampleIds=[...new Set([...map.keys()].filter(id=>!seen.has(id)))].slice(0,80)
 const out={summary,perTown,skippedExamples:cityStats.skipped?.slice(0,24),samples,unseenExamples:exampleIds,startedWith}
 await writeFile(new URL(quick?'场景载入试验.json':full?'场景全量抽检.json':'场景抽检.json',here),JSON.stringify(out,null,2)+'\n')
 console.log(JSON.stringify(summary))
 terrain.dispose()
} finally {
 if(server)await server.close()
 else await unlink(tempModule).catch(e=>{if(e.code!=='ENOENT')throw e})
}
