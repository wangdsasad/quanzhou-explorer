import * as T from 'three'

// Only placements, thresholds and interaction metadata are permanent. The
// renderer borrows template resources, never an application's collision state.
export type DetailLayer='proxy'|'street'|'exterior'|'interior'
const layers:DetailLayer[]=['proxy','street','exterior','interior']
export interface DetailAsset {
 // Equal keys must denote identical, independently owned templates.
 key:string
 local?:boolean
 load:(signal:AbortSignal)=>Promise<T.Group>|T.Group
 light?:(template:T.Group,hour:number)=>void
}
export type DetailSet=Record<'proxy'|'street'|'exterior',DetailAsset>&{interior?:DetailAsset}
type Instances=Partial<Record<DetailLayer,T.Group>>
export interface DetailSite {
 id:string
 center:T.Vector3
 root:T.Group
 assets:DetailSet
 // Optional door/footprint test takes precedence over a building's centre.
 contains?:(x:number,z:number)=>boolean
 changed?:(models:Readonly<Instances>)=>void
}
type Entry={
 site:DetailSite,models:Instances,d:number,held:Partial<Record<DetailLayer,number>>,
 shown?:DetailLayer,inside:boolean,room:boolean
}
type Job={asset:DetailAsset,controller:AbortController,template?:T.Group,bytes:number,retry:number}
const cellSize=192,reach=320
const sector=(i:number,j:number)=>i+65536*j
const grace=2500
const tiers={
 // Preload across the next boundary. Hard limits override the grace period.
 proxy:{start:300,keep:320,hard:320,limit:Infinity},
 street:{start:120,keep:133,hard:160,limit:24},
 exterior:{start:44,keep:51,hard:68,limit:6},
 interior:{start:16,keep:19,hard:28,limit:2}
}
const concurrency=2,startsPerFrame=2

// Every template owns its materials and textures. Instances are shallow
// resource clones. Dispose exactly once, when the last placement releases it.
function resources(root:T.Object3D){
 const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>()
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  geometry.add(o.geometry)
  for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)
 })
 for(const m of materials)for(const v of Object.values(m))if(v instanceof T.Texture)textures.add(v)
 return {geometry,materials,textures}
}
export function disposeDetail(root:T.Object3D){
 const {geometry,materials,textures}=resources(root)
 for(const g of geometry)g.dispose()
 for(const m of materials)m.dispose()
 for(const t of textures)t.dispose()
}
function geometrySize(root:T.Object3D){
 const buffers=new Set<ArrayBufferLike>()
 for(const g of resources(root).geometry){
  if(g.index)buffers.add(g.index.array.buffer)
  for(const a of Object.values(g.attributes))buffers.add(a.array.buffer)
 }
 let n=0
 for(const b of buffers)n+=b.byteLength
 return n
}

