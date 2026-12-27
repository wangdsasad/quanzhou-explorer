// Local development entry for the integrated scene. The shared map build,
// main.ts and drape.ts remain owned by the terrain release. Never writes them.
import {resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {mkdirSync,createReadStream,statSync} from 'node:fs'
import {terrainGate,terrainStatus} from '../../tools/terrain-gate.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url))
function once(source,where,code){
 if(source.split(where).length!==2)throw Error('清源山接入点已变化，请更新 '+where)
 return source.replace(where,()=>code)
}
export function attachMain(source){
 let s="import {hikeQingyuan} from './terrain/hikeQingyuan'\nimport {createHike} from './terrain/hike'\n"+source
 // Relay the base map's existing floor, including elevated walking surfaces.
 s=once(s,' const groundAt=(x:number,z:number)=>lift(x,z,region.floor(x,z))',`
 const mountain=hikeQingyuan(scene,()=>sceneGeometry().roads,baseArea.water)
 const groundAt=(x:number,z:number)=>mountain.surface(x,z,lift(x,z,region.floor(x,z)))`)
 const layer='lift(x,z,layerFloor(x,z,previous)??region.floor(x,z))'
 s=once(s,layer,'mountain.surface(x,z,'+layer+')')
 s=once(s,'  if(trip.active&&trip.away<49)return trip.street',`  if(trip.active&&trip.away<49)return trip.street
  const mountainSite=mountain.nameAt(x,z)
  if(mountainSite)return mountainSite`)
 s=once(s,'woodland(scene,stations.clearings)','woodland(scene,[...stations.clearings,...mountain.clearings])')
 s=once(s,'  drawLand(eye,rainLevel)','  mountain.update(eye.x,eye.z)\n  drawLand(eye,rainLevel)')
 s=once(s,'return h===0&&placeSurface(x,z)===undefined||!touchesBlockedPlaceSurface(x,z,r)',
   'return !mountain.blocked(x,z)&&(h===0&&placeSurface(x,z)===undefined||!touchesBlockedPlaceSurface(x,z,r))')
 s=once(s,'return samples.some(([dx,dz])=>placeSurface(x+dx,z+dz)===null)',
   'return samples.some(([dx,dz])=>mountain.blocked(x+dx,z+dz)||placeSurface(x+dx,z+dz)===null)')
 // The optional album belongs to this preview. Do not patch the map files
 // or ask the built-in automatic guide to take any steps for the player.
 s=once(s,' function visitShop(){',`
 const album=createHike({scene,ridge,groundAt,open:hill.open,start(station){
   if(!relief||sailing||!Number.isFinite(station)||station<0||station>ridge.end)return false
   const point=ridge.at(station)
   if(!passable(point.x,point.z))return false
   cleanup();clearNavigation();air.close()
   selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet()
   spawn(0,-1,{...point,a:ridge.yaw(station,1)})
   bike.visible=false;player.root.visible=true;recipient.root.visible=false
   return true
 }})
 function visitShop(){`)
 const walking='!ride&&!transfer&&!photo&&!motion.jumping&&!sailing&&!air.active&&!god.active&&!trip.active&&!ridge.direction'+
   (source.includes('vehicles.active')?'&&!vehicles.active':'')
 s=once(s,'  if(tapTime>0){',`
  if(album.active&&${walking}&&!f&&!s){f=album.forward;s=album.side}
  if(tapTime>0){`)
 s=once(s,'  const rainLevel=weather.update(wet,dt)',`
  if(album.active){
   const stepping=!!(album.forward||album.side||held('KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'))
   album.tick(dt,pos.x,pos.z,yaw,${walking}&&!document.body.classList.contains('clean'),stepping)
  }
  const rainLevel=weather.update(wet,dt)`)
 // Optional direct entrances are for checking sightlines on the actual map.
 // They leave manual control with the player. Original hashes are preserved.
 s=once(s,' const streetStart=location.hash.startsWith(',`
 function visitMountain(){
   if(!relief||sailing||!location.hash.startsWith('#qys-'))return
   const entries:Record<string,[number,number,number,number]>={
    laojun:[819.37,-3565.4,819.37,-3579.4],jianlong:[1056.7,-3764.9,1067,-3764],
    hongyi:[1268.513,-3573.634,1278,-3577],master:[1269.345,-3596.737,1262,-3597],
    qianshou:[1225.859,-3533.608,1233,-3543],mituo:[1378.3,-3532.2,1384,-3539],
    ruixiang:[1626.831,-2893.433,1637,-2899],wangzhou:[1593.987,-2836.922,1602,-2841],
    pool:[1273.38,-4278.97,1263.88,-4312.76],gateway:[953.26,-3713.27,958,-3728.94],
    first:[1264.958,-3510.863,1266,-3516],zhenyi:[1320.8,-3535.994,1313,-3536],stage:[1415,-3542.75,1429,-3564],
    stairs:[1427.3,-3561.35,1437,-3571],rock:[1442.4,-3634.5,1452,-3643],
    court:[1278.3,-4257.2,1270,-4291],lake:[1535,-4275.3,1529,-4357],
    plain:[1815.3,-4197.9,1814,-4209],east:[1511.676,-2990.788,1521.6,-2992.5],
    summit:[1713.27,-4640.22,1724,-4667],cave:[1611.1,-4584.5,1617,-4597]
   }
   const key=location.hash.slice(5)
   if(!Object.hasOwn(entries,key))return
   const [x,z,a,b]=entries[key]
   cleanup();clearNavigation();air.close()
   selectedPlace=undefined;selectedStreetId=undefined;plans?.highlightStreet()
   spawn(0,-1,{x,z,a:Math.atan2(a-x,b-z)})
   bike.visible=false;player.root.visible=true;recipient.root.visible=false;follow.streetLift=.094
 }
 if(!previewCast)addEventListener('hashchange',visitMountain)
 const streetStart=location.hash.startsWith(`)
 const entry="if(relief&&location.hash==='#qingyuan')"
 s=once(s,entry,"if(relief&&location.hash.startsWith('#qys-'))visitMountain()\n  else "+entry)
 return s
}
export function attachDrape(s){
 s=once(s,'if(near&&!mesh.userData.fitted)','if(near&&!mesh.userData.fitted&&!mesh.userData.levelLake)')
 return "import {hikeLaojun} from './hikeLaojun'\n"+once(s,'if(item.userData.placeId||item.position.x||item.position.z){',
  "if(item.userData.placeId==='fz-qingyuan')hikeLaojun(item)\n  if(item.userData.placeId||item.position.x||item.position.z){")
}
export function attachLand(s){
 s="import {reservoirBed} from './hikeLakes'\n"+once(s,'const fine=near&&fineCell(x,z)','const fine=near&&reservoirBed(x,z,fineCell(x,z))')
 return "import {qNoise,landCover} from './hikeForest'\n"+once(once(s,
  "s.fragmentShader='varying vec3 land;", "s.fragmentShader=qNoise+'varying vec3 land;"),
  "'+landColour)","'+landColour+landCover)")
}
export function attachCounty(s){
 s=once(s,'  cell(x,z).trees.push(tree)',`  if(x===1506.5&&z===-2989.8||x===1525.4&&z===-4267.2)continue
  cell(x,z).trees.push(tree)`)
 s="import {mountainLake} from './terrain/hikeLakes'\n"+once(s,'const mesh=sheet(body,i===0?tide:water,','const mesh=mountainLake(body)??sheet(body,i===0?tide:water,')
 // Keep map tuples immutable. Only generic high-elevation parcels receive
 // a low, tiled roof. Surveyed footprints and recorded façades stay intact.
 const limit="import {terrainY as qyHeight} from './terrain/height'\nconst inUpperPark=(x:number,z:number)=>x>=200&&x<=2320&&z>=-5130&&z<=-2530&&(qyHeight(x,z)>280||Math.hypot(x-1637,z+2899)<182&&qyHeight(x,z)>185)\n"
 s=once(s,' for(const lot of renderLots){',` for(const [i,source] of renderLots.entries()){
  const lot:House=source[5]>6.4&&inUpperPark(source[0],source[1])&&!filmedLots.has(source)&&!actualLots.has(source)&&!entranceParts(source)
   ?(renderLots[i]=[source[0],source[1],source[2],source[3],source[4],6.4]):source`)
 s=once(s,'h:bh+1})','h:high?bh:bh+1})')
 return limit+once(s,'     const box:Box={x:hx,z:hz,w:bw,d:depth,a:ha},house:House=',`     const high=inUpperPark(hx,hz)
     if(high)bh=Math.min(bh,6.4)
     const box:Box={x:hx,z:hz,w:bw,d:depth,a:ha},house:House=`)
}
export function attachForest(s){
 return "import {partLeaves} from './hikeForest'\n"+once(s,'leaves=foliage().near.clone()','leaves=partLeaves(foliage().near.clone())')
}
export function mountainScene(){
 return {name:'qingyuan-scene',enforce:'pre',transform(code,id){
  const p=id.replaceAll('\\','/')
  if(p.endsWith('/v0.5/src/terrain/forest.ts'))return {code:attachForest(code),map:null}
  if(p.endsWith('/v0.5/src/terrain/land.ts'))return {code:attachLand(code),map:null}
  if(p.endsWith('/v0.5/src/county.ts'))return {code:attachCounty(code),map:null}
  if(p.endsWith('/v0.5/src/main.ts'))return {code:attachMain(code),map:null}
  if(p.endsWith('/v0.5/src/terrain/drape.ts'))return {code:attachDrape(code),map:null}
 }}
}
// Large raw JSON modules consume several times their size in the dev server
// when turned into JS string literals with inline source maps. Stream those
// specific imports verbatim to the same page, keeping all JSON.parse calls.
function localMapStreams(){
 const files=new Map()
 return {name:'qingyuan-map-stream',enforce:'pre',
  load(id){
   if(!id.endsWith('.json?raw'))return
   const path=id.slice(0,-4).replaceAll('\\','/')
   const start=root.replaceAll('\\','/')
   if(!path.startsWith(start)||!/^(src|expansion)\//.test(path.slice(start.length))||path.includes('/../'))return
   if(statSync(path).size<128000)return
   const url='/_qingyuan_/'+encodeURIComponent(path.slice(start.length))
   files.set(url,path)
   return 'const r=await fetch('+JSON.stringify(url)+');if(!r.ok)throw Error("地图读取失败");export default await r.text()'
  },
  configureServer(server){
   server.middlewares.use((req,res,next)=>{
    const file=files.get(req.url)
    if(!file||req.method!=='GET')return next()
    res.setHeader('Content-Type','application/json; charset=utf-8')
    res.setHeader('Cache-Control','no-store')
    createReadStream(file).on('error',next).pipe(res)
   })
  }}
}
export async function serve(){
 const dif=terrainStatus()
 if(dif)throw Error('地图与地形包版本不一致 '+dif)
 const cache=process.env.QZ_HIKE_LAB||resolve(tmpdir(),'qz-hike-lab')
 mkdirSync(cache,{recursive:true})
 process.env.TEMP=process.env.TMP=process.env.TMPDIR=cache
 const {createServer}=await import('vite')
 const open=process.argv.includes('--open'),address='http://127.0.0.1:5297/'
 if(open){
  const isLive=await fetch(address+'src/terrain/hikeQingyuan.ts',{signal:AbortSignal.timeout(2500)})
   .then(async r=>r.ok&&(await r.text()).includes('function hikeQingyuan(')).catch(()=>false)
  if(isLive){
   const {execFile}=await import('node:child_process')
   execFile('powershell.exe',['-NoProfile','-Command',"Start-Process 'http://127.0.0.1:5297/#qys-laojun'"],{windowsHide:true})
   return
  }
 }
 const server=await createServer({root,configFile:false,cacheDir:resolve(cache,'qingyuan-vite'),
  plugins:[terrainGate(),localMapStreams(),mountainScene()],resolve:{dedupe:['three']},
  server:{host:'127.0.0.1',port:5297,strictPort:true,open:open?'/#qys-laojun':false,watch:null,
    fs:{allow:[resolve(root,'..'),resolve(cache,'qingyuan-vite')]}}})
 await server.listen()
 console.log('清源山 · 本机预览 http://127.0.0.1:5297/#qys-laojun')
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await serve()
