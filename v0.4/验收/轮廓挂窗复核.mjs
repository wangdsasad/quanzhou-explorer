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
 terrain.setInfillVisible?.(false)
 const footprints=new Map(JSON.parse(await readFile(new URL('../expansion/geo/footprints.json',here),'utf8')).map(f=>[f.buildingId,f]))
 const all=corridors.flatMap(c=>c.buildings).filter(b=>b.footprintId)
 const rejected=new Set(first.byCorridor.flatMap(r=>r.skippedItems.map(t=>t.id)))
 const cells=new Map()
 for(let b of all.filter(b=>!rejected.has(b.id))){
   const f=footprints.get(b.footprintId),key=Math.floor(f.x/192)+' '+Math.floor(f.z/192)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(b)
 }
 function gap(x,z,ring){
  let best=Infinity
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [u,v]=ring[j],[a,b]=ring[i],dx=a-u,dz=b-v
   const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
   best=Math.min(best,Math.hypot(x-u-dx*t,z-v-dz*t))
  }
  return best
 }
 const res=[],missing=[]
 for(const [key,bs] of cells){
   const [i,j]=key.split(' ').map(Number)
   terrain.stream(i*192+96,j*192+96,145)
   const groups=new Map()
   scene.traverseVisible(o=>{for(let m of o.userData?.streetBuildings||[])groups.set(m.id,o)})
   for(let b of bs){
     const group=groups.get(b.id),f=footprints.get(b.footprintId)
     if(!group){missing.push(b.id);continue}
     const c=Math.cos(f.yaw),s=Math.sin(f.yaw),rgb=new T.Color(b.id.startsWith('fz-')?0x718c91:0x56777c).toArray()
     let max=0,vertices=0,worst
     group.traverseVisible(o=>{
       if(!o.isMesh||!o.geometry.attributes.color)return
       const {position:p,color:k}=o.geometry.attributes
       for(let a=0;a<p.count;a++){
        if(Math.abs(k.getX(a)-rgb[0])>.0001||Math.abs(k.getY(a)-rgb[1])>.0001||Math.abs(k.getZ(a)-rgb[2])>.0001)continue
        const x=p.getX(a),z=p.getZ(a),u=c*(x-f.x)-s*(z-f.z),v=s*(x-f.x)+c*(z-f.z)
        if(Math.abs(u)>f.w/2+.18||Math.abs(v)>f.d/2+.18||p.getY(a)>Math.max(f.h,b.h)+.1)continue
        const d=gap(x,z,f.ring)
        if(d>max){max=d;worst=[x,z]}
        vertices++
       }
     })
     res.push({id:b.id,vertices,max:+max.toFixed(3),worst})
   }
 }
 const summary={checked:res.length,withGlass:res.filter(r=>r.vertices).length,overHalfMeter:res.filter(r=>r.max>.5).length,overOneMeter:res.filter(r=>r.max>1).length,missing,clock:res.find(r=>r.id.includes('1509435143'))||'not rendered',changed:JSON.stringify(startedWith)!==JSON.stringify(await signature())}
 console.log(JSON.stringify(summary),res.sort((a,b)=>b.max-a.max).slice(0,3))
 await writeFile(new URL('钟楼复验/'+(process.argv[2]||'修后')+'-挂窗.json',here),JSON.stringify({summary,startedWith,res},null,2))
 terrain.dispose()
}finally{if(server)await server.close();else await unlink(tempModule).catch(()=>{})}