export function detailBuildings(scene:T.Scene,redraw:()=>void){
 const grid=new Map<number,Set<Entry>>(),sites=new Map<string,Entry>()
 const active=new Set<Entry>(),pool=new Map<string,Job>()
 const candidates:Entry[]=[],needed=new Map<string,DetailAsset>()
 const count={loads:0,releases:0,cancelled:0,failures:0,peakPending:0}
 let running=0,queued=0,deadline=Infinity,visited=0,bytes=0
 function register(site:DetailSite){
  if(sites.has(site.id))throw Error('Duplicate detail placement '+site.id)
  const entry:Entry={site,models:{},held:{},d:Infinity,inside:false,room:false}
  sites.set(site.id,entry)
  const key=sector(Math.floor(site.center.x/cellSize),Math.floor(site.center.z/cellSize))
  if(!grid.has(key))grid.set(key,new Set())
  grid.get(key)!.add(entry)
  redraw()
  return {models:entry.models,get visible(){return entry.shown},get room(){return entry.room},
   unregister(){
    if(sites.get(site.id)!==entry)return
    const cell=grid.get(key)!
    cell.delete(entry)
    if(!cell.size)grid.delete(key)
    sites.delete(site.id);detach(entry);redraw()
   }}
 }
 function detach(e:Entry){
  if(!active.delete(e))return
  for(const layer of layers){
   e.models[layer]?.removeFromParent()
   delete e.models[layer]
  }
  e.held={};e.shown=undefined;e.room=false
  e.site.root.removeFromParent()
  e.site.changed?.(e.models)
 }
 function release(job:Job){
  pool.delete(job.asset.key)
  if(job.template){
   bytes-=job.bytes;disposeDetail(job.template);count.releases++
  }else if(!job.retry){
   job.controller.abort();count.cancelled++
  }
 }
 function start(asset:DetailAsset,local:boolean){
  const job:Job={asset,controller:new AbortController(),bytes:0,retry:0}
  pool.set(asset.key,job)
  const finish=(model:T.Group)=>{
   // A fetch can abort immediately, a Meshopt decode cannot. A newer
   // placement may already be loading the same URL by the time it returns.
   if(pool.get(asset.key)!==job){disposeDetail(model);return}
   job.template=model;job.bytes=geometrySize(model)
   bytes+=job.bytes;count.loads++
  }
  const fail=(error:unknown)=>{
   if(job.controller.signal.aborted||pool.get(asset.key)!==job)return
   job.retry=performance.now()+5000;count.failures++
   console.warn('精细建筑资源加载失败，将重试',asset.key,error)
  }
  try{
   const result=asset.load(job.controller.signal)
   if(result instanceof T.Group){finish(result);return}
   if(local)throw Error('A building proxy must be synchronous')
   running++;count.peakPending=Math.max(count.peakPending,running)
   result.then(finish).catch(fail).finally(()=>{running--;redraw()})
  }catch(error){fail(error)}
 }
 function sync(e:Entry){
  let changed=false
  for(const k of layers){
   const prev=e.models[k]
   const template=k in e.held?pool.get(e.site.assets[k]!.key)?.template:undefined
   if(prev&&!template){prev.removeFromParent();delete e.models[k];changed=true}
   if(!prev&&template){
    const instance=template.clone()
    e.models[k]=instance
    e.site.root.add(instance);changed=true
   }
  }
  const old=e.shown,room=e.room,m=e.models
  const exterior=m.exterior&&(e.inside||e.d<(old==='exterior'?37:31))
  const street=m.street&&e.d<(old==='street'?110:100)
  e.shown=exterior?'exterior':street?'street':m.proxy?'proxy':undefined
  e.room=!!(exterior&&m.interior&&(e.inside||e.d<(room?14:11)))
  if(changed||old!==e.shown||room!==e.room){
   for(const k of layers){
    const model=m[k]
    if(model)model.visible=k==='interior'?e.room:k===e.shown
   }
   e.site.changed?.(m)
  }
 }
 function update(eye:T.Vector3,hour:number,feet?:T.Vector3,now=performance.now()){
  // Search the two local neighbourhoods, even when the camera is detached.
  // Reuse the previous active set for removal, never scan all registered sites.
  deadline=Infinity;visited=0;candidates.length=0;needed.clear()
  const nearby=new Set<Entry>()
  function visit(p:T.Vector3){
   const x0=Math.floor((p.x-reach)/cellSize),x1=Math.floor((p.x+reach)/cellSize)
   const z0=Math.floor((p.z-reach)/cellSize),z1=Math.floor((p.z+reach)/cellSize)
   for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
    const bucket=grid.get(sector(i,j))
    if(bucket)for(const e of bucket)nearby.add(e)
   }
  }
  visit(eye)
  if(feet&&eye.distanceToSquared(feet)>1)visit(feet)
  visited=nearby.size
  for(const e of nearby){
   const {site}=e
   e.inside=!!(feet&&site.contains?.(feet.x,feet.z))
   e.d=e.inside?0:Math.min(eye.distanceTo(site.center),feet?feet.distanceTo(site.center):Infinity)
   if(e.d>=(active.has(e)?reach:tiers.proxy.start))continue
   candidates.push(e)
  }
  candidates.sort((a,b)=>a.d-b.d)
  const next=new Set(candidates)
  for(const e of active)if(!next.has(e))detach(e)
  const used={proxy:0,street:0,exterior:0,interior:0}
  // Nearest first. A close arrival requests its shell and room before
  // considering any distant street. The tiny proxy is always available.
  for(const e of candidates){
   if(!active.has(e)){active.add(e);scene.add(e.site.root)}
   for(const k of ['proxy','exterior','interior','street'] as const){
    const asset=e.site.assets[k]
    if(!asset)continue
    const tier=tiers[k],until=e.held[k]
    const want=e.d<(until===undefined?tier.start:tier.keep)
    const hold=until!==undefined&&e.d<tier.hard&&now<until&&!!pool.get(asset.key)?.template
    if(used[k]>=tier.limit||(!want&&!hold)){
     delete e.held[k];continue
    }
    used[k]++
    e.held[k]=want?now+grace:until!
    if(!want)deadline=Math.min(deadline,until!)
    if(!needed.has(asset.key))needed.set(asset.key,asset)
   }
  }
  for(const [key,job] of pool)if(!needed.has(key))release(job)
  let started=0
  queued=0
  for(const [key,asset] of needed){
   const existing=pool.get(key)
   if(existing?.retry&&existing.retry<=now)release(existing)
   const current=pool.get(key)
   if(!current){
    const proxy=asset.local===true
    if(!proxy&&(running>=concurrency||started>=startsPerFrame)){queued++;continue}
    if(!proxy)started++
    start(asset,proxy)
   }
   const job=pool.get(key)!
   if(job.template)asset.light?.(job.template,hour)
   if(job.retry)deadline=Math.min(deadline,job.retry)
  }
  for(const e of candidates)sync(e)
 }
 function snapshot(){
  const visible={proxy:0,street:0,exterior:0,interior:0}
  for(const e of active){
   if(e.shown)visible[e.shown]++
   if(e.room)visible.interior++
  }
  return {registered:sites.size,active:active.size,visited,visible,templates:pool.size,bytes,running,queued,...count}
 }
 return {register,update,snapshot,
  needsFrame:()=>queued>0||performance.now()>=deadline,
  dispose(){
   for(const e of active)detach(e)
   for(const job of pool.values())release(job)
   grid.clear();sites.clear();needed.clear();candidates.length=0
  }}
}
export type DetailBuildings=ReturnType<typeof detailBuildings>
