import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {createServer} from 'vite'
import * as THREE from 'three'

export const local = file => new URL('../../'+file,import.meta.url)
export const json = async file => JSON.parse(await readFile(local(file),'utf8'))
const root=fileURLToPath(local('../')).replaceAll('\\','/')
const worldRoot=fileURLToPath(local('')).replaceAll('\\','/')
export const preview=process.argv.includes('--preview')
export const outputPath=name=>local(preview?'tests/flight/preview-'+name.split('/').at(-1):name)

// Input fingerprints distinguish a harmless rewrite from a geometry edit
// during a concurrent export. Only files consumed by the private scene count.
export async function fingerprints(paths){
  const result={}
  for(const name of [...paths].sort()){
    result[name]=await readFile(local(name)).then(data=>createHash('sha256').update(data).digest('hex'))
      .catch(e=>{if(e.code==='ENOENT')return null;throw e})
  }
  return result
}
export async function changedInputs(sources){
  const now=await fingerprints(Object.keys(sources))
  return Object.keys(sources).filter(name=>sources[name]!==now[name])
}

// Only the private SSR module graph exposes these references. The same cell
// generation, obstacle, road clearance and model builders run in the game.
function inspect(src,id) {
  if (!id.startsWith(worldRoot+'src/')) return
  function hook(at,replace) {
    if (!src.includes(at)) throw Error('Scene capture needs updating in '+id+' at '+at)
    src=src.replace(at,replace)
  }
  if(id.endsWith('/views.ts')) hook('return {floor,spawn,','return {terrain,floor,spawn,')
  else if(id.endsWith('/county.ts')){
    hook('stream,blocked,stats:', 'inspect:{cells,roads,trimmedLots,prepareGeoFootprintsForCell,generateInfillForCell,preparePavement,prepareCorridorWalksForCell,footprintById,boxCorners,waterAt,waterBlocked,nearbyPlaces,featureIntersects,waterIndex,oldObstructed,modelBlockedAt,streetBuildingBlockedAt,pointInRing},stream,blocked,stats:')
    if(process.argv.includes('--candidate-lots'))hook("'./footageLots.json'","'../tests/footage/17/trial.json'")
    // Record each emitted slab, including a clipped piece on a water crossing.
    // Ordering comes from the actual centre projected onto the source line.
    const slab=/cell\(cx,cz\)\.rd\.push\((\[cx,cz,a,[^\n]+?\])\)/g
    if(!slab.test(src))throw Error('Missing road slab capture in '+id)
    src=src.replace(slab,'cell(cx,cz).rd.push(Object.assign($1,{roadId,station:route+(cx-x)*Math.cos(a)+(cz-z)*Math.sin(a)}))')
  } else if(id.endsWith('/city.ts')) {
    hook('cell(x,z).ids.push(i)','cell(x,z).ids.push(i);globalThis.__plates.old.push([oldID(i),h,rows.get(h)])')
  } else if(id.endsWith('/rideStreet.ts')){
    const call='strip(p,a,b,-a.half,a.half,-b.half,b.half,h,asphalt)'
    if(!src.includes(call))throw Error('No street strip hook')
    src=src.replaceAll(call,'globalThis.__plates.ride.push([a,b]);'+call)
  } else if(id.endsWith('/rideNorth.ts')){
    hook('parcels.forEach((lot,i)=>{','parcels.forEach((lot,i)=>{globalThis.__plates.north.push(lot);')
  } else if(id.endsWith('/rideOldArt.ts')){
    hook('p.box(0,1.99,-(d+inset)/2,w,3.98,d-inset,0x5a4538)',
      'globalThis.__plates.arcades.push([id,...p.point(0,-(d+inset)/2),w,d-inset,angle]);$&')
  } else return
  return src
}

