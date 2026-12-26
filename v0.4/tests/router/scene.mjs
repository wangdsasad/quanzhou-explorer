import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import {Scene} from 'three'

// No renderer or network server required. Keep the real game geometry, collision
// masks, spatial indexes, bridge floors and authored entrance coordinates.
export async function withScene(check){
 const preview=process.argv.includes('--arcade-preview')?(await import('../poi/testArcade.mjs')).installTestArcade:null
 const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
 const vite=await createServer({root,configFile:false,appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:[]},
  server:{port:5194,strictPort:true,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},
  plugins:[{name:'preload-real-collision-cells',enforce:'pre',transform(source,id){
   if(process.env.TRACE&&id.endsWith('/v0.4/src/roadRouter.ts'))return source
    .replace('if(!route)break',"if(!route){console.log('disconnected',attempt,blocked.size);break}")
    .replace('for(const k of adj[n])blocked.add(k)',"console.log('node',attempt,points[n]);for(const k of adj[n])blocked.add(k)")
    .replace('blocked.add(id);retry=true',"console.log('edge',attempt,p,q,localBudget);blocked.add(id);retry=true")
   if(id.endsWith('/v0.4/src/views.ts'))return source.replace('return {floor,spawn,','return {terrain,floor,spawn,')
   if(id.endsWith('/v0.4/src/county.ts'))return (preview?preview(source):source).replace('stream,blocked,stats:', 'inspect:{cells,prepareGeoFootprintsForCell,generateInfillForCell,waterAt,waterBlocked},stream,blocked,stats:')
  }}]})
 const json=async name=>JSON.parse(await readFile(new URL('../../public/'+name+'.json',import.meta.url),'utf8'))
 const load=name=>vite.ssrLoadModule('/v0.4/src/'+name+'.ts')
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
  const region=regionWorld(scene,walls,base)
  for(const section of ['rideStreet','rideOld','rideNorth'])(await load(section))[section](old,area,walls,scene)
  ;(await load('rideStops')).busStops(scene,walls)
  const actors=await load('actors')
  actors.letterBox(quarter,walls)
  actors.streetLife(quarter,old,walls)
  walls.add(-560.1,-97,.43,.38,-.48,1.73)
  if(process.argv.includes('--preload')){
   const I=region.terrain.inspect,cells=[...I.cells.values()]
   for(const c of cells)I.prepareGeoFootprintsForCell(c)
   for(const c of cells)I.generateInfillForCell(c)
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
  await check({src:{area,old,corridors},pass,region,walls,doors,load})
 }finally{await vite.close()}
}
