// Browser benchmark against the regular production build. Synthetic placements
// live only in this page's terrain-test session. No map, wall or POI edits.
import {withGame,out} from './detail-test-host.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const rounds=Number(process.env.QZ_BENCH_ROUNDS||2)
const duration=Number(process.env.QZ_BENCH_MS||7200)
await withGame(async(page,{hardware,errors})=>{
 await page.waitForFunction(()=>window.quanzhou.bingzhengtang.ready)
 const report={hardware,duration,rounds,runs:[],errors}
 const origin=await page.evaluate(()=>{
  const q=window.quanzhou,t=q.terrain,points=q.pois
  const {x,z}=points.find(p=>p.id==='shop:lc-bingzhengtang')
  const angle=-.306,dx=Math.cos(angle),dz=-Math.sin(angle)
  const loc=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v]
  // Sample real street-building coordinates, leaving a clear control zone.
  const list=q.streetIds
  let seed=773
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=list.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1)),tmp=list[i];list[i]=list[j];list[j]=tmp
  }
  const distributed=[]
  for(const road of list){
   const p=q.getStreetModels(road).find(b=>b.retained)
   if(!p)continue
   const {x:cx,z:cz}=p
   if(!Number.isFinite(cx+cz)||Math.hypot(cx-x,cz-z)<900||distributed.some(([a,b])=>Math.hypot(a-cx,b-cz)<21))continue
   distributed.push([cx,cz,p.yaw])
   if(distributed.length===499)break
  }
  if(distributed.length!==499)throw Error('Not enough distinct locations')
  // The real store is number 1. Add three neighbours for a sparse street,
  // or two rows including 41 replicas spaced 12m apart along the road.
  const street=[]
  for(let i=-10;i<=10;i++)for(const side of [0,1]){
   if(i===0&&!side)continue
   street.push([...loc(i*12,side*20),angle+Math.PI*side])
  }
  const nearby=[street[17],street[22],street[23]]
  // Make each independent storefront a distinct browser cache entry. The
  // preview server serves the exact same GLB under each placement's query.
  const source=new WeakMap(),fetchLayer=window.fetch.bind(window)
  let runId=0
  window.fetch=(input,init)=>{
   const tag=source.get(init?.signal)
   if(tag&&typeof input==='string'&&input.includes('/landmarks/')){
    const url=new URL(input,location.href)
    url.searchParams.set('qzBench',tag)
    return fetchLayer(url,init)
   }
   return fetchLayer(input,init)
  }
  const registered=[]
  const bench=window.detailBench={
   distributed,street,
   clear(){while(registered.length)registered.pop().unregister()},
   set(mode){
    bench.clear()
    performance.clearResourceTimings()
    runId++
    if(mode==='single')return
    const local=mode==='dispersed'?nearby:street
    const records=[...local,...distributed.slice(0,499-local.length)]
    records.forEach(([cx,cz,a],i)=>{
     const site=t.makeShopVisual('bench-'+i,cx,cz,t.at(cx,cz),a)
     // Distinct template keys force independent decodes and GPU buffers.
     // A unique query per run and placement prevents a shared URL cache hit.
     if(mode!=='shared'){
      site.assets={...site.assets}
      for(const k of ['street','exterior','interior']){
       if(mode==='commonHall'&&k==='interior')continue
       const asset=site.assets[k]
       const urlKey=runId+'-'+i
       site.assets[k]={...asset,key:asset.key+'-'+i,load(signal){
        source.set(signal,urlKey)
        return asset.load(signal)
       }}
      }
     }
     registered.push(t.registerDetail(site))
    })
   },
   view(u){
    const [a,b]=loc(u,9.6)
    if(!t.viewSite(a-7,b-7,3.4,7))throw Error('Camera outside map')
   },
   async idle(){
    await window.waitFrames(3)
    const start=performance.now()
    while(true){
     const s=q.detailBuildings
     if(!s.queued&&!s.running)break
     if(performance.now()-start>20000)throw Error('stream did not settle')
     await window.waitFrames(1)
    }
    await window.waitFrames(3)
   },
   async sample(ms){
    const frames=[],calls=[],triangles=[],memory=[]
    const before=q.detailBuildings
    let now=performance.now(),start=now
    do{
     const u=54-108*Math.min(1,(now-start)/ms)
     bench.view(u)
     await new Promise(requestAnimationFrame)
     const end=performance.now(),r=window.renderer.info.render,s=q.detailBuildings
     frames.push(+(end-now).toFixed(2));calls.push(r.calls);triangles.push(r.triangles)
     memory.push([s.active,s.visited,s.visible.proxy,s.visible.street,s.visible.exterior,s.visible.interior,s.bytes,s.running,s.queued])
     now=end
    }while(now-start<ms)
    const endState=q.detailBuildings
    await bench.idle()
    const requests=performance.getEntriesByType('resource').filter(r=>r.name.includes('/landmarks/bingzhengtang-'))
    const network={
     distinct:new Set(requests.filter(r=>r.name.includes('qzBench=')).map(r=>r.name)).size,
     count:requests.length,transfer:requests.reduce((n,r)=>n+r.transferSize,0),
     glb:requests.reduce((n,r)=>n+r.decodedBodySize,0)
    }
    const peak=i=>Math.max(...memory.map(m=>m[i]))
    const pct=(arr,f)=>[...arr].sort((a,b)=>a-b)[Math.ceil(arr.length*f)-1]
    return {fps:+(frames.length*1000/(now-start)).toFixed(2),elapsed:Math.round(now-start),n:frames.length,
     median:pct(frames,.5),p95:pct(frames,.95),p99:pct(frames,.99),max:pct(frames,1),over50:frames.filter(v=>v>50).length,
     calls:pct(calls,.5),triangles:pct(triangles,.5),active:peak(0),visited:peak(1),proxy:peak(2),street:peak(3),exterior:peak(4),interior:peak(5),
     bytes:peak(6),pending:peak(7),queue:peak(8),before,after:endState,network,frames}
   }
  }
  return {x,z,real:1,dispersed:nearby.length+1,dense:street.length+1,towns:distributed.length}
 })
 report.origin=origin
 console.log('locations',origin)
 const run=async(mode,round)=>{
  const info=await page.evaluate(async mode=>{
   const b=window.detailBench
   b.clear();b.view(510);await b.idle()
   const empty=window.quanzhou.detailBuildings
   b.set(mode)
   const start=performance.now()
   b.view(54);await b.idle()
   const loaded=window.quanzhou.detailBuildings
   return {empty,loaded,warmupMs:Math.round(performance.now()-start)}
  },mode)
  assert.equal(info.empty.bytes,0)
  assert.equal(info.loaded.registered,mode==='single'?1:500)
  await page.evaluate(()=>window.waitFrames(18))
  const sample=await page.evaluate(ms=>window.detailBench.sample(ms),duration)
  assert.ok(sample.pending<=2&&sample.interior<=2&&sample.exterior<=6&&sample.street<=24)
  assert.equal(sample.after.failures,0)
  if(['dense','dispersed','commonHall'].includes(mode))assert.ok(sample.network.distinct>0&&sample.network.transfer>0)
  assert.ok(sample.n>10)
  console.log(mode,round,'fps',sample.fps,'p95',sample.p95,'active',sample.active,
   'exterior',sample.exterior,'interior',sample.interior,'bytes',sample.bytes)
  if(mode==='dense'&&round===1)await page.screenshot({path:out+'/03-密集模拟.jpg',quality:90})
  report.runs.push({mode,round,...info,...sample})
 }
 // Prime city rendering and shaders, then counterbalance route order.
 await page.evaluate(async()=>{
  const b=window.detailBench
  b.set('shared');b.view(54);await b.idle()
  await b.sample(2900)
 })
 const modes=['single','dispersed','dense','commonHall','shared']
 for(let round=1;round<=rounds;round++){
  for(const mode of round%2?modes:[...modes].reverse())await run(mode,round)
  await writeFile(out+'/benchmark.json',JSON.stringify(report,null,2))
 }
 report.final=await page.evaluate(async()=>{
  const b=window.detailBench
  b.set('dense');b.view(0);await b.idle()
  const near=window.quanzhou.detailBuildings
  // The last two storefronts are still only 315 m away at u=435.
  // Check their cheap fallback first, then leave the whole test street.
  b.view(435);await b.idle()
  const edge=window.quanzhou.detailBuildings
  b.view(510);await b.idle()
  const idle=window.quanzhou.detailBuildings
  b.clear()
  await b.idle()
  return {near,edge,idle,cleared:window.quanzhou.detailBuildings}
 })
 assert.equal(report.final.near.registered,500)
 assert.equal(report.final.edge.visible.proxy,2)
 assert.equal(report.final.edge.templates,1)
 assert.equal(report.final.idle.active,0)
 assert.equal(report.final.idle.registered,500)
 assert.equal(report.final.idle.bytes,0)
 assert.equal(report.final.idle.templates,0)
 assert.equal(report.final.idle.loads,report.final.idle.releases)
 assert.equal(report.final.idle.failures,0)
 assert.equal(report.final.cleared.registered,1)
 assert.deepEqual(errors,[])
 await writeFile(out+'/benchmark.json',JSON.stringify(report,null,2))
 console.log('all layers released',report.final.idle.bytes)
},{solo:true})