export async function loadScene() {
  const captured=new Map()
  const inputs=new Set(['public/west.json','public/region.json','src/roadRouterLinks.json',
    'expansion/world/buildingLinks.json','expansion/world/siteDetours.json','expansion/world/waterDetours.json',
    'tests/flight/legacy.json','tests/flight/scenePavement.mjs','tests/flight/sceneSource.mjs','tests/flight/buildGeometry.mjs',
    'expansion/region5/towns.json','tests/flight/towns.mjs','tests/flight/joinRoads.mjs','tests/flight/museumApproaches.mjs',
    'tests/flight/slabTrace.mjs','tests/flight/reworkLinks.mjs','tests/rework/13/arcade13.json',
    'tests/rework/doors13.json','expansion/world/arcade13.json','expansion/world/layers5.json','src/roadRouterFerries.json',
    'src/sceneLinksArcade.ts','src/sceneLinksLayers.ts','src/sceneLinksFerry.ts',
    'src/west100/houses.ts','src/footageFacade.ts','src/footageProfiles.ts','src/belfry.ts',
    'src/junction/upper.ts','src/street.ts','expansion/footage/index.ts','expansion/footage/catalog.ts'])
  const vite=await createServer({root,cacheDir:worldRoot+'tests/flight/.vite/ssr',configFile:false,appType:'custom',logLevel:'error',
    server:{port:5197,strictPort:true,middlewareMode:true,watch:null,hmr:false,ws:false,fs:{allow:[root]}},
    plugins:[{name:'flight-scene-inspection',enforce:'pre',transform(source,id){
      if(preview&&id.endsWith('/expansion/world/streets.ts')){
        const token='../region5/{corridors,streets,footprints,towns}.json'
        if(!source.includes(token))throw Error('Preview data entry changed')
        return source.replace(token,'../../tests/poi/region5/ready/{corridors,streets,footprints,towns}.json')
      }
      const file=id.split('?')[0]
      if(file.startsWith(worldRoot)&&/\.(ts|json|mjs)$/.test(file)&&!/(sceneGeometry|sceneLinksData|sceneLinks5)\.json$/.test(file)){
        const name=file.slice(worldRoot.length)
        inputs.add(name)
        if(!captured.has(name))captured.set(name,fingerprints([name]))
      }
      return inspect(source,id)
    }}]})
  const gradient={addColorStop(){}}
  globalThis.document={createElement:()=>{
    const canvas={width:256,height:256}
    const ctx=new Proxy({canvas,fillStyle:'#fff',getImageData:()=>({data:new Uint8ClampedArray(64)}),
      createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:10})},
      {get:(target,key)=>key in target?target[key]:(()=>{})})
    return Object.assign(canvas,{getContext:()=>ctx})
  }}
  const plates=globalThis.__plates={old:[],ride:[],north:[],arcades:[]}
  try {
    const load=name=>vite.ssrLoadModule('/v0.5/'+name+'.ts')
    const world=await load('expansion/world/index'),{regionWorld,sites}=await load('src/views')
    const {Bounds}=await load('src/geometry')
    const data=await json('public/west.json'),area=await json('public/region.json'),merged=world.mergeArea(area)
    const scene=new THREE.Scene(),quarter=new THREE.Scene(),walls=new Bounds()
    scene.add(quarter)
    ;(await load('src/city')).city(quarter,data,walls)
    const {clockTower,monastery}=await load('src/landmarks')
    clockTower(quarter,walls);monastery(quarter,data,walls)
    const {arcadeLots,innerWall}=await load('src/arcadePlan')
    const region=regionWorld(scene,walls,area,arcadeLots(data)),I=region.terrain.inspect
    for(const name of ['rideStreet','rideOld','rideNorth','rideStops']){
      const m=await load('src/'+name)
      if(name==='rideStops')m.busStops(scene,walls)
      else m[name](data,merged,walls,scene)
    }
    const sources=await fingerprints([...inputs].filter(name=>!captured.has(name)))
    for(const stamp of captured.values())Object.assign(sources,await stamp)
    // Only visit registered cells. Iterating the map also includes occupied
    // neighbours created by a clipped pavement. No raster of the outer bounds.
    for(const c of I.cells.values())if(c.footprintCandidates.length)I.prepareGeoFootprintsForCell(c)
    for(const c of I.cells.values())if(c.rd.length||c.walkCandidates.length)I.generateInfillForCell(c)
    for(const c of I.cells.values())for(const line of c.walkCandidates)I.preparePavement(line)
    for(const c of I.cells.values())if(c.walkCandidates.length)I.prepareCorridorWalksForCell(c)
    const {worldPoint}=await load('src/county')
    const {extensions}= (await load('src/oldCityFit')).fitOldCity(data)
    return {world,area,merged,region,walls,plates,data,I,all:I.cells.values(),extensions,worldPoint,sites,sources,innerWall}
  } finally { await vite.close() }
}
