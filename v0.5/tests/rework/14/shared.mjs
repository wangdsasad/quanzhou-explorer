import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {Scene} from 'three'

// No renderer or network server required. Keep the real game geometry, collision
// masks, spatial indexes, bridge floors and authored entrance coordinates.
export async function withRework(check,{groups=[],port=5194,preload=true,links=[],graph:needGraph=true,router:needRouter=true,transform}={}){
 const extra=async file=>JSON.parse((await readFile(new URL('../'+file+'.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''))
 const layers=[],rows=[]
 for(const n of groups){
  for(const [prefix,arr] of [['links',rows],['layers',layers]]){
   try{arr.push(...await extra(prefix+n))}catch(e){if(e.code!=='ENOENT')throw e}
  }
 }
 const sep=new Set(layers.map(r=>r.id))
 const patch=JSON.stringify([...rows,...links].map(r=>sep.has(r.id)?{...r,separated:true}:r))
 const root=fileURLToPath(new URL('../../../../',import.meta.url)).replaceAll('\\','/')
 const vite=await createServer({root,configFile:false,appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:[]},
  server:{port,strictPort:true,middlewareMode:true,hmr:false,ws:false,watch:null,fs:{allow:[root]}},
  plugins:[{name:'preload-real-collision-cells',enforce:'pre',transform(source,id){
   if(transform)source=transform(source,id)??source
   if(id.endsWith('/v0.5/src/roadRouterData.ts')&&patch!=='[]'){
    const value='[...new Map([...Object.values(repairs).flat(),...'+patch+'].map(r=>[r.id,r])).values()]'
    if(!source.includes('Object.values(repairs).flat()'))throw Error('Router test injection point changed')
    return source.replace('Object.values(repairs).flat()',()=>value)
   }
   if(id.endsWith('/v0.5/src/views.ts'))return source.replace('return {floor,spawn,','return {terrain,floor,spawn,')
   if(id.endsWith('/v0.5/src/county.ts'))return source.replace('stream,blocked,stats:', 'inspect:{cells,prepareGeoFootprintsForCell,generateInfillForCell,waterAt,waterBlocked,preparePavement,featureIntersects,waterIndex},stream,blocked,stats:')
  }}]})
 const json=async name=>JSON.parse(await readFile(new URL('../../../public/'+name+'.json',import.meta.url),'utf8'))
 const load=name=>vite.ssrLoadModule('/v0.5/src/'+name+'.ts')
 const gradient={addColorStop(){}}
 globalThis.document={createElement:()=>{
  const canvas={width:256,height:256}
  const context=new Proxy({canvas,measureText:()=>({width:10}),createLinearGradient:()=>gradient,
   createRadialGradient:()=>gradient,getImageData:()=>({data:new Uint8ClampedArray(64)})},
   {get:(target,key)=>target[key]??(()=>{})})
  return Object.assign(canvas,{getContext:()=>context})
 }}
 try{
  const old=await json('west'),base=await json('region')
  const {mergeExpansionBase,expansionPlaces,landingFor,placeSurface}=await load('expansion')
  const area=mergeExpansionBase(base),{corridors}=await load('streets')
  const {Bounds}=await load('geometry'),{regionWorld,sites}=await load('views')
  const scene=new Scene(),quarter=new Scene(),walls=new Bounds()
  scene.add(quarter)
  ;(await load('city')).city(quarter,old,walls)
  const {clockTower,monastery}=await load('landmarks')
  clockTower(quarter,walls)
  monastery(quarter,old,walls)
  const region=regionWorld(scene,walls,base,(await load('arcadePlan')).arcadeLots(old))
  for(const section of ['rideStreet','rideOld','rideNorth'])(await load(section))[section](old,area,walls,scene)
  ;(await load('rideStops')).busStops(scene,walls)
  const actors=await load('actors')
  actors.letterBox(quarter,walls)
  actors.streetLife(quarter,old,walls,actors.scooter(0x68a89e))
  walls.add(-560.1,-97,.43,.38,-.48,1.73)
  if(preload){
   const I=region.terrain.inspect,cells=[...I.cells.values()]
   for(const c of cells)I.prepareGeoFootprintsForCell(c)
   for(const c of cells)I.generateInfillForCell(c)
   for(const c of cells)for(const line of c.walkCandidates)I.preparePavement(line)
   console.log('Loaded collision cells',cells.length)
  }
  const [left,top,right,bottom]=region.bounds
  const pass=(x,z,r=.31)=>{
   if(x<left||x>right||z<top||z>bottom||walls.obstructed(x,z,0,r))return false
   const h=region.floor(x,z)
   if(h===null||!Number.isFinite(h))return false
   if(h!==0||placeSurface(x,z)!==undefined)for(let j=0;j<8;j++){
    const a=j*Math.PI/4
    if(placeSurface(x+Math.cos(a)*r,z+Math.sin(a)*r)===null)return false
   }
   return true
  }
  const pos=({x,z})=>[x,z]
  const doors=[...(await load('map')).places.map(([name,x,z])=>[name,[x,z]]),
   ...sites.map(({short},i)=>[short,pos(region.spawn(i))]),
   ...expansionPlaces.map(({name,id})=>[name,pos(landingFor(id))])]
  const src={area,old,corridors},byId=new Map(corridors.map(c=>[c.id,c])),origin=doors[0][1]
  const {layerFloor}=await vite.ssrLoadModule('/v0.5/expansion/world/layers5.ts')
  const {makeGraph,distance,mix}=await load('roadRouterGraph')
  const graph=needGraph||needRouter?makeGraph(src):undefined
  const router=needRouter?(await load('roadRouter')).createRoadRouter(src,pass,{staticTerrain:preload,graph}):undefined
  function walk(path,radius=.31,step=.31,previous){
   if(!path?.length)return {ok:false,reason:'empty path',metres:0,steps:0}
   let metres=0,steps=0,h=previous
   for(let i=0;i<path.length;i++){
    const a=path[Math.max(0,i-1)],b=path[i],d=distance(a,b),n=Math.max(1,Math.ceil(d/step))
    for(let j=1;j<=n;j++){
     const p=j===n?b:mix(a,b,j/n),y=layerFloor(...p,h)??region.floor(...p)
     if(!pass(...p,radius)||y===null||h!==undefined&&Math.abs(y-h)>.54)return {ok:false,metres:metres+d*j/n,steps,at:p,reason:y===null?'water or void':Math.abs(y-h)>.54?'height':'wall',height:y,before:h}
     h=y;steps++
    }
    metres+=d
   }
   return {ok:true,metres,steps,height:h}
  }
  await check({src,pass,region,walls,doors,load,graph,router,walk,origin,byId,scene})
 }finally{await vite.close()}
}
